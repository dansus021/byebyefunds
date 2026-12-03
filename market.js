"use strict";

(() => {
  const EXCHANGES = ["Binance", "Bybit", "OKX"];
  const RETENTION_DAYS = 60;
  const TIERS = [
    { name: "Shrimp", icon: "🦐", min: 50_000 },
    { name: "Crab", icon: "🦀", min: 100_000 },
    { name: "Octopus", icon: "🐙", min: 150_000 },
    { name: "Fish", icon: "🐟", min: 250_000 },
    { name: "Dolphin", icon: "🐬", min: 500_000 },
    { name: "Shark", icon: "🦈", min: 1_000_000 },
    { name: "Whale", icon: "🐋", min: 2_500_000 },
    { name: "Humpback", icon: "🐳", min: 5_000_000 },
  ];
  const MIN_ALERT = TIERS[0].min;
  const bybitSymbols = [
    "BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "BNBUSDT",
    "ADAUSDT", "AVAXUSDT", "LINKUSDT", "LTCUSDT", "TONUSDT", "TRXUSDT",
  ];
  const okxTypes = ["SWAP", "FUTURES"];

  function classify(usd) {
    return TIERS.findLast((tier) => usd >= tier.min);
  }

  function closedPosition(orderSide) {
    const side = String(orderSide).toLowerCase();
    return side === "sell" ? "long" : side === "buy" ? "short" : "";
  }

  function eventFrom(exchange, symbol, side, notional, timestamp, price, size) {
    const stamp = Number(timestamp);
    if (typeof symbol !== "string" || !/^[A-Z0-9_-]{2,48}$/.test(symbol) ||
        !["long", "short"].includes(side) || !Number.isFinite(notional) || notional < MIN_ALERT ||
        !Number.isSafeInteger(stamp) || stamp <= 0 || stamp > Date.now() + 60_000) return null;
    const uid = JSON.stringify([exchange, symbol, side, stamp, price, size]);
    return { uid, exchange, symbol, side, notional, stamp };
  }

  function createCollector({ onAlert, onState, onError = () => {}, request = globalThis.fetch, Socket = globalThis.WebSocket }) {
    const sources = new Map();
    let contracts = new Map();
    let loadedTypes = [];
    let contractsAt = 0;

    async function loadContracts(signal) {
      if (contracts.size && Date.now() - contractsAt < 60 * 60_000) return;
      const results = await Promise.allSettled(okxTypes.map(async (type) => {
        const response = await request("https://openapi.okx.com/api/v5/public/instruments?instType=" + type, { signal });
        if (!response.ok) throw new Error("OKX instruments HTTP " + response.status);
        const result = await response.json();
        if (result.code !== "0" || !Array.isArray(result.data)) throw new Error("Invalid OKX instruments");
        const entries = result.data.filter((item) =>
          Number(item.ctVal) > 0 && (item.ctType === "linear"
            ? /^(USDT|USDC|USD)$/.test(item.settleCcy)
            : item.ctType === "inverse" && item.ctValCcy === "USD")
        );
        if (!entries.length) throw new Error("No supported OKX " + type + " contracts");
        return { type, entries };
      }));
      if (signal.aborted) throw signal.reason;
      const valid = results.filter((item) => item.status === "fulfilled").map((item) => item.value);
      if (!valid.length) throw results[0].reason;
      contracts = new Map(valid.flatMap(({ entries }) => entries.map((item) => [item.instId, item])));
      loadedTypes = valid.map(({ type }) => type);
      contractsAt = Date.now();
    }

    function emit(exchange, symbol, side, notional, stamp, price, size) {
      const alert = eventFrom(exchange, symbol, side, notional, stamp, price, size);
      if (alert) onAlert(alert);
    }

    const configs = {
      Binance: {
        url: "wss://fstream.binance.com/market/stream?streams=!forceOrder@arr",
        receive(payload, online) {
          const data = payload.data ?? payload;
          const order = data.o;
          if (data.e !== "forceOrder" || !order) return;
          online();
          const price = Number(order.ap) || Number(order.p);
          const size = Number(order.z ?? order.q);
          emit("Binance", order.s, closedPosition(order.S), price * size, order.T ?? data.E, price, size);
        },
      },
      Bybit: {
        url: "wss://stream.bybit.com/v5/public/linear",
        subscription: () => ({ op: "subscribe", req_id: "radar-feed", args: bybitSymbols.map((symbol) => "allLiquidation." + symbol) }),
        ping: '{"op":"ping"}',
        receive(data, online, reconnect) {
          if (data.op === "subscribe") {
            if (data.success === true) online();
            else reconnect(new Error("Bybit rejected subscription"));
            return;
          }
          if (typeof data.topic !== "string" || !data.topic.startsWith("allLiquidation.") || !Array.isArray(data.data)) return;
          online();
          for (const item of data.data) {
            const side = item.S === "Buy" ? "long" : item.S === "Sell" ? "short" : "";
            const price = Number(item.p);
            const size = Number(item.v);
            emit("Bybit", item.s, side, price * size, item.T ?? data.ts, price, size);
          }
        },
      },
      OKX: {
        url: "wss://ws.okx.com/ws/v5/public",
        prepare: loadContracts,
        subscription: () => ({
          op: "subscribe",
          args: loadedTypes.map((instType) => ({ channel: "liquidation-orders", instType })),
        }),
        ping: "ping",
        receive(data, online, reconnect, source) {
          if (data.event === "error" || data.event === "notice") {
            reconnect(new Error("OKX WebSocket " + data.event + " " + (data.code ?? "")));
            return;
          }
          if (data.event === "subscribe" && data.arg?.channel === "liquidation-orders") {
            if (loadedTypes.includes(data.arg.instType)) source.acknowledged.add(data.arg.instType);
            if (source.acknowledged.size === loadedTypes.length) online();
            return;
          }
          if (data.arg?.channel !== "liquidation-orders" || !Array.isArray(data.data)) return;
          for (const order of data.data) {
            const contract = contracts.get(order.instId);
            if (!contract || !Array.isArray(order.details)) continue;
            for (const item of order.details) {
              const price = Number(item.bkPx);
              const size = Number(item.sz);
              const faceValue = size * Number(contract.ctVal);
              const notional = contract.ctType === "linear" ? faceValue * price : faceValue;
              const side = ["long", "short"].includes(item.posSide) ? item.posSide : closedPosition(item.side);
              emit("OKX", order.instId, side, notional, item.ts, price, size);
            }
          }
        },
      },
    };

    function disconnect(source) {
      clearTimeout(source.retry);
      clearTimeout(source.timeout);
      clearInterval(source.heartbeat);
      source.abort?.abort();
      const socket = source.socket;
      source.socket = null;
      if (socket && socket.readyState < Socket.CLOSING) socket.close();
    }

    async function connect(source) {
      const { exchange } = source;
      const config = configs[exchange];
      const isCurrent = () => sources.get(exchange) === source;
      if (!isCurrent()) return;
      function publish(state) {
        if (source.state === state) return;
        source.state = state;
        onState(exchange, state);
      }
      publish("connecting");
      source.acknowledged.clear();
      let socket;
      const isOpen = () => isCurrent() && source.socket === socket;
      const reconnect = (error) => {
        if (!isCurrent() || source.state === "offline") return;
        disconnect(source);
        publish("offline");
        if (error) onError(exchange, error);
        const delay = Math.min(45_000, 1600 * 2 ** Math.min(6, source.tries++));
        source.retry = setTimeout(() => void connect(source), delay + Math.random() * 600);
      };
      const online = () => {
        clearTimeout(source.timeout);
        source.tries = 0;
        publish("live");
      };
      try {
        if (config.prepare) {
          source.abort = new AbortController();
          await config.prepare(AbortSignal.any([source.abort.signal, AbortSignal.timeout(8_000)]));
        }
        if (!isCurrent()) return;
        socket = new Socket(config.url);
        source.socket = socket;
      } catch (error) {
        reconnect(error);
        return;
      }

      source.timeout = setTimeout(() => reconnect(new Error("Subscription timed out")), 12_000);
      let lastMessage = Date.now();
      socket.addEventListener("open", () => {
        if (!isOpen()) return;
        publish("waiting");
        lastMessage = Date.now();
        if (config.subscription) socket.send(JSON.stringify(config.subscription()));
        else clearTimeout(source.timeout);
        if (config.ping) {
          source.heartbeat = setInterval(() => {
            if (!isOpen() || socket.readyState !== Socket.OPEN) return;
            if (Date.now() - lastMessage > 43_000) reconnect(new Error("Heartbeat timed out"));
            else socket.send(config.ping);
          }, 20_000);
        }
      });
      socket.addEventListener("message", (event) => {
        if (!isOpen()) return;
        lastMessage = Date.now();
        if (event.data === "pong") return;
        try {
          config.receive(JSON.parse(event.data), online, reconnect, source);
        } catch (error) {
          onError(exchange, error);
        }
      });
      socket.addEventListener("close", (event) => {
        if (isOpen()) reconnect(new Error("WebSocket closed " + event.code));
      });
      socket.addEventListener("error", () => {
        if (isOpen()) reconnect(new Error("WebSocket handshake or transport failed"));
      });
    }

    return {
      start() {
        for (const exchange of EXCHANGES) {
          if (sources.has(exchange)) continue;
          const source = { exchange, tries: 0, acknowledged: new Set() };
          sources.set(exchange, source);
          void connect(source);
        }
      },
      stop() {
        const previous = [...sources.values()];
        sources.clear();
        for (const source of previous) disconnect(source);
      },
    };
  }

  const market = { EXCHANGES, RETENTION_DAYS, MIN_ALERT, TIERS, classify, createCollector };
  if (typeof module === "object" && module.exports) module.exports = market;
  else globalThis.ByeByeMarket = market;
})();
