// The paper's print of the chart (scripts/heat.ts draws it): loose in the
// empty corner of the paper half, from under the label at its top down to
// the sentences' own labels and from the page's edge to the name, its middle
// level with the middle of the name, and down to a little under the sentence
// under the name, or above the first sentence's label where that comes
// sooner. What the shape shown is called is a small note under it, on the
// baseline of the sentence under the name, shown while the pointer is on the
// print.
// The legal notice has one too, measured against a hidden copy of the home
// page's sentence, so that it stands exactly where the home page's does, down
// to its first heading. Only where the corner has room.
// On a phone the home page's opening has it instead, across the paper between
// the top row and the sentence, with no note; it goes while a sentence or the
// contents show.

const plate = document.querySelector<HTMLElement>(".plate");
const halves = plate?.closest<HTMLElement>(".halves");
const label = halves?.querySelector<HTMLElement>(".fin-top");
const first = halves?.querySelector<HTMLElement>(".name .first");
const intro = halves?.querySelector<HTMLElement>(".intro-fin");
const what = halves?.querySelector<HTMLElement>(".slide:not(.slide-intro) .what");
const note = plate?.querySelector<HTMLElement>(".plate-names");
const steps = halves?.querySelector<HTMLElement>(".steps");
const opening = halves?.querySelector<HTMLElement>(".slide-intro .l");

if (plate && halves && label && first && intro && note) {
	const wide = matchMedia("(min-width: 960px)");
	// Clear space kept to the name, and the smallest it is shown, side by side
	// and on a phone.
	const GAP = 26;
	const LEAST = [200, 150];
	const LEAST_PHONE = 96;
	// The box of an element's text, not of the column it is set in.
	const inked = (el: Element) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		return range.getBoundingClientRect();
	};
	// Where an element's text sits: an empty inline block stands on the baseline.
	const baseline = (el: Element) => {
		const probe = document.createElement("span");
		probe.style.display = "inline-block";
		el.append(probe);
		const y = probe.getBoundingClientRect().bottom;
		probe.remove();
		return y;
	};
	let noteY = 0;
	const set = (name: string, value: string) => plate.style.setProperty(name, value);
	const placePhone = () => {
		if (!steps || !opening || steps.hidden) return plate.classList.remove("is-placed");
		const frame = halves.getBoundingClientRect();
		const top = steps.getBoundingClientRect().bottom - frame.top;
		const height = opening.getBoundingClientRect().top - frame.top - top - 4;
		set("--plate-x", "0px");
		set("--plate-y", `${Math.round(top)}px`);
		set("--plate-w", `${Math.round(frame.width)}px`);
		set("--plate-h", `${Math.round(height)}px`);
		set("--plate-at", "0.6");
		plate.classList.toggle("is-placed", height >= LEAST_PHONE);
	};
	const place = () => {
		if (!wide.matches) return placePhone();
		const frame = halves.getBoundingClientRect();
		const margin = parseFloat(getComputedStyle(label).paddingLeft);
		const name = inked(first);
		const left = margin * 0.4;
		const top = label.getBoundingClientRect().bottom - frame.top + 6;
		const bottom = Math.min(baseline(intro) + 32, what ? what.getBoundingClientRect().top - 14 : Infinity);
		const height = bottom - frame.top - top;
		const width = Math.min(name.left, inked(intro).left) - frame.left - left - GAP;
		// The middle of the name's small letters, about 0.56 of the way down its
		// line; the chart's own middle stands a little above its foot.
		const middle = name.top + name.height * 0.56 - frame.top;
		plate.style.setProperty("--plate-x", `${Math.round(left)}px`);
		plate.style.setProperty("--plate-y", `${Math.round(top)}px`);
		plate.style.setProperty("--plate-w", `${Math.round(width)}px`);
		plate.style.setProperty("--plate-h", `${Math.round(height)}px`);
		plate.style.setProperty("--plate-at", ((middle - top) / height - 0.03).toFixed(4));
		plate.style.setProperty("--plate-note-x", `${Math.round(margin - left)}px`);
		const current = note.querySelector(".is-current") ?? note;
		noteY = Math.round(noteY + baseline(intro) - baseline(current));
		plate.style.setProperty("--plate-note-y", `${noteY}px`);
		plate.classList.toggle("is-placed", width >= LEAST[0] && height >= LEAST[1]);
	};
	// The name and the sentence under it change size with the window.
	const sized = new ResizeObserver(place);
	for (const el of [halves, first, intro, what, steps, opening]) if (el) sized.observe(el);
	document.fonts.ready.then(place);
	wide.addEventListener("change", place);
	place();

	// On a phone it fades out for a sentence or the contents, and is then
	// taken off the page, so that it is not drawn unseen.
	let off = 0;
	const come = () => {
		const away = !wide.matches && (halves.classList.contains("is-work") || halves.classList.contains("is-menu"));
		if (away === plate.classList.contains("is-away")) return;
		clearTimeout(off);
		if (away) off = setTimeout(() => plate.classList.add("is-off"), 320);
		else {
			plate.classList.remove("is-off");
			void plate.offsetWidth;
		}
		plate.classList.toggle("is-away", away);
	};
	new MutationObserver(come).observe(halves, { attributes: true, attributeFilter: ["class"] });
	wide.addEventListener("change", come);
	come();

	// What the shape is called shows while a mouse's pointer is on the print,
	// whatever else of the page lies over that corner.
	const on = (event: PointerEvent) => {
		const box = plate.getBoundingClientRect();
		return event.pointerType === "mouse" && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
	};
	addEventListener("pointermove", (event) => plate.classList.toggle("is-read", on(event)), { passive: true });
	document.documentElement.addEventListener("pointerleave", () => plate.classList.remove("is-read"));

	const names = [...plate.querySelectorAll<HTMLElement>("[data-shape]")];
	document.addEventListener("deck:step", (event) => {
		const { to } = (event as CustomEvent<{ to: number }>).detail;
		for (const name of names) name.classList.toggle("is-current", Number(name.dataset.shape) === to);
	});
}
