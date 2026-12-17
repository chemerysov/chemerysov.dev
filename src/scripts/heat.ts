// The field behind the glass: one surface coloured like a heat lamp, cool
// lavender low down through violet and coral to amber at its peaks, moving
// slowly through five shapes from finance in a fixed order: a bell curve of
// returns, two humps of scenarios, the ridge of two returns that move
// together, the efficient frontier and the skewed spread of a share price a
// year out. A cycle takes 80 seconds and starts again without a seam.
// Chosen from the backgrounds sketched in
// other/ideation/chemerysov-directions/backgrounds/ (11-heat-surface).
//
// Plain WebGL 2, drawn 30 times a second while the field is on screen and
// once for anyone who asks for less motion. The glow under the surface is
// the surface drawn at a quarter of the size and blurred, all on the GPU.
// The field's styles place it: --heat-y is where its middle stands, as a
// share of the field's height, measured from the top of --heat-anchor where
// one is named (other than none) and from the field's own top otherwise;
// --heat-zoom draws it smaller.

const PERIOD = 80;
// Seconds the camera takes to go once round the surface.
const TURN = 120;
const SHAPES = 5;
const GRID = 160;
const SIDE = 4.4;
const LIFT = 1.3;
const FPS = 30;

const surfaceVertex = `#version 300 es
in vec2 aP;
uniform mat4 uProj;
uniform mat4 uView;
uniform float uT;
uniform float uW[${SHAPES}];
out vec2 vUV;
out float vH;
out vec3 vN;
out vec3 vPos;
const float TAU = 6.2831853;
float G(vec2 p, vec2 c, vec2 s, float r) {
	vec2 d = (p - c) / s;
	return exp(-0.5 * (d.x * d.x - 2.0 * r * d.x * d.y + d.y * d.y) / (1.0 - r * r));
}
// A bell curve of returns, two variables moving together.
float bell(vec2 p) { return G(p, vec2(0.0, 0.06), vec2(0.34, 0.42), 0.45); }
// Two scenarios, one likelier than the other.
float scenarios(vec2 p) {
	return 0.95 * G(p, vec2(0.36, -0.1), vec2(0.24, 0.3), 0.2) + 0.62 * G(p, vec2(-0.42, 0.2), vec2(0.3, 0.34), -0.25);
}
// Two returns that move together: a long ridge.
float ridge(vec2 p) { return G(p, vec2(0.0), vec2(0.46, 0.5), 0.88); }
// The efficient frontier, hottest at the portfolio with the best return for
// its risk.
float frontier(vec2 p) {
	float d = p.x - (0.95 * (p.y + 0.05) * (p.y + 0.05) - 0.42);
	float along = exp(-pow(p.y / 0.62, 4.0));
	return exp(-0.5 * d * d / 0.0121) * along * (0.5 + 0.5 * exp(-0.5 * pow((p.y - 0.28) / 0.17, 2.0)));
}
// A share price a year out: a lognormal, with a long tail of high prices.
float skew(vec2 p) {
	float x = max((p.x + 0.95) * 2.1, 0.001);
	float l = log(x) - 0.25;
	return 1.08 * exp(-2.0 * l * l) / x * exp(-0.5 * p.y * p.y / 0.09);
}
float height(vec2 p) {
	float h = 0.0;
	if (uW[0] > 0.0) h += uW[0] * bell(p);
	if (uW[1] > 0.0) h += uW[1] * scenarios(p);
	if (uW[2] > 0.0) h += uW[2] * ridge(p);
	if (uW[3] > 0.0) h += uW[3] * frontier(p);
	if (uW[4] > 0.0) h += uW[4] * skew(p);
	// A slow stir, so the surface never stands still.
	float stir = sin(TAU * 2.0 * uT + 3.1 * p.x + 1.7 * p.y)
		+ 0.7 * sin(TAU * 3.0 * uT - 2.3 * p.x + 2.9 * p.y + 1.0)
		+ 0.5 * sin(TAU * uT + 4.1 * p.x * p.y + 2.0);
	return h + 0.03 * stir;
}
void main() {
	vec2 p = aP;
	float e = 2.0 / ${GRID}.0;
	float scale = ${SIDE / 2};
	float h = height(p);
	float hx = height(p + vec2(e, 0.0)) - height(p - vec2(e, 0.0));
	float hz = height(p + vec2(0.0, e)) - height(p - vec2(0.0, e));
	float k = ${LIFT} / (2.0 * e * scale);
	vN = normalize(vec3(-hx * k, 1.0, -hz * k));
	vUV = p;
	vH = h;
	vPos = vec3(p.x * scale, h * ${LIFT}, p.y * scale);
	gl_Position = uProj * uView * vec4(vPos, 1.0);
}`;

const surfaceFragment = `#version 300 es
precision highp float;
in vec2 vUV;
in float vH;
in vec3 vN;
in vec3 vPos;
uniform vec3 uEye;
out vec4 colour;
vec3 ramp(float h) {
	vec3 c0 = vec3(0.75, 0.76, 0.94), c1 = vec3(0.663, 0.612, 0.941), c2 = vec3(0.906, 0.498, 0.702);
	vec3 c3 = vec3(1.0, 0.541, 0.4), c4 = vec3(1.0, 0.69, 0.33), c5 = vec3(1.0, 0.906, 0.69);
	if (h < 0.22) return mix(c0, c1, h / 0.22);
	if (h < 0.45) return mix(c1, c2, (h - 0.22) / 0.23);
	if (h < 0.66) return mix(c2, c3, (h - 0.45) / 0.21);
	if (h < 0.84) return mix(c3, c4, (h - 0.66) / 0.18);
	return mix(c4, c5, min(1.0, (h - 0.84) / 0.16));
}
void main() {
	vec3 n = normalize(vN);
	if (!gl_FrontFacing) n = -n;
	vec3 v = normalize(uEye - vPos);
	vec3 l = normalize(vec3(-0.5, 0.9, 0.45));
	float h = clamp(vH, 0.0, 1.0);
	float diffuse = 0.52 + 0.48 * max(dot(n, l), 0.0);
	float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
	vec3 col = ramp(h);
	// The hottest parts glow rather than take shade.
	col = mix(col * diffuse, col, smoothstep(0.6, 1.0, h) * 0.7) + rim * 0.16;
	// Faint lines of equal height, as on a thermal map, none near the floor.
	float k = h * 14.0;
	float line = 1.0 - smoothstep(0.0, fwidth(k) * 1.2, abs(fract(k - 0.5) - 0.5));
	float edge = 1.0 - smoothstep(0.55, 1.0, length(vUV));
	col = mix(col, vec3(1.0), line * 0.42 * edge * smoothstep(0.1, 0.2, h));
	colour = vec4(col, edge * mix(0.5, 0.96, smoothstep(0.03, 0.42, h)));
}`;

// One triangle over the whole target, for the blur.
const fullVertex = `#version 300 es
out vec2 vUV;
void main() {
	vUV = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	gl_Position = vec4(vUV * 2.0 - 1.0, 0.0, 1.0);
}`;

// Half of a Gaussian blur, along uStep; the second half, drawn to the
// screen, also lifts the colour and sets how strong the glow is.
const blurFragment = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uGlow;
out vec4 colour;
void main() {
	vec4 sum = vec4(0.0);
	float total = 0.0;
	for (int i = -6; i <= 6; i++) {
		float w = exp(-float(i * i) / 18.0);
		sum += texture(uTex, vUV + uStep * float(i)) * w;
		total += w;
	}
	vec4 c = sum / total;
	if (uGlow > 0.0) {
		vec3 straight = c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
		straight = clamp(mix(vec3(dot(straight, vec3(0.2126, 0.7152, 0.0722))), straight, 1.3), 0.0, 1.0);
		c = vec4(straight * c.a, c.a) * uGlow;
	}
	colour = c;
}`;

type Vec3 = [number, number, number];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
	const l = Math.hypot(...a);
	return [a[0] / l, a[1] / l, a[2] / l];
};

// A camera at eye looking at target, as a matrix by columns.
const lookAt = (eye: Vec3, target: Vec3) => {
	const z = unit(sub(eye, target));
	const x = unit(cross([0, 1, 0], z));
	const y = cross(z, x);
	return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
};

// A perspective whose middle stands at the share `at` of the height from the
// top, rather than at half of it.
const perspective = (fovY: number, aspect: number, at: number, near = 0.1, far = 100) => {
	const height = 2 * near * Math.tan(fovY / 2);
	const width = aspect * height;
	const top = height / 2 + (at - 0.5) * height;
	const bottom = top - height;
	return new Float32Array([
		(2 * near) / width, 0, 0, 0,
		0, (2 * near) / height, 0, 0,
		0, (top + bottom) / height, -(far + near) / (far - near), -1,
		0, 0, (-2 * far * near) / (far - near), 0,
	]);
};

const smoother = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));
const still = matchMedia("(prefers-reduced-motion: reduce)");
const start = performance.now();
const now = () => (performance.now() - start) / 1000;

const program = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
	const made = gl.createProgram();
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
		gl.attachShader(made, shader);
	}
	gl.linkProgram(made);
	if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) ?? "program");
	return made;
};

// A target to draw into off screen: a texture, with depth for the surface.
const target = (gl: WebGL2RenderingContext, width: number, height: number, depth: boolean) => {
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const buffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
	let store: WebGLRenderbuffer | null = null;
	if (depth) {
		store = gl.createRenderbuffer();
		gl.bindRenderbuffer(gl.RENDERBUFFER, store);
		gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
		gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, store);
	}
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	return {
		texture,
		buffer,
		width,
		height,
		drop: () => {
			gl.deleteTexture(texture);
			gl.deleteFramebuffer(buffer);
			if (store) gl.deleteRenderbuffer(store);
		},
	};
};
type Target = ReturnType<typeof target>;

const heat = (field: HTMLElement) => {
	const canvas = field.querySelector<HTMLCanvasElement>("canvas.heat");
	if (!canvas) return;
	const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
	if (!gl) {
		field.classList.add("no-heat");
		return;
	}

	// Everything the context holds, made again if it is lost.
	let surface: WebGLProgram;
	let blur: WebGLProgram;
	let grid: WebGLVertexArrayObject;
	let empty: WebGLVertexArrayObject;
	let count = 0;
	let small: Target | null = null;
	let spare: Target | null = null;
	const where: Record<string, WebGLUniformLocation | null> = {};
	const build = () => {
		surface = program(gl, surfaceVertex, surfaceFragment);
		blur = program(gl, fullVertex, blurFragment);
		for (const name of ["uProj", "uView", "uT", "uW", "uEye"]) where[name] = gl.getUniformLocation(surface, name);
		for (const name of ["uTex", "uStep", "uGlow"]) where[name] = gl.getUniformLocation(blur, name);
		// The grid, rows ordered from the back to the front so that the
		// see-through surface draws over itself in the right order.
		const points = new Float32Array((GRID + 1) * (GRID + 1) * 2);
		for (let j = 0; j <= GRID; j++)
			for (let i = 0; i <= GRID; i++) points.set([(i / GRID) * 2 - 1, (j / GRID) * 2 - 1], (j * (GRID + 1) + i) * 2);
		const index = new Uint32Array(GRID * GRID * 6);
		for (let j = 0, k = 0; j < GRID; j++)
			for (let i = 0; i < GRID; i++, k += 6) {
				const a = j * (GRID + 1) + i;
				index.set([a, a + GRID + 1, a + 1, a + 1, a + GRID + 1, a + GRID + 2], k);
			}
		count = index.length;
		grid = gl.createVertexArray();
		gl.bindVertexArray(grid);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
		const position = gl.getAttribLocation(surface, "aP");
		gl.enableVertexAttribArray(position);
		gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
		empty = gl.createVertexArray();
		gl.bindVertexArray(null);
		gl.depthFunc(gl.LEQUAL);
		gl.clearColor(0, 0, 0, 0);
		small = spare = null;
	};

	// Where the surface stands: read from the field's styles when it is
	// sized, and measured against the element they name on every frame, since
	// the page around it can move without the field changing size.
	let at = 0.57;
	let y = 0.57;
	let zoom = 1;
	let anchor: Element | null = null;
	const read = () => {
		const style = getComputedStyle(field);
		y = parseFloat(style.getPropertyValue("--heat-y")) || 0.57;
		zoom = parseFloat(style.getPropertyValue("--heat-zoom")) || 1;
		const selector = style.getPropertyValue("--heat-anchor").trim().replace(/^["']|["']$/g, "");
		anchor = selector && selector !== "none" ? (field.closest(".halves") ?? document).querySelector(selector) : null;
	};
	const place = () => {
		const box = field.getBoundingClientRect();
		const top = anchor?.getBoundingClientRect().top;
		at = top !== undefined && box.height > 0 ? (top - box.top) / box.height + y : y;
	};

	const drawSurface = (seconds: number) => {
		const t = (seconds % PERIOD) / PERIOD;
		const seg = t * SHAPES;
		const shape = Math.floor(seg) % SHAPES;
		// Each shape holds for a while, then flows into the next.
		const s = smoother((seg - Math.floor(seg) - 0.3) / 0.7);
		const weights = new Float32Array(SHAPES);
		weights[shape] += 1 - s;
		weights[(shape + 1) % SHAPES] += s;
		// The camera goes slowly round the surface, so that no shape stands
		// still while it holds.
		const turn = 0.5 + (2 * Math.PI * seconds) / TURN;
		const rise = 0.58 + 0.04 * Math.sin(4 * Math.PI * t + 1);
		const distance = 9.4 * zoom;
		const eye: Vec3 = [Math.sin(turn) * Math.cos(rise) * distance, 0.3 + Math.sin(rise) * distance, Math.cos(turn) * Math.cos(rise) * distance];
		gl.useProgram(surface);
		gl.bindVertexArray(grid);
		gl.uniformMatrix4fv(where.uProj, false, perspective(Math.PI / 6, canvas.width / canvas.height, at));
		gl.uniformMatrix4fv(where.uView, false, lookAt(eye, [0, 0.3, 0]));
		gl.uniform3fv(where.uEye, eye);
		gl.uniform1f(where.uT, t);
		gl.uniform1fv(where.uW, weights);
		gl.enable(gl.DEPTH_TEST);
		gl.depthMask(true);
		gl.enable(gl.BLEND);
		gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
	};

	const pass = (from: Target, step: [number, number], glow: number) => {
		gl.useProgram(blur);
		gl.bindVertexArray(empty);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, from.texture);
		gl.uniform1i(where.uTex, 0);
		gl.uniform2f(where.uStep, step[0], step[1]);
		gl.uniform1f(where.uGlow, glow);
		gl.disable(gl.DEPTH_TEST);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	const draw = (seconds: number) => {
		if (gl.isContextLost() || !canvas.width) return;
		const w = Math.max(1, Math.round(canvas.width / 4));
		const h = Math.max(1, Math.round(canvas.height / 4));
		if (!small || small.width !== w || small.height !== h) {
			small?.drop();
			spare?.drop();
			small = target(gl, w, h, true);
			spare = target(gl, w, h, false);
		}
		// The glow: the surface small, blurred across, then down onto the
		// screen under the surface itself.
		gl.bindFramebuffer(gl.FRAMEBUFFER, small.buffer);
		gl.viewport(0, 0, w, h);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		drawSurface(seconds);
		gl.bindFramebuffer(gl.FRAMEBUFFER, spare!.buffer);
		gl.disable(gl.BLEND);
		pass(small, [2 / w, 0], 0);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		pass(spare!, [0, 2 / h], 0.4);
		drawSurface(seconds);
	};

	let frame = 0;
	let last = -Infinity;
	let shown = false;
	const loop = (time: number) => {
		frame = requestAnimationFrame(loop);
		if (time - last < 1000 / FPS - 4) return;
		last = time;
		place();
		draw(now());
	};
	const run = () => {
		cancelAnimationFrame(frame);
		frame = 0;
		if (!shown || gl.isContextLost()) return;
		if (still.matches) {
			place();
			draw(PERIOD * 0.03);
		} else frame = requestAnimationFrame(loop);
	};

	const fit = () => {
		if (!field.clientWidth || !field.clientHeight) return;
		const dpr = Math.min(devicePixelRatio || 1, 1.5);
		canvas.width = Math.max(1, Math.round(field.clientWidth * dpr));
		canvas.height = Math.max(1, Math.round(field.clientHeight * dpr));
		read();
		place();
		draw(still.matches ? PERIOD * 0.03 : now());
	};

	try {
		build();
	} catch {
		field.classList.add("no-heat");
		return;
	}
	canvas.addEventListener("webglcontextlost", (event) => {
		event.preventDefault();
		cancelAnimationFrame(frame);
	});
	canvas.addEventListener("webglcontextrestored", () => {
		build();
		fit();
		run();
	});
	new ResizeObserver(fit).observe(field);
	new IntersectionObserver(([entry]) => {
		shown = entry.isIntersecting;
		run();
	}).observe(field);
	still.addEventListener("change", run);
	document.fonts.ready.then(() => {
		read();
		run();
	});
	field.classList.add("is-heat");
};

// A field takes its WebGL context the first time it comes on screen, so the
// phone's cover, hidden on a computer, never takes one there.
for (const field of document.querySelectorAll<HTMLElement>(".field")) {
	const first = new IntersectionObserver(([entry]) => {
		if (!entry.isIntersecting) return;
		first.disconnect();
		heat(field);
	});
	first.observe(field);
}
