// Runs axe (WCAG 2.2 A + AA) against every built page in dist/. Exits 1 on any violation.
import { readdirSync } from "node:fs";
import { preview } from "astro";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

const pages = readdirSync("dist", { recursive: true })
  .filter((f) => f.endsWith(".html"))
  .map((f) => "/" + f.replace(/(^|\/)index\.html$/, "$1"));

const server = await preview({ logLevel: "error" });
const base = `http://localhost:${server.port}`;
const browser = await chromium.launch();
const context = await browser.newContext();
let failures = 0;

try {
  for (const path of pages) {
    const page = await context.newPage();
    await page.goto(base + path);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    await page.close();
    for (const v of violations) {
      failures++;
      console.error(`\n✗ ${path} [${v.impact}] ${v.id}: ${v.help}\n  ${v.helpUrl}`);
      for (const n of v.nodes) console.error(`    ${n.target.join(" ")}\n      ${n.failureSummary.replaceAll("\n", "\n      ")}`);
    }
  }
} finally {
  await browser.close();
  await server.stop();
}

console.log(failures ? `\n${failures} accessibility violation(s) in ${pages.length} page(s).` : `✓ ${pages.length} page(s), no WCAG 2.2 A/AA violations.`);
process.exit(failures ? 1 : 0);
