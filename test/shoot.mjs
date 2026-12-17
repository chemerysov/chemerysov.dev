// Screenshots the built site in Chromium, WebKit and Firefox at computer,
// tablet and phone sizes, and screens down the page where the halves follow
// each other, and reports sideways overflow, console errors, policy
// violations and fonts that failed. Shots go to test/shots/.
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
		if (report.fonts.length) problems.push(`${engine} ${size}: fonts failed ${report.fonts}`);
		const shot = `test/shots/${engine}-${size}`;
		shotTaken = true;
		await page.screenshot({ path: `${shot}.png` });
		if (width >= 960) {
			// Down the page on a computer: the middle and the end.
			const total = await page.evaluate(() => document.documentElement.scrollHeight);
			for (const [n, y] of [total / 2 - options.viewport.height / 2, total].entries()) {
				await page.evaluate((y) => scrollTo(0, y), Math.round(y));
				await page.waitForTimeout(250);
				await page.screenshot({ path: `${shot}-scroll-${n + 1}.png` });
			}
		}
		if (width < 960) {
			// Down the page: the end of the finance page, the glass sliding
			// over it, and the end.
			const { start, fin, view, total } = await page.evaluate(() => ({
				start: document.querySelector(".fin").offsetTop,
				fin: document.querySelector(".fin").offsetHeight,
				view: innerHeight,
				total: document.documentElement.scrollHeight,
			}));
			const end = start + fin;
			const stops = [start, end - view, end - view * 0.55, end - view * 0.1, total - view];
			for (const [n, y] of stops.entries()) {
				await page.evaluate((y) => scrollTo(0, y), Math.max(0, Math.round(y)));
				await page.waitForTimeout(250);
				await page.screenshot({ path: `${shot}-scroll-${n + 1}.png` });
			}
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
