// The page opens once: its first frame is the two halves alone, and what
// stands on them comes up when its fonts are here and the page's other
// scripts, which run before this one, have sized it to them. Without this the
// first frames showed every piece of work down the page, then the opening in
// a stand-in font, then the opening. A font that takes too long is not waited
// for, and if this never runs the styles show the page by themselves.

const LONGEST = 2500;

const root = document.documentElement;
// Laid out, so that the fonts the page uses are being asked for.
void root.offsetHeight;
const late = new Promise((done) => setTimeout(done, LONGEST));
void Promise.race([document.fonts.ready, late]).then(() => requestAnimationFrame(() => root.classList.add("has-arrived")));
