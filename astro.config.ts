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
			// Browsers back to March 2022. An older one drops a width range or a
			// nested rule whole, which breaks the page.
			cssTarget: ["chrome99", "edge99", "firefox97", "safari15.4", "ios15.4"],
		},
	},
});
