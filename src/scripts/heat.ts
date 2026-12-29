// The field behind the glass: one chart drawn in depth, a surface clear at
// its foot and hot at its peaks, cool lavender low down through violet and
// coral to amber, with 64 curves drawn along it one behind another. Each
// sentence of the page has its own shape (data/cv.ts says which): a
// company's value by what it borrows, a fund's J-curve, the risk of two
// holdings kept together, time on a page, cohorts' retention, a page being
// read aloud, a start-up's chance of success, a century of patents, what a share may be
// worth and premises joining into a conclusion; the legal notice has what a
// legal claim may pay. No axes and no labels.
//
// It answers the person reading. It turns slowly, all the way round, and
// breathes. Held with a mouse's button on either chart and dragged, it turns
// with the hand, and let go it runs on that way, slowing to its own pace. The
// pointer turns it a little more and lifts the surface under it, the lift
// gliding after it. A step to another sentence (scripts/deck.ts sends
// deck:step) sends a wave through the chart, each curve taking the new shape
// as the wave reaches it, while the chart swings on; hovering a
// tick leans the shape toward the one it leads to (deck:hint), and a scroll
// too short to step still pushes it (deck:nudge).
//
// The curves are lines on the surface, so they keep their direction all the
// way round: across the view from the front and the back, running away from
// the reader from either side.
//
// Plain WebGL 2, drawn while a field is on screen: at the screen's rate
// while something is happening and 30 times a second otherwise, and once,
// still, for anyone who asks for less motion (a drag still turns it). The
// glow under the chart is the same drawing at a quarter of the size,
// blurred, all on the GPU. The field's styles place it: --heat-y is where
// its middle stands, as a share of the field's height, measured from the top
// of --heat-anchor where one is named (other than none) and from the field's
// own top otherwise; --heat-x is where it stands across the field, half way
// unless said; --heat-zoom draws it smaller. When a step changes them the
// chart glides to its new place.
//
// On the paper the same chart is printed a second time (a field with the
// class plate-field): the same surface at the same moment from the same
// angle, in ink. Every third curve is drawn, as a hairline, with fainter
// lines across them where the chart stands high, and the surface hides what
// lies behind it, as paper would. No glow. The fields share everything but their canvases:
// one shape, one camera, one turn, and one lift under the pointer, which
// shows on both whichever it points at. scripts/plate.ts says where on its
// canvas the print stands (print(), below) and it glides there too: on a
// computer's opening the two are one chart cut at the seam, the half on the
// paper in ink, and for a piece of work the print draws back into the
// paper's corner.

import { carry, kept } from "./carry";
import { patents } from "../data/patents";
import { TEXT } from "./cursor";
import { spring } from "./spring";

const SHAPES = 11;
// Curves on the chart, and the pieces each is drawn in.
const SLICES = 64;
const PIECES = 220;
// Half the chart's width and depth, and the height of a full peak.
const WIDE = 3.5;
const DEEP = 3.1;
const LIFT = 2.3;
// The width of the chart seen across the field at its middle.
const VIEW = 5.5;
const FOV = Math.PI / 6;
// Seconds the wave takes to cross the chart.
const SWEEP = 0.85;
// How far a hovered tick leans the shape toward its own.
const LEAN = 0.12;
// On the paper: every which curve is drawn, and how many lines cross them
// in half the chart's width.
const INK_EVERY = 3;
const HATCH = 26;
// The most points a field is drawn at below the width of a computer's layout.
const PIXELS = 1.6e6;
// Where the camera stands for each sentence: its rise and its distance.
const POSES: [number, number][] = [
	[0.5, 1],
	[0.38, 0.96],
	[0.5, 1.04],
	[0.4, 0.98],
	[0.36, 1],
	[0.46, 1.02],
	[0.5, 0.97],
	[0.42, 1],
	[0.4, 1],
	[0.5, 1],
	[0.52, 1],
];
// The turn a page starts at, in radians; the turn the chart makes by itself
// in a second, a full one in two and a half minutes; what a step adds to
// that for a moment, some five degrees in all, and the most that steps in a
// row add up to; the turn a pixel of a drag makes; and the fastest it can be
// thrown.
const START = 0.3;
const TURN = (2 * Math.PI) / 150;
const KICK = 0.09;
const SWING = 0.14;
const DRAG = 0.004;
const THROW = 0.9;
// How stiff the spring is that carries a chart to a new place on the page.
const GLIDE = 22;

const sliceVertex = `#version 300 es
in vec2 aP;
uniform mat4 uProj;
uniform mat4 uView;
// The band of the surface drawn, from one curve to the next: their depths.
// It is drawn from one end or, where uFlip is -1, from the other.
uniform vec2 uRow;
uniform float uFlip;
// The way to the camera, across and in depth.
uniform vec2 uToward;
// How much of each shape each curve has taken: a column for
// each curve, a row for each shape.
uniform highp sampler2D uShapes;
// The number of patents granted, a column for each year and a row for each
// field (data/patents.ts).
uniform highp sampler2D uPatents;
uniform float uT;
// The pointer on the field, how high it lifts and how far around it.
uniform vec3 uTouch;
uniform float uNear;
uniform float uAspect;
uniform vec2 uWave;
uniform float uEnd;
// The size of what is drawn on, in its own pixels.
uniform vec2 uSize;
out float vH;
out vec2 vP;
out float vEnd;
out float vEdge;
out float vFaint;
out vec2 vPitch;
float g(float x, float m, float s) {
	float d = (x - m) / s;
	return exp(-0.5 * d * d);
}
// Every shape has a third thing it depends on, set out in depth, so that no
// curve is the one in front of it scaled or shifted. Away from the reader is
// z = -1, as a page starts. None begins or ends in a wall, which would be all
// there is to see from that side: where a curve starts high, it climbs there.
//
// What a company is worth, by how much it has borrowed, across, as credit
// eases and tightens, in depth. Debt adds value up to a point, since interest
// is taken off before tax, and past it the strain of owing too much takes
// the value away quickly, down to a low rise: what lenders recover once the
// company is theirs. The best amount to borrow is a crest that winds, higher
// and further along while credit is easy and drawn back when it is tight.
float leverage(float x, float z) {
	float t = (x + 0.72) / 1.44;
	float credit = sin(4.3 * z + 0.9);
	float past = t - (0.47 + 0.2 * credit);
	float wide = 0.24 - 0.13 * smoothstep(-0.06, 0.06, past);
	float worth = (0.6 + 0.24 * credit) * g(past, 0.0, wide) + 0.1 * (1.0 - smoothstep(-0.1, 0.2, past)) + 0.17 * g(past, 0.33, 0.09);
	return worth * (0.55 + 0.45 * g(z, -0.05, 0.5)) * smoothstep(-0.2, 0.06, t) * (1.0 - smoothstep(1.0, 1.2, t)) * (1.0 - smoothstep(0.8, 1.0, abs(z)));
}
// A venture fund's value over its life, by quartile: every fund goes down
// first, the worst, in front, never quite come back, and the best, at the
// back, come out early and climb.
float jcurve(float x, float z) {
	float t = (x + 0.8) / 1.5;
	float q = smoothstep(0.85, -0.85, z);
	float dip = (0.19 - 0.09 * q) * g(t, 0.32 - 0.1 * q, 0.14);
	float rise = (0.04 + 0.78 * q * q) * pow(smoothstep(0.42 - 0.24 * q, 1.08, t), 1.7);
	return (0.24 - dip + rise) * (1.0 - smoothstep(0.82, 1.0, abs(z)));
}
// The risk of two holdings kept together, all of one at the left and all of
// the other at the right, by how alike they move. Moving as one, in front, a
// mix is as risky as its parts; the less alike they are, further back, the
// more of the risk cancels in between, until the right mix has almost none.
// The whole stands highest where the fold is deep and sinks toward the front
// and the back, so that no flat sheet faces the reader.
float pair(float x, float z) {
	float t = (x + 0.72) / 1.44;
	float alike = 1.0 - 1.94 * smoothstep(0.75, -0.35, z);
	float a = 0.44 * (1.0 - t);
	float b = 0.8 * t;
	float risk = sqrt(max(a * a + b * b + 2.0 * alike * a * b, 0.0));
	return risk * (0.3 + 0.7 * g(z, -0.3, 0.42)) * smoothstep(-0.2, 0.02, t) * (1.0 - smoothstep(0.98, 1.2, t)) * (1.0 - smoothstep(0.84, 1.0, abs(z)));
}
// Time on a page, from a phone's visitors in front to a computer's at the
// back: on a phone nearly all glance and leave within seconds, and the wider
// the screen the more of them stay a while over the work, and the longer.
float visits(float x, float z) {
	float t = (x + 0.72) / 1.44;
	float d = smoothstep(0.85, -0.85, z);
	float glance = (0.92 - 0.55 * d) * g(t, 0.09 + 0.03 * d, 0.05 + 0.015 * d);
	float linger = (0.06 + 0.52 * d) * g(t, 0.42 + 0.3 * d, 0.1 + 0.09 * d);
	return (glance + linger) * smoothstep(-0.1, 0.03, t) * (1.0 - smoothstep(0.82, 1.0, abs(z)));
}
// Retention over time, cohort after cohort, the newest in front: the share
// of each month's new users still there falls fast and then holds, higher
// for each newer cohort, which has fewer months to show.
float retention(float x, float z) {
	float t = (x + 0.36) / 1.12;
	float u = z * 0.5 + 0.5;
	float seen = 1.05 - 0.62 * u;
	float held = 0.07 + 0.3 * u * u;
	float kept = held + (0.86 - held) * exp(-(7.5 - 3.5 * u) * max(t, 0.0));
	return kept * smoothstep(-0.2, 0.02, t) * (1.0 - smoothstep(seen - 0.16, seen, t)) * (1.0 - smoothstep(0.86, 1.0, abs(z)));
}
// A page being read aloud: its lines in depth, the first at the back, and
// their words across, each a low block as long as the word. The word being
// heard stands highest, the ones just read sink behind it, and the ones to
// come wait near the floor.
float word(float t, float m, float half_) {
	float d = (t - m) / half_;
	return exp(-d * d * d * d);
}
float page(float x, float z) {
	float t = (x + 0.72) / 1.44;
	return word(z, -0.66, 0.13) * (0.15 * word(t, 0.12, 0.1) + 0.19 * word(t, 0.4, 0.13) + 0.17 * word(t, 0.64, 0.07) + 0.2 * word(t, 0.87, 0.11))
		+ word(z, -0.33, 0.13) * (0.21 * word(t, 0.1, 0.08) + 0.24 * word(t, 0.29, 0.07) + 0.31 * word(t, 0.53, 0.13) + 0.33 * word(t, 0.83, 0.13))
		+ word(z, 0.0, 0.13) * (0.4 * word(t, 0.1, 0.1) + 0.47 * word(t, 0.29, 0.06) + 0.62 * word(t, 0.57, 0.19) + 0.36 * word(t, 0.86, 0.07))
		+ word(z, 0.33, 0.13) * (0.24 * word(t, 0.16, 0.14) + 0.27 * word(t, 0.41, 0.07) + 0.28 * word(t, 0.64, 0.12) + 0.2 * word(t, 0.89, 0.09))
		+ word(z, 0.66, 0.13) * (0.15 * word(t, 0.08, 0.07) + 0.18 * word(t, 0.31, 0.12) + 0.15 * word(t, 0.56, 0.09));
}
// A start-up's chance of success, by the problem it takes on, across, and
// what it builds for it, in depth. Most pairs fail and lie near the floor.
// The first idea stands on a hill of its own, from which every small change
// leads down; the high peak is a different problem, across a valley, with
// lesser hills around the two.
float hill(vec2 p, vec2 at, vec2 size) {
	vec2 d = (p - at) / size;
	return exp(-0.5 * dot(d, d));
}
float venture(float x, float z) {
	vec2 p = vec2(x, z);
	float peak = 0.62 * hill(p, vec2(0.3, -0.16), vec2(0.085, 0.15)) + 0.3 * hill(p, vec2(0.27, -0.12), vec2(0.2, 0.32));
	float first = 0.44 * hill(p, vec2(-0.4, 0.14), vec2(0.11, 0.19));
	float lesser = 0.3 * hill(p, vec2(-0.14, -0.5), vec2(0.1, 0.15)) + 0.25 * hill(p, vec2(0.04, 0.5), vec2(0.1, 0.14))
		+ 0.21 * hill(p, vec2(0.62, 0.34), vec2(0.09, 0.16)) + 0.18 * hill(p, vec2(-0.66, -0.34), vec2(0.08, 0.17));
	float low = 0.07 * hill(p, vec2(0.0), vec2(0.5, 0.55));
	return (peak + first + lesser + low) * (1.0 - smoothstep(0.84, 1.0, abs(z)));
}
// What a legal claim may pay, for the legal notice, as trial nears: far
// from it, at the back, nearly every outcome is a settlement somewhere in
// the middle; as it nears, those thin out and what is left is nothing, for
// a claim that fails, or the full sum, for one that is won.
float claim(float x, float z) {
	float t = (x + 0.72) / 1.44;
	float near = smoothstep(-0.8, 0.8, z);
	float lose = (0.05 + 0.8 * near) * g(t, 0.04, 0.035);
	float settle = (0.6 - 0.48 * near) * g(t, 0.4 + 0.12 * near, 0.2 - 0.11 * near);
	float win = (0.02 + 0.5 * near * near) * g(t, 0.92, 0.035);
	return (lose + settle + win) * (1.0 - smoothstep(0.86, 1.0, abs(z)));
}
// How many patents the United States granted, from 1926 to 2021, across, by
// field, in depth, farming at the back and instruments in front. Machines
// lead for most of a century, over a plain that climbs slowly; then
// computing leaves the floor and passes everything, with communications, chips
// and medicine rising around it. A smooth curve runs through the years, and
// another through the fields.
float through(vec4 p, float f) {
	return p.y + 0.5 * f * (p.z - p.x + f * (2.0 * p.x - 5.0 * p.y + 4.0 * p.z - p.w + f * (3.0 * (p.y - p.z) + p.w - p.x)));
}
float granted(int field, int year) {
	return texelFetch(uPatents, clamp(ivec2(year, field), ivec2(0), ivec2(${patents[0].length - 1}, ${patents.length - 1})), 0).r;
}
float field(int k, int i, float f) {
	return through(vec4(granted(k, i - 1), granted(k, i), granted(k, i + 1), granted(k, i + 2)), f);
}
float inventions(float x, float z) {
	float t = (x + 0.84) / 1.28;
	float across = clamp(t, 0.0, 1.0) * ${patents[0].length - 1}.0;
	float deep = clamp((z + 0.72) / 1.44, 0.0, 1.0) * ${patents.length - 1}.0;
	int i = int(min(floor(across), ${patents[0].length - 2}.0));
	int k = int(min(floor(deep), ${patents.length - 2}.0));
	float f = across - float(i);
	float number = through(vec4(field(k - 1, i, f), field(k, i, f), field(k + 1, i, f), field(k + 2, i, f)), deep - float(k));
	return number / 80.0 * smoothstep(-0.12, 0.0, t) * (1.0 - smoothstep(1.0, 1.32, t)) * (1.0 - smoothstep(0.72, 1.0, abs(z)));
}
// What a share may be worth, by how likely a takeover bid is: the business
// on its own, a lognormal with a long tail of high values and a shoulder low
// down for a lawsuit lost, gives way to a peak at the bid's price as the bid
// grows likelier, further back. The whole stands highest in the middle of
// its depth and sinks gently toward the front and the back, so nothing ends
// in a cliff.
float value(float x, float z) {
	float p = smoothstep(0.6, -0.6, z);
	float a = max((x + 0.86) * 1.6, 0.001);
	float l = log(a) - 0.1;
	float alone = 0.98 * exp(-3.0 * l * l) / a * (1.0 - 0.75 * p);
	float suit = 0.2 * g(x, -0.66, 0.07) * (1.0 - p);
	float bid = (0.03 + 0.62 * p) * g(x, 0.42, 0.075 + 0.02 * p);
	return 1.4 * (alone + suit + bid) * g(z, -0.08, 0.5);
}
// The weight an argument carries, from its premises, in front, to its
// conclusion, at the back: four premises, some stronger than others, join
// two by two into the statements that follow from them, and those into one,
// the highest, which slopes away behind.
float argument(float x, float z) {
	float pairs = 0.42 * (1.0 - smoothstep(0.12, -0.42, z));
	float single = 0.17 * (1.0 - smoothstep(0.62, 0.12, z));
	float wide = 0.055 + 0.05 * smoothstep(0.5, -0.5, z);
	float left = 0.2 * g(x, -pairs - single, wide) + 0.27 * g(x, -pairs + single, wide);
	float right = 0.24 * g(x, pairs - single, wide) + 0.17 * g(x, pairs + single, wide);
	return (left + right) * (0.72 + 0.38 * g(z, -0.36, 0.22)) * smoothstep(-0.98, -0.42, z) * (1.0 - smoothstep(0.62, 1.0, z));
}
float height(float x, float z) {
	// The shapes at this depth, between the two curves nearest it.
	float f = clamp(z * 0.5 + 0.5, 0.0, 1.0) * ${SLICES - 1}.0;
	int k = int(min(floor(f), ${SLICES - 2}.0));
	float w[${SHAPES}];
	for (int i = 0; i < ${SHAPES}; i++) w[i] = mix(texelFetch(uShapes, ivec2(k, i), 0).r, texelFetch(uShapes, ivec2(k + 1, i), 0).r, f - float(k));
	float h = 0.0;
	if (w[0] != 0.0) h += w[0] * leverage(x, z);
	if (w[1] != 0.0) h += w[1] * jcurve(x, z);
	if (w[2] != 0.0) h += w[2] * pair(x, z);
	if (w[3] != 0.0) h += w[3] * visits(x, z);
	if (w[4] != 0.0) h += w[4] * retention(x, z);
	if (w[5] != 0.0) h += w[5] * page(x, z);
	if (w[6] != 0.0) h += w[6] * venture(x, z);
	if (w[7] != 0.0) h += w[7] * claim(x, z);
	if (w[8] != 0.0) h += w[8] * inventions(x, z);
	if (w[9] != 0.0) h += w[9] * value(x, z);
	if (w[10] != 0.0) h += w[10] * argument(x, z);
	h = max(h, 0.0);
	// It breathes, so nothing stands quite still.
	h *= 1.0 + 0.045 * sin(0.45 * uT + 2.4 * z);
	h += 0.014 * sin(0.7 * uT + 3.0 * x - 2.0 * z + 1.0) * smoothstep(0.0, 0.25, h);
	// The wave of a step, where it is in the chart.
	h += uWave.y * 0.1 * g(z * 0.5 + 0.5, uWave.x, 0.1) * (0.35 + h);
	// The curves rise toward the pointer, each by how near its crest is to
	// it on the screen, and a peak more than the floor.
	vec4 crest = uProj * uView * vec4(x * ${WIDE}, max(h, 0.009) * ${LIFT}, z * ${DEEP}, 1.0);
	vec2 d = (crest.xy / crest.w - uTouch.xy) * vec2(uAspect, 1.0) / uNear;
	h += uTouch.z * (0.6 + 0.8 * min(h, 1.0)) * exp(-0.5 * dot(d, d));
	return h;
}
// On the side toward the camera the chart sinks to its floor and then fades,
// as every shape does of itself at the front: a tall end standing against
// the reader would be all there is to see, and it comes no nearer from a
// corner than from the front.
float stand(vec2 p) {
	float near = dot(vec2(p.x * ${WIDE}, p.y * ${DEEP}), uToward);
	return height(p.x, p.y) * (1.0 - smoothstep(2.0, 2.95, near));
}
// Where a point of the surface falls on what is drawn on, in pixels.
vec2 screen(vec2 p) {
	vec4 c = uProj * uView * vec4(p.x * ${WIDE}, stand(p) * ${LIFT}, p.y * ${DEEP}, 1.0);
	return c.xy / c.w * 0.5 * uSize;
}
void main() {
	// Where on the floor: across the chart and into it.
	vec2 p = vec2(aP.x * uFlip, mix(uRow.x, uRow.y, aP.y));
	float near = dot(vec2(p.x * ${WIDE}, p.y * ${DEEP}), uToward);
	float h = stand(p);
	vH = h;
	vP = p;
	// It fades out toward its ends and at its very front and back too, and
	// is fainter far away.
	float u = p.y * 0.5 + 0.5;
	vEnd = 1.0 - smoothstep(uEnd, 1.0, abs(p.x));
	vEdge = min(1.0, u / 0.08) * min(1.0, (1.0 - u) / 0.08) * (1.0 - smoothstep(2.3, 3.05, near));
	vFaint = 0.75 + 0.25 * clamp(dot(p, uToward), -1.0, 1.0);
	gl_Position = uProj * uView * vec4(p.x * ${WIDE}, h * ${LIFT}, p.y * ${DEEP}, 1.0);
	// How many pixels lie between neighbouring curves here, and between
	// neighbouring lines across them, measured square to each. Worked out
	// from the surface itself at every corner, it changes smoothly along a
	// line; taken from the screen derivatives it jumped from one triangle to
	// the next, and a line on a steep face came out jagged.
	vec2 here = gl_Position.xy / gl_Position.w * 0.5 * uSize;
	vec2 along = (screen(p + vec2(0.004, 0.0)) - here) / 0.004;
	vec2 into = (screen(p + vec2(0.0, 0.004)) - here) / 0.004;
	float area = abs(along.x * into.y - along.y * into.x);
	vPitch = vec2(area / max(length(along), 1e-4) * ${(2 / (SLICES - 1)).toFixed(6)}, area / max(length(into), 1e-4) / ${HATCH}.0);
}`;

const sliceFragment = `#version 300 es
precision highp float;
in float vH;
in vec2 vP;
in float vEnd;
in float vEdge;
in float vFaint;
in vec2 vPitch;
uniform float uFlare;
out vec4 colour;
vec3 ramp(float h) {
	vec3 c0 = vec3(0.72, 0.73, 0.93), c1 = vec3(0.62, 0.57, 0.94), c2 = vec3(0.9, 0.47, 0.7);
	vec3 c3 = vec3(1.0, 0.52, 0.39), c4 = vec3(1.0, 0.68, 0.32), c5 = vec3(1.0, 0.89, 0.66);
	if (h < 0.2) return mix(c0, c1, h / 0.2);
	if (h < 0.42) return mix(c1, c2, (h - 0.2) / 0.22);
	if (h < 0.64) return mix(c2, c3, (h - 0.42) / 0.22);
	if (h < 0.84) return mix(c3, c4, (h - 0.64) / 0.2);
	return mix(c4, c5, min(1.0, (h - 0.84) / 0.16));
}
void main() {
	float h = clamp(vH + 0.06 * uFlare, 0.0, 1.0);
	// The curves: which one this point lies past, and pixels to the nearest.
	float s = (vP.y * 0.5 + 0.5) * ${SLICES - 1}.0;
	float w = 1.0 / max(vPitch.x, 1e-3);
	float px = abs(fract(s + 0.5) - 0.5) / w;
	// A hairline along each, a little hotter than the surface under it. Where
	// they crowd closer than the line is wide, they even out.
	float line = mix(1.0 - smoothstep(0.65, 1.15, px), min(1.0, 1.8 * w), smoothstep(0.3, 0.6, w));
	vec3 lineColour = ramp(min(1.0, h * 1.1 + 0.1));
	float lineAlpha = mix(0.5, 0.9, smoothstep(0.02, 0.4, h));
	// The surface: solid wherever it stands clear of the floor, so that
	// nothing behind it shows through, coloured toward the peaks, and a shade
	// deeper just past each curve, as if each stood on a sheet of its own.
	float past = fract(s);
	vec3 fill = ramp(h * (1.0 - 0.1 * past));
	float fillAlpha = smoothstep(0.012, 0.085, vH);
	float a = fillAlpha + (1.0 - fillAlpha) * line * lineAlpha;
	vec3 c = mix(fill, lineColour, line * lineAlpha / max(a, 1e-4));
	// Far away it pales into the haze instead of thinning.
	c = mix(vec3(0.86, 0.85, 0.97), c, vFaint);
	a *= vEnd * vEdge;
	colour = vec4(c * a, a);
}`;

// The same surface printed on the paper (--paper and --ink in the styles).
const inkFragment = `#version 300 es
precision highp float;
in float vH;
in vec2 vP;
in float vEnd;
in float vEdge;
in float vFaint;
in vec2 vPitch;
uniform float uPx;
// The part of the canvas the print shows in, its left, foot, right and top,
// and how far in from each of those it fades into the paper, all in pixels.
uniform vec4 uWin;
uniform vec4 uFade;
out vec4 colour;
void main() {
	vec3 paper = vec3(0.9529, 0.9294, 0.8824), ink = vec3(0.1647, 0.1294, 0.1059);
	float h = clamp(vH, 0.0, 1.0);
	// The curves drawn, and pixels of the page to the nearest.
	float s = (vP.y * 0.5 + 0.5) * ${(SLICES - 1) / INK_EVERY}.0;
	float w = uPx / max(vPitch.x * ${INK_EVERY}.0, 1e-3);
	// Where the surface is seen nearly edge on the curves crowd, and are
	// drawn fainter, so that they shade it without blotting.
	float line = (1.0 - smoothstep(0.28, 0.62, abs(fract(s + 0.5) - 0.5) / w)) * (1.0 - 0.8 * smoothstep(0.22, 0.5, w));
	// Across them, fainter lines where the chart stands high, so a peak
	// reads as shaded.
	float across = vP.x * ${HATCH}.0;
	float wide = uPx / max(vPitch.y, 1e-3);
	float off = abs(fract(across) - 0.5) / wide;
	float hatch = (1.0 - smoothstep(0.2, 0.75, off)) * smoothstep(0.04, 0.32, h) * (1.0 - 0.8 * smoothstep(0.22, 0.5, wide));
	float mark = max(line * 0.92, hatch * 0.4) * vFaint * vEdge;
	// The surface hides what lies behind it.
	vec2 q = gl_FragCoord.xy;
	float shown = smoothstep(uWin.x, uWin.x + uFade.x, q.x) * (1.0 - smoothstep(uWin.z - uFade.z, uWin.z, q.x)) * smoothstep(uWin.y, uWin.y + uFade.y, q.y) * (1.0 - smoothstep(uWin.w - uFade.w, uWin.w, q.y));
	colour = vec4(mix(paper, ink, mark) * vEnd, vEnd) * shown;
}`;

// One triangle over the whole target, for the blur.
const fullVertex = `#version 300 es
out vec2 vUV;
void main() {
	vUV = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	gl_Position = vec4(vUV * 2.0 - 1.0, 0.0, 1.0);
}`;

// Half of a Gaussian blur, along uStep; the second half, drawn to the
// screen, also lifts the colour, sets how strong the glow is and breaks up
// its banding with a little noise.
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
	for (int i = -7; i <= 7; i++) {
		float w = exp(-float(i * i) / 24.0);
		sum += texture(uTex, vUV + uStep * float(i)) * w;
		total += w;
	}
	vec4 c = sum / total;
	if (uGlow > 0.0) {
		vec3 straight = c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
		straight = clamp(mix(vec3(dot(straight, vec3(0.2126, 0.7152, 0.0722))), straight, 1.25), 0.0, 1.0);
		float a = min(1.0, c.a * uGlow);
		float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
		c = vec4((straight + noise / 160.0) * a, a);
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
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
// How much of the way a value eases toward another in dt seconds, getting
// within a third of it in `time`.
const ease = (dt: number, time: number) => 1 - Math.exp(-dt / time);

// The matrix, by columns, of a camera at eye looking at target.
const lookAt = (eye: Vec3, target: Vec3) => {
	const z = unit(sub(eye, target));
	const x = unit(cross([0, 1, 0], z));
	const y = cross(z, x);
	return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
};

// The matrix of a perspective that takes in `spread` of height for each unit
// of distance either side of its middle, which stands at the share `at` of
// the height from the top and the share `side` of the width from the left,
// rather than at half of each.
const perspective = (aspect: number, at: number, side: number, spread: number, near = 0.1, far = 100) => {
	const height = 2 * near * spread;
	const width = aspect * height;
	const top = height / 2 + (at - 0.5) * height;
	const bottom = top - height;
	return new Float32Array([
		(2 * near) / width, 0, 0, 0,
		0, (2 * near) / height, 0, 0,
		1 - 2 * side, (top + bottom) / height, -(far + near) / (far - near), -1,
		0, 0, (-2 * far * near) / (far - near), 0,
	]);
};

const still = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 959.98px)");
const root = document.documentElement;
const start = performance.now();
const now = () => (performance.now() - start) / 1000;

// What the person is doing.
const page = {
	// The shape shown, the way the last step went and when it was taken. A
	// page without sentences names its own shape (data-chart); the others
	// start on the opening's.
	slide: Number(document.querySelector<HTMLElement>("[data-chart]")?.dataset.chart ?? document.querySelector<HTMLElement>(".slide")?.dataset.shape ?? 0),
	by: 1,
	stepped: -Infinity,
	steps: 0,
	// The sentence a hovered tick leads to, or -1.
	hint: -1,
	// The pointer: where it is, how far it has travelled in all, whether it is
	// there at all.
	x: 0,
	y: 0,
	travelled: 0,
	there: false,
	moved: -Infinity,
	touch: false,
	// A push from scrolling.
	push: 0,
	pushes: 0,
};

const point = (x: number, y: number, touch: boolean) => {
	if (page.there) page.travelled += Math.hypot(x - page.x, y - page.y);
	page.x = x;
	page.y = y;
	page.there = true;
	page.touch = touch;
	page.moved = now();
};
addEventListener("pointermove", (event) => point(event.clientX, event.clientY, event.pointerType !== "mouse"), { passive: true });
// A finger's pointer events stop once the browser takes the gesture for a
// scroll; its touch events go on.
addEventListener("touchmove", (event) => point(event.touches[0].clientX, event.touches[0].clientY, true), { passive: true });
root.addEventListener("pointerleave", () => (page.there = false));
document.addEventListener("deck:step", (event) => {
	const { to, by } = (event as CustomEvent<{ to: number; by: number }>).detail;
	page.slide = ((to % SHAPES) + SHAPES) % SHAPES;
	page.by = by < 0 ? -1 : 1;
	page.stepped = now();
	page.steps++;
	page.hint = -1;
});
document.addEventListener("deck:hint", (event) => {
	const { to } = (event as CustomEvent<{ to: number }>).detail;
	page.hint = to < 0 ? -1 : to % SHAPES;
	page.moved = now();
});
document.addEventListener("deck:nudge", (event) => {
	page.push = clamp((event as CustomEvent<{ by: number }>).detail.by, -80, 80);
	page.pushes++;
	page.moved = now();
});

// Where the print stands on its canvas, as scripts/plate.ts says: the box it
// is laid out in (left, top, width and height, as shares of the canvas), the
// share of that box's height its middle stands at, the share of the canvas's
// width it stands at where that is not the middle of the box, how much
// smaller it is drawn, and how far in from the box's left, top, right and
// foot it fades into the paper, as shares of the box.
export type Print = { box: [number, number, number, number]; at: number; side?: number; zoom: number; fade: [number, number, number, number] };
let printed: Print | undefined;
export const print = (to: Print) => {
	printed = to;
	page.moved = now();
};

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

// A target to draw into off screen.
const target = (gl: WebGL2RenderingContext, width: number, height: number) => {
	const texture = gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const buffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	return {
		texture,
		buffer,
		width,
		height,
		drop: () => {
			gl.deleteTexture(texture);
			gl.deleteFramebuffer(buffer);
		},
	};
};
type Target = ReturnType<typeof target>;

// Each curve's place in depth: -1 the farthest and 1 the nearest, as a page
// starts.
const depths = Float32Array.from({ length: SLICES }, (_, k) => (k / (SLICES - 1)) * 2 - 1);

// The shape: every curve heads for one sentence's shape, and holds a weight
// for each shape that springs toward it. A step sends a wave through the
// stack, and a curve takes the new shape when the wave reaches it, so the
// change flows from one end to the other. It starts flat, and the first wave
// raises the shape.
const goals = new Uint8Array(SLICES).fill(SHAPES);
const weights = new Float32Array(SLICES * SHAPES);
const speeds = new Float32Array(SLICES * SHAPES);
let steps = page.steps;
let sweep = 0;
let flare = 0;
// How far the whole chart leans toward each shape, for a hovered
// tick, and every curve's weights with the lean taken in, a row for each
// shape, as the shaders read them.
const lean = new Float32Array(SHAPES);
const leaning = new Float32Array(SHAPES);
const mixed = new Float32Array(SHAPES * SLICES);
// The camera's rise and distance, sprung toward the sentence's pose.
const camera = { rise: POSES[page.slide][0], reach: POSES[page.slide][1], rising: 0, reaching: 0 };
let pushes = page.pushes;
// The turn: how far round the camera stands, how fast it is going and which
// way it goes by itself; whether it is held, and where the pointer and the
// turn were when it was taken hold of. A page come to from another of the
// site's takes up that page's turn (carry.ts).
const spin = { angle: kept?.spin?.[0] ?? START, rate: 0, way: kept?.spin?.[1] ?? 1, was: 0, held: false, grip: 0, from: 0 };
spin.was = spin.angle;
carry(() => ({ spin: [Number((spin.angle % (2 * Math.PI)).toFixed(4)), spin.way] }));
// The pointer on the chart: where, on the plane through the chart's middle
// that faces the camera, in the chart's own measure, and how far around it
// the lift reaches; how far it lifts the curves, how much it is moving, from
// 0 to 1, and how far it turns and raises the camera; each with the speed
// it is changing at, where it is sprung.
const touch = { x: 0, y: 0, dx: 0, dy: 0, near: 0, lift: 0, lifting: 0, stir: 0, turn: 0, turning: 0, rise: 0, rising: 0 };
let travelled = page.travelled;

// A step, a moving pointer or a held chart keeps the fields drawing at the
// screen's rate.
const busy = () => spin.held || now() - Math.max(page.stepped, page.moved) < 2.5;

// The shape as it stands once a step is over.
const settle = () => {
	goals.fill(page.slide);
	weights.fill(0);
	speeds.fill(0);
	for (let k = 0; k < SLICES; k++) weights[k * SHAPES + page.slide] = 1;
	steps = page.steps;
	sweep = 1;
	flare = 0;
	lean.fill(0);
	leaning.fill(0);
	[camera.rise, camera.reach] = POSES[page.slide];
	camera.rising = camera.reaching = 0;
};

const advance = (seconds: number, dt: number) => {
	if (steps !== page.steps) {
		steps = page.steps;
		sweep = 0;
		flare = 1;
		// The camera pushes in as the chart swings on.
		camera.reaching -= 0.55;
		if (Math.abs(spin.rate) < SWING) spin.rate = clamp(spin.rate + page.by * KICK, -SWING, SWING);
	}
	// A scroll lifts the camera a little and never turns the chart: a
	// trackpad sends dozens for one flick, which spun it right round.
	if (pushes !== page.pushes) {
		pushes = page.pushes;
		camera.rising += Math.abs(page.push) * 0.0004;
	}
	sweep = Math.min(1, sweep + dt / SWEEP);
	flare *= Math.exp(-dt / 0.7);
	for (let k = 0; k < SLICES; k++) {
		const u = depths[k] * 0.5 + 0.5;
		// Forward, the wave runs from the front of the chart to the back.
		if ((page.by > 0 ? 1 - u : u) <= sweep) goals[k] = page.slide;
		for (let i = 0; i < SHAPES; i++) {
			const n = k * SHAPES + i;
			const goal = goals[k] === i ? 1 : 0;
			if (weights[n] === goal && speeds[n] === 0) continue;
			// A shape rises with a little spring in it and falls without.
			[weights[n], speeds[n]] = spring(weights[n], speeds[n], goal, 34, goal > weights[n] ? 0.62 : 1, dt);
			if (Math.abs(weights[n] - goal) < 1e-4 && Math.abs(speeds[n]) < 1e-4) {
				weights[n] = goal;
				speeds[n] = 0;
			}
		}
	}
	// What the pointer does starts and stops slowly, on springs with no
	// bounce in them: the lean of a hovered tick, and the camera
	// turning and rising a little with the pointer.
	for (let i = 0; i < SHAPES; i++) [lean[i], leaning[i]] = spring(lean[i], leaning[i], page.hint === i && i !== page.slide ? LEAN : 0, 16, 1, dt);
	const mouse = page.there && !page.touch;
	[touch.turn, touch.turning] = spring(touch.turn, touch.turning, mouse && !spin.held ? (page.x / innerWidth - 0.5) * -0.22 : touch.turn, 9, 1, dt);
	[touch.rise, touch.rising] = spring(touch.rise, touch.rising, mouse ? (page.y / innerHeight - 0.5) * 0.08 : 0, 9, 1, dt);
	const [rise, reach] = POSES[page.slide];
	[camera.rise, camera.rising] = spring(camera.rise, camera.rising, rise + 0.02 * Math.sin(seconds / 4.6), 11, 0.8, dt);
	[camera.reach, camera.reaching] = spring(camera.reach, camera.reaching, reach, 16, 0.75, dt);
	// Held, the turn is the hand's; let go, it runs on and eases to its own
	// pace.
	if (!spin.held) {
		spin.rate += (spin.way * TURN - spin.rate) * ease(dt, 0.9);
		spin.angle += spin.rate * dt;
	}
};
// The speed of a turn made by hand, read off it frame by frame and smoothed.
const follow = (dt: number) => {
	if (spin.held && dt > 0) spin.rate += (clamp((spin.angle - spin.was) / Math.max(dt, 1 / 240), -THROW, THROW) - spin.rate) * ease(dt, 0.1);
	spin.was = spin.angle;
};

// One canvas the chart is drawn on.
type Field = {
	shown: boolean;
	inked: boolean;
	// Finds where the field is on the screen and moves the chart toward its
	// place in it, over dt seconds, or at once where none are given.
	place: (dt?: number) => void;
	holds: (x: number, y: number) => boolean;
	// Its box, its width over its height, the height in the chart's measure
	// that half of it shows at the chart's middle, and where that middle
	// stands in it, from -1 at the foot to 1 at the top and from -1 at the
	// left to 1 at the right.
	plane: () => { box: DOMRect; aspect: number; half: number; mid: number; across: number };
	draw: (seconds: number) => void;
};
const fields: Field[] = [];

// Where the pointer is on the chart, read on the field it is over. The lift
// glides after it; with nothing lifted yet, it starts under the pointer.
const aim = (dt: number) => {
	const step = Math.min(dt, 0.05);
	const recent = page.there && now() - page.moved < (page.touch ? 1.2 : 6);
	const under = recent ? fields.find((field) => field.shown && field.holds(page.x, page.y)) : undefined;
	if (under) {
		const { box, aspect, half, mid, across } = under.plane();
		const x = (((page.x - box.left) / box.width) * 2 - 1 - across) * half * aspect;
		const y = (1 - ((page.y - box.top) / box.height) * 2 - mid) * half;
		touch.near = 0.19 * half;
		if (touch.lift < 0.004) {
			touch.x = x;
			touch.y = y;
			touch.dx = touch.dy = 0;
		} else {
			[touch.x, touch.dx] = spring(touch.x, touch.dx, x, 34, 1, step);
			[touch.y, touch.dy] = spring(touch.y, touch.dy, y, 34, 1, step);
		}
	}
	// It lifts a little more while the pointer moves and eases off when it
	// rests. How much the pointer is moving is taken frame by frame and
	// smoothed, so that no single move of it shows.
	const speed = dt > 0 ? (page.travelled - travelled) / Math.max(dt, 1 / 240) : 0;
	travelled = page.travelled;
	touch.stir += (Math.min(1, speed / 1200) - touch.stir) * ease(step, 0.5);
	[touch.lift, touch.lifting] = spring(touch.lift, touch.lifting, under ? 0.11 + 0.07 * touch.stir : 0, 12, 1, step);
};

// Every curve's weights as the shaders read them.
const blend = () => {
	const rest = 1 - lean.reduce((sum, part) => sum + part, 0);
	for (let k = 0; k < SLICES; k++) for (let i = 0; i < SHAPES; i++) mixed[i * SLICES + k] = weights[k * SHAPES + i] * rest + lean[i];
};

let frame = 0;
let last = -Infinity;
const show = (seconds: number) => {
	blend();
	for (const field of fields) if (field.shown) field.draw(seconds);
};
const loop = (time: number) => {
	frame = requestAnimationFrame(loop);
	if (!busy() && time - last < 1000 / 30 - 4) return;
	const dt = Math.min((time - last) / 1000, 0.05);
	last = time;
	const seconds = now();
	for (const field of fields) if (field.shown) field.place(dt);
	// Springs in two halves, to stay steady at 30 frames a second.
	advance(seconds, dt / 2);
	advance(seconds, dt / 2);
	follow(dt);
	aim(dt);
	show(seconds);
};
// Still, for less motion: the shape stands as it does once a step is over.
const once = () => {
	settle();
	for (const field of fields) if (field.shown) field.place();
	show(0);
};
const run = () => {
	cancelAnimationFrame(frame);
	frame = 0;
	if (!fields.some((field) => field.shown)) return;
	if (still.matches) once();
	else {
		last = performance.now() - 1000 / 30;
		frame = requestAnimationFrame(loop);
	}
};
still.addEventListener("change", run);
// For less motion, a step still changes the shape, at once.
document.addEventListener("deck:step", () => {
	if (still.matches) once();
});

// A mouse's button held down on either chart takes hold of it, wherever
// there is no text to select and nothing to press, and a drag turns it. The
// root's class keeps the drag from selecting text on its way.
addEventListener("pointerdown", (event) => {
	if (event.pointerType !== "mouse" || event.button !== 0 || !(event.target instanceof Element)) return;
	if (event.target.closest(`a, button, ${TEXT}`)) return;
	if (!fields.some((field) => field.shown && field.holds(event.clientX, event.clientY))) return;
	spin.held = true;
	spin.grip = event.clientX;
	spin.from = spin.angle;
	root.classList.add("is-turning");
});
const release = () => {
	if (!spin.held) return;
	spin.held = false;
	// It goes on the way it was thrown.
	if (Math.abs(spin.rate) > TURN) spin.way = spin.rate < 0 ? -1 : 1;
	page.moved = now();
	root.classList.remove("is-turning");
};
addEventListener(
	"pointermove",
	(event) => {
		if (!spin.held) return;
		if (!(event.buttons & 1)) return release();
		// The near side of the chart goes the way the hand does.
		spin.angle = spin.from - (event.clientX - spin.grip) * DRAG;
		if (still.matches) show(0);
	},
	{ passive: true },
);
for (const type of ["pointerup", "pointercancel", "blur"]) addEventListener(type, release);

const heat = (field: HTMLElement) => {
	const canvas = field.querySelector<HTMLCanvasElement>("canvas.heat");
	if (!canvas) return;
	// The print on the paper.
	const inked = field.classList.contains("plate-field");
	const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
	if (!gl) {
		field.classList.add("no-heat");
		return;
	}

	// Everything the context holds, made again if it is lost.
	let slices: WebGLProgram;
	let blur: WebGLProgram;
	let strip: WebGLVertexArrayObject;
	let empty: WebGLVertexArrayObject;
	let shapes: WebGLTexture;
	let small: Target | null = null;
	let spare: Target | null = null;
	const where: Record<string, WebGLUniformLocation | null> = {};
	const build = () => {
		slices = program(gl, sliceVertex, inked ? inkFragment : sliceFragment);
		blur = program(gl, fullVertex, blurFragment);
		for (const name of ["uProj", "uView", "uRow", "uFlip", "uToward", "uShapes", "uT", "uTouch", "uNear", "uAspect", "uWave", "uEnd", "uSize", "uFlare", "uPx", "uWin", "uFade"]) where[name] = gl.getUniformLocation(slices, name);
		gl.useProgram(slices);
		gl.uniform1i(gl.getUniformLocation(slices, "uPatents"), 2);
		for (const name of ["uTex", "uStep", "uGlow"]) where[name] = gl.getUniformLocation(blur, name);
		// One band of the surface: a strip of points along it, each on the curve
		// behind it and the curve in front.
		const points = new Float32Array((PIECES + 1) * 4);
		for (let i = 0; i <= PIECES; i++) points.set([(i / PIECES) * 2 - 1, 0, (i / PIECES) * 2 - 1, 1], i * 4);
		strip = gl.createVertexArray();
		gl.bindVertexArray(strip);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
		const position = gl.getAttribLocation(slices, "aP");
		gl.enableVertexAttribArray(position);
		gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
		empty = gl.createVertexArray();
		gl.bindVertexArray(null);
		// The curves' weights and the patents, read point by point, so never
		// smoothed.
		const table = (unit: number) => {
			const texture = gl.createTexture();
			gl.activeTexture(unit);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
			for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
			return texture;
		};
		shapes = table(gl.TEXTURE1);
		table(gl.TEXTURE2);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, patents[0].length, patents.length, 0, gl.RED, gl.FLOAT, new Float32Array(patents.flat()));
		gl.disable(gl.DEPTH_TEST);
		gl.clearColor(0, 0, 0, 0);
		small = spare = null;
	};

	// Where the chart stands: read from the field's styles when it is sized
	// and at every step, or for the print taken from plate.ts, and measured
	// against the element the styles name on every frame, since the page
	// around it can move without the field changing size. What is asked is
	// the goal: the chart's middle as shares of the field's height and width,
	// and the height in the chart's measure that half the field shows, before
	// the camera's own distance. The chart is drawn at `set`, which moves to
	// the goal on springs with no bounce, and the print's window with it.
	const goal = { at: 0.57, side: 0.5, scale: 1, win: [0, 0, 1, 1, 0, 0, 0, 0] };
	const set = { at: 0.57, side: 0.5, scale: 1, win: [0, 0, 1, 1, 0, 0, 0, 0] };
	const going = { at: 0, side: 0, scale: 0, win: [0, 0, 0, 0, 0, 0, 0, 0] };
	let placed = false;
	let y = 0.57;
	let zoom = 1;
	let anchor: Element | null = null;
	let box = field.getBoundingClientRect();
	const read = () => {
		const style = getComputedStyle(field);
		const side = parseFloat(style.getPropertyValue("--heat-x"));
		y = parseFloat(style.getPropertyValue("--heat-y")) || 0.57;
		zoom = parseFloat(style.getPropertyValue("--heat-zoom")) || 1;
		goal.side = Number.isNaN(side) ? 0.5 : side;
		const selector = style.getPropertyValue("--heat-anchor").trim().replace(/^["']|["']$/g, "");
		anchor = selector && selector !== "none" ? (field.closest(".halves") ?? document).querySelector(selector) : null;
	};
	// Far enough to see the chart across a box of this shape.
	const scale = (aspect: number, zoom: number) => (VIEW / (2 * Math.max(aspect, 0.55))) * zoom;
	const place = (dt?: number) => {
		box = field.getBoundingClientRect();
		const aspect = canvas.width / Math.max(canvas.height, 1);
		if (inked && printed) {
			const [left, top, wide, tall] = printed.box;
			goal.at = top + printed.at * tall;
			goal.side = printed.side ?? left + wide / 2;
			goal.scale = scale((aspect * wide) / Math.max(tall, 1e-4), printed.zoom) / Math.max(tall, 1e-4);
			const [fadeLeft, fadeTop, fadeRight, fadeFoot] = printed.fade;
			goal.win = [left, top, left + wide, top + tall, fadeLeft * wide, fadeTop * tall, fadeRight * wide, fadeFoot * tall];
		} else {
			const top = anchor?.getBoundingClientRect().top;
			goal.at = top !== undefined && box.height > 0 ? (top - box.top) / box.height + y : y;
			goal.scale = scale(aspect, zoom);
		}
		const step = placed && dt !== undefined && !still.matches ? Math.min(dt, 0.05) : 0;
		placed = true;
		for (const key of ["at", "side", "scale"] as const) {
			if (step) [set[key], going[key]] = spring(set[key], going[key], goal[key], GLIDE, 1, step);
			else [set[key], going[key]] = [goal[key], 0];
		}
		// The window's edges soften at once as it leaves the seam, and stay
		// soft until it is back there, so its cut edge is never seen moving.
		for (let i = 0; i < 8; i++) {
			const stiff = i < 4 ? GLIDE : goal.win[i] > set.win[i] ? GLIDE * 8 : GLIDE / 3;
			if (step) [set.win[i], going.win[i]] = spring(set.win[i], going.win[i], goal.win[i], stiff, 1, step);
			else [set.win[i], going.win[i]] = [goal.win[i], 0];
		}
	};
	const plane = () => ({ box, aspect: canvas.width / Math.max(canvas.height, 1), half: set.scale * camera.reach, mid: 1 - 2 * set.at, across: 2 * set.side - 1 });

	// Draws the surface band by band, the farthest first, since it is not
	// opaque and nothing sorts it for us: bands from both ends of the chart
	// toward the camera's own, and each band from both of its ends toward the
	// camera, so nothing is ever drawn before what lies behind it, from
	// whichever side it is seen.
	const drawChart = (seconds: number, proj: Float32Array, view: Float32Array, eye: Vec3, turn: number, width: number, height: number) => {
		const { aspect, half, mid, across } = plane();
		gl.useProgram(slices);
		gl.bindVertexArray(strip);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, shapes);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, SLICES, SHAPES, 0, gl.RED, gl.FLOAT, mixed);
		gl.uniform1i(where.uShapes, 1);
		gl.uniformMatrix4fv(where.uProj, false, proj);
		gl.uniformMatrix4fv(where.uView, false, view);
		gl.uniform2f(where.uToward, Math.sin(turn), Math.cos(turn));
		gl.uniform1f(where.uT, seconds);
		gl.uniform3f(where.uTouch, across + touch.x / (half * aspect), mid + touch.y / half, touch.lift);
		gl.uniform1f(where.uNear, (touch.near || 0.19 * half) / half);
		gl.uniform1f(where.uAspect, aspect);
		gl.uniform2f(where.uWave, page.by > 0 ? 1 - sweep : sweep, Math.sin(Math.PI * sweep));
		gl.uniform1f(where.uEnd, inked ? 0.8 : 0.74);
		gl.uniform2f(where.uSize, width, height);
		gl.uniform1f(where.uFlare, flare);
		gl.uniform1f(where.uPx, canvas.width / Math.max(field.clientWidth, 1));
		// The print's window, measured from the canvas's foot as the shader
		// counts, each fade at least half a pixel deep.
		const [left, top, right, foot, fadeLeft, fadeTop, fadeRight, fadeFoot] = set.win;
		gl.uniform4f(where.uWin, left * canvas.width, (1 - foot) * canvas.height, right * canvas.width, (1 - top) * canvas.height);
		gl.uniform4f(where.uFade, Math.max(fadeLeft * canvas.width, 0.5), Math.max(fadeFoot * canvas.height, 0.5), Math.max(fadeRight * canvas.width, 0.5), Math.max(fadeTop * canvas.height, 0.5));
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		// The band and the piece the camera stands over, or the end nearest it.
		const own = clamp(Math.round(((eye[2] / DEEP) * 0.5 + 0.5) * (SLICES - 1)), 0, SLICES - 1);
		const piece = clamp(Math.round(((eye[0] / WIDE) * 0.5 + 0.5) * PIECES), 0, PIECES);
		const band = (k: number) => {
			gl.uniform2f(where.uRow, depths[k], depths[k + 1]);
			gl.uniform1f(where.uFlip, 1);
			if (piece > 0) gl.drawArrays(gl.TRIANGLE_STRIP, 0, (piece + 1) * 2);
			gl.uniform1f(where.uFlip, -1);
			if (piece < PIECES) gl.drawArrays(gl.TRIANGLE_STRIP, 0, (PIECES - piece + 1) * 2);
		};
		for (let k = 0; k < own; k++) band(k);
		for (let k = SLICES - 2; k >= own; k--) band(k);
	};

	const pass = (from: Target, step: [number, number], glow: number) => {
		gl.useProgram(blur);
		gl.bindVertexArray(empty);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, from.texture);
		gl.uniform1i(where.uTex, 0);
		gl.uniform2f(where.uStep, step[0], step[1]);
		gl.uniform1f(where.uGlow, glow);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	const draw = (seconds: number) => {
		if (gl.isContextLost() || !canvas.width) return;
		const { aspect, half } = plane();
		// The print is seen from where the field's chart is seen from,
		// through a longer lens, so that the two differ in size and place
		// alone: from its own distance, nearer on a phone by three times,
		// the same turn read as another.
		const ground = inked ? fields.find((other) => !other.inked && other.shown) : undefined;
		const distance = (ground ? ground.plane().half : half) / Math.tan(FOV / 2);
		const lens = perspective(aspect, set.at, set.side, half / distance);
		// A page that scrolls turns the chart a little with the scroll.
		const turn = spin.angle + touch.turn + Math.sin((scrollY / Math.max(innerHeight, 1)) * 1.6) * 0.22;
		const rise = clamp(camera.rise + touch.rise, 0.2, 0.75);
		const middle: Vec3 = [0, 0.3 * LIFT, 0];
		const eye: Vec3 = [Math.sin(turn) * Math.cos(rise) * distance, middle[1] + Math.sin(rise) * distance, Math.cos(turn) * Math.cos(rise) * distance];
		const view = lookAt(eye, middle);

		if (inked) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clear(gl.COLOR_BUFFER_BIT);
			drawChart(seconds, lens, view, eye, turn, canvas.width, canvas.height);
			return;
		}
		const w = Math.max(1, Math.round(canvas.width / 4));
		const h = Math.max(1, Math.round(canvas.height / 4));
		if (!small || small.width !== w || small.height !== h) {
			small?.drop();
			spare?.drop();
			small = target(gl, w, h);
			spare = target(gl, w, h);
		}
		// The glow: the curves small, blurred across, then down onto the screen
		// under the curves themselves.
		gl.bindFramebuffer(gl.FRAMEBUFFER, small.buffer);
		gl.viewport(0, 0, w, h);
		gl.clear(gl.COLOR_BUFFER_BIT);
		drawChart(seconds, lens, view, eye, turn, w, h);
		gl.bindFramebuffer(gl.FRAMEBUFFER, spare!.buffer);
		gl.disable(gl.BLEND);
		pass(small, [1.6 / w, 0], 0);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		pass(spare!, [0, 1.6 / h], 0.5 + 0.3 * flare);
		drawChart(seconds, lens, view, eye, turn, canvas.width, canvas.height);
	};

	const self: Field = {
		shown: false,
		inked,
		place,
		// The print is only where its window is.
		holds: (x, y) => {
			const [left, top, right, foot] = inked ? set.win : [0, 0, 1, 1];
			return x >= box.left + left * box.width && x <= box.left + right * box.width && y >= box.top + top * box.height && y <= box.top + foot * box.height;
		},
		plane,
		draw,
	};

	const fit = () => {
		if (!field.clientWidth || !field.clientHeight) return;
		// No more than twice the field's size, and on a phone or a tablet,
		// where the field is the whole screen, no more points than it can
		// draw the chart over at the screen's rate.
		// The print is small and all hairlines, which go soft drawn at less
		// than the screen's own density: a phone's is three.
		const most = narrow.matches ? Math.sqrt(PIXELS / (field.clientWidth * field.clientHeight)) : 2;
		const dpr = inked ? Math.min(devicePixelRatio || 1, 3) : Math.min(devicePixelRatio || 1, 2, most);
		canvas.width = Math.max(1, Math.round(field.clientWidth * dpr));
		canvas.height = Math.max(1, Math.round(field.clientHeight * dpr));
		read();
		place();
		if (!self.shown) return;
		if (still.matches) once();
		else {
			blend();
			draw(now());
		}
	};

	try {
		build();
	} catch {
		field.classList.add("no-heat");
		return;
	}
	// The print before the field it may lie over.
	if (inked) fields.unshift(self);
	else fields.push(self);
	let seen = false;
	canvas.addEventListener("webglcontextlost", (event) => {
		event.preventDefault();
		self.shown = false;
		run();
	});
	canvas.addEventListener("webglcontextrestored", () => {
		build();
		self.shown = seen;
		fit();
		run();
	});
	new ResizeObserver(fit).observe(field);
	new IntersectionObserver(([entry]) => {
		self.shown = seen = entry.isIntersecting;
		run();
	}).observe(field);
	document.fonts.ready.then(() => {
		read();
		run();
	});
	// A step may move the chart: scripts/deck.ts has changed the page's
	// classes by the time it tells of one.
	document.addEventListener("deck:step", () => {
		read();
		if (still.matches) once();
	});
	field.classList.add("is-heat");
};

// A field takes its WebGL context the first time it comes on screen.
for (const field of document.querySelectorAll<HTMLElement>(".field")) {
	const first = new IntersectionObserver(([entry]) => {
		if (!entry.isIntersecting) return;
		first.disconnect();
		heat(field);
	});
	first.observe(field);
}
