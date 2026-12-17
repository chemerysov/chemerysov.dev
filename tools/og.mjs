// Renders the picture links to the site show, public/og-image.png: the top of
// the built home page at 1200 × 630. Run after `pnpm build`, and build again
// so the picture is in dist/; run it again when the top of the page changes.
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const site = await serve();
// Software WebGL, so the surface on the field (scripts/heat.ts) is drawn.
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
// Reduced motion, so the surface stands still at the start of its cycle.
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
await page.goto(site.url, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1500);
await page.screenshot({ path: "public/og-image.png" });
await browser.close();
site.close();
console.log("public/og-image.png");
