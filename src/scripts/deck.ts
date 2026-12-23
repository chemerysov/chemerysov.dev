// Steps through the opening and the pieces of work in place: a scroll of the
// wheel or trackpad, the ticks, the arrow keys, and on a touch screen a swipe
// up, down or sideways, or a line of the contents. One gesture moves one
// step: a trackpad's flick keeps sending scroll events after the finger
// lifts, and those are told from a new gesture. The page itself never
// scrolls: it is one screen, with the type sized until the longest piece
// fits it.
//
// A step moves everything together. The sentence leaving goes line by line
// the way the step went and the next comes in after it, each line on the
// paper with its line under the glass; the one block of glass stays and
// takes the new sentence's size; and the field behind it hears of the step
// (deck:step), of a tick hovered (deck:hint) and of every scroll
// (deck:nudge), and answers (scripts/heat.ts).
//
// The sentence that explains the page comes first. On a computer it stands
// alone under the name with no glass and no steps, only a mark on the seam
// that leads on; the block of glass comes out of the seam with the first
// piece of work. On a phone the paper ends
// where each sentence's paper half ends, and on a low screen, a phone on its
// side, the name shrinks before the type does. Its ticks only show the
// place: the button beside them opens the contents (Menu.astro), which are
// the same split moved. The sentence shown leaves, the paper comes down to
// the end of the list of sentences, and the block of glass takes its place
// round the links.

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
	const cue = halves.querySelector<HTMLButtonElement>(".cue");
	const links = halves.querySelector<HTMLElement>(".tech-links");
	const menu = halves.querySelector<HTMLElement>(".menu");
	const menuLinks = menu?.querySelector<HTMLElement>(".menu-tech");
	const menuButton = steps.querySelector<HTMLButtonElement>(".menu-button");
	const items = menu ? [...menu.querySelectorAll<HTMLButtonElement>(".menu-item")] : [];
	const names = [...halves.querySelectorAll<HTMLElement>(".name .first, .name .last")];
	const send = (name: string, detail: object) => document.dispatchEvent(new CustomEvent(name, { detail }));
	// The first of the slides is the sentence that explains the page.
	const phone = matchMedia("(max-width: 959.98px)");
	// The field has a shape for each of them, named in the markup.
	const shape = (slide: number) => Number(slides[slide].dataset.shape);
	let at = 0;
	// The sentence leaving stays shown while it goes, then hides.
	let leaving = 0;
	// Whether the phone's contents are open.
	let open = false;

	const mark = () => {
		slides.forEach((slide, i) => {
			slide.classList.toggle("is-current", i === at && !open);
			slide.inert = i !== at || open;
			slide.setAttribute("aria-hidden", String(i !== at || open));
		});
		for (const group of [ticks, items]) group.forEach((el, i) => (i === at ? el.setAttribute("aria-current", "true") : el.removeAttribute("aria-current")));
		halves.classList.toggle("is-work", at > 0);
	};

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
		// To or from the opening the phone's name turns and a computer's glass
		// comes out of the seam, and the lines wait for them.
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
		// A computer's opening has no glass: the block waits at the seam, with
		// no width, where the first piece of work will want it.
		const bare = !open && at === 0 && !phone.matches;
		const block = open ? menuLinks : blocks[bare ? 1 : at];
		if (!slab || !block) return;
		// The contents lie over the whole page, a sentence in the stage.
		const top = open ? (menu?.offsetTop ?? 0) + block.offsetTop - stage.offsetTop : block.offsetTop;
		slab.style.setProperty("--slab-x", `${block.offsetLeft}px`);
		slab.style.setProperty("--slab-y", `${top}px`);
		slab.style.setProperty("--slab-w", `${bare ? 0 : block.offsetWidth}px`);
		slab.style.setProperty("--slab-h", `${block.offsetHeight}px`);
		halves.style.setProperty("--seam", `${stage.offsetTop + top}px`);
	};

	// The contents open and close as a step does: the sentence shown leaves
	// line by line, or comes back.
	const turnTo = (wanted: boolean) => {
		if (!menu || !menuButton || wanted === open || (wanted && !phone.matches)) return;
		open = wanted;
		stage.style.setProperty("--by", "1");
		stage.style.setProperty("--late", open ? "0s" : at === 0 ? "0.4s" : "0.15s");
		void stage.offsetWidth;
		clearTimeout(leaving);
		const shown = slides[at];
		for (const slide of slides) slide.classList.toggle("is-leaving", open && slide === shown);
		if (open) leaving = setTimeout(() => shown.classList.remove("is-leaving"), 600);
		halves.classList.toggle("is-menu", open);
		menu.inert = !open;
		if (links) links.inert = open;
		menuButton.setAttribute("aria-expanded", String(open));
		menuButton.setAttribute("aria-label", open ? "Close the contents" : "Contents");
		mark();
		lay();
	};

	// One screen at every size (html.is-fit): the largest type at which the
	// tallest sentence fits the window, from the styles' own size (--fit, 1)
	// down. On a phone the name gives way first below a comfortable size
	// (--low), since on a low screen it is the name on its side, not the
	// text, that needs the height. Past the floor the page still does not
	// scroll.
	const COMFORT = 0.76;
	const FLOOR = 0.45;
	const LOW = 0.4;
	const size = () => {
		root.classList.add("is-fit");
		let room = innerHeight;
		let tall = () => halves.offsetHeight;
		if (phone.matches) {
			const box = getComputedStyle(halves);
			room = halves.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom) - steps.offsetHeight - (links?.offsetHeight ?? 0);
			tall = () => Math.max(...slides.map((slide) => slide.offsetHeight));
		}
		const set = (name: string, value: number) => {
			root.style.setProperty(name, value.toFixed(3));
			return tall() <= room;
		};
		// The largest value between two ends that fits, the lower end if none.
		const most = (name: string, low: number, high: number) => {
			if (set(name, high)) return true;
			if (!set(name, low)) return false;
			for (let i = 0; i < 6; i++) {
				const middle = (low + high) / 2;
				if (set(name, middle)) low = middle;
				else high = middle;
			}
			return set(name, low);
		};
		root.style.setProperty("--low", "1");
		if (!phone.matches) {
			most("--fit", FLOOR, 1);
			return;
		}
		if (most("--fit", COMFORT, 1)) return;
		// The name gives way, and the type takes back what that frees.
		if (most("--low", LOW, 1)) most("--fit", COMFORT, 1);
		else if (most("--fit", FLOOR, COMFORT)) most("--low", LOW, 1);
	};
	const measure = () => {
		number();
		lay();
	};
	// The window changed, or the fonts arrived: size the type, then measure.
	const fit = () => {
		// How long each name is for its size, for the room it needs on its side.
		for (const name of names) {
			const em = name.offsetWidth / parseFloat(getComputedStyle(name).fontSize);
			if (em) halves.style.setProperty(name.classList.contains("first") ? "--first-em" : "--last-em", em.toFixed(3));
		}
		size();
		measure();
		band();
	};

	menuButton?.addEventListener("click", () => turnTo(!open));
	items.forEach((item, i) => {
		item.style.setProperty("--i", String(i));
		item.addEventListener("click", () => {
			turnTo(false);
			show(i);
		});
	});
	menu?.querySelectorAll<HTMLElement>(".menu-link").forEach((link, i) => link.style.setProperty("--i", String(items.length + 1 + i)));
	// Wider than a phone there are no contents; and a page come back to from
	// one of their links opens closed.
	phone.addEventListener("change", () => turnTo(false));
	addEventListener("pageshow", (event) => {
		if (event.persisted) turnTo(false);
	});

	root.classList.add("deck");
	steps.hidden = false;
	mark();
	fit();
	// The field opens on the opening's shape.
	send("deck:step", { to: shape(0), by: 1 });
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

	// A tick, or the opening's mark, under the pointer or in focus says where
	// it leads.
	const hint = (to: number) => send("deck:hint", { to: to >= 0 && to < slides.length && to !== at ? shape(to) : -1 });
	const leads = (button: Element | null, to: () => number) => {
		if (!button) return;
		button.addEventListener("click", () => show(to()));
		button.addEventListener("pointerenter", () => hint(to()));
		button.addEventListener("focus", () => hint(to()));
		button.addEventListener("pointerleave", () => hint(-1));
		button.addEventListener("blur", () => hint(-1));
	};
	leads(cue, () => 1);
	ticks.forEach((tick, i) => leads(tick, () => i));

	addEventListener("keydown", (event) => {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
		if (open) {
			if (event.key === "Escape") turnTo(false);
			return;
		}
		const by: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 };
		if (event.key in by) {
			event.preventDefault();
			show(at + by[event.key]);
		} else if (event.key === "Home" || event.key === "End") {
			event.preventDefault();
			show(event.key === "Home" ? 0 : slides.length - 1);
		}
	});

	// The wheel steps and never scrolls the page; pinching on a trackpad,
	// which comes as a wheel with Control held, still zooms.
	const PUSH = 40;
	// How far this gesture has gone, and when it last sent anything.
	let sum = 0;
	let heard = -Infinity;
	// The way the last step went while its gesture may still be running on, or
	// 0; when it was taken; and the gesture's speed since, smoothed so that
	// no single event shows: now, at its fastest, and at its slowest after
	// it had begun to die away.
	let spent = 0;
	let stepped = 0;
	let speed = 0;
	let fastest = 0;
	let slowest = Infinity;
	// A flick only dies away, so one that has and then speeds up again is a
	// new push.
	const pushed = (size: number, time: number) => {
		speed += (size - speed) * 0.3;
		fastest = Math.max(fastest, speed);
		if (speed < fastest * 0.4) slowest = Math.min(slowest, speed);
		return time - stepped > 400 && speed > slowest * 2.2 && speed > slowest + 6;
	};
	addEventListener(
		"wheel",
		(event) => {
			if (event.ctrlKey) return;
			event.preventDefault();
			// Sideways is the browser's own back and forward gesture.
			if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
			const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
			const direction = Math.sign(delta);
			if (!direction || open) return;
			// Every scroll pushes the field, whether or not it steps.
			send("deck:nudge", { by: delta });
			// A new gesture comes after a pause, turns round, which a flick
			// running on never does, or pushes again. The few pixels a finger
			// slips back as it lifts are too short to step.
			if (event.timeStamp - heard > 160) sum = spent = 0;
			heard = event.timeStamp;
			if (Math.sign(sum) !== direction) sum = 0;
			if (direction === spent) {
				if (!pushed(Math.abs(delta), event.timeStamp)) return;
				spent = 0;
			}
			sum += delta;
			if (Math.abs(sum) < PUSH) return;
			sum = 0;
			spent = direction;
			stepped = event.timeStamp;
			speed = fastest = 0;
			slowest = Infinity;
			show(at + direction);
		},
		{ passive: false },
	);

	// A finger: up or down, as a scroll would go, or sideways. It steps as
	// soon as it has gone far enough, once for each touch, and pushes the
	// field all the way. The move itself is cancelled, so the page stays
	// where it is: on a phone the field runs on below the window, and Safari
	// would otherwise pan to it. A swipe from the screen's side edge is the
	// browser's own way back.
	let touch: { x: number; y: number; last: number; edge: boolean; done: boolean } | undefined;
	// Whether this touch has had two fingers down, and when such a touch last lifted one.
	let pair = false;
	let two = -Infinity;
	halves.addEventListener(
		"touchstart",
		(event) => {
			const [finger] = event.touches;
			if (event.touches.length > 1) pair = true;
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
			if (event.cancelable) event.preventDefault();
			// Over the contents a finger steps nothing.
			if (open) return;
			const [finger] = event.touches;
			const dx = finger.clientX - touch.x;
			const dy = finger.clientY - touch.y;
			send("deck:nudge", { by: (touch.last - finger.clientY) * 1.6 });
			touch.last = finger.clientY;
			if (touch.done) return;
			const upright = Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx) * 1.2;
			const sideways = !touch.edge && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4;
			if (!upright && !sideways) return;
			touch.done = true;
			show(at + ((upright ? dy : dx) < 0 ? 1 : -1));
		},
		{ passive: false },
	);
	const lifted = (event: TouchEvent) => {
		touch = undefined;
		if (pair) two = performance.now();
		if (!event.touches.length) pair = false;
	};
	halves.addEventListener("touchend", lifted, { passive: true });
	halves.addEventListener("touchcancel", lifted, { passive: true });
	// Two fingers that the page keeps from zooming press nothing either:
	// Safari on an iPhone sends a click between them as they lift.
	halves.addEventListener(
		"click",
		(event) => {
			if (performance.now() - two > 700) return;
			event.preventDefault();
			event.stopPropagation();
		},
		true,
	);

	// A page zoomed in, however that came about, gives two fingers back to
	// the browser, so that it can always be zoomed out again.
	const zoomed = () => root.classList.toggle("is-zoomed", (visualViewport?.scale ?? 1) > 1.01);
	visualViewport?.addEventListener("resize", zoomed);
	zoomed();

	// Whatever else moves the page (a focus, a search, a browser's own
	// gesture) is put back, unless the page is zoomed in and being panned.
	addEventListener(
		"scroll",
		() => {
			if ((scrollX || scrollY) && (visualViewport?.scale ?? 1) <= 1.01) scrollTo(0, 0);
		},
		{ passive: true },
	);
}
