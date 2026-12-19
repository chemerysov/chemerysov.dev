// With a mouse, side by side, each half has a cursor of its own, and the
// system's is hidden. On the paper it is a reticle of four ink ticks, exact
// and instant: its ticks open over an arrow or a tick, and over text it
// closes into a text cursor with serifs. On the glass it is a drop of liquid
// glass that trails the pointer, stretches the way it moves, swells over a
// link, leaning a little toward its middle, and thins to a caret over text,
// with a small dot at the pointer itself. Each is drawn only on its half, so
// on the seam the cursor is both at once, cut where the halves meet as the
// name is. The stylesheet draws them; this places them.
//
// A change of page keeps them: the page left hands the pointer's place to the
// next in the window's name, which cursor-first.js reads and empties before
// that page is first drawn, so the cursors stand under the pointer from its
// first frame, and the styles draw them over the change of page, apart from
// it.

import { spring } from "./spring";

const wide = matchMedia("(min-width: 960px)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;

// What the pointer is over: nothing in particular, text, or a link or button.
type Reading = { kind: "none" | "text" | "link"; target: Element | null };
const NONE: Reading = { kind: "none", target: null };
const same = (a: Reading, b: Reading) => a.kind === b.kind && a.target === b.target;

// Reading text only: over the name's large letters the cursors stay open.
const TEXT = ".l, .say, .what, .intro-fin, .intro-tech, .side-top span, .count, .missing-text, .fine-head, .fine p";
// A reading has to hold this long, in milliseconds, before the cursors take
// it, so that a gap crossed in passing changes nothing.
const HOLD = 50;
// The drop's size at rest, pressed, over a link and as a caret, and how far
// of the way to a link's middle it leans.
const DROP = 30;
const PRESSED = 24;
const OVER = 42;
const CARET = [3, 26];
const LEAN = 0.14;
// How far from the pointer the reticle's ticks start: at rest, pressed and
// over a control.
const GAP = 4;
const TIGHT = 2;
const OPEN = 8;

const pointer = { x: 0, y: 0, there: false, down: false, moved: 0 };
let read = NONE;
let pending = NONE;
let since = 0;

// Whether the pointer is over the letters of a block of text, not merely
// inside its box: on one of its lines, between that line's ends.
const range = document.createRange();
const lettered = (block: Element) => {
	range.selectNodeContents(block);
	let left = Infinity;
	let right = -Infinity;
	for (const box of range.getClientRects()) {
		if (!box.width || pointer.y < box.top || pointer.y > box.bottom) continue;
		left = Math.min(left, box.left);
		right = Math.max(right, box.right);
	}
	return pointer.x >= left - 2 && pointer.x <= right + 2;
};
const look = (el: Element | null): Reading => {
	const link = el?.closest("a, button") ?? null;
	if (link) return { kind: "link", target: link };
	const block = el?.closest(TEXT) ?? null;
	return block && lettered(block) ? { kind: "text", target: block } : NONE;
};
const note = (reading: Reading) => {
	if (same(reading, pending)) return;
	pending = reading;
	since = performance.now();
};

// Each is in a layer over its half (layouts/Base.astro), which clips it at
// the seam. The plane inside spans the window, so both are placed from the
// window's corner.
const reticle = document.querySelector<HTMLElement>(".cursor .reticle");
const drop = document.querySelector<HTMLElement>(".cursor .drop");
const dot = document.querySelector<HTMLElement>(".cursor .drop-dot");

// The drop, sprung toward its place and size.
const fluid = { x: 0, y: 0, dx: 0, dy: 0, w: DROP, h: DROP, dw: 0, dh: 0, stretch: 0 };
const px = (n: number) => `${n.toFixed(2)}px`;

let frame = 0;
let last = 0;
const draw = (time: number) => {
	frame = 0;
	if (!reticle || !drop || !dot) return;
	const dt = Math.min((time - last) / 1000, 1 / 30);
	last = time;
	if (!same(pending, read) && time - since >= HOLD) read = pending;
	// A control that is no longer drawn is let go.
	if (read.target && !read.target.getClientRects().length) read = NONE;
	const paper = pointer.x < root.clientWidth / 2;
	const box = read.kind === "link" ? read.target!.getBoundingClientRect() : null;

	// The reticle: always at the pointer, its ticks wider over a control.
	reticle.style.setProperty("--gap", `${pointer.down ? TIGHT : paper && box ? OPEN : GAP}px`);
	reticle.style.translate = `${Math.round(pointer.x)}px ${Math.round(pointer.y)}px`;
	reticle.classList.toggle("is-text", paper && read.kind === "text");

	// The drop: round the pointer, larger over a link on the glass, or a caret.
	const over = paper ? null : box;
	const caret = !paper && read.kind === "text";
	const size = pointer.down ? PRESSED : over ? OVER : DROP;
	const goal = [pointer.x, pointer.y, caret ? CARET[0] : size, caret ? CARET[1] : size];
	if (over) {
		goal[0] += (over.left + over.width / 2 - pointer.x) * LEAN;
		goal[1] += (over.top + over.height / 2 - pointer.y) * LEAN;
	}
	if (still.matches) {
		[fluid.x, fluid.y, fluid.w, fluid.h] = goal;
		fluid.dx = fluid.dy = fluid.dw = fluid.dh = 0;
	} else {
		// A caret keeps closer to the pointer than the drop does.
		const stiff = caret ? 900 : 400;
		[fluid.x, fluid.dx] = spring(fluid.x, fluid.dx, goal[0], stiff, 0.82, dt);
		[fluid.y, fluid.dy] = spring(fluid.y, fluid.dy, goal[1], stiff, 0.82, dt);
		[fluid.w, fluid.dw] = spring(fluid.w, fluid.dw, goal[2], 320, 0.7, dt);
		[fluid.h, fluid.dh] = spring(fluid.h, fluid.dh, goal[3], 320, 0.7, dt);
	}
	const w = Math.max(fluid.w, 1);
	const h = Math.max(fluid.h, 1);
	drop.style.width = px(w);
	drop.style.height = px(h);
	drop.style.translate = `${px(fluid.x - w / 2)} ${px(fluid.y - h / 2)}`;
	// Loose, it stretches the way it is going: drawn out
	const speed = Math.hypot(fluid.dx, fluid.dy);
	// along its heading and thinned across it, whatever its shape, without turning.
	const stretch = caret ? 0 : Math.min(speed / 3200, 0.28);
	fluid.stretch += (stretch - fluid.stretch) * Math.min(1, dt * 18);
	if (fluid.stretch < 0.002 && stretch === 0) fluid.stretch = 0;
	const along = 1 + fluid.stretch;
	const across = 1 - fluid.stretch * 0.45;
	const cos = speed > 0 ? fluid.dx / speed : 1;
	const sin = speed > 0 ? fluid.dy / speed : 0;
	const skew = cos * sin * (along - across);
	drop.style.transform = `matrix(${(cos * cos * along + sin * sin * across).toFixed(4)}, ${skew.toFixed(4)}, ${skew.toFixed(4)}, ${(sin * sin * along + cos * cos * across).toFixed(4)}, 0, 0)`;
	drop.classList.toggle("is-caret", caret);
	drop.classList.toggle("is-over", over !== null);
	dot.style.translate = `${Math.round(pointer.x)}px ${Math.round(pointer.y)}px`;
	dot.classList.toggle("is-hidden", caret);

	// It goes on until everything has come to rest.
	const moving =
		!same(pending, read) ||
		speed > 0.5 ||
		fluid.stretch > 0 ||
		Math.abs(fluid.dw) + Math.abs(fluid.dh) > 0.5 ||
		Math.hypot(goal[0] - fluid.x, goal[1] - fluid.y) > 0.2 ||
		Math.abs(goal[2] - fluid.w) + Math.abs(goal[3] - fluid.h) > 0.2;
	if (moving || time - pointer.moved < 300) wake();
};
const wake = () => {
	if (frame) return;
	if (!last || performance.now() - last > 100) last = performance.now() - 1000 / 60;
	frame = requestAnimationFrame(draw);
};

const suits = () => wide.matches && fine.matches;
// The system's cursor comes back.
const stop = () => {
	root.classList.remove("has-cursor", "cursor-there", "cursor-kept");
	pointer.there = false;
};

// The pointer is at a place, over something.
const at = (x: number, y: number, over: Element | null) => {
	pointer.x = x;
	pointer.y = y;
	pointer.moved = performance.now();
	// Arriving, the drop starts under the pointer.
	if (!pointer.there) {
		fluid.x = x;
		fluid.y = y;
		fluid.dx = fluid.dy = 0;
		pointer.there = true;
	}
	note(look(over));
	root.classList.add("has-cursor", "cursor-there");
	wake();
};
addEventListener(
	"pointermove",
	(event) => {
		if (event.pointerType !== "mouse" || !suits()) return;
		root.classList.remove("cursor-kept");
		at(event.clientX, event.clientY, event.target instanceof Element ? event.target : null);
	},
	{ passive: true },
);
// What lies under a pointer at rest can change: a step, a scroll, a resize.
const again = () => {
	if (!pointer.there) return;
	note(look(document.elementFromPoint(pointer.x, pointer.y)));
	wake();
};

// From one page of the site to the next the pointer's place goes along.
// It is written as a link to another page of the site is followed: by the
// time the page is swapped the window's name has already gone ahead.
addEventListener("click", (event) => {
	const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
	if (!link || !pointer.there || link.origin !== location.origin || link.target || link.hasAttribute("download") || /\.\w+$/.test(link.pathname)) return;
	if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	// With the time, which cursor-first.js checks.
	window.name = `cursor ${Math.round(pointer.x)} ${Math.round(pointer.y)} ${Date.now()}`;
});
const kept = [root.style.getPropertyValue("--cursor-x"), root.style.getPropertyValue("--cursor-y")].map(parseFloat);
if (root.classList.contains("cursor-there") && kept.every(Number.isFinite)) at(kept[0], kept[1], document.elementFromPoint(kept[0], kept[1]));
// While one page is drawn over the other, everything under the pointer reads
// as the page itself; once that is over, it is read again.
addEventListener("pagereveal", (event) => {
	event.viewTransition?.finished.then(again, again);
});
document.addEventListener("deck:step", () => {
	for (const wait of [80, 500, 1100]) setTimeout(again, wait);
});
addEventListener("scroll", again, { passive: true });
addEventListener("resize", again);
addEventListener("pointerdown", (event) => {
	// A finger or a pen gets the system's own behaviour back.
	if (event.pointerType !== "mouse") return stop();
	pointer.down = true;
	wake();
});
for (const type of ["pointerup", "pointercancel", "dragend"])
	addEventListener(type, () => {
		pointer.down = false;
		wake();
	});
root.addEventListener("pointerleave", () => {
	pointer.there = false;
	pointer.down = false;
	root.classList.remove("cursor-there");
});
for (const media of [wide, fine]) media.addEventListener("change", () => suits() || stop());
