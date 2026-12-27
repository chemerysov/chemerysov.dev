// The charts' shapes as plain functions, for the small charts that stand
// over the steps (components/Deck.astro). The chart itself is drawn from the
// same shapes in its shader (scripts/heat.ts), numbered the same way: change
// the two together. Across is x and depth is z, each from -1 to 1, the back
// at z = -1.

const g = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2);
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const smoothstep = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
const ends = (edge: number, z: number) => 1 - smoothstep(edge, 1, Math.abs(z));

const leverage = (x: number, z: number) => {
	const t = (x + 0.72) / 1.44;
	const credit = Math.sin(4.3 * z + 0.9);
	const past = t - (0.47 + 0.2 * credit);
	const wide = 0.24 - 0.13 * smoothstep(-0.06, 0.06, past);
	const worth = (0.6 + 0.24 * credit) * Math.exp(-0.5 * (past / wide) ** 2) + 0.1 * (1 - smoothstep(-0.1, 0.2, past)) + 0.17 * g(past, 0.33, 0.09);
	return worth * (0.55 + 0.45 * g(z, -0.05, 0.5)) * smoothstep(-0.2, 0.06, t) * (1 - smoothstep(1, 1.2, t)) * ends(0.8, z);
};
const jcurve = (x: number, z: number) => {
	const t = (x + 0.8) / 1.5;
	const q = smoothstep(0.85, -0.85, z);
	const dip = (0.19 - 0.09 * q) * g(t, 0.32 - 0.1 * q, 0.14);
	const rise = (0.04 + 0.78 * q * q) * smoothstep(0.42 - 0.24 * q, 1.08, t) ** 1.7;
	return (0.24 - dip + rise) * ends(0.82, z);
};
const pair = (x: number, z: number) => {
	const t = (x + 0.72) / 1.44;
	const alike = 1 - 1.94 * smoothstep(0.75, -0.35, z);
	const a = 0.44 * (1 - t);
	const b = 0.8 * t;
	const risk = Math.sqrt(Math.max(a * a + b * b + 2 * alike * a * b, 0));
	return risk * (0.3 + 0.7 * g(z, -0.3, 0.42)) * smoothstep(-0.2, 0.02, t) * (1 - smoothstep(0.98, 1.2, t)) * ends(0.84, z);
};
const visits = (x: number, z: number) => {
	const t = (x + 0.72) / 1.44;
	const d = smoothstep(0.85, -0.85, z);
	const glance = (0.92 - 0.55 * d) * g(t, 0.09 + 0.03 * d, 0.05 + 0.015 * d);
	const linger = (0.06 + 0.52 * d) * g(t, 0.42 + 0.3 * d, 0.1 + 0.09 * d);
	return (glance + linger) * smoothstep(-0.1, 0.03, t) * ends(0.82, z);
};
const retention = (x: number, z: number) => {
	const t = (x + 0.36) / 1.12;
	const u = z * 0.5 + 0.5;
	const seen = 1.05 - 0.62 * u;
	const held = 0.07 + 0.3 * u * u;
	const kept = held + (0.86 - held) * Math.exp(-(7.5 - 3.5 * u) * Math.max(t, 0));
	return kept * smoothstep(-0.2, 0.02, t) * (1 - smoothstep(seen - 0.16, seen, t)) * ends(0.86, z);
};
const speech = (x: number, z: number) => {
	const t = (x + 0.72) / 1.44;
	const loud =
		0.75 * g(t, 0.07, 0.034) + g(t, 0.2, 0.04) + 0.6 * g(t, 0.31, 0.03) + 0.9 * g(t, 0.44, 0.042) + 0.7 * g(t, 0.66, 0.034) + 0.95 * g(t, 0.79, 0.046) + 0.5 * g(t, 0.94, 0.04);
	const voice =
		0.84 * g(z, -0.36 + 0.1 * Math.sin(9 * t + 0.5), 0.14) + 0.5 * g(z, 0.08 + 0.15 * Math.sin(7 * t + 2), 0.12) + 0.26 * g(z, 0.52 + 0.07 * Math.sin(6 * t), 0.1);
	const hiss = (0.3 * g(t, 0.55, 0.028) + 0.22 * g(t, 0.37, 0.018)) * g(z, 0.5, 0.2);
	return (loud * voice + hiss) * ends(0.84, z);
};
const venture = (x: number, z: number) => {
	const hill = (atX: number, atZ: number, wide: number, deep: number) => g(x, atX, wide) * g(z, atZ, deep);
	const peak = 0.62 * hill(0.3, -0.16, 0.085, 0.15) + 0.3 * hill(0.27, -0.12, 0.2, 0.32);
	const first = 0.44 * hill(-0.4, 0.14, 0.11, 0.19);
	const lesser =
		0.3 * hill(-0.14, -0.5, 0.1, 0.15) + 0.25 * hill(0.04, 0.5, 0.1, 0.14) + 0.21 * hill(0.62, 0.34, 0.09, 0.16) + 0.18 * hill(-0.66, -0.34, 0.08, 0.17);
	const low = 0.07 * hill(0, 0, 0.5, 0.55);
	return (peak + first + lesser + low) * ends(0.84, z);
};
const claim = (x: number, z: number) => {
	const t = (x + 0.72) / 1.44;
	const near = smoothstep(-0.8, 0.8, z);
	const lose = (0.05 + 0.8 * near) * g(t, 0.04, 0.035);
	const settle = (0.6 - 0.48 * near) * g(t, 0.4 + 0.12 * near, 0.2 - 0.11 * near);
	const win = (0.02 + 0.5 * near * near) * g(t, 0.92, 0.035);
	return (lose + settle + win) * ends(0.86, z);
};
const returns = (x: number, z: number) => {
	const t = (x + 0.72) / 1.44;
	const deep = smoothstep(0.85, -0.85, z);
	const k = clamp(t, 0, 1) * 7;
	const s = Math.floor(k) + smoothstep(0.6, 1, k - Math.floor(k));
	return (0.06 + 0.62 * Math.exp((-(5.2 - 4.3 * deep) * s) / 7)) * smoothstep(-0.2, 0.02, t) * ends(0.84, z);
};
const value = (x: number, z: number) => {
	const p = smoothstep(0.6, -0.6, z);
	const a = Math.max((x + 0.86) * 1.6, 0.001);
	const l = Math.log(a) - 0.1;
	const alone = ((0.98 * Math.exp(-3 * l * l)) / a) * (1 - 0.75 * p);
	const suit = 0.2 * g(x, -0.66, 0.07) * (1 - p);
	const bid = (0.03 + 0.62 * p) * g(x, 0.42, 0.075 + 0.02 * p);
	return 1.4 * (alone + suit + bid) * g(z, -0.08, 0.5);
};
const argument = (x: number, z: number) => {
	const pairs = 0.42 * (1 - smoothstep(0.12, -0.42, z));
	const single = 0.17 * (1 - smoothstep(0.62, 0.12, z));
	const wide = 0.055 + 0.05 * smoothstep(0.5, -0.5, z);
	const left = 0.2 * g(x, -pairs - single, wide) + 0.27 * g(x, -pairs + single, wide);
	const right = 0.24 * g(x, pairs - single, wide) + 0.17 * g(x, pairs + single, wide);
	return (left + right) * (0.72 + 0.38 * g(z, -0.36, 0.22)) * smoothstep(-0.98, -0.42, z) * (1 - smoothstep(0.62, 1, z));
};

const shapes = [leverage, jcurve, pair, visits, retention, speech, venture, claim, returns, value, argument];

// A shape as a small chart: three of its curves, the back one first, each a
// closed outline whose foot lies under the picture, so that a curve filled
// with the paper's colour hides what stands behind it.
export const WIDE = 48;
export const TALL = 26;
export const small = (shape: number) => {
	const DEPTHS = [-0.5, 0, 0.5];
	const POINTS = 48;
	const RISE = 3.8;
	const across = Array.from({ length: POINTS + 1 }, (_, i) => (i / POINTS) * 1.84 - 0.92);
	const curves = DEPTHS.map((z) => across.map((x) => Math.max(shapes[shape](x, z), 0)));
	const top = Math.max(...curves.flat());
	const room = TALL - 1.5 - RISE * (DEPTHS.length - 1) - 1;
	return curves.map((curve, k) => {
		const foot = TALL - 1.5 - RISE * (DEPTHS.length - 1 - k);
		const line = curve.map((h, i) => `${((i / POINTS) * WIDE).toFixed(2)},${(foot - (h / top) * room).toFixed(2)}`);
		return `M-4,${TALL + 8}L-4,${line[0].split(",")[1]}L${line.join("L")}L${WIDE + 4},${line[POINTS].split(",")[1]}L${WIDE + 4},${TALL + 8}Z`;
	});
};
