// Steps through the sentences in place: a scroll of the wheel or trackpad,
// the arrows and the ticks below, the arrow keys, and a sideways swipe on a
// phone. One gesture moves one sentence: a trackpad's flick keeps sending
// scroll events after the finger lifts, so the next step waits until they
// stop. Where the page itself is taller than the window, it scrolls first
// and the sentences step once it can go no further that way.
//
// A step moves everything together. The sentence leaving goes line by line
// the way the step went and the next comes in after it, each line on the
// paper with its line under the glass; the one block of glass stays and
// takes the new sentence's size; and the field behind it hears of the step
// (deck:step), of an arrow or tick hovered (deck:hint) and of every scroll
// (deck:nudge), and answers (scripts/heat.ts).

const stage = document.querySelector<HTMLElement>("#stage");
const steps = document.querySelector<HTMLElement>(".steps");

if (stage && steps) {
	const root = document.documentElement;
	const slides = [...stage.querySelectorAll<HTMLElement>(".slide")];
	const blocks = slides.map((slide) => slide.querySelector<HTMLElement>(".r"));
	const slab = stage.querySelector<HTMLElement>(".slab");
	const ticks = [...steps.querySelectorAll<HTMLButtonElement>(".tick")];
	const count = steps.querySelector<HTMLElement>(".count b");
	const pad = (n: number) => String(n).padStart(2, "0");
	const send = (name: string, detail: object) => document.dispatchEvent(new CustomEvent(name, { detail }));
	let at = 0;
	// The sentence leaving stays shown while it goes, then hides.
	let leaving = 0;

	const show = (asked: number) => {
		const next = Math.max(0, Math.min(slides.length - 1, asked));
		if (next === at) {
			// Past either end there is nothing to show, but the field still feels it.
			if (asked !== at) send("deck:nudge", { by: asked > at ? 60 : -60 });
			return;
		}
		const by = next > at ? 1 : -1;
		// The sentence waiting takes its side of the step before it moves.
		stage.style.setProperty("--by", String(by));
		void stage.offsetWidth;
		clearTimeout(leaving);
		const gone = slides[at];
		leaving = setTimeout(() => gone.classList.remove("is-leaving"), 600);
		slides.forEach((slide, i) => {
			slide.classList.toggle("is-current", i === next);
			slide.classList.toggle("is-leaving", i === at);
			slide.inert = i !== next;
			slide.setAttribute("aria-hidden", String(i !== next));
		});
		ticks.forEach((tick, i) => (i === next ? tick.setAttribute("aria-current", "true") : tick.removeAttribute("aria-current")));
		if (count) count.textContent = pad(next + 1);
		at = next;
		lay();
		send("deck:step", { to: next, by });
	};

	// Each word of a sentence stands on its own, so a line can move as one.
	for (const part of stage.querySelectorAll<HTMLElement>(".l, .say")) {
		const words = (part.textContent ?? "").trim().split(/\s+/);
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
	// The block of glass lies where the current sentence's glass half is.
	const lay = () => {
		const block = blocks[at];
		if (!slab || !block) return;
		slab.style.setProperty("--slab-x", `${block.offsetLeft}px`);
		slab.style.setProperty("--slab-y", `${block.offsetTop}px`);
		slab.style.setProperty("--slab-w", `${block.offsetWidth}px`);
		slab.style.setProperty("--slab-h", `${block.offsetHeight}px`);
	};

	root.classList.add("deck");
	steps.hidden = false;

	// On a phone every sentence's paper half takes one height, so the seam
	// stays put while stepping. The styles give a share of the screen; on a
	// small one the longest half needs more, so the tallest is measured here
	// and the styles take whichever is greater.
	const halves = stage.closest<HTMLElement>(".halves");
	const fit = () => {
		if (!halves) return;
		let need = 0;
		for (const part of stage.querySelectorAll<HTMLElement>(".fin-part")) {
			const box = getComputedStyle(part);
			let height = parseFloat(box.paddingTop) + parseFloat(box.paddingBottom);
			for (const child of part.children) {
				const own = getComputedStyle(child);
				height += child.getBoundingClientRect().height + parseFloat(own.marginTop) + parseFloat(own.marginBottom);
			}
			need = Math.max(need, Math.ceil(height));
		}
		halves.style.setProperty("--paper-fit", `${need}px`);
	};
	const measure = () => {
		fit();
		number();
		lay();
	};
	measure();
	// Whatever changes a sentence's size: the window, the fonts arriving.
	// Measured on the next frame, since measuring can itself resize the stage.
	const sized = new ResizeObserver(() => requestAnimationFrame(measure));
	sized.observe(stage);
	for (const block of blocks) if (block) sized.observe(block);
	document.fonts.ready.then(measure);
	// The block takes its first size at once and moves to every later one.
	requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add("is-set")));
	slides.forEach((slide, i) => {
		slide.inert = i !== 0;
		slide.setAttribute("aria-hidden", String(i !== 0));
	});

	// An arrow or a tick under the pointer or in focus says where it leads.
	const hint = (to: number) => send("deck:hint", { to: to >= 0 && to < slides.length && to !== at ? to : -1 });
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

	addEventListener("keydown", (event) => {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
		const by: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 };
		if (event.key in by && !scrollable(by[event.key])) {
			event.preventDefault();
			show(at + by[event.key]);
		} else if (event.key === "Home" || event.key === "End") {
			event.preventDefault();
			show(event.key === "Home" ? 0 : slides.length - 1);
		}
	});

	// Whether the page can still scroll that way itself.
	const scrollable = (direction: number) => {
		const room = root.scrollHeight - innerHeight;
		if (room < 2) return false;
		return direction > 0 ? scrollY < room - 1 : scrollY > 1;
	};

	// The wheel, on a computer only: a phone keeps its page scroll.
	const wide = matchMedia("(min-width: 960px)");
	let sum = 0;
	let quiet = 0;
	let locked = false;
	addEventListener(
		"wheel",
		(event) => {
			// Sideways is the browser's own back and forward gesture.
			if (!wide.matches || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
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

	// A sideways swipe on the sentence, on a touch screen.
	let start: { x: number; y: number; id: number } | undefined;
	stage.addEventListener("pointerdown", (event) => {
		if (event.pointerType === "mouse") return;
		start = { x: event.clientX, y: event.clientY, id: event.pointerId };
	});
	stage.addEventListener("pointerup", (event) => {
		if (!start || event.pointerId !== start.id) return;
		const dx = event.clientX - start.x;
		const dy = event.clientY - start.y;
		start = undefined;
		if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1));
	});
	stage.addEventListener("pointercancel", () => (start = undefined));
}
