# ByeBye Funds collector

Run from the repository root with Node.js 24 or newer:

```sh
node server/radar.mjs
```

The server serves the dashboard and the history API on `127.0.0.1:8080` by default. Set `HOST`, `PORT`, and `SQLITE_PATH` as needed. The default database is `data/liquidations.sqlite`. Keep that directory on persistent storage and run one collector under your VPS service manager behind an HTTPS reverse proxy. Disable response buffering for `/api/live`.

The collector opens the documented Binance, Bybit, and OKX WebSockets. It stores qualifying events as they arrive, deduplicates them, and prunes records older than 60 days. History starts when the collector starts receiving data. The browser loads the newest stored rows on connection and can page backward. On a static host, the dashboard connects directly to the exchanges.

Tier thresholds are defined once in `market.js` in USD. IDR conversion changes the displayed values and retains the same tiers.

Exchange images come from the [Binance Style Guide](https://design.binance.vision/882e92a34/p/001e0b-binance-style-guide) and [Bybit's API documentation](https://github.com/bybit-exchange/docs/tree/master/static/img). Token icons come from [Cryptocurrency Icons](https://github.com/spothq/cryptocurrency-icons) and [Trust Wallet Assets](https://github.com/trustwallet/assets).
