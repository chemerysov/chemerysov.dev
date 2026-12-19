// The paper's print of the chart (scripts/heat.ts draws it): placed in the
// empty corner of the paper half, from under the label at its top down to
// the sentences' own labels, clear of the name and of the sentence under the
// name, and captioned with what the shape shown is called. Side by side only, and only where the corner has room.

const plate = document.querySelector<HTMLElement>(".plate");
const halves = plate?.closest<HTMLElement>(".halves");
const label = halves?.querySelector<HTMLElement>(".fin-top");
const first = halves?.querySelector<HTMLElement>(".name .first");
const intro = halves?.querySelector<HTMLElement>(".intro-fin");
const what = halves?.querySelector<HTMLElement>(".slide:not(.slide-intro) .what");

if (plate && halves && label && first && intro && what) {
	const wide = matchMedia("(min-width: 960px)");
	// Clear space kept to the name, and the smallest and the widest it is shown.
	const GAP = 34;
	const LEAST = [200, 150];
	const WIDEST = 1.7;
	// The box of an element's text, not of the column it is set in.
	const inked = (el: Element) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		return range.getBoundingClientRect();
	};
	const place = () => {
		if (!wide.matches) return;
		const frame = halves.getBoundingClientRect();
		const left = parseFloat(getComputedStyle(label).paddingLeft);
		const top = label.getBoundingClientRect().bottom - frame.top + 16;
		const height = what.getBoundingClientRect().top - frame.top - top - 20;
		const width = Math.min(Math.min(inked(first).left, inked(intro).left) - frame.left - left - GAP, height * WIDEST);
		plate.style.setProperty("--plate-x", `${left}px`);
		plate.style.setProperty("--plate-y", `${Math.round(top)}px`);
		plate.style.setProperty("--plate-w", `${Math.round(width)}px`);
		plate.style.setProperty("--plate-h", `${Math.round(height)}px`);
		plate.classList.toggle("is-placed", width >= LEAST[0] && height >= LEAST[1]);
	};
	// The name and the sentence under it change size with the window.
	const sized = new ResizeObserver(place);
	for (const el of [halves, first, intro, what]) sized.observe(el);
	document.fonts.ready.then(place);
	place();

	const names = [...plate.querySelectorAll<HTMLElement>("[data-shape]")];
	document.addEventListener("deck:step", (event) => {
		const { to } = (event as CustomEvent<{ to: number }>).detail;
		for (const name of names) name.classList.toggle("is-current", Number(name.dataset.shape) === to);
	});
}
