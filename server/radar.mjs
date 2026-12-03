import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import market from "../market.js";
import { openArchive } from "./archive.mjs";

const root = new URL("../", import.meta.url);
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  png: "image/png",
  xml: "application/xml; charset=utf-8",
  txt: "text/plain; charset=utf-8",
};
const staticFiles = new Map([
  ["/", "index.html"], ["/index.html", "index.html"], ["/en/", "en/index.html"],
  ["/en/index.html", "en/index.html"], ["/market.js", "market.js"], ["/radar.js", "radar.js"],
  ["/about/", "about/index.html"], ["/about/index.html", "about/index.html"],
  ["/en/about/", "en/about/index.html"], ["/en/about/index.html", "en/about/index.html"],
  ["/site.js", "site.js"],
  ["/radar.css", "radar.css"], ["/favicon.png", "favicon.png"], ["/sitemap.xml", "sitemap.xml"],
  ["/robots.txt", "robots.txt"],
]);

function respondJson(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}
function writeEvent(res, name, data) {
  if (res.writableLength > 128 * 1024) {
    res.destroy();
    return;
  }
  res.write("event: " + name + "\ndata: " + JSON.stringify(data) + "\n\n");
}

export function createRadarServer({ archive, makeCollector = market.createCollector } = {}) {
  const db = archive ?? openArchive(process.env.SQLITE_PATH ?? "data/liquidations.sqlite");
  const states = Object.fromEntries(market.EXCHANGES.map((exchange) => [exchange, "connecting"]));
  const clients = new Set();
  const send = (event, data) => {
    for (const res of clients) writeEvent(res, event, data);
  };
  const collector = makeCollector({
    onAlert(event) {
      try {
        const saved = db.store(event);
        if (saved) send("liquidation", saved);
      } catch (error) {
        console.error("Could not write liquidation to SQLite:", error.message);
      }
    },
    onState(exchange, state) {
      states[exchange] = state;
      send("status", states);
    },
    onError(exchange, error) {
      console.warn(exchange + ":", error.cause?.code ?? error.message);
    },
  });
  db.prune();
  const maintenance = setInterval(() => {
    try { db.prune(); } catch (error) { console.error("SQLite retention:", error.message); }
  }, 60 * 60_000).unref();
  const heartbeat = setInterval(() => {
    for (const res of clients) {
      if (res.writableLength > 128 * 1024) res.destroy();
      else res.write(": heartbeat\n\n");
    }
  }, 15_000).unref();

  const server = createServer((req, res) => {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    let url;
    try { url = new URL(req.url, "http://localhost"); } catch {
      respondJson(res, 400, { error: "Invalid URL" });
      return;
    }
    if (url.pathname === "/api/health") {
      respondJson(res, 200, { service: "byebyefunds", archiveDays: market.RETENTION_DAYS, exchanges: states });
      return;
    }
    if (url.pathname === "/api/liquidations" || url.pathname === "/api/live") {
      const before = Number(url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER);
      if (!Number.isSafeInteger(before) || before < 1) {
        respondJson(res, 400, { error: "Invalid history cursor" });
        return;
      }
      let snapshot;
      try { snapshot = db.page(before); } catch {
        respondJson(res, 503, { error: "History unavailable" });
        return;
      }
      if (url.pathname === "/api/liquidations") {
        respondJson(res, 200, snapshot);
        return;
      }
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      });
      if (req.method === "HEAD") { res.end(); return; }
      res.on("close", () => clients.delete(res));
      clients.add(res);
      res.write("retry: 3000\n\n");
      writeEvent(res, "snapshot", { ...snapshot, exchanges: states });
      return;
    }
    if (["/en", "/about", "/en/about"].includes(url.pathname)) {
      res.writeHead(308, { Location: url.pathname + "/" + url.search }).end();
      return;
    }
    const asset = /^\/assets\/(?:coins\/)?[a-z0-9-]+\.png$/.test(url.pathname);
    const filename = staticFiles.get(url.pathname) ?? (asset ? url.pathname.slice(1) : null);
    if (!filename) { res.writeHead(404).end(); return; }
    const file = new URL(filename, root);
    const stat = statSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, {
      "Content-Type": types[filename.split(".").at(-1)],
      "Content-Length": stat.size,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") { res.end(); return; }
    const stream = createReadStream(file);
    stream.on("error", () => res.destroy());
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  });
  server.once("listening", () => collector.start());
  server.once("close", () => {
    collector.stop();
    clearInterval(maintenance);
    clearInterval(heartbeat);
    db.close();
  });
  return {
    server,
    stop() {
      for (const res of clients) res.end();
      server.close();
    },
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { server, stop } = createRadarServer();
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 8080);
  server.listen(port, host, () => console.log("ByeBye Funds listening on", host + ":" + port));
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
