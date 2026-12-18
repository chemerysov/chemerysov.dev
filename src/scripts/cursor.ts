// With a mouse, side by side, each half has a cursor of its own, and the
// system's is hidden. On the paper it is a reticle of four ink ticks, exact
// and instant: it locks onto an arrow or a tick with its own ticks at the
// control's edges, and over text closes into a text cursor with serifs. On
// the glass it is a drop of liquid glass that trails the pointer, stretches
// the way it moves, wraps a link it comes to and thins to a caret over text,
// with a small dot at the pointer itself. Each is drawn only on its half, so
// on the seam the cursor is both at once, cut where the halves meet as the
// name is. The stylesheet draws them; this places them.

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
const TEXT = ".l, .say, .what, .intro-fin, .intro-tech, .side-top span, .count, .missing-text";
// A reading has to hold this long, in milliseconds, before the cursors take
// it, so that a gap crossed in passing changes nothing.
const HOLD = 50;
// The drop's size at rest, pressed and as a caret, and its margin round a link.
const DROP = 30;
const PRESSED = 24;
const CARET = [3, 26];
const WRAP = 5;
// The reticle's ticks: how far from the pointer they start, at rest and
// pressed, and how far outside a control they stand.
const GAP = 4;
const TIGHT = 2;
const CLEAR = 3;
// Seconds the reticle takes to lock onto a control or to let go of it.
const LOCK = 0.12;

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

let reticle: HTMLElement | undefined;
let drop: HTMLElement | undefined;
let dot: HTMLElement | undefined;
const part = (name: string, ticks = 0) => {
	const el = document.createElement("div");
	el.className = name;
	for (let i = 0; i < ticks; i++) el.append(document.createElement("i"));
	return el;
};
// A layer over one half: it clips what is in it at the seam. The plane inside
// spans the window, so both cursors are placed from the window's corner.
const layer = (half: string, ...parts: HTMLElement[]) => {
	const el = document.createElement("div");
	el.className = `cursor cursor-${half}`;
	el.setAttribute("aria-hidden", "true");
	const plane = part("cursor-plane");
	plane.append(...parts);
	el.append(plane);
	document.body.append(el);
};

// The reticle, between the pointer and the control it is locked onto, and
// the drop, sprung toward its place and size.
const lock = { mix: 0, x: 0, y: 0 };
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

	// The reticle: at the pointer, or on the middle of a control on the paper.
	const held = paper ? box : null;
	if (held) {
		lock.x = held.left + held.width / 2;
		lock.y = held.top + held.height / 2;
		reticle.style.setProperty("--gx", px(held.width / 2 + CLEAR));
		reticle.style.setProperty("--gy", px(held.height / 2 + CLEAR));
	} else {
		const gap = px(pointer.down ? TIGHT : GAP);
		reticle.style.setProperty("--gx", gap);
		reticle.style.setProperty("--gy", gap);
	}
	lock.mix = still.matches ? (held ? 1 : 0) : Math.min(1, Math.max(0, lock.mix + (held ? dt : -dt) / LOCK));
	const eased = lock.mix * lock.mix * (3 - 2 * lock.mix);
	reticle.style.translate = `${Math.round(pointer.x + (lock.x - pointer.x) * eased)}px ${Math.round(pointer.y + (lock.y - pointer.y) * eased)}px`;
	reticle.classList.toggle("is-text", paper && read.kind === "text");

	// The drop: round the pointer, round a link on the glass, or a caret.
	const wrapped = paper ? null : box;
	const caret = !paper && read.kind === "text";
	const rest = pointer.down ? PRESSED : DROP;
	const goal = wrapped
		? [wrapped.left + wrapped.width / 2, wrapped.top + wrapped.height / 2, wrapped.width + 2 * WRAP, wrapped.height + 2 * WRAP]
		: [pointer.x, pointer.y, caret ? CARET[0] : rest, caret ? CARET[1] : rest];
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
	const stretch = wrapped || caret ? 0 : Math.min(speed / 3200, 0.28);
	fluid.stretch += (stretch - fluid.stretch) * Math.min(1, dt * 18);
	if (fluid.stretch < 0.002 && stretch === 0) fluid.stretch = 0;
	const along = 1 + fluid.stretch;
	const across = 1 - fluid.stretch * 0.45;
	const cos = speed > 0 ? fluid.dx / speed : 1;
	const sin = speed > 0 ? fluid.dy / speed : 0;
	const skew = cos * sin * (along - across);
	drop.style.transform = `matrix(${(cos * cos * along + sin * sin * across).toFixed(4)}, ${skew.toFixed(4)}, ${skew.toFixed(4)}, ${(sin * sin * along + cos * cos * across).toFixed(4)}, 0, 0)`;
	drop.classList.toggle("is-caret", caret);
	drop.classList.toggle("is-wrapped", wrapped !== null);
	dot.style.translate = `${Math.round(pointer.x)}px ${Math.round(pointer.y)}px`;
	dot.classList.toggle("is-hidden", caret || wrapped !== null);

	// It goes on until everything has come to rest.
	const moving =
		!same(pending, read) ||
		(lock.mix > 0 && lock.mix < 1) ||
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
	root.classList.remove("has-cursor", "cursor-there");
	pointer.there = false;
};

addEventListener(
	"pointermove",
	(event) => {
		if (event.pointerType !== "mouse" || !suits()) return;
		if (!reticle) {
			reticle = part("reticle", 4);
			drop = part("drop liquid");
			dot = part("drop-dot");
			layer("fin", reticle);
			layer("tech", drop, dot);
		}
		pointer.x = event.clientX;
		pointer.y = event.clientY;
		pointer.moved = performance.now();
		// Arriving, the drop starts under the pointer.
		if (!pointer.there) {
			fluid.x = pointer.x;
			fluid.y = pointer.y;
			fluid.dx = fluid.dy = 0;
			pointer.there = true;
		}
		note(look(event.target instanceof Element ? event.target : null));
		root.classList.add("has-cursor", "cursor-there");
		wake();
	},
	{ passive: true },
);
// What lies under a pointer at rest can change: a step, a scroll, a resize.
const again = () => {
	if (!pointer.there) return;
	note(look(document.elementFromPoint(pointer.x, pointer.y)));
	wake();
};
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
