// What one page of the site hands to the next: the pointer's place
// (cursor.ts) and how far the chart has turned (heat.ts). It goes in the
// window's name, written as a link to another page of the site is followed,
// since by the time the page is swapped the name has already gone ahead;
// carry-first.js, in the head of every page, takes it out again before the
// page is first drawn. Nothing is stored on the device.

export type Kept = {
	// Where the pointer was.
	cursor?: [number, number];
	// The chart's turn, in radians, and the way it was turning, 1 or -1.
	spin?: [number, 1 | -1];
};
declare global {
	interface Window {
		kept?: Kept;
	}
}

// What the page left handed to this one.
export const kept = window.kept;

const givers: (() => Partial<Kept>)[] = [];
// Names something for the next page, asked for as a link is followed.
export const carry = (give: () => Partial<Kept>) => void givers.push(give);

addEventListener("click", (event) => {
	const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
	if (!link || link.origin !== location.origin || link.target || link.hasAttribute("download") || /\.\w+$/.test(link.pathname)) return;
	if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	window.name = `kept ${JSON.stringify(Object.assign({ at: Date.now() }, ...givers.map((give) => give())))}`;
});
