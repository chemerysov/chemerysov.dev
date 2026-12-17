// With a mouse, light follows the pointer over the glass: a broad glare over
// the pane and a sharper one over whatever the pointer rests on (.glint).
// The stylesheet draws both from the positions set here.

const fine = matchMedia("(hover: hover) and (pointer: fine)");

for (const side of document.querySelectorAll<HTMLElement>(".tech, .cover-tech")) {
	const track = side.querySelector<HTMLElement>(".glare-track");
	if (!track) continue;
	let last: { x: number; y: number; target: EventTarget | null } | undefined;
	let frame = 0;

	const paint = () => {
		frame = 0;
		if (!last) return;
		const box = track.getBoundingClientRect();
		track.style.setProperty("--gx", `${last.x - box.left}px`);
		track.style.setProperty("--gy", `${last.y - box.top}px`);
		const glint = last.target instanceof Element ? last.target.closest<HTMLElement>(".glint") : null;
		if (glint) {
			const rect = glint.getBoundingClientRect();
			glint.style.setProperty("--mx", `${last.x - rect.left}px`);
			glint.style.setProperty("--my", `${last.y - rect.top}px`);
		}
	};
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(paint);
	};

	side.addEventListener(
		"pointermove",
		(event) => {
			if (!fine.matches || event.pointerType !== "mouse") return;
			last = { x: event.clientX, y: event.clientY, target: event.target };
			side.classList.add("is-lit");
			schedule();
		},
		{ passive: true },
	);
	side.addEventListener("pointerleave", () => {
		last = undefined;
		side.classList.remove("is-lit");
	});
	// The page moves under a still pointer as it scrolls.
	addEventListener("scroll", () => last && schedule(), { passive: true });
}
