// Measures FCP, LCP, CLS and INP for every built page in dist/ under mobile throttling (Lighthouse "slow 4G", 4x CPU).
// No baseline yet (or --update): checks against Google's "good" thresholds and writes perf-baseline.json.
// Otherwise: exits 1 if any metric is worse than its baseline + tolerance.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { preview } from "astro";
import { chromium } from "playwright";

const BASELINE = "perf-baseline.json";
const RUNS = 3;
const INTERACT = "summary"; // elements clicked to produce INP
const GOOD = { fcp: 1800, lcp: 2500, cls: 0.1, inp: 200 }; // web.dev "good" thresholds
// Allowed regression vs baseline: whichever is larger, relative or absolute, to absorb jitter.
const TOLERANCE = {
  fcp: [0.2, 150],
  lcp: [0.2, 150],
  cls: [0.2, 0.02],
  inp: [0.2, 40],
};
const unit = (k, v) =>
  v == null ? "n/a" : k === "cls" ? v.toFixed(3) : `${Math.round(v)}ms`;

const pages = readdirSync("dist", { recursive: true })
  .filter((f) => f.endsWith(".html"))
  .map((f) => "/" + f.replace(/(^|\/)index\.html$/, "$1"));

// Runs in the page before any of its scripts.
function observe() {
  const m = (window.__vitals = { fcp: null, lcp: null, cls: 0, inp: null });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      if (e.name === "first-contentful-paint") m.fcp = e.startTime;
  }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) m.lcp = e.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  // CLS = largest session window (shifts <1s apart, window <=5s).
  let win = 0,
    first = 0,
    last = 0;
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.hadRecentInput) continue;
      if (win && e.startTime - last < 1000 && e.startTime - first < 5000)
        win += e.value;
      else ((win = e.value), (first = e.startTime));
      last = e.startTime;
      m.cls = Math.max(m.cls, win);
    }
  }).observe({ type: "layout-shift", buffered: true });
  // shortcut: INP = slowest interaction, exact below 50 interactions (we do a handful).
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      if (e.interactionId) m.inp = Math.max(m.inp ?? 0, e.duration);
  }).observe({ type: "event", durationThreshold: 16, buffered: true });
}

async function measure(browser, url) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 823 },
  }); // fresh = cold cache
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 562.5,
    downloadThroughput: (1474.56 * 1024) / 8,
    uploadThroughput: (675 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(observe);
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1000); // let LCP/CLS settle before input stops LCP
  for (const el of await page.locator(INTERACT).all()) await el.click();
  await page.waitForTimeout(500); // event entries are reported after the next paint
  const vitals = await page.evaluate(() => window.__vitals);
  await context.close();
  return vitals;
}

const median = (xs) => {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};

const update = process.argv.includes("--update") || !existsSync(BASELINE);
const baseline = update ? null : JSON.parse(readFileSync(BASELINE, "utf8"));
const server = await preview({ logLevel: "error" });
const browser = await chromium.launch();
const results = {};
let failures = 0;

try {
  for (const path of pages) {
    const runs = [];
    for (let i = 0; i < RUNS; i++)
      runs.push(
        await measure(browser, `http://localhost:${server.port}${path}`),
      );
    const r = (results[path] = Object.fromEntries(
      Object.keys(GOOD).map((k) => [k, median(runs.map((x) => x[k]))]),
    ));
    console.log(`\n${path}`);
    for (const k of Object.keys(GOOD)) {
      const base = baseline?.[path]?.[k];
      const [rel, abs] = TOLERANCE[k];
      const limit = update
        ? GOOD[k]
        : base == null
          ? null
          : Math.max(base * (1 + rel), base + abs);
      const bad = r[k] != null && limit != null && r[k] > limit;
      failures += bad;
      const ref = update
        ? `good ≤ ${unit(k, limit)}`
        : limit == null
          ? "no baseline"
          : `baseline ${unit(k, base)}, limit ${unit(k, limit)}`;
      console.log(
        `  ${bad ? "✗" : "✓"} ${k.toUpperCase().padEnd(3)} ${unit(k, r[k]).padStart(7)}  (${ref})`,
      );
    }
  }
} finally {
  await browser.close();
  await server.stop();
}

if (update) {
  writeFileSync(BASELINE, JSON.stringify(results, null, 2) + "\n");
  console.log(`\nWrote ${BASELINE}.`);
}
console.log(
  failures
    ? `\n${failures} performance regression(s).`
    : `\n✓ ${pages.length} page(s) within performance budget.`,
);
process.exit(failures ? 1 : 0);
