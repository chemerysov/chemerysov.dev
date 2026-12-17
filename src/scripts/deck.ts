// Steps through the sentences in place: a scroll of the wheel or trackpad,
// the arrows and the ticks below, the arrow keys, and a sideways swipe on a
// phone. One gesture moves one sentence: a trackpad's flick keeps sending
// scroll events after the finger lifts, so the next step waits until they
// stop. Where the page itself is taller than the window, it scrolls first
// and the sentences step once it can go no further that way.

const stage = document.querySelector<HTMLElement>("#stage");
const steps = document.querySelector<HTMLElement>(".steps");

if (stage && steps) {
	const root = document.documentElement;
	const slides = [...stage.querySelectorAll<HTMLElement>(".slide")];
	const ticks = [...steps.querySelectorAll<HTMLButtonElement>(".tick")];
	const count = steps.querySelector<HTMLElement>(".count b");
	const pad = (n: number) => String(n).padStart(2, "0");
	let at = 0;
	// The sentence leaving stays shown while it fades, then hides.
	let leaving = 0;

	const show = (next: number) => {
		next = Math.max(0, Math.min(slides.length - 1, next));
		if (next === at) return;
		clearTimeout(leaving);
		const gone = slides[at];
		leaving = setTimeout(() => gone.classList.remove("is-leaving"), 500);
		slides.forEach((slide, i) => {
			slide.classList.toggle("is-current", i === next);
			slide.classList.toggle("is-leaving", i === at);
			slide.inert = i !== next;
			slide.setAttribute("aria-hidden", String(i !== next));
		});
		ticks.forEach((tick, i) => (i === next ? tick.setAttribute("aria-current", "true") : tick.removeAttribute("aria-current")));
		if (count) count.textContent = pad(next + 1);
		at = next;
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
	fit();
	addEventListener("resize", fit);
	document.fonts.ready.then(fit);
	slides.forEach((slide, i) => {
		slide.inert = i !== 0;
		slide.setAttribute("aria-hidden", String(i !== 0));
	});

	steps.querySelector(".prev")?.addEventListener("click", () => show(at - 1));
	steps.querySelector(".next")?.addEventListener("click", () => show(at + 1));
	ticks.forEach((tick, i) => tick.addEventListener("click", () => show(i)));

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
			const delta = event.deltaY;
			const direction = Math.sign(delta);
			if (!direction || scrollable(direction)) return;
			event.preventDefault();
			clearTimeout(quiet);
			quiet = setTimeout(() => {
				locked = false;
				sum = 0;
			}, 160);
			if (locked) return;
			sum += event.deltaMode === 1 ? delta * 16 : delta;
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
