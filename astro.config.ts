import { defineConfig } from "astro/config";

export default defineConfig({
	site: "https://chemerysov.dev",
	build: {
		// To be served with a Content-Security-Policy that allows no inline
		// styles or scripts.
		inlineStylesheets: "never",
	},
	// 6011 for the dev server, 6012 for the production preview; both fail on
	// a taken port rather than moving to another.
	server: ({ command }) => ({ port: command === "preview" ? 6012 : 6011 }),
	scopedStyleStrategy: "class",
	devToolbar: { enabled: false },
	vite: {
		server: { strictPort: true },
		preview: { strictPort: true },
		build: {
			assetsInlineLimit: 0,
			// Baseline "widely available", so that stylesheets keep the prefixes
			// browsers of the last few years still need.
			cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"],
		},
	},
});
