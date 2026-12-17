// Draws the icon: the letter A in the sans, cut down the middle as the page
// is, its left half in ink on paper and its right half on the glass's
// colours. Candidate 01 of the ten in
// ~/local/other/ideation/site-icons/chemerysov/, chosen on 2026-12-17.
// Writes public/icon.svg, and from it public/favicon.ico (32 px) and
// public/apple-touch-icon.png (180 px). Run it when the fonts or colours
// change.
import * as fontkit from "fontkit";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";

const sans = fontkit.openSync("node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2");

// On a 64-unit square, so that at 16 pixels two units make a pixel: capitals
// 34 units tall on a baseline at 49, the letter's ink centred on the seam.
const CAP = 34;
const BASE = 49;
const glyph = sans.getVariation({ wght: 760 }).layout("A").glyphs[0];
const scale = CAP / sans.capHeight;
const { minX, maxX } = glyph.bbox;
const letter = glyph.path
	.scale(scale, -scale)
	.translate(32 - ((minX + maxX) / 2) * scale, BASE)
	.toSVG()
	.replace(/-?\d+\.\d+/g, (n) => String(+(+n).toFixed(2)));

const glass = ["#e6e9f2", "url(#b)", "url(#v)", "url(#t)"].map((fill) => `<rect x="32" width="32" height="64" fill="${fill}"/>`).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs>
<radialGradient id="b" cx="64" cy="0" r="46" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6fa6ff"/><stop offset="1" stop-color="#6fa6ff" stop-opacity="0"/></radialGradient>
<radialGradient id="v" cx="44" cy="66" r="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a497f0"/><stop offset="1" stop-color="#a497f0" stop-opacity="0"/></radialGradient>
<radialGradient id="t" cx="34" cy="30" r="26" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#86d4c4" stop-opacity=".7"/><stop offset="1" stop-color="#86d4c4" stop-opacity="0"/></radialGradient>
<clipPath id="l"><rect width="32" height="64"/></clipPath>
<clipPath id="r"><rect x="32" width="32" height="64"/></clipPath>
</defs>
<rect width="32" height="64" fill="#f3ede1"/>
${glass}<rect x="32" width="32" height="64" fill="#fff" opacity=".38"/>
<path d="${letter}" fill="#2a211b" clip-path="url(#l)"/>
<path d="${letter}" fill="#121521" clip-path="url(#r)"/>
<rect x="31.75" width=".5" height="64" fill="#fff" opacity=".9"/>
</svg>
`;

await writeFile("public/icon.svg", svg);

const browser = await chromium.launch();
const render = async (size) => {
	const page = await browser.newPage({ viewport: { width: size, height: size } });
	const url = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
	await page.setContent(`<style>*{margin:0}img{display:block}</style><img src="${url}" width="${size}" height="${size}">`);
	await page.waitForFunction(() => document.images[0].complete);
	const png = await page.screenshot();
	await page.close();
	return png;
};
const favicon = await render(32);
await writeFile("public/apple-touch-icon.png", await render(180));
await browser.close();

// An ICO holding one PNG: a 6-byte header, one 16-byte entry, then the PNG.
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6);
head.writeUInt8(32, 7);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(favicon.length, 14);
head.writeUInt32LE(22, 18);
await writeFile("public/favicon.ico", Buffer.concat([head, favicon]));
console.log("public/icon.svg, public/favicon.ico, public/apple-touch-icon.png");
