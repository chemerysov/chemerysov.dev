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
	// Its name among the steps, as short as it can be; the kind of work it
	// was, in a phone's contents; and a line on what was done, which a computer
	// shows under the name of the step shown or pointed at.
	short: string;
	kind: [string, string?];
	about: string;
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
		about: "economics and finance, with mathematics and computer science",
		shape: 8,
		figure: ["Implied volatility of options", "by time to expiry"],
		fin: "I graduated cum laude from the Wharton School of the University of Pennsylvania, in economics with a concentration in finance. I took classes in corporate finance, valuation, investment management, fixed income and buyouts, and an honors class in monetary economics.",
		tech: "Alongside finance I took probability, statistical inference, stochastic processes, linear algebra and differential equations. In computer science I took programming languages and techniques and the mathematical foundations of the subject. Stochastic processes are also the basis of how options are priced.",
	},
	{
		years: "2024",
		what: "AVentures Capital",
		short: "AVentures",
		kind: ["venture capital", "and M&A"],
		about: "venture capital and M&A research on Ukrainian tech",
		shape: 1,
		figure: ["A fund’s value over its life", "by quartile"],
		fin: "At AVentures Capital I researched and co-\u2060wrote the fund’s Dealbook of Ukraine 2024, on investment and M&A in Ukrainian tech. I also helped look for buyers of a stake in a health-\u2060tech company it had backed.",
		tech: "I built the table of deals behind the report, talked to founders about them, and helped research the software services industry of Central and Eastern Europe. Nearly all of the deals were in software or hardware, so the financial work depended on understanding the technology.",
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
		about: "equity valuation of the UK’s largest property portal",
		shape: 9,
		figure: ["Share value", "by chance of a takeover bid"],
		fin: "To value Rightmove PLC I drew on more than 800 annual reports, filings and court papers. I tied the forecast to the housing market and the wider economy. I also put a value on a £1.6bn lawsuit, on the chance of a takeover bid and on a shift to AI assistants.",
		tech: "The growth of revenue returns to its long-run rate by exponential decay, fitted by least squares, and the beta is shrunk toward those of its peers by its standard error. A Monte Carlo simulation redraws seven drivers 1,000 times. The model is in Excel and Python, the website in Astro and TypeScript, with charts coded in SVG.",
		links: [{ href: "https://valuation.chemerysov.dev", label: "valuation.chemerysov.dev", code: "https://github.com/chemerysov/valuation.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "AI Data Center Debt",
		short: "AI debt",
		kind: ["credit", "research"],
		about: "credit valuation of thirteen data center loans",
		shape: 0,
		figure: ["Company value by debt taken on", "as credit eases and tightens"],
		fin: "I valued thirteen loans that pay for AI data centers, $31bn in all, each repaid from the rent of one site. They are a small, public part of AI borrowing, under 5% of about $680bn raised in the first ten months of 2026. From 76 regulatory filings I estimated the chance of default, the recovery and whether the yield pays for the risk.",
		tech: "From the bond prices of the companies behind the rent I solved for a constant yearly chance of default. Each loan is worth its expected payments, weighted by survival and by recovery in four outcomes, and discounted at Treasury yields. The model is in Excel, generated by Python, the website in Astro and TypeScript.",
		links: [{ href: "https://ai.debt.chemerysov.dev", label: "ai.debt.chemerysov.dev", code: "https://github.com/chemerysov/ai.debt.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "Reader",
		short: "Reader",
		kind: ["text-to-speech", "software"],
		about: "text-to-speech for long documents, run locally",
		shape: 5,
		figure: ["The word being read aloud", "line by line down a page"],
		fin: "The two valuations meant reading hundreds of long documents: annual reports, filings and court papers. I built Reader to listen to them, and a companion tool that reads the cells of large Excel workbooks aloud. I also wanted an interface good enough to use every day.",
		tech: "Reader runs four open speech models locally on WebGPU or WebAssembly, in TypeScript and React, and in Swift on iOS. It opens PDF, EPUB, Kindle, Word, PowerPoint and web pages, with OCR for scans. Speech is generated ahead in a Web Worker, time-stretched up to 4× at constant pitch (WSOLA), and each word lights up in sync.",
		links: [{ href: "https://reader.chemerysov.dev", label: "reader.chemerysov.dev", code: "https://github.com/chemerysov/reader.chemerysov.dev" }],
	},
	{
		years: "2026",
		what: "Premise, Conclusion",
		short: "Premise",
		kind: ["philosophy", "and AI"],
		about: "philosophers’ arguments, tested in formal logic",
		shape: 10,
		figure: ["Weight of an argument", "from premises to conclusion"],
		fin: "A valuation often turns on a few key questions and how well their answers are argued, a skill I have practiced since debating at the European Youth Parliament. Premise, Conclusion sets out philosophers’ arguments step by step, beginning with four dialogues of Plato. Of 9,120 studies, about 3,500 passed a check of copyright and license.",
		tech: "AI condensed the dialogues and about 170 studies into 218 arguments, each translated into formal logic twice, independently, and tested by the Z3 theorem prover. Much of the work went into the interactive chart, coded without a library, which follows the reading and shows what each argument rests on.",
		links: [
			{ href: "https://premise.conclusion.chemerysov.dev", label: "premise.conclusion.chemerysov.dev" },
			// The motion on energy, on this sheet of the session's booklet, names its authors.
			{ href: "https://eyp.org/content/uploads/2022/08/91st-is-hamburg-2019-resolution-booklet.pdf#page=5", label: "EYP resolution" },
		],
	},
	{
		years: "2026",
		what: "Cekani Design and other client websites",
		short: "Clients",
		kind: ["Cekani and", "other websites"],
		about: "websites designed and built directly with their founders",
		shape: 3,
		figure: ["Visitors by time on page", "phone to computer"],
		fin: "I worked directly with the founders of a New York design studio, a construction company and an admissions advisory. Over many rounds of review I learned their aims, proposed features and set out scope and payment milestones. I also researched the advertising and data protection laws that applied.",
		tech: "I designed and built the websites in Astro and TypeScript, and host them with Docker and Caddy. Cekani Design’s changes pages without reloading, through a router I wrote, with motion in GSAP and an image effect in WebGL. The other two keep video sharp while it loads fast, one in AV1 and H.264, the other in adaptive HLS.",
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
		about: "analysis of user data, and guides to a business VPN",
		shape: 4,
		figure: ["User retention over time", "by monthly cohort"],
		fin: "OpenVPN makes software for virtual private networks, the encrypted connections through which a company’s staff reach its systems from anywhere. As a business analyst intern I analyzed live user data across several PostgreSQL datasets and presented it in Tableau, so that the company could understand its users better.",
		tech: "I wrote more than sixty guides, with tutorial videos, for OpenVPN Cloud, the company’s VPN service for businesses, and documented its operations portal in Confluence. To write them I learned the networking behind the service and followed each setup from the point of view of an administrator.",
	},
	{
		years: "2019–2020",
		what: "Start-\u2060ups, Kyiv",
		short: "Start-\u2060ups",
		kind: ["co-\u2060founder"],
		about: "co-\u2060founder: fundraising, pitching and user research",
		shape: 6,
		figure: ["A start-\u2060up’s chance of success", "by problem and solution"],
		fin: "I co-\u2060founded two start-\u2060ups, TouchGuide and Gradder, and won grants for them from UNICEF and the Diamond\u00a0Challenge. As our main presenter I prepared the pitches, delivered them to judges and grant makers, and answered their questions.",
		tech: "TouchGuide was a navigation device for blind people, whose needs I studied in more than fifteen interviews. Gradder was software for running schools, planned from more than 150 surveys and interviews with staff, students and parents. With Gradder we completed Y Combinator’s Online Startup School.",
	},
];
