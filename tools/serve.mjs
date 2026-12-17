// Serves the built site on a port the system picks, so that checks never touch
// the site's own ports. `node tools/serve.mjs` prints the address and runs
// until stopped; the checks start one of their own.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = {
	".html": "text/html; charset=utf-8",
	".css": "text/css",
	".js": "text/javascript",
	".svg": "image/svg+xml",
	".woff2": "font/woff2",
	".woff": "font/woff",
	".png": "image/png",
	".ico": "image/x-icon",
	".txt": "text/plain; charset=utf-8",
	".pdf": "application/pdf",
	".xml": "application/xml",
};

// The policy the site is served with, from its block in
// infrastructure/proxy/Caddyfile.eu1; change both. The CV goes without it, to
// open in the browser's own PDF viewer.
const POLICY =
	"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";

export function serve(dir = "dist") {
	const root = resolve(dir);
	const server = createServer(async (req, res) => {
		const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
		let file = normalize(join(root, path));
		if (!file.startsWith(root)) return res.writeHead(403).end();
		try {
			if ((await stat(file)).isDirectory()) file = join(file, "index.html");
			// Read before answering: a file gone mid-build falls to the 404
			// below instead of sending headers twice.
			const body = await readFile(file);
			res.writeHead(200, {
				"content-type": TYPES[extname(file)] ?? "application/octet-stream",
				...(path === "/andrii-chemerysov-cv.pdf" ? {} : { "content-security-policy": POLICY }),
			});
			res.end(body);
		} catch {
			// As nginx does: the site's own 404 page, with the policy.
			const missing = await readFile(join(root, "404.html")).catch(() => "Not found");
			res.writeHead(404, { "content-type": TYPES[".html"], "content-security-policy": POLICY }).end(missing);
		}
	});
	return new Promise((done) =>
		server.listen(0, "127.0.0.1", () => done({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })),
	);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	console.log((await serve(process.argv[2])).url);
}
