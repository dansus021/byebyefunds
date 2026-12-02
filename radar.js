"use strict";

const MIN_ALERT = 50_000;
const WHALE = 250_000;
const MEGA = 1_000_000;
const MINUTE = 60_000;
const EXCHANGES = ["Binance", "Bybit", "OKX"];
const MAX_ROWS = 600;
const SHOW_ROWS = 60;
const bybitSymbols = [
  "BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "DOGEUSDT", "BNBUSDT",
  "ADAUSDT", "AVAXUSDT", "LINKUSDT", "LTCUSDT", "TONUSDT", "TRXUSDT",
];
const copy = {
  skip: ["Ke radar","Skip to radar"],
  brand: ["byebyefunds, ke radar","byebyefunds, go to radar"],
  nav: ["Navigasi utama","Main navigation"],
  radar: ["Radar","Radar"],
  feed: ["Feed likuidasi","Liquidation feed"],
  language: ["Bahasa","Language"],
  source: ["Sumber data","Data source"],
  title: ["Radar Likuidasi","Liquidation Radar"],
  description: ["Pantau likuidasi futures di Binance, Bybit, dan OKX.","Track futures liquidations across Binance, Bybit, and OKX."],
  soundOff: ["Suara mati","Sound off"],
  soundOn: ["Suara aktif","Sound on"],
  soundUnavailable: ["Suara tidak tersedia","Sound unavailable"],
  pause: ["Jeda feed","Pause feed"],
  resume: ["Lanjutkan feed","Resume feed"],
  sessionLimit: ["Ambang alert","Alert threshold"],
  timezone: ["Jam lokal perangkat","Device local time"],
  summary: ["Ringkasan sesi","Session summary"],
  total: ["Total likuidasi","Total liquidations"],
  sessionVolume: ["Volume terpantau sesi ini","Volume tracked this session"],
  count: ["Jumlah alert","Alert count"],
  above: ["Di atas ambang alert","Above the alert threshold"],
  whale: ["Whale","Whale"],
  mega: ["Mega whale","Mega whale"],
  events: ["Event","Events"],
  volume: ["Volume likuidasi","Liquidation volume"],
  interval: ["Nilai likuidasi per interval","Liquidation notional by interval"],
  range: ["Rentang grafik","Chart range"],
  hour: ["1j","1h"],
  aside: ["Distribusi sesi dan koneksi exchange","Session breakdown and exchange connections"],
  share: ["Pangsa volume sesi ini","Share of session volume"],
  connections: ["Koneksi exchange","Exchange connections"],
  connecting: ["Menghubungkan","Connecting"],
  waiting: ["Menunggu data","Waiting for data"],
  live: ["Terhubung","Connected"],
  offline: ["Coba ulang","Retrying"],
  paused: ["Dijeda","Paused"],
  demo: ["Simulasi","Simulation"],
  sessionPaused: ["Feed dijeda","Feed paused"],
  sessionDemo: ["Data simulasi","Simulated data"],
  sessionConnecting: ["Menghubungkan feed","Connecting to feeds"],
  sessionOffline: ["Feed belum terhubung","Feeds disconnected"],
  active: ["{count} dari 3 exchange aktif","{count} of 3 exchanges active"],
  shown: ["{count} alert ditampilkan","{count} alerts shown"],
  shownLimited: ["{count} dari {total} alert","{count} of {total} alerts"],
  reset: ["Reset sesi","Reset session"],
  filters: ["Filter alert","Alert filters"],
  all: ["Semua","All"],
  search: ["Cari simbol","Search symbols"],
  market: ["Pasar","Market"],
  side: ["Sisi","Side"],
  notional: ["Nilai nosional","Notional value"],
  category: ["Kategori","Category"],
  time: ["Waktu","Time"],
  noMatches: ["Tidak ada alert yang cocok","No matching alerts"],
  searchHelp: ["Ubah filter atau kata kunci pencarian.","Change the filter or search term."],
  empty: ["Menunggu alert pertama","Waiting for the first alert"],
  emptyHelp: ["Event senilai {amount} ke atas akan muncul di sini.","Events worth {amount} or more will appear here."],
  emptyNoRate: ["Alert yang melewati ambang akan muncul di sini.","Alerts above the threshold will appear here."],
  chart: ["Grafik {range} menit. Long {long}. Short {short}.","{range}-minute chart. Long {long}. Short {short}."],
  chartInit: ["Grafik volume likuidasi long dan short","Long and short liquidation volume chart"],
  regular: ["Reguler","Regular"],
  footer: ["Ringkasan dihitung dari event yang diterima dalam sesi ini.","Totals reflect events received in this session."],
  noScript: ["Aktifkan JavaScript untuk memuat radar likuidasi.","Enable JavaScript to load the liquidation radar."],
  fxPending: ["Memuat kurs IDR","Loading the IDR rate"],
  fxError: ["Kurs IDR tidak tersedia","IDR rate unavailable"],
  fxDemo: ["Kurs simulasi {rate} per USD","Demo rate {rate} per USD"],
  fxDate: ["Kurs IDR {date}","IDR rate {date}"],
  coverage: ["Cakupan data","Data coverage"],
  coverageText: ["Radar menampilkan snapshot likuidasi futures Binance USDⓈ-M, 12 pasar Bybit linear, serta kontrak swap dan futures OKX yang didukung. Volume dan jumlah alert dihitung dari event yang diterima perangkat selama sesi.","The radar shows Binance USDⓈ-M futures snapshots, 12 Bybit linear markets, and supported OKX swap and futures contracts. Volume and alert counts reflect events received by your device during the session."],
};
const metadata = {
  "id": {
    "path": "",
    "title": "Radar Likuidasi Crypto Real-Time | byebyefunds",
    "description": "Pantau likuidasi crypto futures Binance, Bybit, dan OKX. Lihat volume dalam rupiah, posisi long dan short, serta alert whale dalam satu radar.",
    "og": "id_ID"
  },
  "en": {
    "path": "en/",
    "title": "Real-Time Crypto Liquidation Radar | byebyefunds",
    "description": "Track crypto futures liquidations from Binance, Bybit, and OKX. See notional volume in USD, long and short splits, and live whale alerts in one dashboard.",
    "og": "en_US"
  }
};
const SITE_URL = "https://dansus021.github.io/byebyefunds/";
const RATE_URL = "https://api.frankfurter.dev/v2/rate/USD/IDR";
const SIMULATED_RATE = 16_500;
const scriptRoot = new URL(".", document.currentScript.src);
const localFile = location.protocol === "file:";
const localeUrls = {
  id: new URL(localFile ? "index.html" : "./", scriptRoot),
  en: new URL(localFile ? "en/index.html" : "en/", scriptRoot),
};
const stateLabels = { connecting: "connecting", waiting: "waiting", live: "live", offline: "offline", paused: "paused", demo: "demo" };
let language = document.documentElement.lang === "en" ? "en" : "id";
let formats;
let fxLoading = false;
let knownRate = readRate();

function t(key, values = {}) {
  return copy[key][language === "en" ? 1 : 0].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
}
function setFormats() {
  const locale = language === "en" ? "en-US" : "id-ID";
  formats = {
    integer: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
    decimal: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
    currency: new Intl.NumberFormat(locale, {
      style: "currency", currency: language === "en" ? "USD" : "IDR",
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    }),
    time: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }),
    hourMinute: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }),
  };
}

function validRate(record) {
  return record && typeof record.rate === "number" && Number.isFinite(record.rate) && record.rate > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.date) && Number.isFinite(Date.parse(record.date)) &&
    Date.now() - Date.parse(record.date) < 7 * 24 * 60 * MINUTE &&
    Date.parse(record.date) <= Date.now() + 24 * 60 * MINUTE;
}
function readRate() {
  try {
    const cached = JSON.parse(localStorage.getItem("byebyefunds-usd-idr"));
    return validRate(cached) ? cached : null;
  } catch {
    return null;
  }
}
async function refreshRate() {
  if (language !== "id" || mode !== "live" || fxLoading ||
      (validRate(knownRate) && Date.now() - knownRate.checked < 60 * MINUTE)) return;
  fxLoading = true;
  queueRender();
  try {
    const response = await fetch(RATE_URL, { signal: AbortSignal.timeout(6_000) });
    if (!response.ok) throw new Error("FX HTTP " + response.status);
    const result = await response.json();
    if (!validRate(result)) throw new Error("Invalid FX reference rate");
    knownRate = { rate: result.rate, date: result.date, checked: Date.now() };
    try { localStorage.setItem("byebyefunds-usd-idr", JSON.stringify(knownRate)); } catch { /* Storage is optional. */ }
  } catch (error) {
    console.debug("IDR reference rate unavailable", error);
  } finally {
    fxLoading = false;
    queueRender();
  }
}
function currencyRate() {
  if (language === "en") return 1;
  if (mode === "demo") return SIMULATED_RATE;
  return validRate(knownRate) ? knownRate.rate : 0;
}

const $ = (id) => document.getElementById(id);
const canvas = $("chart");
const ctx = canvas.getContext("2d");
const chartTooltip = $("chart-tooltip");
const sources = new Map();
const rows = [];
const volumes = new Map();
let totals = blankTotals();
let mode;
let paused = false;
let filter = "all";
let range = 30;
let sound = false;
let audio;
let demoTimer;
let demoStep = 0;
let renderFrame;
let chartView;
let hoveredBar = -1;

function blankTotals() {
  return { total: 0, count: 0, whales: 0, megas: 0, long: 0, short: 0 };
}
function money(usd) {
  const rate = currencyRate();
  return rate || !usd ? formats.currency.format(usd * rate) : "—";
}
function compact(usd) {
  const rate = currencyRate();
  if (!rate || !usd) return money(usd);
  const value = usd * rate;
  const prefix = language === "en" ? "$" : "Rp";
  const units = language === "en" ? ["K", "M", "B", "T"] : [" rb", " jt", " M", " T"];
  const power = Math.min(units.length, Math.floor(Math.log10(value) / 3));
  if (power < 1) return money(usd);
  return prefix + formats.decimal.format(value / (1000 ** power)) + units[power - 1];
}

function addAlert(exchange, symbol, side, notional, timestamp, audible = true) {
  if (paused || !symbol || !["long", "short"].includes(side) ||
      !Number.isFinite(notional) || notional < MIN_ALERT) return;
  let stamp = Number(timestamp);
  if (!Number.isFinite(stamp) || stamp <= 0 || stamp > Date.now() + MINUTE) stamp = Date.now();
  const category = notional >= MEGA ? "mega" : notional >= WHALE ? "whale" : "regular";
  totals.total += notional;
  totals.count++;
  totals[side] += notional;
  if (category !== "regular") totals.whales++;
  if (category === "mega") totals.megas++;

  const minute = Math.floor(stamp / MINUTE);
  const cutoff = Math.floor(Date.now() / MINUTE) - 60;
  if (minute >= cutoff) {
    const bucket = volumes.get(minute) ?? { long: 0, short: 0 };
    bucket[side] += notional;
    volumes.set(minute, bucket);
  }
  for (const key of volumes.keys()) {
    if (key < cutoff) volumes.delete(key);
  }

  const alert = { exchange, symbol, side, notional, stamp, category };
  const position = rows.findIndex((row) => row.stamp <= stamp);
  if (position < 0) rows.push(alert);
  else rows.splice(position, 0, alert);
  if (rows.length > MAX_ROWS) rows.pop();

  if (sound && audible) playAlert(category);
  queueRender();
}

function playAlert(category) {
  if (audio?.state !== "running") return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.frequency.value = category === "mega" ? 620 : category === "whale" ? 510 : 420;
  gain.gain.setValueAtTime(.072, now);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .16);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + .17);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
  };
}

function queueRender() {
  if (renderFrame) return;
  renderFrame = requestAnimationFrame(() => {
    renderFrame = 0;
    render();
  });
}

function render() {
  $("total").textContent = compact(totals.total);
  $("total").title = money(totals.total);
  $("count").textContent = formats.integer.format(totals.count);
  $("whales").textContent = formats.integer.format(totals.whales);
  $("megas").textContent = formats.integer.format(totals.megas);
  $("alert-threshold").textContent = money(MIN_ALERT);
  $("whale-threshold").textContent = money(WHALE);
  $("mega-threshold").textContent = money(MEGA);
  const rate = $("fx-rate");
  rate.hidden = language === "en";
  if (!rate.hidden) {
    if (mode === "demo") rate.textContent = t("fxDemo", { rate: money(1) });
    else if (validRate(knownRate)) rate.textContent = t("fxDate", { date: formats.date.format(new Date(knownRate.date)) });
    else rate.textContent = t(fxLoading ? "fxPending" : "fxError");
  }
  const long = totals.total ? Math.round(100 * totals.long / totals.total) : 0;
  const short = totals.total ? 100 - long : 0;
  $("long-share").textContent = long + "%";
  $("short-share").textContent = short + "%";
  $("long-meter").style.width = long + "%";
  $("short-meter").style.width = short + "%";
  $("clear").disabled = !totals.count;
  renderFeed();
  drawChart();
}

function splitSymbol(symbol) {
  const parts = symbol.match(/^(.+?)[-_]?(USDT|USDC|USD)(?:[-_].+)?$/);
  return parts ? [parts[1], parts[2]] : [symbol, ""];
}
function appendCell(row, className, content) {
  const cell = row.insertCell();
  if (className) cell.className = className;
  if (typeof content === "string") cell.textContent = content;
  else cell.append(content);
  return cell;
}
function span(className, value) {
  const node = document.createElement("span");
  node.className = className;
  node.textContent = value;
  return node;
}
function renderFeed() {
  const query = $("search").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const matching = rows.filter((row) => {
    const matchCategory = filter === "all" || filter === row.side ||
      filter === row.category || (filter === "whale" && row.category === "mega");
    return matchCategory && row.symbol.replace(/[^A-Z0-9]/g, "").includes(query);
  });
  const shown = matching.slice(0, SHOW_ROWS);
  const fragment = document.createDocumentFragment();
  for (const alert of shown) {
    const row = document.createElement("tr");
    const [base, quote] = splitSymbol(alert.symbol);
    const symbol = appendCell(row, "", span("market-symbol", base));
    symbol.title = alert.symbol;
    if (quote) symbol.append(span("market-contract", quote));
    const clock = formats.time.format(alert.stamp);
    const exchange = appendCell(row, "", alert.exchange);
    exchange.append(span("mobile-time", clock));
    const side = alert.side === "long" ? "Long" : "Short";
    appendCell(row, "side side-" + alert.side, side);
    appendCell(row, "amount-col", money(alert.notional));
    appendCell(row, "", span("category category-" + alert.category, t(alert.category)));
    appendCell(row, "time-col", clock);
    fragment.append(row);
  }
  $("rows").replaceChildren(fragment);
  $("feed-count").textContent = shown.length === matching.length
    ? t("shown", { count: formats.integer.format(shown.length) })
    : t("shownLimited", { count: formats.integer.format(shown.length), total: formats.integer.format(matching.length) });
  const empty = $("empty");
  empty.hidden = Boolean(shown.length);
  if (!shown.length) {
    empty.firstElementChild.textContent = t(rows.length ? "noMatches" : "empty");
    const hint = rows.length ? "searchHelp" : currencyRate() ? "emptyHelp" : "emptyNoRate";
    empty.lastElementChild.textContent = t(hint, { amount: money(MIN_ALERT) });
  }
}

function chartBuckets() {
  const step = range / 15;
  const end = Math.floor(Date.now() / (step * MINUTE)) * step + step;
  const start = end - range;
  return Array.from({ length: 15 }, (_, index) => {
    const minute = start + index * step;
    const series = { stamp: minute * MINUTE, long: 0, short: 0 };
    for (let offset = 0; offset < step; offset++) {
      const entry = volumes.get(minute + offset);
      if (entry) {
        series.long += entry.long;
        series.short += entry.short;
      }
    }
    return series;
  });
}
function niceScale(value) {
  if (!value) return 250_000;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 5, 10].find((step) => step * power >= value) * power;
}
function drawChart() {
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const left = width < 430 ? 66 : 80;
  const right = width - 8;
  const top = 13;
  const bottom = height - 28;
  const center = (top + bottom) / 2;
  const half = (bottom - top) / 2;
  const data = chartBuckets();
  const rate = currencyRate() || 1;
  const maximum = niceScale(Math.max(...data.flatMap((entry) => [entry.long, entry.short])) * rate || 250_000 * rate) / rate;
  const step = (right - left) / data.length;
  const bar = Math.min(step * .66, 45);
  chartView = { left, right, data, step, width };

  ctx.font = (width < 430 ? "10" : "11") + 'px "IBM Plex Mono", Consolas, monospace';
  ctx.fillStyle = "#a4aeb5";
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  [1, .5, 0, -.5, -1].forEach((fraction) => {
    const y = center - half * fraction;
    ctx.strokeStyle = fraction ? "#29323a" : "#4d5a61";
    ctx.setLineDash(fraction ? [2, 4] : []);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    if (width >= 520 || Math.abs(fraction) !== .5) {
      const label = fraction
        ? (currencyRate() ? (fraction < 0 ? "−" : "") + compact(maximum * Math.abs(fraction)) : "")
        : money(0);
      ctx.fillText(label, left - 8, y);
    }
  });
  ctx.setLineDash([]);
  const timeLabels = width < 520 ? [0, 5, 10, 14] : [0, 3, 6, 9, 12, 14];
  data.forEach((entry, index) => {
    const x = left + step * (index + .5);
    if (index === hoveredBar) {
      ctx.fillStyle = "#ffffff0c";
      ctx.fillRect(x - step / 2, top, step, bottom - top);
    }
    if (entry.short) {
      const size = Math.max(2, half * entry.short / maximum);
      ctx.fillStyle = "#b8ff2c";
      ctx.fillRect(x - bar / 2, center - size, bar, size);
    }
    if (entry.long) {
      const size = Math.max(2, half * entry.long / maximum);
      ctx.fillStyle = "#fd938b";
      ctx.fillRect(x - bar / 2, center, bar, size);
    }
    if (timeLabels.includes(index)) {
      ctx.fillStyle = "#a4aeb5";
      ctx.textAlign = index === 0 ? "left" : index === 14 ? "right" : "center";
      const labelX = index === 0 ? left : index === 14 ? right : x;
      ctx.fillText(formats.hourMinute.format(entry.stamp), labelX, height - 13);
    }
  });
  const chartLong = data.reduce((sum, entry) => sum + entry.long, 0);
  const chartShort = data.reduce((sum, entry) => sum + entry.short, 0);
  canvas.setAttribute("aria-label", t("chart", { range, long: money(chartLong), short: money(chartShort) }));
}
function hoverChart(event) {
  if (!chartView) return;
  const x = event.clientX - canvas.getBoundingClientRect().left;
  const { left, right, step, data, width } = chartView;
  if (x < left || x >= right) {
    leaveChart();
    return;
  }
  hoveredBar = Math.floor((x - left) / step);
  const entry = data[hoveredBar];
  chartTooltip.textContent = formats.hourMinute.format(entry.stamp) + "\nLong  " +
    money(entry.long) + "\nShort " + money(entry.short);
  chartTooltip.hidden = false;
  const tooltipWidth = chartTooltip.offsetWidth;
  chartTooltip.style.left = Math.max(0, Math.min(width - tooltipWidth, x + 12)) + "px";
  drawChart();
}
function leaveChart() {
  hoveredBar = -1;
  chartTooltip.hidden = true;
  drawChart();
}

const demoRows = [
  [1, "Binance", "BTCUSDT", "long", 238_400],
  [2, "Bybit", "ETHUSDT", "short", 138_600],
  [3, "OKX", "SOL-USDT-SWAP", "long", 82_500],
  [4, "Binance", "ETHUSDT", "long", 315_200],
  [5, "Bybit", "XRPUSDT", "short", 57_240],
  [6, "Binance", "SOLUSDT", "short", 263_900],
  [8, "OKX", "BTC-USDT-SWAP", "short", 186_400],
  [10, "Bybit", "BTCUSDT", "long", 541_200],
  [11, "Binance", "DOGEUSDT", "long", 111_300],
  [12, "Bybit", "SOLUSDT", "short", 119_500],
  [14, "OKX", "ETH-USDT-SWAP", "short", 418_800],
  [16, "Binance", "BTCUSDT", "long", 1_084_500],
  [17, "Bybit", "BNBUSDT", "short", 299_100],
  [19, "Binance", "XRPUSDT", "short", 171_400],
  [21, "OKX", "BTC-USDT-SWAP", "long", 365_200],
  [22, "Bybit", "LINKUSDT", "long", 104_900],
  [24, "Binance", "ETHUSDT", "short", 289_100],
  [25, "OKX", "SOL-USDT-SWAP", "long", 127_300],
  [27, "Bybit", "AVAXUSDT", "short", 95_700],
  [29, "Binance", "BTCUSDT", "long", 209_100],
  [34, "Bybit", "ETHUSDT", "long", 97_800],
  [42, "OKX", "BTC-USDT-SWAP", "short", 214_300],
  [51, "Binance", "SOLUSDT", "long", 153_400],
];
function startDemo(seed = false) {
  if (seed) {
    const now = Date.now();
    for (const [minutes, exchange, symbol, side, usd] of demoRows) {
      addAlert(exchange, symbol, side, usd, now - minutes * MINUTE, false);
    }
    demoStep = 0;
  }
  clearInterval(demoTimer);
  demoTimer = setInterval(() => {
    const [, exchange, symbol, side, amount] = demoRows[demoStep++ % demoRows.length];
    addAlert(exchange, symbol, side, amount, Date.now());
  }, 22_000);
}
function clearSession() {
  rows.length = 0;
  volumes.clear();
  totals = blankTotals();
  queueRender();
}

function renderConnectionState() {
  let active = 0;
  let connecting = false;
  for (const exchange of EXCHANGES) {
    const state = paused ? "paused" : mode === "demo" ? "demo" : sources.get(exchange)?.state ?? "connecting";
    if (state === "live") active++;
    if (state === "connecting" || state === "waiting") connecting = true;
    const node = $("state-" + exchange.toLowerCase());
    node.dataset.state = state;
    node.textContent = t(stateLabels[state]);
  }
  const state = paused ? "paused" : mode === "demo" ? "demo" : active ? "live" : connecting ? "connecting" : "offline";
  const labels = {
    paused: t("sessionPaused"),
    demo: t("sessionDemo"),
    live: t("active", { count: active }),
    connecting: t("sessionConnecting"),
    offline: t("sessionOffline"),
  };
  $("session-state").dataset.state = state;
  if ($("session-label").textContent !== labels[state]) $("session-label").textContent = labels[state];
}

let instruments = new Map();
let instrumentsAt = 0;
async function loadOkxInstruments(signal) {
  if (instruments.size && Date.now() - instrumentsAt < 60 * MINUTE) return;
  const results = await Promise.all(["SWAP", "FUTURES"].map(async (type) => {
    const url = "https://openapi.okx.com/api/v5/public/instruments?instType=" + type;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error("Metadata OKX tidak tersedia");
    const result = await response.json();
    if (result.code !== "0" || !Array.isArray(result.data)) throw new Error("Metadata OKX tidak valid");
    return result.data;
  }));
  const entries = results.flat().filter((item) => {
    if (Number(item.ctVal) <= 0) return false;
    if (item.ctType === "linear") return /^(USDT|USDC|USD)$/.test(item.settleCcy);
    return item.ctType === "inverse" && item.ctValCcy === "USD";
  });
  if (!entries.length) throw new Error("Kontrak OKX tidak tersedia");
  if (signal.aborted) return;
  instruments = new Map(entries.map((item) => [item.instId, item]));
  instrumentsAt = Date.now();
}
function liquidatedPosition(orderSide) {
  return orderSide === "SELL" || orderSide === "sell" ? "long" :
    orderSide === "BUY" || orderSide === "buy" ? "short" : "";
}
const feedConfig = {
  Binance: {
    url: "wss://fstream.binance.com/market/stream?streams=!forceOrder@arr",
    receive(data, online) {
      const event = data.data;
      const order = event?.o;
      if (event?.e !== "forceOrder" || !order) return;
      online();
      const average = Number(order.ap) || Number(order.p);
      addAlert("Binance", order.s, liquidatedPosition(order.S), average * Number(order.z ?? order.q), order.T ?? event.E);
    },
  },
  Bybit: {
    url: "wss://stream.bybit.com/v5/public/linear",
    subscribe: { op: "subscribe", req_id: "radar-feed", args: bybitSymbols.map((symbol) => "allLiquidation." + symbol) },
    ping: '{"op":"ping"}',
    receive(data, online, reconnect) {
      if (data.op === "subscribe") {
        if (data.success === true) online();
        else if (data.success === false) reconnect();
        return;
      }
      if (!data.topic?.startsWith("allLiquidation.") || !Array.isArray(data.data)) return;
      online();
      for (const item of data.data) {
        const side = item.S === "Buy" ? "long" : item.S === "Sell" ? "short" : "";
        addAlert("Bybit", item.s, side, Number(item.p) * Number(item.v), item.T ?? data.ts);
      }
    },
  },
  OKX: {
    url: "wss://ws.okx.com/ws/v5/public",
    prepare: loadOkxInstruments,
    subscribe: {
      op: "subscribe",
      args: ["SWAP", "FUTURES"].map((instType) => ({ channel: "liquidation-orders", instType })),
    },
    ping: "ping",
    receive(data, online, reconnect, source) {
      if (data.event === "error" || data.event === "notice") {
        reconnect();
        return;
      }
      if (data.event === "subscribe" && data.arg?.channel === "liquidation-orders") {
        source.acknowledged.add(data.arg.instType);
        if (source.acknowledged.size === 2) online();
        return;
      }
      if (data.arg?.channel !== "liquidation-orders" || !Array.isArray(data.data)) return;
      for (const order of data.data) {
        const instrument = instruments.get(order.instId);
        if (!instrument || !Array.isArray(order.details)) continue;
        for (const item of order.details) {
          const faceValue = Number(item.sz) * Number(instrument.ctVal);
          const usd = instrument.ctType === "linear" ? faceValue * Number(item.bkPx) : faceValue;
          const side = ["long", "short"].includes(item.posSide) ? item.posSide : liquidatedPosition(item.side);
          addAlert("OKX", order.instId, side, usd, item.ts);
        }
      }
    },
  },
};
function stopSource(source) {
  clearTimeout(source.retry);
  clearTimeout(source.subscribeTimeout);
  clearInterval(source.heartbeat);
  source.abort?.abort();
  const socket = source.socket;
  source.socket = null;
  if (socket && socket.readyState < WebSocket.CLOSING) socket.close();
}
function stopFeeds() {
  for (const source of sources.values()) stopSource(source);
  sources.clear();
}
function startFeeds() {
  for (const exchange of EXCHANGES) {
    const source = { exchange, state: "connecting", tries: 0, acknowledged: new Set() };
    sources.set(exchange, source);
    void openSource(source);
  }
  renderConnectionState();
}
async function openSource(source) {
  const { exchange } = source;
  const config = feedConfig[exchange];
  const isCurrent = () => sources.get(exchange) === source && !paused && mode === "live";
  if (!isCurrent()) return;
  source.state = "connecting";
  source.acknowledged.clear();
  renderConnectionState();
  let socket;
  const isOpen = () => isCurrent() && source.socket === socket;
  const reconnect = () => {
    if (!isCurrent() || source.state === "offline") return;
    stopSource(source);
    source.state = "offline";
    renderConnectionState();
    const delay = Math.min(45_000, 1600 * 2 ** Math.min(6, source.tries++));
    source.retry = setTimeout(() => void openSource(source), delay + Math.random() * 600);
  };
  const online = () => {
    clearTimeout(source.subscribeTimeout);
    source.tries = 0;
    if (source.state === "live") return;
    source.state = "live";
    renderConnectionState();
  };
  try {
    if (config.prepare) {
      source.abort = new AbortController();
      await config.prepare(AbortSignal.any([source.abort.signal, AbortSignal.timeout(8_000)]));
    }
    if (!isCurrent()) return;
    socket = new WebSocket(config.url);
    source.socket = socket;
  } catch {
    reconnect();
    return;
  }
  source.subscribeTimeout = setTimeout(reconnect, 12_000);
  socket.addEventListener("open", () => {
    if (!isOpen()) return;
    source.state = "waiting";
    renderConnectionState();
    if (!config.subscribe) clearTimeout(source.subscribeTimeout);
    else socket.send(JSON.stringify(config.subscribe));
    if (config.ping) {
      let lastMessage = Date.now();
      socket.addEventListener("message", () => { lastMessage = Date.now(); });
      source.heartbeat = setInterval(() => {
        if (!isOpen() || socket.readyState !== WebSocket.OPEN) return;
        if (Date.now() - lastMessage > 43_000) {
          reconnect();
          return;
        }
        socket.send(config.ping);
      }, 20_000);
    }
  });
  socket.addEventListener("message", (event) => {
    if (!isOpen() || event.data === "pong") return;
    try {
      config.receive(JSON.parse(event.data), online, reconnect, source);
    } catch (error) {
      console.debug(exchange + " mengirim event yang tidak valid", error);
    }
  });
  socket.addEventListener("close", () => { if (isOpen()) reconnect(); });
  socket.addEventListener("error", () => { if (isOpen()) reconnect(); });
}

function setMode(next, updateUrl = false) {
  if (mode === next) return;
  stopFeeds();
  clearInterval(demoTimer);
  mode = next;
  paused = false;
  clearSession();
  updatePause();
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });
  if (updateUrl) {
    const url = new URL(location.href);
    if (mode === "demo") url.searchParams.set("mode", "demo");
    else url.searchParams.delete("mode");
    history.replaceState(null, "", url);
    updateLocaleLinks();
  }
  if (mode === "demo") startDemo(true);
  else {
    startFeeds();
    void refreshRate();
  }
  renderConnectionState();
}
function updatePause() {
  $("pause").setAttribute("aria-pressed", String(paused));
  $("pause-label").textContent = t(paused ? "resume" : "pause");
}
$("pause").addEventListener("click", () => {
  paused = !paused;
  updatePause();
  if (paused) {
    stopFeeds();
    clearInterval(demoTimer);
  } else if (mode === "demo") startDemo();
  else startFeeds();
  renderConnectionState();
});
$("sound").addEventListener("click", async () => {
  if (!sound) {
    try {
      audio ||= new AudioContext();
      await audio.resume();
    } catch {
      $("sound-label").textContent = t("soundUnavailable");
      return;
    }
  }
  sound = !sound;
  $("sound").setAttribute("aria-pressed", String(sound));
  $("sound-label").textContent = t(sound ? "soundOn" : "soundOff");
});
$("clear").addEventListener("click", clearSession);
$("search").addEventListener("input", renderFeed);
document.querySelectorAll("[data-filter]").forEach((button, _, buttons) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    renderFeed();
  });
});
document.querySelectorAll("[data-range]").forEach((button, _, buttons) => {
  button.addEventListener("click", () => {
    range = Number(button.dataset.range);
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    leaveChart();
  });
});
document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode, true));
});
function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  setFormats();
  document.querySelectorAll("[data-copy]").forEach((node) => { node.textContent = t(node.dataset.copy); });
  document.querySelectorAll("[data-label]").forEach((node) => { node.setAttribute("aria-label", t(node.dataset.label)); });
  document.querySelectorAll("[data-placeholder]").forEach((node) => { node.placeholder = t(node.dataset.placeholder); });
  document.querySelectorAll("[data-lang]").forEach((link) => {
    if (link.dataset.lang === next) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const seo = metadata[next];
  document.title = seo.title;
  document.querySelector('meta[name="description"]').content = seo.description;
  document.querySelector('link[rel="canonical"]').href = SITE_URL + seo.path;
  for (const [property, content] of Object.entries({
    title: seo.title, description: seo.description, url: SITE_URL + seo.path, locale: seo.og,
  })) {
    document.querySelector('meta[property="og:' + property + '"]').content = content;
  }
  const structuredData = document.querySelector('script[type="application/ld+json"]');
  const application = JSON.parse(structuredData.textContent);
  Object.assign(application, { url: SITE_URL + seo.path, description: seo.description, inLanguage: next });
  structuredData.textContent = JSON.stringify(application);
  $("sound-label").textContent = t(sound ? "soundOn" : "soundOff");
  updatePause();
  if (mode) renderConnectionState();
  leaveChart();
  queueRender();
  void refreshRate();
}
function updateLocaleLinks() {
  const current = new URL(location.href);
  document.querySelectorAll("[data-lang]").forEach((link) => {
    const target = new URL(localeUrls[link.dataset.lang]);
    target.search = current.search;
    target.hash = current.hash;
    link.href = target;
  });
}
document.querySelectorAll("[data-lang]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (link.dataset.lang === language) return;
    const current = new URL(location.href);
    const target = new URL(localeUrls[link.dataset.lang]);
    target.search = current.search;
    target.hash = current.hash;
    try { history.pushState(null, "", target); } catch { /* File previews can still switch in place. */ }
    setLanguage(link.dataset.lang);
    updateLocaleLinks();
  });
});
window.addEventListener("popstate", () => {
  const isEnglish = /\/en\/(?:index\.html)?$/.test(location.pathname);
  setLanguage(isEnglish ? "en" : "id");
  updateLocaleLinks();
});
canvas.addEventListener("pointermove", hoverChart);
canvas.addEventListener("pointerleave", leaveChart);
new ResizeObserver(drawChart).observe(canvas);
setFormats();
setInterval(drawChart, 15_000);
setInterval(refreshRate, 5 * MINUTE);
document.fonts?.ready.then(drawChart);
window.addEventListener("hashchange", updateLocaleLinks);
updateLocaleLinks();
setMode(new URLSearchParams(location.search).get("mode") === "demo" ? "demo" : "live");
