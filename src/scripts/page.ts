// Below the width of the halves the finance page stays put once read through,
// and the glass slides up over it; the stylesheet does that once it knows the
// finance page's height. On a phone this also sets the colours of Safari's
// bands above and below the page.

const root = document.documentElement;
root.classList.add("js");

const fin = document.querySelector<HTMLElement>(".fin");
const glassed = [...document.querySelectorAll<HTMLElement>(".cover-tech, .tech, .missing-tech")];

if (fin) {
	const measure = () => fin.style.setProperty("--fin-h", `${fin.offsetHeight}px`);
	new ResizeObserver(measure).observe(fin);
	measure();
}

// Safari 26 on an iPhone colours the strip above the page and the band
// below it after an opaque element fixed at each edge, read once as it
// appears, and otherwise after the page's background (measured for
// cekanidesign.com, whose src/scripts/bars.ts records the rules). On a
// phone a thin bar of the colour under each edge lies there, replaced
// whenever that colour changes.
const banded = matchMedia("(max-width: 55.99em)");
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
const glassAt = (y: number) =>
	glassed.some((el) => {
		const box = el.getBoundingClientRect();
		return box.top <= y && box.bottom > y;
	});
// The page's colour fills the bounce past either end: paper above the top,
// the field's colour below the end, where the glass is.
const ground = () => {
	const past = scrollY > (root.scrollHeight - innerHeight) / 2;
	root.style.backgroundColor = past && glassed.length ? tone("--band-field") : "";
};
const band = () => {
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
