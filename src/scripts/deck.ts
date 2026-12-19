// Steps through the sentences in place: a scroll of the wheel or trackpad,
// the arrows and the ticks, the arrow keys, and on a touch screen a swipe up,
// down or sideways. One gesture moves one sentence: a trackpad's flick keeps
// sending scroll events after the finger lifts, so the next step waits until
// they stop. Where the page itself is taller than the window, it scrolls
// first and the sentences step once it can go no further that way.
//
// A step moves everything together. The sentence leaving goes line by line
// the way the step went and the next comes in after it, each line on the
// paper with its line under the glass; the one block of glass stays and
// takes the new sentence's size; and the field behind it hears of the step
// (deck:step), of an arrow or tick hovered (deck:hint) and of every scroll
// (deck:nudge), and answers (scripts/heat.ts).
//
// On a phone the page is one screen that never scrolls, as on a computer:
// the sentence that explains the page comes first, the paper ends where each
// sentence's paper half ends, and the type is sized so that the longest
// sentence fits. Where even the smallest size does not fit, the page scrolls
// and only a sideways swipe steps.

import { band } from "./page";

const stage = document.querySelector<HTMLElement>("#stage");
const steps = document.querySelector<HTMLElement>(".steps");
const halves = stage?.closest<HTMLElement>(".halves");

if (stage && steps && halves) {
	const root = document.documentElement;
	const slides = [...stage.querySelectorAll<HTMLElement>(".slide")];
	const blocks = slides.map((slide) => slide.querySelector<HTMLElement>(".r"));
	const slab = stage.querySelector<HTMLElement>(".slab");
	const ticks = [...steps.querySelectorAll<HTMLButtonElement>(".tick")];
	const count = steps.querySelector<HTMLElement>(".count b");
	const links = halves.querySelector<HTMLElement>(".tech-links");
	const names = [...halves.querySelectorAll<HTMLElement>(".name .first, .name .last")];
	const pad = (n: number) => String(n).padStart(2, "0");
	const send = (name: string, detail: object) => document.dispatchEvent(new CustomEvent(name, { detail }));
	// The first of the slides is the sentence that explains the page, shown
	// only on a phone; a computer keeps it under the name and starts at the
	// second.
	const phone = matchMedia("(max-width: 959.98px)");
	const lowest = () => (phone.matches ? 0 : 1);
	// The field has a shape for each piece of work; the opening borrows the
	// third, a distribution widening down the screen from under the name.
	const shape = (slide: number) => (slide === 0 ? 2 : slide - 1);
	const fits = () => root.classList.contains("is-fit");
	let at = lowest();
	// The sentence leaving stays shown while it goes, then hides.
	let leaving = 0;

	const mark = () => {
		slides.forEach((slide, i) => {
			slide.classList.toggle("is-current", i === at);
			slide.inert = i !== at;
			slide.setAttribute("aria-hidden", String(i !== at));
		});
		ticks.forEach((tick, i) => (i === at ? tick.setAttribute("aria-current", "true") : tick.removeAttribute("aria-current")));
		if (count) count.textContent = pad(Math.max(at, 1));
		halves.classList.toggle("is-work", at > 0);
	};

	const show = (asked: number) => {
		const next = Math.max(lowest(), Math.min(slides.length - 1, asked));
		if (next === at) {
			// Past either end there is nothing to show, but the field still feels it.
			if (asked !== at) send("deck:nudge", { by: asked > at ? 60 : -60 });
			return;
		}
		const by = next > at ? 1 : -1;
		// The sentence waiting takes its side of the step before it moves.
		stage.style.setProperty("--by", String(by));
		// To or from the opening the name turns, and the lines wait for it.
		stage.style.setProperty("--late", at === 0 || next === 0 ? "0.4s" : "0s");
		void stage.offsetWidth;
		clearTimeout(leaving);
		const gone = slides[at];
		for (const slide of slides) slide.classList.toggle("is-leaving", slide === gone);
		leaving = setTimeout(() => gone.classList.remove("is-leaving"), 600);
		at = next;
		mark();
		lay();
		send("deck:step", { to: shape(next), by });
	};

	// Each word of a sentence stands on its own, so a line can move as one.
	// Words joined by a no-break space stay one.
	for (const part of stage.querySelectorAll<HTMLElement>(".l, .say")) {
		const words = (part.textContent ?? "").trim().split(/[^\S\u00a0]+/);
		part.textContent = "";
		words.forEach((text, i) => {
			const word = document.createElement("span");
			word.className = "w";
			word.textContent = text;
			part.append(word, i < words.length - 1 ? " " : "");
		});
	}
	// Which line each word is on, counted again whenever the lines may have
	// broken differently; the links follow the last line.
	const number = () => {
		for (const slide of slides) {
			let most = 0;
			for (const part of slide.querySelectorAll<HTMLElement>(".l, .say")) {
				let line = -1;
				let top = -Infinity;
				for (const word of part.children as HTMLCollectionOf<HTMLElement>) {
					if (word.offsetTop > top + 4) {
						line++;
						top = word.offsetTop;
					}
					word.style.setProperty("--i", String(line));
				}
				most = Math.max(most, line);
			}
			slide.querySelector<HTMLElement>(".r-links")?.style.setProperty("--i", String(most + 1));
		}
	};
	// The block of glass lies where the current sentence's glass half is, and
	// on a phone the paper ends, and the name sits, where that half begins.
	const lay = () => {
		const block = blocks[at];
		if (!slab || !block) return;
		slab.style.setProperty("--slab-x", `${block.offsetLeft}px`);
		slab.style.setProperty("--slab-y", `${block.offsetTop}px`);
		slab.style.setProperty("--slab-w", `${block.offsetWidth}px`);
		slab.style.setProperty("--slab-h", `${block.offsetHeight}px`);
		halves.style.setProperty("--seam", `${stage.offsetTop + block.offsetTop}px`);
	};

	// On a phone: the largest type at which every sentence fits the screen
	// with the rows above and below it, between a floor and the styles' own
	// size. If even the floor does not fit, the page scrolls instead.
	const FLOOR = 0.76;
	const size = () => {
		if (!phone.matches) {
			root.classList.remove("is-fit");
			halves.style.removeProperty("--fit");
			return;
		}
		root.classList.add("is-fit");
		const box = getComputedStyle(halves);
		const room = halves.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom) - steps.offsetHeight - (links?.offsetHeight ?? 0);
		const need = (fit: number) => {
			halves.style.setProperty("--fit", fit.toFixed(3));
			return Math.max(...slides.map((slide) => slide.offsetHeight));
		};
		if (need(1) <= room) return;
		if (need(FLOOR) > room) {
			root.classList.remove("is-fit");
			halves.style.setProperty("--fit", "0.9");
			return;
		}
		let low = FLOOR;
		let high = 1;
		for (let i = 0; i < 6; i++) {
			const middle = (low + high) / 2;
			if (need(middle) <= room) low = middle;
			else high = middle;
		}
		need(low);
	};
	const measure = () => {
		number();
		lay();
	};
	// The window changed, or the fonts arrived: size the type, then measure.
	const fit = () => {
		if (at < lowest()) {
			at = lowest();
			mark();
			send("deck:step", { to: shape(at), by: 1 });
		}
		// How long each name is for its size, for the room it needs on its side.
		for (const name of names) {
			const em = name.offsetWidth / parseFloat(getComputedStyle(name).fontSize);
			if (em) halves.style.setProperty(name.classList.contains("first") ? "--first-em" : "--last-em", em.toFixed(3));
		}
		size();
		measure();
		band();
	};

	root.classList.add("deck");
	steps.hidden = false;
	mark();
	fit();
	// The field opens on the opening's shape.
	if (at === 0) send("deck:step", { to: shape(0), by: 1 });
	addEventListener("resize", fit);
	phone.addEventListener("change", fit);
	document.fonts.ready.then(fit);
	// Whatever else changes a sentence's size. Measured on the next frame,
	// since measuring can itself resize the stage.
	const sized = new ResizeObserver(() => requestAnimationFrame(measure));
	sized.observe(stage);
	for (const block of blocks) if (block) sized.observe(block);
	// The block takes its first size at once and moves to every later one.
	requestAnimationFrame(() => requestAnimationFrame(() => halves.classList.add("is-set")));

	// An arrow or a tick under the pointer or in focus says where it leads.
	const hint = (to: number) => send("deck:hint", { to: to >= lowest() && to < slides.length && to !== at ? shape(to) : -1 });
	const leads = (button: Element | null, to: () => number) => {
		if (!button) return;
		button.addEventListener("click", () => show(to()));
		button.addEventListener("pointerenter", () => hint(to()));
		button.addEventListener("focus", () => hint(to()));
		button.addEventListener("pointerleave", () => hint(-1));
		button.addEventListener("blur", () => hint(-1));
	};
	leads(steps.querySelector(".prev"), () => at - 1);
	leads(steps.querySelector(".next"), () => at + 1);
	ticks.forEach((tick, i) => leads(tick, () => i));

	// Whether the page can still scroll that way itself.
	const scrollable = (direction: number) => {
		if (fits()) return false;
		const room = root.scrollHeight - innerHeight;
		if (room < 2) return false;
		return direction > 0 ? scrollY < room - 1 : scrollY > 1;
	};

	addEventListener("keydown", (event) => {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
		const by: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 };
		if (event.key in by && !scrollable(by[event.key])) {
			event.preventDefault();
			show(at + by[event.key]);
		} else if (event.key === "Home" || event.key === "End") {
			event.preventDefault();
			show(event.key === "Home" ? lowest() : slides.length - 1);
		}
	});

	// The wheel, where the page is one screen: on a computer, and in a narrow
	// window that fits. A phone that scrolls keeps its page scroll.
	const wide = matchMedia("(min-width: 960px)");
	let sum = 0;
	let quiet = 0;
	let locked = false;
	addEventListener(
		"wheel",
		(event) => {
			// Sideways is the browser's own back and forward gesture.
			if (!(wide.matches || fits()) || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
			const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
			const direction = Math.sign(delta);
			if (!direction || scrollable(direction)) return;
			event.preventDefault();
			// Every scroll pushes the field, whether or not it steps.
			send("deck:nudge", { by: delta });
			clearTimeout(quiet);
			quiet = setTimeout(() => {
				locked = false;
				sum = 0;
			}, 160);
			if (locked) return;
			sum += delta;
			if (Math.abs(sum) >= 40) {
				locked = true;
				sum = 0;
				show(at + direction);
			}
		},
		{ passive: false },
	);

	// A finger: up or down where the page is one screen, as a scroll would
	// go, and sideways anywhere. It steps as soon as it has gone far enough,
	// once for each touch, and pushes the field all the way. A swipe from the
	// screen's side edge is the browser's own way back.
	let touch: { x: number; y: number; last: number; edge: boolean; done: boolean } | undefined;
	halves.addEventListener(
		"touchstart",
		(event) => {
			const [finger] = event.touches;
			touch =
				event.touches.length === 1
					? { x: finger.clientX, y: finger.clientY, last: finger.clientY, edge: finger.clientX < 28 || finger.clientX > innerWidth - 28, done: false }
					: undefined;
		},
		{ passive: true },
	);
	halves.addEventListener(
		"touchmove",
		(event) => {
			// Two fingers, or a page zoomed in, belong to the browser.
			if (!touch || event.touches.length !== 1 || (visualViewport?.scale ?? 1) > 1.01) {
				touch = undefined;
				return;
			}
			const [finger] = event.touches;
			const dx = finger.clientX - touch.x;
			const dy = finger.clientY - touch.y;
			if (fits()) send("deck:nudge", { by: (touch.last - finger.clientY) * 1.6 });
			touch.last = finger.clientY;
			if (touch.done) return;
			const upright = fits() && Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx) * 1.2;
			const sideways = !touch.edge && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4;
			if (!upright && !sideways) return;
			touch.done = true;
			show(at + ((upright ? dy : dx) < 0 ? 1 : -1));
		},
		{ passive: true },
	);
	const lifted = () => (touch = undefined);
	halves.addEventListener("touchend", lifted, { passive: true });
	halves.addEventListener("touchcancel", lifted, { passive: true });
}
