// What the site says. Each line is one piece of work in two halves, a few
// short sentences each: the finance half on the paper and the technology half
// under the glass. Every claim is in the CV, the LinkedIn profile or the
// project's own repository. A word joiner after a hyphen (co-founded, co-wrote,
// start-up, health-tech) keeps the word from breaking across two lines, and a
// no-break space keeps "Diamond Challenge" on one line.

export const person = {
	name: "Andrii Chemerysov",
	first: "Andrii",
	// The county, as the top of the paper and the legal notice give it.
	town: "Lancashire",
	email: "andrii@chemerysov.dev",
	linkedin: "https://www.linkedin.com/in/achemerysov",
	github: "https://github.com/chemerysov",
	// Exported from the CV's Word file and copied into public/ by deploy.sh.
	cv: "/andrii-chemerysov-cv.pdf",
};

export interface Line {
	// When and what, read out with the piece of work; not shown.
	years: string;
	what: string;
	// Its name among the steps, as short as it can be, and the kind of work
	// it was, which shows under the name of the step shown or pointed at.
	short: string;
	kind: [string, string?];
	// The shape the chart takes for it, by its place in scripts/heat.ts, and
	// what the paper's print of the chart calls it, in a way that says what it
	// has to do with the work and, briefly, what it is set out by in depth.
	shape: number;
	figure: [string, string];
	fin: string;
	tech: string;
	// Its sites, each with its public repository where it has one.
	links?: { href: string; label: string; code?: string }[];
}

// The one sentence that explains the page, split across the seam.
export const intro: Pick<Line, "fin" | "tech" | "shape" | "figure"> = {
	fin: "Most of my work has a finance half",
	tech: "and a technology half.",
	shape: 2,
	figure: ["Risk of two holdings kept together", "by how alike they move"],
};

// Each half names what the work took and, where there is one, why it
// mattered, at the level of a CV, not the details of how it was done, in
// short plain sentences.
export const lines: Line[] = [
	{
		years: "2020–2025",
		what: "The Wharton School",
		short: "Wharton",
		kind: ["education", "in finance"],
		shape: 8,
		figure: ["Diminishing returns to scale", "by depth of market"],
		fin: "I graduated cum laude from the Wharton School of the University of Pennsylvania, in economics with a concentration in finance. A class in investment management let me see markets as a very large fund does, with far more capital than projects worth funding.",
		tech: "Alongside finance I took mathematics and computer science. A course in stochastic processes taught me how far abstract mathematics reaches into questions that matter in finance. It also taught me to value mathematics for its own sake.",
	},
	{
		years: "2024",
		what: "AVentures Capital",
		short: "AVentures",
		kind: ["venture capital", "and M&A"],
		shape: 1,
		figure: ["A fund’s value over its life", "by quartile"],
		fin: "At AVentures Capital I researched and co-\u2060wrote the fund’s Dealbook of Ukraine 2024, on investment and M&A in Ukrainian tech. I also helped look for buyers of a stake in a health-\u2060tech company it had backed.",
		tech: "I talked to founders, people I had looked up to since my own start-\u2060ups, and studied the software services industry of Central and Eastern Europe. I came to believe that the future of work in finance runs through technology.",
		links: [
			{
				href: "https://www.slideshare.net/slideshow/dealbook-of-ukraine-2024-edition-report/270058911",
				label: "Dealbook of Ukraine 2024",
			},
		],
	},
	{
		years: "2026",
		what: "Rightmove PLC Equity Valuation",
		short: "Rightmove",
		kind: ["equity", "valuation"],
		shape: 9,
		figure: ["Share value", "by chance of a takeover bid"],
		fin: "To value Rightmove PLC I drew on more than 800 annual reports, filings and court papers. I tied the forecast to the housing market and the wider economy. I also put a value on a £1.6bn lawsuit, on the chance of a takeover bid and on a shift to AI assistants.",
		tech: "Then I set it all out on a website. I built it in TypeScript, with figures exported from the model in Python and charts coded in SVG without a charting library. I wanted to find out whether a valuation presented beautifully is easier to understand, and its weak points easier to see.",
		links: [{ href: "https://valuation.chemerysov.dev", label: "valuation.chemerysov.dev", code: "https://github.com/chemerysov/valuation.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "AI Data Center Debt",
		short: "AI debt",
		kind: ["credit", "research"],
		shape: 0,
		figure: ["Company value by debt taken on", "as credit eases and tightens"],
		fin: "I valued thirteen loans that pay for AI data centers, $31bn in all, each repaid from the rent of a single site. From 76 regulatory filings and bond prices I estimated how likely each is to default and what lenders would recover, and asked how well they are paid for the risk.",
		tech: "This valuation has a website too, in TypeScript, with figures exported from the model in Python. It first says how small a part of all AI debt these loans are. Then it draws each one as a cabinet in a server hall, with a light for every $50 million owed, so that the scale is clear before the detail.",
		links: [{ href: "https://ai.debt.chemerysov.dev", label: "ai.debt.chemerysov.dev", code: "https://github.com/chemerysov/ai.debt.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "Reader",
		short: "Reader",
		kind: ["text-to-speech", "software"],
		shape: 5,
		figure: ["Loudness of a spoken sentence", "by pitch"],
		fin: "Open speech models are now good enough to listen to for hours, but most of the programs around them are still demos. I wanted one I would use every day, so I made Reader. The voice is made on the listener’s own device, so another listener costs me almost nothing, and Reader can stay free.",
		tech: "Reader runs four open speech models in the browser, and the text never leaves the device. I built it in TypeScript and React on WebGPU and WebAssembly, then as an iOS app in Swift and as a Chrome extension. It opens books, documents and web pages, lights up each word as it is heard, and reads scanned pages with text recognition.",
		links: [{ href: "https://reader.chemerysov.dev", label: "reader.chemerysov.dev", code: "https://github.com/chemerysov/reader.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "Premise, Conclusion",
		short: "Premise",
		kind: ["philosophy", "and AI"],
		shape: 10,
		figure: ["Weight of an argument", "from premises to conclusion"],
		fin: "Premise, Conclusion sets out philosophers’ arguments as premises and what follows from them, beginning with Plato’s Apology and Crito. Much of the work was deciding what an AI may read under copyright law and open licenses. Of 9,120 studies on Plato, about 3,500 passed.",
		tech: "An AI condenses both works and about seventy studies into short arguments with sources cited, and puts each argument into formal logic twice, independently. Z3, a program that proves theorems, then tests whether every conclusion follows. I built the site in TypeScript around a chart that shows what each argument rests on.",
		links: [{ href: "https://premise.conclusion.chemerysov.dev", label: "premise.conclusion.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "Cekani Design and other client websites",
		short: "Clients",
		kind: ["Cekani and", "other websites"],
		shape: 3,
		figure: ["Visitors by time on page", "phone to computer"],
		fin: "For Cekani Design, a New York studio, I set out to understand its design vision in depth: how it approaches every render, plan and interior, and what it brings to each. For a construction company and an admissions advisory I learned the laws their websites had to follow, and helped each owner stay ahead of them.",
		tech: "Over many rounds I designed and built Cekani’s website in TypeScript and WebGL, to do justice to work I admired. Its gallery taught me that a visitor in a hurry matters as much as the art. For the other two sites I kept video sharp while it loads fast, testing AV1 against H.264 for one and streaming at three levels of quality for the other.",
		// The two short names first, so that they share a row on a phone.
		links: [
			{ href: "https://cekanidesign.com", label: "cekanidesign.com" },
			{ href: "https://oakcollegiate.com", label: "oakcollegiate.com" },
			{ href: "https://arucidevelopment.com", label: "arucidevelopment.com" },
		],
	},
	{
		years: "2020",
		what: "OpenVPN, Kyiv",
		short: "OpenVPN",
		kind: ["business", "analysis"],
		shape: 4,
		figure: ["User retention over time", "by monthly cohort"],
		fin: "As a business analyst intern at OpenVPN I analyzed live user data in SQL across several datasets, on a scale I found daunting. I presented it in Tableau so the company could understand its users better.",
		tech: "I wrote more than sixty guides, with tutorial videos, for the businesses using its cloud VPN, and documented its operations portal in Confluence. I learned enough networking to attempt to see the enterprise VPN through the eyes of the person setting it up.",
	},
	{
		years: "2019–2020",
		what: "Start-\u2060ups, Kyiv",
		short: "Start-\u2060ups",
		kind: ["co-\u2060founder"],
		shape: 6,
		figure: ["A start-\u2060up’s chance of success", "by problem and solution"],
		fin: "I co-\u2060founded two start-\u2060ups, TouchGuide and Gradder, and we won grants from UNICEF and the Diamond\u00a0Challenge. As our main presenter I learned to prepare every detail, then put the notes aside and speak to the person across the table about the problem we were solving.",
		tech: "TouchGuide was a navigation device for blind people. Gradder was software for running schools, and with it we completed Y Combinator’s Online Startup School. Interviews in the places where blind people meet showed me our device was not what they needed most.",
	},
];
