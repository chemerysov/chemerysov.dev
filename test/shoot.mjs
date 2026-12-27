// Screenshots the built site in Chromium, WebKit and Firefox at computer,
// tablet and phone sizes, at the opening and every piece of work where the page is one screen and
// in screens down the page where it scrolls, and reports sideways overflow,
// anything of the sentence shown that falls outside the screen, a chart that
// did not start, console errors, policy violations and fonts that failed.
// Shots go to test/shots/.
// node test/shoot.mjs [--engines=chromium,webkit,firefox]
import { chromium, webkit, firefox } from "playwright";
import { mkdir } from "node:fs/promises";
import { serve } from "../tools/serve.mjs";

const engines = (process.argv.find((a) => a.startsWith("--engines="))?.slice(10) ?? "chromium,webkit,firefox").split(",");
const sizes = {
	desktop: { viewport: { width: 1440, height: 900 } },
	laptop: { viewport: { width: 1280, height: 800 } },
	large: { viewport: { width: 1920, height: 1080 } },
	tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
	phone: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
	// What a phone's browser leaves of its screen: an iPhone with Safari's
	// bars, a small Android, the narrowest still in use, and one on its side.
	bars: { viewport: { width: 390, height: 688 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
	small: { viewport: { width: 360, height: 560 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
	narrow: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
	side: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
const kinds = { chromium, webkit, firefox };
const site = await serve();
const problems = [];
await mkdir("test/shots", { recursive: true });

for (const engine of engines) {
	// Chromium draws the charts on the Mac's own graphics, many times faster
	// than in software.
	const browser = await kinds[engine].launch(engine === "chromium" ? { channel: "chromium", args: ["--use-angle=metal"] } : {});
	for (const [size, options] of Object.entries(sizes)) {
		const context = await browser.newContext(engine === "firefox" ? { ...options, isMobile: undefined } : options);
		const page = await context.newPage();
		// WebKit's screenshots miss a WebGL canvas whose drawing buffer is not
		// kept, so here, and only here, the field's chart keeps it.
		if (engine === "webkit")
			await page.addInitScript(() => {
				const get = HTMLCanvasElement.prototype.getContext;
				HTMLCanvasElement.prototype.getContext = function (type, options) {
					return get.call(this, type, type === "webgl2" ? { ...options, preserveDrawingBuffer: true } : options);
				};
			});
		const errors = [];
		// WebKit's screenshots add a style of their own, which the policy
		// refuses; that refusal is ignored once a screenshot has been taken.
		let shotTaken = false;
		page.on("console", (m) => {
			if (m.type() !== "error") return;
			if (engine === "webkit" && shotTaken && m.text().startsWith("Refused to apply a stylesheet")) return;
			// The 404 page answers with its own status, which the console reports.
			if (m.text().includes("status of 404") && m.location().url.endsWith("/no-such-page/")) return;
			errors.push(m.text());
		});
		page.on("pageerror", (e) => errors.push(e.message));
		await page.goto(site.url, { waitUntil: "load" });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(500);
		const width = options.viewport.width;
		const report = await page.evaluate((width) => ({
			overflow: document.documentElement.scrollWidth - width,
			fonts: [...document.fonts].filter((f) => f.status === "error").map((f) => f.family),
		}), width);
		if (report.overflow > 0) problems.push(`${engine} ${size}: ${report.overflow}px sideways`);
		// The halves clip sideways, which hides overflow from the check above:
		// every visible element must also lie within the screen.
		const outside = await page.evaluate((width) => [...document.querySelectorAll("main *")].filter((el) => {
			const r = el.getBoundingClientRect();
			return r.width && getComputedStyle(el).visibility !== "hidden" && !el.closest(".field") && (r.right > width + 0.5 || r.left < -0.5);
		}).length, width);
		if (outside) problems.push(`${engine} ${size}: ${outside} elements past the screen's edge`);
		if (report.fonts.length) problems.push(`${engine} ${size}: fonts failed ${report.fonts}`);
		// A shader that fails to build throws nothing: the field falls back to
		// a still glow.
		if (await page.evaluate(() => document.querySelector(".field.no-heat") !== null)) problems.push(`${engine} ${size}: the chart did not start`);
		const shot = `test/shots/${engine}-${size}`;
		shotTaken = true;
		await page.screenshot({ path: `${shot}.png` });
		// Where the page is one screen, every sentence in turn, each after it
		// has come in: nothing of it past the screen's edges, sideways or, on
		// a phone that fits, down.
		const view = options.viewport.height;
		const still = await page.evaluate(() => document.documentElement.classList.contains("is-fit") || document.documentElement.scrollHeight <= innerHeight + 1);
		const sentences = await page.evaluate(() => document.querySelectorAll(".slide").length);
		for (let n = 1; still && n < sentences; n++) {
			await page.keyboard.press("ArrowDown");
			await page.waitForTimeout(1500);
			const out = await page.evaluate(([width, view]) => [...document.querySelectorAll(".slide.is-current *, .steps *, .tech-links *, .name span")].filter((el) => {
				const r = el.getBoundingClientRect();
				return r.width && (r.right > width + 0.5 || r.left < -0.5 || r.bottom > view + 0.5 || r.top < -0.5);
			}).length, [width, view]);
			if (out) problems.push(`${engine} ${size} sentence ${n}: ${out} elements past the screen's edge`);
			await page.screenshot({ path: `${shot}-step-${String(n).padStart(2, "0")}.png` });
		}
		// Screens down the page, each after the sentences there have come in,
		// checking for sideways overflow at every stop.
		const total = await page.evaluate(() => document.documentElement.scrollHeight);
		const stops = [];
		for (let y = view * 0.8; y < total - view; y += view * 0.8) stops.push(y);
		if (!still) stops.push(total - view);
		for (const [n, y] of still ? [] : stops.entries()) {
			await page.evaluate((y) => scrollTo(0, y), Math.round(y));
			await page.waitForTimeout(1300);
			const over = await page.evaluate((width) => document.documentElement.scrollWidth - width, width);
			if (over > 0) problems.push(`${engine} ${size} at ${Math.round(y)}px: ${over}px sideways`);
			await page.screenshot({ path: `${shot}-scroll-${String(n + 1).padStart(2, "0")}.png` });
		}
		// The 404 page, for any address the site does not have.
		await page.goto(`${site.url}/no-such-page/`, { waitUntil: "load" });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(300);
		const missing = await page.evaluate((width) => document.documentElement.scrollWidth - width, width);
		if (missing > 0) problems.push(`${engine} ${size} 404: ${missing}px sideways`);
		await page.screenshot({ path: `${shot}-404.png` });
		// The legal notice.
		await page.goto(`${site.url}/legal/`, { waitUntil: "load" });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(300);
		const legal = await page.evaluate((width) => document.documentElement.scrollWidth - width, width);
		if (legal > 0) problems.push(`${engine} ${size} legal: ${legal}px sideways`);
		await page.screenshot({ path: `${shot}-legal.png` });
		for (const e of errors) problems.push(`${engine} ${size}: ${e}`);
		await context.close();
	}
	await browser.close();
}
site.close();
console.log(problems.length ? problems.join("\n") : `${engines.join(", ")}: no problems`);
