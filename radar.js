"use strict";

const { EXCHANGES, TIERS, MIN_ALERT, RETENTION_DAYS, classify, createCollector } = globalThis.ByeByeMarket;
const MINUTE = 60_000;
const MAX_ROWS = 600;
const SHOW_ROWS = 60;
const coinIcons = new Set(["BTC", "ETH", "SOL", "XRP", "DOGE", "BNB", "ADA", "AVAX", "LINK", "LTC", "TON", "TRX"]);
const copy = {
  skip: ["Ke radar","Skip to radar"],
  brand: ["byebyefunds, ke radar","byebyefunds, go to radar"],
  nav: ["Navigasi utama","Main navigation"],
  radar: ["Radar","Radar"],
  feed: ["Feed likuidasi","Liquidation feed"],
  language: ["Bahasa","Language"],
  theme: ["Tema tampilan","Color theme"],
  darkTheme: ["Gelap","Dark"],
  lightTheme: ["Terang","Light"],
  title: ["Radar Likuidasi","Liquidation Radar"],
  description: ["Pantau likuidasi futures di Binance, Bybit, dan OKX.","Track futures liquidations across Binance, Bybit, and OKX."],
  soundOff: ["Suara mati","Sound off"],
  soundOn: ["Suara aktif","Sound on"],
  soundUnavailable: ["Suara tidak tersedia","Sound unavailable"],
  pause: ["Jeda feed","Pause feed"],
  resume: ["Lanjutkan feed","Resume feed"],
  sessionLimit: ["Ambang alert","Alert threshold"],
  timezone: ["Jam Lokal Perangkat","Device Local Time"],
  summary: ["Ringkasan sesi","Session summary"],
  total: ["Total likuidasi","Total liquidations"],
  sessionVolume: ["Volume terpantau sesi ini","Volume tracked this session"],
  count: ["Jumlah alert","Alert count"],
  above: ["Di atas ambang alert","Above the alert threshold"],
  largest: ["Alert terbesar","Largest alert"],
  highestTier: ["Tier tertinggi","Highest tier"],
  duringSession: ["Dalam sesi ini","During this session"],
  bySize: ["Berdasarkan nilai nosional","By notional value"],
  tierFilter: ["Filter tier","Filter by tier"],
  allTiers: ["Semua tier","All tiers"],
  tierGuide: ["Tier likuidasi","Liquidation tiers"],
  older: ["Muat event lama","Load older events"],
  archiveAvailable: ["Riwayat {days} hari","{days}-day history"],
  archiveUnavailable: ["Riwayat tersedia saat collector terhubung","History available when the collector is connected"],
  archiveError: ["Riwayat gagal dimuat. Coba lagi.","History could not load. Try again."],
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
  sessionPaused: ["Feed dijeda","Feed paused"],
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
  category: ["Tier","Tier"],
  time: ["Waktu","Time"],
  noMatches: ["Tidak ada alert yang cocok","No matching alerts"],
  searchHelp: ["Ubah filter atau kata kunci pencarian.","Change the filter or search term."],
  empty: ["Menunggu alert pertama","Waiting for the first alert"],
  emptyHelp: ["Event senilai {amount} ke atas akan muncul di sini.","Events worth {amount} or more will appear here."],
  emptyNoRate: ["Alert yang melewati ambang akan muncul di sini.","Alerts above the threshold will appear here."],
  chart: ["Grafik {range} menit. Long {long}. Short {short}.","{range}-minute chart. Long {long}. Short {short}."],
  chartInit: ["Grafik volume likuidasi long dan short","Long and short liquidation volume chart"],
  footer: ["Ringkasan dihitung dari event yang diterima dalam sesi ini.","Totals reflect events received in this session."],
  noScript: ["Aktifkan JavaScript untuk memuat radar likuidasi.","Enable JavaScript to load the liquidation radar."],
  fxPending: ["Memuat kurs IDR","Loading the IDR rate"],
  fxError: ["Kurs IDR tidak tersedia","IDR rate unavailable"],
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
const scriptRoot = new URL(".", document.currentScript.src);
const localFile = location.protocol === "file:";
const localeUrls = {
  id: new URL(localFile ? "index.html" : "./", scriptRoot),
  en: new URL(localFile ? "en/index.html" : "en/", scriptRoot),
};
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
    deviceTime: new Intl.DateTimeFormat(locale, {
      year: "numeric", month: "short", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }),
    hourMinute: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }),
  };
  updateDeviceClock();
}

function updateDeviceClock() {
  const now = new Date();
  const clock = $("device-clock");
  clock.dateTime = now.toISOString();
  clock.textContent = formats.deviceTime.format(now);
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
  if (language !== "id" || fxLoading ||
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
  return validRate(knownRate) ? knownRate.rate : 0;
}

const $ = (id) => document.getElementById(id);
const canvas = $("chart");
const ctx = canvas.getContext("2d");
const chartTooltip = $("chart-tooltip");
const connectionStates = new Map();
const rows = [];
const volumes = new Map();
const archiveItems = new Map();
const archiveApi = new URL("api/", scriptRoot);
const received = new Set();
let visibleRows = SHOW_ROWS;
let archiveBefore = null;
let olderRequested = false;
let archiveReady = false;
let archiveLoading = false;
let archiveError = false;
let feedGeneration = 0;
let liveStream;
let totals = blankTotals();
let paused = false;
let filter = "all";
let range = 30;
let sound = false;
let audio;
let renderFrame;
let chartView;
let chartColors;
let hoveredBar = -1;

function blankTotals() {
  return { total: 0, count: 0, largest: 0, long: 0, short: 0 };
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

function addAlert(alert) {
  if (paused || received.has(alert.uid)) return;
  const { stamp, notional, side } = alert;
  received.add(alert.uid);
  totals.total += notional;
  totals.count++;
  totals[side] += notional;
  totals.largest = Math.max(totals.largest, notional);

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

  const position = rows.findIndex((row) => row.stamp <= stamp);
  if (position < 0) rows.push(alert);
  else rows.splice(position, 0, alert);
  if (rows.length > MAX_ROWS) received.delete(rows.pop().uid);

  if (sound) playAlert(classify(notional).min);
  queueRender();
}

function playAlert(threshold) {
  if (audio?.state !== "running") return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.frequency.value = threshold >= 1_000_000 ? 620 : threshold >= 250_000 ? 510 : 420;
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
  $("largest").textContent = totals.largest ? compact(totals.largest) : "—";
  $("largest").title = totals.largest ? money(totals.largest) : "";
  const peakTier = classify(totals.largest);
  $("highest-tier").replaceChildren(...(peakTier ? [tierLabel(peakTier)] : ["—"]));
  $("alert-threshold").textContent = money(MIN_ALERT);
  renderTierGuide();
  const rate = $("fx-rate");
  rate.hidden = language === "en";
  if (!rate.hidden) {
    if (validRate(knownRate)) rate.textContent = t("fxDate", { date: formats.date.format(new Date(knownRate.date)) });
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
function logo(file, className, alt = "") {
  const image = document.createElement("img");
  image.src = new URL("assets/" + file, scriptRoot);
  image.className = className;
  image.alt = alt;
  image.decoding = "async";
  return image;
}
function exchangeLogo(exchange) {
  const node = span("exchange-name", "");
  if (exchange === "Bybit") {
    node.classList.add("bybit-wordmark");
    node.append(logo("bybit-dark.png", "bybit-dark", exchange), logo("bybit-light.png", "bybit-light", exchange));
  } else {
    const icon = exchange === "Binance" ? logo("binance.png", "exchange-icon") : span("exchange-glyph okx-glyph", "");
    icon.setAttribute("aria-hidden", "true");
    node.append(icon, exchange);
  }
  return node;
}
function tickerSymbol(base, quote) {
  const icon = coinIcons.has(base) ? logo("coins/" + base.toLowerCase() + ".png", "token-icon") : span("token-icon", base[0]);
  icon.setAttribute("aria-hidden", "true");
  const symbol = span("market-ident", "");
  const label = span("market-symbol", base);
  if (quote) label.append(span("market-contract", quote));
  symbol.append(icon, label);
  return symbol;
}
function tierLabel(tier, className = "") {
  const label = span(className, "");
  const icon = span("tier-icon", tier.icon);
  icon.setAttribute("aria-hidden", "true");
  label.append(icon, tier.name);
  return label;
}
function renderTierGuide() {
  const guide = TIERS.map((tier) => {
    const item = document.createElement("li");
    item.append(tierLabel(tier), span("", currencyRate() ? "≥ " + money(tier.min) : "—"));
    return item;
  });
  $("tier-guide").replaceChildren(...guide);
}
function renderFeed() {
  const query = $("search").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const tierFilter = $("tier-filter").value;
  const events = [...rows, ...[...archiveItems.values()].filter((item) => !received.has(item.uid))]
    .sort((left, right) => right.stamp - left.stamp);
  const matching = events.filter((row) =>
    (filter === "all" || filter === row.side) &&
    (!tierFilter || classify(row.notional)?.name === tierFilter) &&
    row.symbol.replace(/[^A-Z0-9]/g, "").includes(query)
  );
  const shown = matching.slice(0, visibleRows);
  const fragment = document.createDocumentFragment();
  for (const alert of shown) {
    const row = document.createElement("tr");
    const [base, quote] = splitSymbol(alert.symbol);
    appendCell(row, "", tickerSymbol(base, quote)).title = alert.symbol;
    const date = new Date(alert.stamp);
    const clock = (date.toDateString() === new Date().toDateString() ? "" : formats.date.format(date) + " ") + formats.time.format(date);
    const exchange = appendCell(row, "", exchangeLogo(alert.exchange));
    exchange.append(span("mobile-time", clock));
    const side = span("", alert.side === "long" ? "Long" : "Short");
    const direction = span("trend trend-" + alert.side, alert.side === "long" ? "↗" : "↘");
    direction.setAttribute("aria-hidden", "true");
    side.prepend(direction, " ");
    const tier = classify(alert.notional);
    const position = appendCell(row, "side side-" + alert.side, side);
    position.append(tierLabel(tier, "mobile-tier"));
    const fullAmount = money(alert.notional);
    const amount = appendCell(row, "amount-col", span("amount-full", fullAmount));
    const abbreviated = span("amount-compact", compact(alert.notional));
    abbreviated.setAttribute("aria-label", fullAmount);
    amount.title = fullAmount;
    amount.append(abbreviated);
    appendCell(row, "", tierLabel(tier, "category"));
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
    empty.firstElementChild.textContent = t(events.length ? "noMatches" : "empty");
    const hint = events.length ? "searchHelp" : currencyRate() ? "emptyHelp" : "emptyNoRate";
    empty.lastElementChild.textContent = t(hint, { amount: money(MIN_ALERT) });
  }
  $("archive-status").textContent = t(archiveError ? "archiveError" : archiveReady ? "archiveAvailable" : "archiveUnavailable", { days: RETENTION_DAYS });
  $("older").hidden = !archiveBefore;
  $("older").disabled = archiveLoading;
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
  ctx.fillStyle = chartColors.label;
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  [1, .5, 0, -.5, -1].forEach((fraction) => {
    const y = center - half * fraction;
    ctx.strokeStyle = fraction ? chartColors.grid : chartColors.baseline;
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
      ctx.fillStyle = chartColors.hover;
      ctx.fillRect(x - step / 2, top, step, bottom - top);
    }
    if (entry.short) {
      const size = Math.max(2, half * entry.short / maximum);
      ctx.fillStyle = chartColors.short;
      ctx.fillRect(x - bar / 2, center - size, bar, size);
    }
    if (entry.long) {
      const size = Math.max(2, half * entry.long / maximum);
      ctx.fillStyle = chartColors.long;
      ctx.fillRect(x - bar / 2, center, bar, size);
    }
    if (timeLabels.includes(index)) {
      ctx.fillStyle = chartColors.label;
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

function clearSession() {
  rows.length = 0;
  received.clear();
  volumes.clear();
  totals = blankTotals();
  queueRender();
}

function renderConnectionState() {
  let active = 0;
  let connecting = false;
  for (const exchange of EXCHANGES) {
    const state = paused ? "paused" : connectionStates.get(exchange) ?? "connecting";
    if (state === "live") active++;
    if (state === "connecting" || state === "waiting") connecting = true;
    const node = $("state-" + exchange.toLowerCase());
    node.dataset.state = state;
    node.textContent = t(state);
  }
  const state = paused ? "paused" : active ? "live" : connecting ? "connecting" : "offline";
  const labels = {
    paused: t("sessionPaused"),
    live: t("active", { count: active }),
    connecting: t("sessionConnecting"),
    offline: t("sessionOffline"),
  };
  $("session-state").dataset.state = state;
  if ($("session-label").textContent !== labels[state]) $("session-label").textContent = labels[state];
}

const directCollector = createCollector({
  onAlert: addAlert,
  onState(exchange, state) {
    connectionStates.set(exchange, state);
    renderConnectionState();
  },
  onError(exchange, error) {
    console.debug(exchange + ":", error.message);
  },
});

function updateExchangeStates(exchanges) {
  for (const name of EXCHANGES) {
    const state = exchanges?.[name];
    if (["connecting", "waiting", "live", "offline"].includes(state)) connectionStates.set(name, state);
  }
  renderConnectionState();
}
function appendArchive(items) {
  for (const item of items ?? []) archiveItems.set(item.uid, item);
}
function stopFeeds() {
  feedGeneration++;
  liveStream?.close();
  liveStream = undefined;
  directCollector.stop();
  connectionStates.clear();
}
async function startFeeds() {
  const generation = ++feedGeneration;
  const isCurrent = () => generation === feedGeneration && !paused;
  renderConnectionState();
  if (localFile) {
    directCollector.start();
    return;
  }
  try {
    const response = await fetch(new URL("health", archiveApi), {
      cache: "no-store", signal: AbortSignal.timeout(2200),
    });
    if (!response.ok) throw new Error("No collector");
    const health = await response.json();
    if (health.service !== "byebyefunds" || health.archiveDays !== RETENTION_DAYS) throw new Error("No compatible collector");
    if (!isCurrent()) return;
    updateExchangeStates(health.exchanges);
    liveStream = new EventSource(new URL("live", archiveApi));
    liveStream.addEventListener("snapshot", (message) => {
      if (!isCurrent()) return;
      const data = JSON.parse(message.data);
      appendArchive(data.data);
      if (!olderRequested) archiveBefore = data.before;
      archiveReady = true;
      archiveError = false;
      updateExchangeStates(data.exchanges);
      queueRender();
    });
    liveStream.addEventListener("status", (message) => {
      if (isCurrent()) updateExchangeStates(JSON.parse(message.data));
    });
    liveStream.addEventListener("liquidation", (message) => {
      if (isCurrent()) addAlert(JSON.parse(message.data));
    });
    liveStream.addEventListener("error", () => {
      if (!isCurrent()) return;
      updateExchangeStates(Object.fromEntries(EXCHANGES.map((name) => [name, "offline"])));
    });
  } catch {
    if (!isCurrent()) return;
    directCollector.start();
  }
}

async function loadOlder() {
  if (archiveLoading || !archiveBefore) return;
  archiveLoading = true;
  renderFeed();
  try {
    const url = new URL("liquidations", archiveApi);
    url.searchParams.set("before", archiveBefore);
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("History HTTP " + response.status);
    const page = await response.json();
    appendArchive(page.data);
    archiveBefore = page.before;
    olderRequested = true;
    visibleRows += SHOW_ROWS;
    archiveError = false;
  } catch {
    archiveError = true;
  } finally {
    archiveLoading = false;
    renderFeed();
  }
}

const themeButtons = document.querySelectorAll("[data-theme-choice]");
function setTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  for (const button of themeButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
  }
  const style = getComputedStyle(root);
  document.querySelector('meta[name="theme-color"]').content = style.getPropertyValue("--bg").trim();
  chartColors = {
    label: style.getPropertyValue("--muted").trim(),
    grid: style.getPropertyValue("--chart-grid").trim(),
    baseline: style.getPropertyValue("--chart-baseline").trim(),
    hover: style.getPropertyValue("--chart-hover").trim(),
    long: style.getPropertyValue("--chart-long").trim(),
    short: style.getPropertyValue("--chart-short").trim(),
  };
  drawChart();
}
function updatePause() {
  $("pause").setAttribute("aria-pressed", String(paused));
  $("pause-label").textContent = t(paused ? "resume" : "pause");
}
$("pause").addEventListener("click", () => {
  paused = !paused;
  updatePause();
  if (paused) stopFeeds();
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
$("tier-filter").append(...TIERS.map(({ icon, name }) => new Option(icon + " " + name, name)));
$("tier-filter").addEventListener("change", renderFeed);
$("older").addEventListener("click", loadOlder);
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
themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const theme = button.dataset.themeChoice;
    setTheme(theme);
    try { localStorage.setItem("byebyefunds-theme", theme); } catch { /* Storage is optional. */ }
  });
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
  renderConnectionState();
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
setInterval(updateDeviceClock, 1000);
setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
setInterval(drawChart, 15_000);
setInterval(refreshRate, 5 * MINUTE);
document.fonts?.ready.then(drawChart);
window.addEventListener("hashchange", updateLocaleLinks);
const currentUrl = new URL(location.href);
if (currentUrl.searchParams.get("mode") === "demo") {
  currentUrl.searchParams.delete("mode");
  try { history.replaceState(null, "", currentUrl); } catch { /* The old link still opens the live feed. */ }
}
updateLocaleLinks();
startFeeds();
void refreshRate();
queueRender();
