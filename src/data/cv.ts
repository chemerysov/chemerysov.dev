// What the site says, taken from the CV in ~/local/jobs/. The page shows it
// as two sides: finance in the letter, technology under the glass.

export const person = {
	name: "Andrii Chemerysov",
	first: "Andrii",
	town: "Lytham St Annes",
	county: "Lancashire",
	email: "achemerysov@gmail.com",
	linkedin: "https://www.linkedin.com/in/achemerysov",
	// Not on the site yet; the PDF goes in public/ when it is published.
	cv: "/andrii-chemerysov-cv.pdf",
};

export interface Entry {
	years: string;
	org: string;
	role: string;
	points: string[];
	href?: string;
	url?: string;
}

// What the page says of the split itself.
export const split = {
	finance:
		"My work has two halves, and this page is split the same way. I studied economics at the Wharton School, concentrating in finance, and have worked on investment research and company valuation.",
	technology: "I design, build and host websites for companies, working directly with their founders.",
};

export const finance = {
	courses: [
		"Corporate Finance",
		"Valuation",
		"Investment Management",
		"Fixed Income Securities",
		"The Finance of Buyouts and Acquisitions",
		"Shareholder Activism",
		"International Financial Markets and Cryptocurrencies",
		"Monetary Economics and the Global Economy (Honors)",
		"Housing Markets",
		"Accounting and Financial Reporting",
		"Accounting and Business Analysis",
		"Strategic Cost Analysis",
		"Managerial Economics",
		"Competitive Strategy",
	],
	education: {
		years: "2020–2025",
		org: "The Wharton School, University of Pennsylvania",
		role: "BSc Economics, concentration in Finance",
		points: ["Cum Laude, GPA 3.46/4.00 (UK equivalent: 2:1)"],
	} satisfies Entry,
	experience: [
		{
			years: "2026",
			org: "Rightmove PLC Equity Valuation",
			role: "Independent project",
			href: "https://valuation.chemerysov.dev",
			url: "valuation.chemerysov.dev",
			points: [
				"An independent valuation of the UK property portal, published as a website",
			],
		},
		{
			years: "2024",
			org: "AVentures Capital",
			role: "Investment and M&A Analyst Intern",
			points: [
				"Co-wrote Dealbook of Ukraine 2024, on investment in and M&A of Ukrainian tech companies",
				"Researched the software services industry of Central and Eastern Europe",
				"Helped find buyers for a stake in a health-tech portfolio company",
			],
		},
	] satisfies Entry[],
	leadership: [
		{
			years: "Since 2019",
			org: "Ukraine Global Scholars",
			role: "Senior Mentor",
			points: ["Led the mentorship of 20 students who won $6M in full scholarships to US universities"],
		},
		{
			years: "2019",
			org: "European Youth Parliament",
			role: "International Delegate",
			points: ["Selected among the top 3% of more than 5,000 delegates from 40 countries for the International Session in Hamburg"],
		},
	] satisfies Entry[],
	languages: "English, Ukrainian and Russian; some German and Italian",
};

export interface Site {
	name: string;
	url: string;
	what: string;
	detail: string;
	stack: string[];
}

export const technology = {
	sites: [
		{
			name: "Cekani Design",
			url: "cekanidesign.com",
			what: "Architecture and interior design studio, New York",
			detail: "Seven projects, the Ace Hotel and Warwick New York among them, presented from 23 GB of renders and photographs, with an inquiry form and a live Instagram feed.",
			stack: ["Astro", "TypeScript", "GSAP", "WebGL", "Node.js"],
		},
		{
			name: "Aruci Development",
			url: "arucidevelopment.com",
			what: "Construction company, New York",
			detail: "Scroll-driven motion and film of the company's work, encoded in AV1 and H.264 with ffmpeg.",
			stack: ["Astro", "TypeScript", "Tailwind CSS"],
		},
		{
			name: "Oak Collegiate",
			url: "oakcollegiate.com",
			what: "College admissions and athletic recruiting advisory",
			detail: "Web components and adaptive HLS video.",
			stack: ["Astro", "TypeScript", "Tailwind CSS", "HLS"],
		},
	] satisfies Site[],
	earlier: [
		{
			years: "2020",
			org: "OpenVPN",
			role: "Business Analyst Intern",
			points: ["Analytics in PostgreSQL, Metabase and Tableau, and more than 60 user guides with tutorial videos for OpenVPN Cloud"],
		},
		{
			years: "2019–2020",
			org: "TouchGuide",
			role: "Co-founder",
			points: ["A hardware device to help blind people find their way; won a $2,000 UNICEF grant"],
		},
		{
			years: "2019–2020",
			org: "Gradder",
			role: "Co-founder",
			points: ["Software to bring school management in Ukraine online; Y Combinator's Startup School, and a $1,000 grant as a 2020 Diamond Challenge global finalist"],
		},
	] satisfies Entry[],
	courses: [
		"Programming Languages and Techniques",
		"Mathematical Foundations of Computer Science",
		"Probability",
		"Statistical Inference",
		"Stochastic Processes",
		"Linear Algebra and Differential Equations",
	],
	tools: ["TypeScript", "Astro", "Python", "SQL", "Excel", "Docker", "Linux", "nginx", "Caddy", "GitHub Actions", "Playwright"],
	school: {
		years: "2012–2020",
		org: "Technical Lyceum of Kyiv Polytechnic Institute",
		role: "High school diploma with honours",
		points: ["Honours in physics, mathematics and computer science"],
	} satisfies Entry,
};
