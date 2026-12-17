// Screenshots the built site in Chromium, WebKit and Firefox at computer,
// tablet and phone sizes, in screens down the page, and reports sideways
// overflow, console errors, policy violations and fonts that failed. Shots go
// to test/shots/.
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
};
const kinds = { chromium, webkit, firefox };
const site = await serve();
const problems = [];
await mkdir("test/shots", { recursive: true });

for (const engine of engines) {
	const browser = await kinds[engine].launch();
	for (const [size, options] of Object.entries(sizes)) {
		const context = await browser.newContext(engine === "firefox" ? { ...options, isMobile: undefined } : options);
		const page = await context.newPage();
		// WebKit's screenshots miss a WebGL canvas whose drawing buffer is not
		// kept, so here, and only here, the field's surface keeps it.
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
		const shot = `test/shots/${engine}-${size}`;
		shotTaken = true;
		await page.screenshot({ path: `${shot}.png` });
		// Screens down the page, each after the sentences there have come in,
		// checking for sideways overflow at every stop.
		const total = await page.evaluate(() => document.documentElement.scrollHeight);
		const view = options.viewport.height;
		const stops = [];
		for (let y = view * 0.8; y < total - view; y += view * 0.8) stops.push(y);
		stops.push(total - view);
		for (const [n, y] of stops.entries()) {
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
		for (const e of errors) problems.push(`${engine} ${size}: ${e}`);
		await context.close();
	}
	await browser.close();
}
site.close();
console.log(problems.length ? problems.join("\n") : `${engines.join(", ")}: no problems`);
