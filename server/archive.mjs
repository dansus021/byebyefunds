import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import market from "../market.js";

const DAY = 86_400_000;
const PAGE_SIZE = 60;

export function openArchive(filename, now = Date.now) {
  if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(
    "PRAGMA journal_mode=WAL;" +
    "CREATE TABLE IF NOT EXISTS liquidation_events (" +
    "id INTEGER PRIMARY KEY, uid TEXT UNIQUE NOT NULL, exchange TEXT NOT NULL, " +
    "symbol TEXT NOT NULL, side TEXT NOT NULL, notional REAL NOT NULL, stamp INTEGER NOT NULL);" +
    "CREATE INDEX IF NOT EXISTS liquidation_time ON liquidation_events(stamp);"
  );
  const insert = db.prepare(
    "INSERT INTO liquidation_events (uid, exchange, symbol, side, notional, stamp) " +
    "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO NOTHING RETURNING id"
  );
  const list = db.prepare(
    "SELECT id, uid, exchange, symbol, side, notional, stamp FROM liquidation_events " +
    "WHERE stamp >= ? AND id < ? ORDER BY id DESC LIMIT ?"
  );
  const remove = db.prepare("DELETE FROM liquidation_events WHERE stamp < ?");
  const cutoff = () => now() - market.RETENTION_DAYS * DAY;

  return {
    store(event) {
      if (event.stamp < cutoff()) return null;
      const { uid, exchange, symbol, side, notional, stamp } = event;
      const row = insert.get(uid, exchange, symbol, side, notional, stamp);
      return row ? { ...event, id: row.id } : null;
    },
    page(before = Number.MAX_SAFE_INTEGER) {
      const items = list.all(cutoff(), before, PAGE_SIZE + 1);
      const data = items.slice(0, PAGE_SIZE);
      return { data, before: items.length > PAGE_SIZE ? data.at(-1).id : null };
    },
    prune: () => remove.run(cutoff()).changes,
    close: () => db.close(),
  };
}
