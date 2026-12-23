// The paper's print of the chart (scripts/heat.ts draws it, and is told here
// where on its canvas). Side by side the canvas is the whole paper half. On
// the opening the print is one chart with the field's, cut at the seam: the
// same size, at the same height, its middle on the seam, so the half of the
// chart that falls on the paper is in ink. For a piece of work it draws back,
// loose, into the empty corner of the paper, from the page's edge to the
// name, its middle level with the middle of the name, and down to a little
// under the name or above the text where that comes sooner. What the shape
// shown is called is a small note at its foot, shown while the pointer is on
// the print; on the opening the note stands at the foot of the paper and
// shows while the pointer is on the chart, on either half. The legal notice
// has the print in its corner too, measured
// against a hidden copy of the home page's first name, so that it stands
// exactly where the home page's does. Only where the corner has room.
// On a phone the home page's opening has it, across the paper between the top
// row and the sentence, with no note; it goes while a piece of work or the
// contents show.

import { print } from "./heat";

const plate = document.querySelector<HTMLElement>(".plate");
const halves = plate?.closest<HTMLElement>(".halves");
const first = halves?.querySelector<HTMLElement>(".name .first");
// What the print keeps clear of across the page, and what it stops above.
const mark = halves?.querySelector<HTMLElement>(".plate-probe") ?? first;
const text = halves?.querySelector<HTMLElement>(".slide:not(.slide-intro) .l, .fine-fin");
const field = halves?.querySelector<HTMLElement>(".ground-glass .field");
const steps = halves?.querySelector<HTMLElement>(".steps");
const opening = halves?.querySelector<HTMLElement>(".slide-intro .l");

if (plate && halves && first && mark) {
	const root = document.documentElement;
	const wide = matchMedia("(min-width: 960px)");
	// Where the text starts from the page's edge, the clear space kept to the
	// name, and the smallest the print is shown, side by side and on a phone.
	const MARGIN = 56;
	const GAP = 26;
	const LEAST = [200, 150];
	const LEAST_PHONE = 96;
	// How far in from its left, top, right and foot the print fades into the
	// paper, as shares of its box: early at its foot, where its name comes up.
	const FADE: [number, number, number, number] = [0.16, 0.12, 0.14, 0.36];
	// The box of an element's text, not of the column it is set in.
	const inked = (el: Element) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		return range.getBoundingClientRect();
	};
	// The chart's reach on the opening, from its middle, as shares of the
	// page's height at a zoom of 1: up, down and to each side.
	const REACH = [0.22, 0.4, 0.62];
	// The print's box on the page, for the pointer.
	let corner = { left: 0, top: 0, right: 0, bottom: 0 };
	const set = (name: string, value: string) => plate.style.setProperty(name, value);
	const placePhone = () => {
		corner = { left: 0, top: 0, right: 0, bottom: 0 };
		if (!steps || !opening || steps.hidden) return plate.classList.remove("is-placed");
		const frame = halves.getBoundingClientRect();
		const top = steps.getBoundingClientRect().bottom - frame.top;
		const height = opening.getBoundingClientRect().top - frame.top - top - 4;
		set("--plate-y", `${Math.round(top)}px`);
		set("--plate-h", `${Math.round(height)}px`);
		print({ box: [0, 0, 1, 1], at: 0.6, zoom: 1.2, fade: FADE });
		plate.classList.toggle("is-placed", height >= LEAST_PHONE);
	};
	// The pointer, while it is a mouse's and on the page.
	let pointer: { x: number; y: number } | undefined;
	// What the shape is called shows while the pointer is on the print,
	// whatever else of the page lies over it.
	const read = () =>
		plate.classList.toggle("is-read", !!pointer && pointer.x >= corner.left && pointer.x <= corner.right && pointer.y >= corner.top && pointer.y <= corner.bottom);
	// Whether the note stands where the opening has it. It changes place
	// unseen: the name leaving goes at once, and the next comes in there.
	const openTo = (open: boolean) => {
		if (open === plate.classList.contains("is-open")) return;
		plate.classList.remove("is-read");
		plate.classList.add("is-moving");
		plate.classList.toggle("is-open", open);
		void plate.offsetWidth;
		plate.classList.remove("is-moving");
	};
	const stand = () => {
		if (!wide.matches) return placePhone();
		const frame = halves.getBoundingClientRect();
		const canvas = plate.getBoundingClientRect();
		if (!canvas.width || !canvas.height) return;
		// The opening: one chart with the field's, which says where it stands.
		const open = !!field && root.classList.contains("deck") && !halves.classList.contains("is-work");
		openTo(open);
		if (open) {
			const style = getComputedStyle(field);
			const at = parseFloat(style.getPropertyValue("--heat-y"));
			const zoom = parseFloat(style.getPropertyValue("--heat-zoom"));
			const [up, down, aside] = REACH.map((share) => (share * canvas.height) / zoom);
			const middle = canvas.top + at * canvas.height;
			corner = { left: canvas.right - aside, top: middle - up, right: canvas.right + aside, bottom: middle + down };
			print({ box: [0, 0, 1, 1], at, side: 1, zoom, fade: [0, 0, 0, 0] });
			plate.classList.add("is-placed");
			return;
		}
		const name = inked(first);
		const left = MARGIN * 0.4;
		const top = 14;
		const bottom = Math.min(name.bottom + name.height * 0.6, text ? text.getBoundingClientRect().top - 14 : Infinity) - frame.top;
		const height = bottom - top;
		const width = inked(mark).left - frame.left - left - GAP;
		// The middle of the name's small letters, about 0.56 of the way down its
		// line; the chart's own middle stands a little above its foot.
		const middle = name.top + name.height * 0.56 - frame.top;
		corner = { left: frame.left + left, top: frame.top + top, right: frame.left + left + width, bottom: frame.top + bottom };
		set("--plate-note-x", `${MARGIN}px`);
		set("--plate-note-y", `${Math.round(bottom - 40)}px`);
		const roomy = width >= LEAST[0] && height >= LEAST[1];
		if (roomy) print({ box: [left / canvas.width, top / canvas.height, width / canvas.width, height / canvas.height], at: (middle - top) / height - 0.03, zoom: 1.34, fade: FADE });
		plate.classList.toggle("is-placed", roomy);
	};
	// The print moves under a pointer at rest too.
	const place = () => {
		stand();
		read();
	};
	// The name changes size with the window, and the text moves with it.
	const sized = new ResizeObserver(place);
	for (const el of [halves, first, text, steps, opening]) if (el) sized.observe(el);
	document.fonts.ready.then(place);
	wide.addEventListener("change", place);
	place();

	// On a phone it fades out for a piece of work or the contents, and is then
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
	// The page's classes say whether the opening or a piece of work shows.
	new MutationObserver(() => {
		come();
		place();
	}).observe(halves, { attributes: true, attributeFilter: ["class"] });
	new MutationObserver(place).observe(root, { attributes: true, attributeFilter: ["class"] });
	wide.addEventListener("change", come);
	come();

	const point = (event: PointerEvent) => {
		pointer = event.type === "pointermove" && event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : undefined;
		read();
	};
	addEventListener("pointermove", point, { passive: true });
	root.addEventListener("pointerleave", point);

	const names = [...plate.querySelectorAll<HTMLElement>("[data-shape]")];
	document.addEventListener("deck:step", (event) => {
		const { to } = (event as CustomEvent<{ to: number }>).detail;
		for (const name of names) name.classList.toggle("is-current", Number(name.dataset.shape) === to);
	});
}
