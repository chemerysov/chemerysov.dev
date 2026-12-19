// What the site says. Each line is one sentence about one piece of work: it
// starts on the paper with the finance half and finishes under the glass with
// the technology half. The wording is settled in the Google Doc "chemerysov.dev
// text", the halves split there by a bar, and copied here. Every claim is in the
// CV in ~/local/jobs/, its LinkedIn text, the project's own repository or
// Andrii's notes on the text; nothing here goes beyond them. A word joiner after
// a hyphen (co-founded, co-wrote, start-up, health-tech) keeps the word from
// breaking across two lines, and a no-break space keeps "Challenge" from ending
// the last sentence alone on its line.

export const person = {
	name: "Andrii Chemerysov",
	first: "Andrii",
	// The county, as the top of the paper and the legal notice give it.
	town: "Lancashire",
	email: "achemerysov@gmail.com",
	linkedin: "https://www.linkedin.com/in/achemerysov",
	// A copy of ~/local/jobs/andrii-chemerysov-cv.pdf in public/.
	cv: "/andrii-chemerysov-cv.pdf",
};

export interface Line {
	years: string;
	what: string;
	// Its name among the steps, as short as it can be, and under it, in two
	// short lines, the kind of work it was.
	short: string;
	kind: [string, string?];
	// The shape the chart takes for it, by its place in scripts/heat.ts, what
	// the paper's print of the chart calls that shape, and in a line under the
	// name what makes it look that way.
	shape: number;
	figure: string;
	about: string;
	fin: string;
	tech: string;
	links?: { href: string; label: string }[];
}

// The sentence that explains the page, split as the others are.
export const intro: Pick<Line, "fin" | "tech" | "shape"> = {
	fin: "Most of my work has a finance half",
	tech: "and a technology half.",
	shape: 2,
};

// Each half names what the work took and, where Andrii's notes gave one, why
// it mattered to him, at the level of a CV, not the details of how it was done.
export const lines: Line[] = [
	{
		years: "2026",
		what: "Rightmove PLC Equity Valuation",
		short: "Valuation",
		kind: ["equity", "research"],
		shape: 0,
		figure: "Distribution of value",
		about: "What a share might be worth across many scenarios, with a shoulder for the lawsuit and a peak for a bid.",
		fin: "To value Rightmove PLC I drew on more than 800 annual reports, filings and court papers, tied the forecast to the housing market and the wider economy, and put a value on a £1.6bn competition lawsuit against the company and on the chance of a takeover bid,",
		tech: "then set it all out on a website, built in TypeScript with figures exported from the model in Python and charts coded in SVG without a charting library, to find out whether a valuation presented beautifully is easier to understand, and its weak points easier to see.",
		links: [{ href: "https://valuation.chemerysov.dev", label: "valuation.chemerysov.dev" }],
	},
	{
		years: "2020–2025",
		what: "The Wharton School",
		short: "Wharton",
		kind: ["education", "in finance"],
		shape: 8,
		figure: "Diminishing returns",
		about: "Projects ranked by return: each further pound finds a weaker one, until the rest are barely worth funding.",
		fin: "At Wharton I graduated cum laude in economics with a concentration in finance, and a class in investment management let me see markets as a very large fund does, with far more capital than projects worth funding;",
		tech: "alongside finance I took mathematics and computer science, and a course in stochastic processes taught me how far abstract mathematics reaches into questions that matter in finance, and to value mathematics for its own sake.",
	},
	{
		years: "2024",
		what: "AVentures Capital",
		short: "AVentures",
		kind: ["venture capital", "and M&A"],
		shape: 1,
		figure: "J-curve",
		about: "A venture fund’s returns over its life: a dip while fees are paid, then a rise as companies grow and sell.",
		fin: "At AVentures Capital I researched and co-\u2060wrote the fund’s Dealbook of Ukraine 2024 on investment and M&A in Ukrainian tech, and helped look for buyers of a stake in a health-\u2060tech company it had backed,",
		tech: "and talking to founders, people I had looked up to since my own start-\u2060ups, and studying the software services industry of Central and Eastern Europe, I came to believe that the future of work in finance runs through technology.",
		links: [
			{
				href: "https://www.slideshare.net/slideshow/dealbook-of-ukraine-2024-edition-report/270058911",
				label: "Dealbook of Ukraine 2024",
			},
		],
	},
	{
		years: "2026",
		what: "Cekani Design, New York",
		short: "Cekani",
		kind: ["design studio", "website"],
		shape: 3,
		figure: "Time on page",
		about: "How long visitors stay: a crowd who glance and leave in seconds, and fewer who linger over the work.",
		fin: "For Cekani Design I set out to understand the studio’s design vision in depth, how it approaches every render, plan and interior and what it brings to each, so that everything I proposed would show that work in keeping with its broader aesthetic,",
		tech: "then over many rounds designed and built its website in TypeScript and WebGL to do justice to work I admired, learning from the gallery that a visitor in a hurry matters as much as the art, and making its zoom fluent enough to serve both.",
		links: [{ href: "https://cekanidesign.com", label: "cekanidesign.com" }],
	},
	{
		years: "2026",
		what: "Client work",
		short: "Clients",
		kind: ["websites and", "compliance"],
		shape: 5,
		figure: "Quality against file size",
		about: "How sharp a video looks for its size: each extra megabyte buys less, and AV1, in front, gets more from each than H.264.",
		fin: "For a New York construction company and a Pennsylvania admissions advisory I learned the laws each site had to follow, from construction advertising to minors’ data, and helped each owner stay ahead of them,",
		tech: "then built both sites, trying to outdo the examples I was shown, and found that keeping video sharp while it loads fast takes far more work than I had expected, testing AV1 against H.264 for one and streaming each clip at three levels of quality for the other.",
		links: [
			{ href: "https://arucidevelopment.com", label: "arucidevelopment.com" },
			{ href: "https://oakcollegiate.com", label: "oakcollegiate.com" },
		],
	},
	{
		years: "2020",
		what: "OpenVPN, Kyiv",
		short: "OpenVPN",
		kind: ["business", "analysis"],
		shape: 4,
		figure: "Retention curves",
		about: "The share of each month’s new users still active later: a steep drop, then those who stay.",
		fin: "As a business analyst intern at OpenVPN I analyzed live user data in SQL across several datasets, on a scale I found daunting, and presented it in Tableau so the company could understand its users better,",
		tech: "and wrote more than sixty guides, with tutorial videos, for the businesses using its cloud VPN, and documented its operations portal in Confluence, learning enough networking to attempt to see the enterprise VPN through the eyes of the person setting it up.",
	},
	{
		years: "2019–2020",
		what: "Start-\u2060ups, Kyiv",
		short: "Start-\u2060ups",
		kind: ["co-\u2060founder"],
		shape: 6,
		figure: "Runway",
		about: "A start-up’s cash month by month, burning down and lifted twice where a grant arrives.",
		fin: "I co-\u2060founded two start-\u2060ups, TouchGuide and Gradder, learned as our main presenter to prepare every detail, then put the notes aside and speak to the person across the table about the problem we were solving, and won grants from UNICEF and the Diamond\u00a0Challenge,",
		tech: "building a navigation device for blind people and software for running schools, with which we completed Y Combinator’s Online Startup School; interviews in the places where blind people meet showed me our device was not what they needed most.",
	},
];
