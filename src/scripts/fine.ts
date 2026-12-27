// On a phone the legal notice is one screen that does not scroll, as the home
// page is: its type and its two words are sized down (--fit) until the
// whole of it fits the window. Side by side it is a page like any other.

import { band } from "./page";

const fine = document.querySelector<HTMLElement>(".halves.fine");
const glass = fine?.querySelector<HTMLElement>(".fine-tech");
const links = fine?.querySelector<HTMLElement>(".tech-links");
const last = fine?.querySelector<HTMLElement>(".name .last");

if (fine && glass && links && last) {
	const root = document.documentElement;
	const phone = matchMedia("(max-width: 959.98px)");
	const FLOOR = 0.5;
	const fits = (value: number) => {
		root.style.setProperty("--fit", value.toFixed(3));
		return glass.getBoundingClientRect().bottom + links.offsetHeight <= fine.getBoundingClientRect().bottom + 0.5;
	};
	const fit = () => {
		root.classList.toggle("is-fit", phone.matches);
		if (!phone.matches) root.style.removeProperty("--fit");
		else if (!fits(1)) {
			// The largest size that fits, the floor if none does.
			let low = FLOOR;
			let high = 1;
			if (fits(low))
				for (let i = 0; i < 7; i++) {
					const middle = (low + high) / 2;
					if (fits(middle)) low = middle;
					else high = middle;
				}
			fits(low);
		}
		// Where the paper ends, for the sheet under it (site.css, .opens).
		fine.style.setProperty("--sheet", `${last.getBoundingClientRect().top - fine.getBoundingClientRect().top}px`);
		band();
	};
	fit();
	addEventListener("resize", fit);
	phone.addEventListener("change", fit);
	document.fonts.ready.then(fit);

	// A finger does not pan the page, whose field runs on below the window,
	// unless the page is zoomed in; and whatever else moves it is put back.
	const still = () => phone.matches && (visualViewport?.scale ?? 1) <= 1.01;
	fine.addEventListener(
		"touchmove",
		(event) => {
			if (still() && event.touches.length === 1 && event.cancelable) event.preventDefault();
		},
		{ passive: false },
	);
	addEventListener(
		"scroll",
		() => {
			if ((scrollX || scrollY) && still()) scrollTo(0, 0);
		},
		{ passive: true },
	);
}
