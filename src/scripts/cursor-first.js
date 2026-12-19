// Before the page is first drawn: the place of the pointer, handed on by the
// page left (cursor.ts), so the cursors stand under it from the
// first frame of a change of page.
(() => {
	const kept = /^cursor (\d+) (\d+) (\d+)$/.exec(window.name);
	if (!kept) return;
	window.name = "";
	const root = document.documentElement;
	const [x, y] = [Number(kept[1]), Number(kept[2])];
	// A place left behind by a page never reached is not taken up later.
	if (Date.now() - Number(kept[3]) > 5000 || x > root.clientWidth || y > root.clientHeight) return;
	if (!matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)").matches) return;
	root.style.setProperty("--cursor-x", `${x}px`);
	root.style.setProperty("--cursor-y", `${y}px`);
	// cursor-kept: still where the page left had them, the pointer not moved since.
	root.classList.add("has-cursor", "cursor-there", "cursor-kept");
})();
