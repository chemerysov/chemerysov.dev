// Renders the picture links to the site show, public/og-image.png: the built
// home page in a window of 1600 × 840, drawn at three quarters of its size,
// 1200 × 630, so the type keeps a size that reads. Run after `pnpm build`, and
// build again so the picture is in dist/; run it again when the page changes.
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const site = await serve();
// Software WebGL, so the chart on the field (scripts/heat.ts) is drawn.
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
// Reduced motion, so the chart stands still in its first shape.
const page = await browser.newPage({ viewport: { width: 1600, height: 840 }, deviceScaleFactor: 0.75, reducedMotion: "reduce" });
await page.goto(site.url, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1500);
await page.screenshot({ path: "public/og-image.png" });
await browser.close();
site.close();
console.log("public/og-image.png");
