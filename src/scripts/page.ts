// On a phone this sets the colours of Safari's bands above and below the
// page, and the page's own colour, which fills the bounce past either end.

const root = document.documentElement;
root.classList.add("js");

const halves = document.querySelector<HTMLElement>(".halves");
const glassed = [...document.querySelectorAll<HTMLElement>(".ground-glass, .missing-tech")];

// Safari 26 on an iPhone colours the strip above the page and the band
// below it after an opaque element fixed at each edge, read once as it
// appears, and otherwise after the page's background above and the page
// itself, where it runs on past the window, below (measured for
// cekanidesign.com, whose src/scripts/bars.ts records the rules, and here).
// Under its toolbar Safari also fades the page into the page's background.
// A page of one screen that does not scroll has its field run on below the
// window, so the band shows the chart: it needs no bar there, only the
// field's colour as its background, for that fade, and a bar of paper along
// the top, for the strip. A page that scrolls gets a thin bar of the colour
// under each edge, replaced whenever that colour changes.
const banded = matchMedia("(max-width: 959.98px)");
const tone = (name: string) => getComputedStyle(root).getPropertyValue(name).trim();
const bars: Record<"top" | "bottom", HTMLElement | undefined> = { top: undefined, bottom: undefined };
const setBar = (edge: "top" | "bottom", colour: string | null) => {
	const held = bars[edge];
	const current = held?.isConnected ? (held.dataset.colour ?? null) : null;
	if (colour === current) return;
	held?.remove();
	bars[edge] = undefined;
	if (colour === null) return;
	const el = document.createElement("div");
	el.className = `bar bar-${edge}`;
	el.dataset.colour = colour;
	el.setAttribute("aria-hidden", "true");
	el.style.backgroundColor = colour;
	document.body.append(el);
	bars[edge] = el;
};
// Whether the glass shows at a height of the window. On the home page's
// phone layout the field lies under the whole page and the paper covers it
// down to the seam (scripts/deck.ts sets --seam).
const glassAt = (y: number) =>
	glassed.some((el) => {
		const box = el.getBoundingClientRect();
		const seam = halves?.contains(el) ? parseFloat(halves.style.getPropertyValue("--seam")) || 0 : 0;
		return box.top + seam <= y && box.bottom > y;
	});
// The page's colour fills the bounce past either end: paper above the top,
// the field's colour below the end, where the glass is.
const ground = () => {
	const past = scrollY > (root.scrollHeight - innerHeight) / 2;
	root.style.backgroundColor = past && glassed.length ? tone("--band-field") : "";
};
export const band = () => {
	const still = banded.matches && getComputedStyle(root).overflowY === "hidden";
	if (still) {
		root.style.backgroundColor = tone("--band-field");
		setBar("top", tone("--paper"));
		setBar("bottom", null);
		return;
	}
	ground();
	if (!banded.matches) {
		setBar("top", null);
		setBar("bottom", null);
		return;
	}
	const bottom = innerHeight - 6;
	const end = root.scrollHeight - innerHeight - scrollY < 4;
	setBar("top", tone(glassAt(6) ? "--band-glass" : "--paper"));
	setBar("bottom", tone(end ? "--band-field" : glassAt(bottom) ? "--band-glass" : "--paper"));
};
addEventListener("scroll", band, { passive: true });
addEventListener("resize", band);
band();
