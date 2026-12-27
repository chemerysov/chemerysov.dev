// Before the page is first drawn: the page is told that scripts run, so that
// its first frame is the two halves alone and what stands on them waits to be
// sized (arrive.ts); what the page left handed on in the window's name
// (carry.ts) is taken out of it and kept for this page's scripts, and the
// cursors are put under the pointer's place, so they stand there from the
// first frame of a change of page (cursor.ts). The later this comes, the less
// is waited after it.
document.documentElement.classList.add("opens");
document.documentElement.style.setProperty("--wait-for", `${Math.max(1500, 4000 - Math.round(performance.now()))}ms`);
(() => {
	const found = /^kept (\{.*\})$/.exec(window.name);
	if (!found) return;
	window.name = "";
	let kept;
	try {
		kept = JSON.parse(found[1]);
	} catch {
		return;
	}
	// What a page never reached left behind is not taken up later, and since
	// any page can write a window's name, only numbers are kept.
	if (!(Date.now() - kept.at < 5000)) return;
	const pair = (value) => (Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) ? value : undefined);
	const cursor = pair(kept.cursor);
	const spin = pair(kept.spin);
	window.kept = { cursor, spin: spin && [spin[0], spin[1] < 0 ? -1 : 1] };
	const root = document.documentElement;
	if (!cursor || !(cursor[0] >= 0 && cursor[0] <= root.clientWidth && cursor[1] >= 0 && cursor[1] <= root.clientHeight)) return;
	if (!matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)").matches) return;
	root.style.setProperty("--cursor-x", `${cursor[0]}px`);
	root.style.setProperty("--cursor-y", `${cursor[1]}px`);
	// cursor-kept: still where the page left had them, the pointer not moved since.
	root.classList.add("has-cursor", "cursor-there", "cursor-kept");
})();
