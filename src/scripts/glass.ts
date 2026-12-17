// With a mouse, each block of glass (.liquid) catches the light where the
// pointer is: its rim brightens nearest the pointer and a soft sheen crosses
// its surface. A pill inside a block lights with the block around it. The
// stylesheet draws both from the position set here; without a pointer the
// light rests at the top left. While the sentences step in place, the glass
// of every sentence is the one slab under them (scripts/deck.ts).

const fine = matchMedia("(hover: hover) and (pointer: fine)");
let lit: HTMLElement[] = [];
let last: { x: number; y: number } | undefined;
let frame = 0;

const paint = () => {
	frame = 0;
	if (!last) return;
	for (const el of lit) {
		const box = el.getBoundingClientRect();
		el.style.setProperty("--mx", `${last.x - box.left}px`);
		el.style.setProperty("--my", `${last.y - box.top}px`);
	}
};
const light = (els: HTMLElement[]) => {
	for (const el of lit) if (!els.includes(el)) el.classList.remove("is-lit");
	for (const el of els) el.classList.add("is-lit");
	lit = els;
};

addEventListener(
	"pointermove",
	(event) => {
		if (!fine.matches || event.pointerType !== "mouse") return;
		const els: HTMLElement[] = [];
		let el = event.target instanceof Element ? event.target.closest<HTMLElement>(".liquid") : null;
		while (el) {
			els.push((el.matches(".deck .r") && el.closest(".stage")?.querySelector<HTMLElement>(".slab")) || el);
			el = el.parentElement?.closest<HTMLElement>(".liquid") ?? null;
		}
		light(els);
		last = { x: event.clientX, y: event.clientY };
		if (lit.length && !frame) frame = requestAnimationFrame(paint);
	},
	{ passive: true },
);
document.documentElement.addEventListener("pointerleave", () => light([]));
