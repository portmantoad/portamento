// src/props.js
var e = {
	minHeight: "min-height",
	height: "height",
	blend: "mix-blend-mode"
}, t = Object.keys(e), n = [
	"cols",
	"colStart",
	"colEnd",
	"alignX",
	"alignY",
	"translateX",
	"translateY",
	"rotate",
	"scale",
	"hang",
	"fadeDuration",
	...t
], r = [
	"fadeDistance",
	"fadeDuration",
	"enterAt",
	"exitAt",
	"stackBelow",
	"fullWidthBelow",
	...t
], i = [
	"cols",
	"colStart",
	"colEnd",
	"rowGap",
	"stackBelow",
	"fullWidthBelow",
	...t
], a = /* @__PURE__ */ "xFrom.xHold.xTo.yFrom.yHold.yTo.scaleFrom.scaleHold.scaleTo.scaleXFrom.scaleXHold.scaleXTo.scaleYFrom.scaleYHold.scaleYTo.rotateFrom.rotateHold.rotateTo.skewFrom.skewHold.skewTo.filterFrom.filterHold.filterTo.opacityFrom.opacityHold.opacityTo.parallax.drift.parallaxHorizon.range.ease.timeline.composition.enterRange.exitRange.enterEase.exitEase.keyframes.blend".split("."), o = a.filter((e) => e !== "blend");
function s(e) {
	return "--pt-" + e.replace(/[A-Z]/g, (e) => "-" + e.toLowerCase());
}
function c(t) {
	return e[t] ?? s(t);
}
var l = {
	xs: 375,
	sm: 640,
	md: 768,
	lg: 1024,
	xl: 1280,
	"2xl": 1536
}, u = {}, d = {
	source: null,
	map: {}
};
function f(e) {
	for (let [t, n] of Object.entries(e)) u[t] = parseFloat(n);
}
function p(e) {
	if (typeof e == "number") return Number.isFinite(e) ? e : void 0;
	if (/^\d+(\.\d+)?(px)?$/.test(e)) return parseFloat(e);
	if (e in u) return u[e];
	if (typeof document < "u") {
		let t = document.documentElement?.dataset.ptWidths ?? "";
		if (t !== d.source) {
			d = {
				source: t,
				map: {}
			};
			for (let e of t.trim().split(/\s+/).filter(Boolean)) {
				let t = e.indexOf(":");
				t > 0 && (d.map[e.slice(0, t)] = parseFloat(e.slice(t + 1)));
			}
		}
		if (e in d.map) return d.map[e];
	}
	return l[e];
}
function m(e) {
	let t = [], n = 0, r = "";
	for (let i of e.trim()) i === "(" && n++, i === ")" && n--, /\s/.test(i) && n === 0 ? (r && t.push(r), r = "") : r += i;
	return r && t.push(r), t;
}
var h = /* @__PURE__ */ new Set(/* @__PURE__ */ "colStart.colEnd.alignX.alignY.translateX.translateY.rotate.scale.hang.minHeight.height.rowGap.xFrom.xHold.xTo.yFrom.yHold.yTo.scaleFrom.scaleHold.scaleTo.scaleXFrom.scaleXHold.scaleXTo.scaleYFrom.scaleYHold.scaleYTo.rotateFrom.rotateHold.rotateTo.skewFrom.skewHold.skewTo.opacityFrom.opacityHold.opacityTo.parallax.drift".split(".")), g = /* @__PURE__ */ new Set(["stackBelow", "fullWidthBelow"]);
function _(e) {
	let t = p(e);
	if (!Number.isFinite(t)) throw Error(`portamento: unknown width "${e}" in fluid stops (use px, ${Object.keys(l).join(", ")}, or a name from defineWidths())`);
	return t;
}
function v(e) {
	if (e && typeof e == "object" && !Array.isArray(e)) {
		let t = Object.entries(e), n = null, r = [];
		for (let [e, i] of t) i != null && (e === "base" ? n = String(i) : e.startsWith("@") ? r.push({
			px: _(e.slice(1)),
			step: !0,
			to: String(i)
		}) : Array.isArray(i) && i.length === 2 ? r.push({
			px: _(e),
			tuple: [String(i[0]), String(i[1])]
		}) : r.push({
			px: _(e),
			value: String(i)
		}));
		r.sort((e, t) => e.px - t.px);
		let i = [], a = n;
		for (let e of r) e.tuple ? (i.push([e.px, e.tuple[0]], [e.px, e.tuple[1]]), a = e.tuple[1]) : e.step ? (a != null && i.push([e.px, a]), i.push([e.px, e.to]), a = e.to) : (i.length === 0 && a != null && e.px > l.xs && i.push([l.xs, a]), i.push([e.px, e.value]), a = e.value);
		return i.length ? i : n == null ? null : [[0, n]];
	}
	if (typeof e == "string" && e.includes(":")) {
		let t = m(e), n = [], r = null;
		for (let e of t) {
			let t = e.indexOf(":");
			if (t === -1) {
				r = e;
				continue;
			}
			let i = e.slice(0, t), a = e.slice(t + 1);
			i.startsWith("@") ? n.push({
				px: _(i.slice(1)),
				step: !0,
				to: a
			}) : n.push({
				px: _(i),
				value: a
			});
		}
		n.sort((e, t) => e.px - t.px);
		let i = [], a = r;
		for (let e of n) e.step ? (a != null && i.push([e.px, a]), i.push([e.px, e.to]), a = e.to) : (i.length === 0 && a != null && e.px > l.xs && i.push([l.xs, a]), i.push([e.px, e.value]), a = e.value);
		return i.length ? i : null;
	}
	return null;
}
function y(e) {
	return e === "left" ? "0" : e === "right" ? "13" : e;
}
function b(e) {
	let t = String(e).trim();
	if (t === "body") return ["1", "12"];
	if (t === "full") return ["0", "13"];
	let n = t.indexOf("..");
	if (n !== -1) return [y(t.slice(0, n).trim()), y(t.slice(n + 2).trim())];
	let r = y(t);
	return [r, r];
}
function x(e) {
	if (e.cols == null || e.cols === !1) return e;
	let t = v(e.cols);
	if (t) {
		let n = t.map(([e, t]) => [e, b(t)[0]]), r = t.map(([e, t]) => [e, b(t)[1]]);
		return {
			...e,
			colStart: e.colStart ?? n,
			colEnd: e.colEnd ?? r
		};
	}
	let [n, r] = b(e.cols);
	return {
		...e,
		colStart: e.colStart ?? n,
		colEnd: e.colEnd ?? r
	};
}
var ee = /* @__PURE__ */ new WeakMap(), te = (e) => {
	let t = ee.get(e);
	return t || ee.set(e, t = new Set(e)), t;
};
function ne(e) {
	if (e.length === 1) return e[0][1];
	let t = e[0][1];
	for (let n = 1; n < e.length; n++) {
		let [r, i] = e[n - 1], [a, o] = e[n];
		o !== i && (t += a === r ? ` + (${o} - ${i}) * clamp(0, tan(atan2(var(--_pt-vw, 100vw) - ${r}px + 0.02px, 1px)) * 1e5, 1)` : ` + (${o} - ${i}) * clamp(0, tan(atan2(var(--_pt-vw, 100vw) - ${r}px, ${a - r}px)), 1)`);
	}
	return `calc(${t})`;
}
function re(e, t) {
	let n = e[0][1];
	for (let [r, i] of e) t >= r && (n = i);
	return n;
}
function ie(e) {
	if (typeof e == "number") return `${e}px`;
	let t = String(e).trim();
	if (/^\d+(\.\d+)?$/.test(t)) return `${t}px`;
	let n = p(t);
	return Number.isFinite(n) && !/px$/.test(t) ? `${n}px` : t;
}
var ae = [
	"xFrom",
	"xHold",
	"xTo",
	"yFrom",
	"yHold",
	"yTo",
	"scaleFrom",
	"scaleHold",
	"scaleTo",
	"scaleXFrom",
	"scaleXHold",
	"scaleXTo",
	"scaleYFrom",
	"scaleYHold",
	"scaleYTo",
	"rotateFrom",
	"rotateHold",
	"rotateTo",
	"skewFrom",
	"skewHold",
	"skewTo"
], oe = [
	"xHold",
	"yHold",
	"scaleHold",
	"scaleXHold",
	"scaleYHold",
	"rotateHold",
	"skewHold"
], se = [
	"enterRange",
	"exitRange",
	"enterEase",
	"exitEase"
], S = (e) => e != null && e !== !1;
function ce(e) {
	let t = [];
	return ae.some((t) => S(e[t])) && t.push("transform"), oe.some((t) => S(e[t])) && t.push("transform-hold"), (S(e.parallax) || S(e.drift)) && t.push("parallax"), (S(e.filterFrom) || S(e.filterHold) || S(e.filterTo)) && t.push("filter"), S(e.filterHold) && t.push("filter-hold"), (S(e.opacityFrom) || S(e.opacityHold) || S(e.opacityTo)) && t.push("opacity"), S(e.opacityHold) && t.push("opacity-hold"), se.some((t) => S(e[t])) && t.push("enter-exit"), t.length ? t.join(" ") : void 0;
}
function le(e) {
	let t = [];
	return (S(e.translateX) || S(e.translateY)) && t.push("translate"), S(e.rotate) && t.push("rotate"), S(e.scale) && t.push("scale"), t.length ? t.join(" ") : void 0;
}
var C = !1;
function ue(e) {
	!C && (S(e.translateX) || S(e.translateY)) && (S(e.parallax) || S(e.drift)) && (C = !0, console.warn("portamento: combining static translateX/translateY with parallax/drift on the same Layer replaces translate unless composition=\"add\" is set; wrap the animated element in <Anim> instead."));
}
function de(e) {
	let t = x(e);
	for (let e of ["colStart", "colEnd"]) {
		let n = t[e];
		if (Array.isArray(n) || n != null && v(n)) return !0;
	}
	return !1;
}
function w(t, r, { width: i } = {}) {
	let a = r === n || r.includes("cols") ? x(t) : t, o = {}, s = te(r);
	for (let t in a) {
		if (t === "cols" || !s.has(t)) continue;
		let n = a[t];
		if (n == null || n === !1 || t === "hang" && (n === !0 || n === "")) continue;
		if (g.has(t)) {
			o[c(t)] = ie(n);
			continue;
		}
		let r = Array.isArray(n) ? n : h.has(t) ? v(n) : null;
		if (r) {
			let n = (n) => t in e && /^-?[\d.]+$/.test(n) ? `${n}px` : n, a = r.map(([e, t]) => [e, n(t)]);
			o[c(t)] = i == null ? ne(a) : re(a, i), (t === "colStart" || t === "colEnd") && (o["--_pt-mapped-cols"] = "1");
			continue;
		}
		let l = typeof n == "number" || /^-?[\d.]+$/.test(n);
		o[c(t)] = l && t in e && t !== "blend" ? `${n}px` : String(n);
	}
	return o;
}
function fe(e, t = !1) {
	if (t || e == null || e === !1) return null;
	let n = typeof e == "number" ? e : /^\s*(-?[\d.]+)\s*$/.test(String(e)) ? parseFloat(e) : NaN;
	return Number.isFinite(n) ? n < 0 ? "reverse" : n > 0 && n <= .5 ? "" : null : null;
}
function pe(e) {
	if (typeof ResizeObserver > "u") return () => {};
	let t = e.querySelector(":scope > .pt-layer__inner");
	if (!t) return () => {};
	let n = "", r = "", i = "", a = () => {
		let a = e.getBoundingClientRect(), o = `${a.left}px`, s = `${a.width}px`, c = `${t.offsetHeight}px`;
		o !== n && e.style.setProperty("--_pt-slot-x", n = o), s !== r && e.style.setProperty("--_pt-slot-w", r = s), c !== i && e.style.setProperty("--_pt-slot-h", i = c);
	};
	a();
	let o = new ResizeObserver(a);
	return o.observe(e), o.observe(t), addEventListener("resize", a, { passive: !0 }), () => {
		o.disconnect(), removeEventListener("resize", a), e.style.removeProperty("--_pt-slot-x"), e.style.removeProperty("--_pt-slot-w"), e.style.removeProperty("--_pt-slot-h");
	};
}
// src/filmstrip.js
var T = [
	"src",
	"frames",
	"columns",
	"fps",
	"ratio",
	"fit",
	"focusX",
	"focusY",
	"scrub",
	"loops",
	"still",
	"scrubRange",
	"scrubTimeline",
	"shuffle",
	"jitter",
	"jitterFps",
	"crossfade"
], me = [
	"frames",
	"columns",
	"fps",
	"ratio",
	"focusX",
	"focusY",
	"loops",
	"still",
	"scrubRange",
	"scrubTimeline",
	"jitterFps"
], E = null, he = (e) => {
	E ??= new IntersectionObserver((e) => {
		for (let { target: t, isIntersecting: n } of e) t.toggleAttribute("data-pt-paused", !n);
	}, { rootMargin: "10% 0px" }), E.observe(e);
}, D = /* @__PURE__ */ new Map(), ge = (e) => (D.has(e) || D.set(e, new Promise((t) => {
	let n = new Image();
	n.onload = () => t([n.naturalWidth, n.naturalHeight]), n.onerror = () => t(null), n.src = e;
})), D.get(e)), O = (e) => e != null && e !== !1 && e !== "false";
function _e(e) {
	if (!O(e)) return 0;
	if (e === !0 || e === "" || e === "true") return 1;
	let t = parseFloat(e);
	return !Number.isFinite(t) || t <= 0 ? 0 : Math.min(1, t);
}
function k(e) {
	let t = e >>> 0;
	return () => {
		t = t + 1831565813 >>> 0;
		let e = Math.imul(t ^ t >>> 15, 1 | t);
		return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
var A = null, j = () => {
	if (!A) {
		let e = document.createElement("style");
		e.id = "pt-filmstrip-keyframes", document.head.append(e), A = e.sheet;
	}
	return A;
};
function M(e, t, n) {
	return [t > 1 ? e % t / (t - 1) * 100 : 0, n > 1 ? Math.floor(e / t) / (n - 1) * 100 : 0];
}
function N(e, t, n) {
	let [r, i] = M(e, t, n);
	return t > 1 ? `background-position: ${r}% ${i}%` : `background-position-y: ${i}%`;
}
var P = /* @__PURE__ */ new Map();
function F(e, t, n, r) {
	if (!P.has(e)) {
		let i = (e) => (e / t.length * 100).toFixed(4), a = t.map((e, t) => `${i(t)}% { ${N(e, n, r)}; }`).join(" ") + ` 100% { ${N(t.at(-1), n, r)}; }`, o = j();
		o.insertRule(`@keyframes ${e} { ${a} }`, o.cssRules.length), P.set(e, {
			name: e,
			length: t.length
		});
	}
	return P.get(e);
}
function ve(e, t, n, r, i, a) {
	let o = a ? t.length % 2 == 0 ? t : [...t, ...t] : t, s = a ? o.length : Math.max(1, o.length - 1), c = `${e}-${Math.round(i * 1e3)}-${a ? "L" : "S"}`, l = `pt-fs-ua-${c}`, u = `pt-fs-ub-${c}`;
	if (!P.has(l)) {
		let e = (e) => Math.min(100, Math.max(0, e / s * 100)).toFixed(4), t = .04, c = .002, d = Math.max(t, 1 - i), f = [], p = [], m = o[0], h = o[1] ?? o[0];
		f.push(`0% { ${N(m, n, r)}; opacity: 1; }`), p.push(`0% { ${N(h, n, r)}; opacity: 0; }`);
		for (let i = 0; i < s; i++) {
			let l = i % 2 == 0, u = +!!l, g = +!l, _ = Math.min(i + 1 - t, i + d), v = i === s - 1 && !a ? s : i + 1 - t;
			f.push(`${e(_)}% { ${N(m, n, r)}; opacity: ${u}; }`), f.push(`${e(v)}% { ${N(m, n, r)}; opacity: ${g}; }`), p.push(`${e(_)}% { ${N(h, n, r)}; opacity: ${1 - u}; }`), p.push(`${e(v)}% { ${N(h, n, r)}; opacity: ${1 - g}; }`);
			let y = i + 1;
			if (y < s) {
				let t = o[y + 1] ?? o[0];
				g === 0 ? (f.push(`${e(y - c)}% { ${N(m, n, r)}; opacity: 0; animation-timing-function: step-end; }`), m = t, f.push(`${e(y + c)}% { ${N(m, n, r)}; opacity: 0; }`)) : (p.push(`${e(y - c)}% { ${N(h, n, r)}; opacity: 0; animation-timing-function: step-end; }`), h = t, p.push(`${e(y + c)}% { ${N(h, n, r)}; opacity: 0; }`));
			}
		}
		let g = +(s % 2 == 0);
		f.push(`100% { ${N(a ? o[0] : m, n, r)}; opacity: ${g}; }`), p.push(`100% { ${N(h, n, r)}; opacity: ${1 - g}; }`);
		let _ = j();
		_.insertRule(`@keyframes ${l} { ${f.join(" ")} }`, _.cssRules.length), _.insertRule(`@keyframes ${u} { ${p.join(" ")} }`, _.cssRules.length), P.set(l, {
			aName: l,
			bName: u,
			length: s
		});
	}
	return P.get(l);
}
function I(e, t) {
	let n = k(t * 7919 + e), r = [...Array(e).keys()].map((t) => {
		let r = [...Array(e).keys()].filter((e) => e !== t);
		for (let e = r.length - 1; e > 0; e--) {
			let t = Math.floor(n() * (e + 1));
			[r[e], r[t]] = [r[t], r[e]];
		}
		return r;
	}), i = [Math.floor(n() * e)], a = [];
	for (; i.length;) {
		let e = i.at(-1);
		r[e].length ? i.push(r[e].pop()) : a.push(i.pop());
	}
	return a.reverse().slice(0, -1);
}
function ye(e, t, n, r) {
	let i = `pt-filmstrip-shuffle-${e}-${n}-${t}`;
	return P.has(i) ? P.get(i) : F(i, I(e, t), n, r);
}
var be = typeof navigator < "u" && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR|Firefox|FxiOS|CriOS/.test(navigator.userAgent);
function L(e, t, n) {
	let r = n == null ? [...Array(e).keys()] : I(e, n), i = Math.max(1, Math.round(r.length * t));
	return Array.from({ length: i }, (e, t) => r[t % r.length]);
}
function xe(e, t, n, r, i = 0, a = "cover") {
	if (typeof window > "u" || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
	let o = e.closest(".pt-layer--pinned, pt-layer[pinned]") ? e.closest(".pt-frame--scene, pt-frame[scene], .pt-frame--triggered, pt-frame[triggered]") ?? e.closest(".pt-frame, pt-frame") ?? e : e, s = String(a).trim().startsWith("contain"), c = -1, l = -1, u = 0, d = !1, f = () => {
		u = 0;
		let a = o.getBoundingClientRect(), d = innerHeight || 1, f;
		if (s) {
			let e = Math.abs(a.height - d);
			f = e <= 0 ? 0 : a.height >= d ? Math.min(1, Math.max(0, -a.top / e)) : Math.min(1, Math.max(0, (d - a.bottom) / e));
		} else {
			let e = d + a.height;
			f = e > 0 ? Math.min(1, Math.max(0, (d - a.top) / e)) : 0;
		}
		if (i > 0 && t.length > 1) {
			let a = f * (t.length - 1), o = Math.min(t.length - 2, Math.floor(a)), s = a - o, u = i >= .999 ? s : Math.max(0, (s - (1 - i)) / i), d = Math.round(u * 1e3) / 1e3;
			if (o !== c) {
				c = o;
				let [i, a] = M(t[o], n, r), [s, l] = M(t[o + 1], n, r);
				e.style.setProperty("--_pt-scrub-x", `${i}%`), e.style.setProperty("--_pt-scrub-y", `${a}%`), e.style.setProperty("--_pt-scrub-next-x", `${s}%`), e.style.setProperty("--_pt-scrub-next-y", `${l}%`);
			}
			d !== l && (l = d, e.style.setProperty("--_pt-scrub-mix", String(d)));
			return;
		}
		let p = Math.min(t.length - 1, Math.floor(f * t.length));
		if (p === c) return;
		c = p;
		let [m, h] = M(t[p], n, r);
		e.style.setProperty("--_pt-scrub-x", `${m}%`), e.style.setProperty("--_pt-scrub-y", `${h}%`);
	}, p = () => {
		u ||= requestAnimationFrame(f);
	}, m = new IntersectionObserver((e) => {
		let t = e.some((e) => e.isIntersecting);
		t !== d && (d = t, t ? (f(), addEventListener("scroll", p, { passive: !0 }), addEventListener("resize", p, { passive: !0 })) : (removeEventListener("scroll", p), removeEventListener("resize", p), cancelAnimationFrame(u), u = 0));
	}, { rootMargin: "20% 0px" });
	return m.observe(o), f(), () => {
		m.disconnect(), removeEventListener("scroll", p), removeEventListener("resize", p), cancelAnimationFrame(u), e.style.removeProperty("--_pt-scrub-x"), e.style.removeProperty("--_pt-scrub-y"), e.style.removeProperty("--_pt-scrub-next-x"), e.style.removeProperty("--_pt-scrub-next-y"), e.style.removeProperty("--_pt-scrub-mix");
	};
}
function Se(e, t, n) {
	let r = `pt-filmstrip-grid-${e}-${t}`;
	return P.has(r) ? P.get(r) : F(r, [...Array(e).keys()], t, n);
}
var R = 17;
function Ce(e, t, n) {
	let r = Math.round(e * 100), i = `pt-filmstrip-jitter-${r}-${t}-${+!!n}`;
	if (!P.has(i)) {
		let a = k(t * 104729 + r * 31 + 7), o = n ? (1 + Math.min(.15, .025 * e)).toFixed(3) : null, s = () => `transform: translate(${((a() - .5) * 3 * e).toFixed(2)}px, ${((a() - .5) * 3 * e).toFixed(2)}px) rotate(${((a() - .5) * .5 * e).toFixed(2)}deg)${o ? ` scale(${o})` : ""}`, c = [...Array(R)].map(s), l = (e) => (e / R * 100).toFixed(4), u = c.map((e, t) => `${l(t)}% { ${e}; }`).join(" ") + ` 100% { ${c[0]}; }`, d = j();
		d.insertRule(`@keyframes ${i} { ${u} }`, d.cssRules.length), P.set(i, {
			name: i,
			length: R
		});
	}
	return P.get(i);
}
function z(e, t = {}) {
	let n = [], r = 0, i = null, a = (t = {}) => {
		let a = ++r;
		i?.(), i = null;
		for (let t of n) e.style.removeProperty(t);
		n = [];
		let o = (t, r) => {
			e.style.setProperty(t, r), n.push(t);
		};
		for (let [e, n] of Object.entries(w(t, me))) o(e, n);
		let s = Math.max(1, Math.round(parseFloat(t.frames) || 1)), c = Math.max(1, Math.min(s, Math.round(parseFloat(t.columns) || 1))), l = Math.ceil(s / c), u = c > 1, d = u && s !== c * l, f = O(t.scrub), p = O(t.shuffle) && s > 1, m = s > 1 ? _e(t.crossfade) : 0, h = m > 0, g = be && f && s > 1, _ = p || d || h;
		u && o("--_pt-rows", String(l)), e.classList.add("pt-filmstrip"), e.classList.toggle("pt-filmstrip--cover", t.fit === "cover"), e.classList.toggle("pt-filmstrip--scrub", f), e.classList.toggle("pt-filmstrip--scrub-js", g), e.classList.toggle("pt-filmstrip--grid", u), e.classList.toggle("pt-filmstrip--seq", _), e.classList.toggle("pt-filmstrip--crossfade", h), e.classList.toggle("pt-filmstrip--jitter-clock", O(t.jitter) && t.jitterFps != null && t.jitterFps !== "");
		let v = Math.max(0, Math.min(s - 1, Math.round(parseFloat(t.still) || 0)));
		if (u) {
			let [e, t] = M(v, c, l);
			o("--_pt-still-x", `${e}%`), o("--_pt-still-y", `${t}%`);
		}
		let y = Math.max(.01, parseFloat(t.loops) || 1), b = p ? Number.isFinite(parseFloat(t.shuffle)) ? parseFloat(t.shuffle) : 1 : null;
		if (g) i = xe(e, L(s, y, b), c, l, m, t.scrubRange);
		else if (h) {
			let e = f ? L(s, y, b) : b == null ? [...Array(s).keys()] : I(s, b), t = ve(`${s}-${c}-${f ? Math.round(y * 100) : "c"}-${b ?? "seq"}`, e, c, l, m, !f);
			o("--_pt-film-keyframes", t.aName), o("--_pt-film-next-keyframes", t.bName), o("--_pt-film-length", String(t.length));
		} else if (p) {
			let e = ye(s, b, c, l);
			o("--_pt-film-keyframes", e.name), o("--_pt-film-length", String(e.length)), o("--_pt-film-ease", "step-end");
		} else if (d) {
			let e = Se(s, c, l);
			o("--_pt-film-keyframes", e.name), o("--_pt-film-length", String(e.length)), o("--_pt-film-ease", "step-end");
		}
		if (O(t.jitter)) {
			let e = parseFloat(t.jitter), n = Ce(Number.isFinite(e) && e > 0 ? e : 1, Number.isFinite(parseFloat(t.shuffle)) ? parseFloat(t.shuffle) : 1, t.fit === "cover");
			o("--_pt-jitter-keyframes", n.name), o("--_pt-jitter-length", String(n.length));
		}
		if (!t.src) return;
		let x = new URL(t.src, document.baseURI).href;
		o("--pt-src", `url("${x.replace(/"/g, "\\\"")}")`), (t.ratio == null || t.ratio === "") && ge(x).then((e) => {
			e && a === r && o("--pt-ratio", String(e[0] / c / (e[1] / l)));
		});
	};
	return a(t), he(e), {
		update: a,
		destroy() {
			r++, i?.(), i = null, E?.unobserve(e);
			for (let t of n) e.style.removeProperty(t);
			e.classList.remove("pt-filmstrip", "pt-filmstrip--cover", "pt-filmstrip--scrub", "pt-filmstrip--scrub-js", "pt-filmstrip--grid", "pt-filmstrip--seq", "pt-filmstrip--crossfade", "pt-filmstrip--jitter-clock"), e.removeAttribute("data-pt-paused");
		}
	};
}
// src/scroll-nag.js
var B = [
	"delay",
	"threshold",
	"label"
], we = [
	"900ms",
	"800ms",
	"700ms"
];
function V(e) {
	if (e == null || e === "") return 3e3;
	if (typeof e == "number") return Number.isFinite(e) ? Math.max(0, e) : 3e3;
	let t = String(e).trim();
	if (t.endsWith("ms")) {
		let e = parseFloat(t);
		return Number.isFinite(e) ? Math.max(0, e) : 3e3;
	}
	if (t.endsWith("s")) {
		let e = parseFloat(t);
		return Number.isFinite(e) ? Math.max(0, e * 1e3) : 3e3;
	}
	let n = parseFloat(t);
	return Number.isFinite(n) ? Math.max(0, n) : 3e3;
}
function H(e) {
	if (e == null || e === "") return 0;
	let t = typeof e == "number" ? e : parseFloat(String(e));
	return Number.isFinite(t) ? Math.max(0, t) : 0;
}
function U(e, t = {}) {
	let n = V(t.delay), r = H(t.threshold), i = !1, a = null, o = null;
	e.classList.add("pt-scroll-nag"), e.hasAttribute("aria-hidden") || e.setAttribute("aria-hidden", "true");
	let s = e.querySelector(":scope > .pt-scroll-nag__arrows");
	if (!s) {
		s = document.createElement("span"), s.className = "pt-scroll-nag__arrows";
		for (let e of we) {
			let t = document.createElement("span");
			t.className = "pt-scroll-nag__arrow", t.style.setProperty("--_pt-arrow-duration", e), s.append(t);
		}
		e.append(s);
	}
	function c() {
		for (let t of e.childNodes) if (t !== s && t !== o && (t.nodeType !== Node.TEXT_NODE || t.textContent.trim())) return !0;
		return !1;
	}
	function l(t) {
		let n = t != null && String(t).trim() !== "" ? String(t) : null;
		n != null || !c() ? (o || (o = document.createElement("span"), o.className = "pt-scroll-nag__label", e.insertBefore(o, s)), o.textContent = n ?? "Scroll") : o &&= (o.remove(), null);
	}
	function u() {
		if (typeof window > "u") return;
		let t = document.documentElement.scrollHeight > window.innerHeight;
		i && t && window.scrollY <= r ? e.setAttribute("data-pt-visible", "") : e.removeAttribute("data-pt-visible");
	}
	function d() {
		clearTimeout(a), n === 0 ? (i = !0, u()) : (i = !1, u(), a = setTimeout(() => {
			i = !0, u();
		}, n));
	}
	return l(t.label), d(), typeof window < "u" && (window.addEventListener("scroll", u, { passive: !0 }), window.addEventListener("resize", u, { passive: !0 })), {
		update(e = {}) {
			let t = V(e.delay);
			r = H(e.threshold), l(e.label), t === n ? u() : (n = t, d());
		},
		destroy() {
			clearTimeout(a), typeof window < "u" && (window.removeEventListener("scroll", u), window.removeEventListener("resize", u)), e.removeAttribute("data-pt-visible"), e.classList.remove("pt-scroll-nag"), s?.remove(), o?.remove();
		}
	};
}
// src/elements.js
var W = [...n, ...o], Te = (e) => e.replace(/[A-Z]/g, (e) => "-" + e.toLowerCase()), G = /* @__PURE__ */ new WeakMap(), K = (e) => {
	let t = G.get(e);
	return t || G.set(e, t = new Map(e.map((e) => [Te(e), e]))), t;
}, q = /* @__PURE__ */ new WeakMap(), J = typeof CSS > "u" || CSS.supports("width", "calc(1px * tan(atan2(1px, 1px)))"), Y = /* @__PURE__ */ new Map(), Ee = 0;
J || addEventListener("resize", () => {
	cancelAnimationFrame(Ee), Ee = requestAnimationFrame(() => {
		for (let [e, t] of Y) e.isConnected ? Z(e, t) : Y.delete(e);
	});
});
function X(e, t, n) {
	n == null ? e.removeAttribute(t) : e.getAttribute(t) !== n && e.setAttribute(t, n);
}
function Z(e, t) {
	let n = K(t), r = {};
	for (let { name: t, value: i } of e.attributes) {
		let e = n.get(t);
		e && (r[e] = i);
	}
	let i = w(r, t, J ? {} : { width: innerWidth });
	J || (Object.values(r).some((e) => e.includes(":")) ? Y.set(e, t) : Y.delete(e));
	let a = q.get(e) ?? /* @__PURE__ */ new Set();
	q.set(e, a);
	for (let t of a) t in i || (e.style.removeProperty(t), a.delete(t));
	for (let t in i) e.style.getPropertyValue(t) !== i[t] && e.style.setProperty(t, i[t]), a.add(t);
	return r;
}
var De = (e) => e.nodeType === Node.TEXT_NODE && !e.textContent.trim();
function Q(e) {
	let t = null;
	for (let n of e.children) if (n.classList.contains("pt-layer__inner")) {
		t = n;
		break;
	}
	let n = Array.from(e.childNodes).filter((e) => e !== t && !De(e));
	t && n.length === 0 || (t || (t = document.createElement("div"), t.className = "pt-layer__inner"), t.append(...n), t.parentNode !== e && e.append(t));
}
var Oe = null, $ = /* @__PURE__ */ new Set();
function ke() {
	let e = document.documentElement;
	if (customElements.get("pt-layer")) return;
	e.setAttribute("data-pt-upgrading", "");
	let t = getComputedStyle(e).getPropertyValue("--pt-upgrade-duration").trim(), n = t.endsWith("ms") ? parseFloat(t) : t ? parseFloat(t) * 1e3 : 600;
	setTimeout(() => e.removeAttribute("data-pt-upgrading"), (Number.isFinite(n) ? n : 600) + 100);
}
function Ae() {
	if (typeof customElements > "u") return;
	ke();
	class e extends HTMLElement {
		#e = !1;
		connectedCallback() {
			this.#e = !0, this.sync();
		}
		attributeChangedCallback() {
			this.#e && this.sync();
		}
		sync() {
			Z(this, this.constructor.keys);
		}
	}
	let t = (e) => [...K(e).keys()];
	class n extends e {
		static keys = r;
		static observedAttributes = t(r);
	}
	class s extends e {
		static keys = i;
		static observedAttributes = t(i);
	}
	let c = new Set(o);
	class l extends e {
		static keys = W;
		static observedAttributes = [...t(W), "pinned"];
		#e = !1;
		#t = !1;
		#n = null;
		#r() {
			this.#t && !this.#n && this.querySelector(":scope > .pt-layer__inner") ? this.#n = pe(this) : !this.#t && this.#n && (this.#n(), this.#n = null);
		}
		sync() {
			let e = Z(this, W);
			ue(e), X(this, "data-pt-static", le(e) ?? null), X(this, "data-pt-mapped-cols", de(e) ? "" : null);
			let t = this.hasAttribute("pinned") || this.classList.contains("pt-layer--pinned"), n = fe(e.parallax, t);
			this.#t = n != null, X(this, "data-pt-slow-parallax", n);
			let r = Object.keys(e).some((e) => c.has(e));
			X(this, "data-pt-channels", r ? ce(e) ?? null : null), r && !this.classList.contains("pt-anim") ? (this.classList.add("pt-anim"), this.#e = !0) : !r && this.#e && (this.classList.remove("pt-anim"), this.#e = !1), this.#r();
		}
		connectedCallback() {
			super.connectedCallback(), document.readyState === "loading" ? ($.size === 0 && document.addEventListener("DOMContentLoaded", () => {
				for (let e of $) Q(e), e.#r();
				$.clear();
			}, { once: !0 }), $.add(this)) : (Q(this), this.#r()), Oe ??= new MutationObserver((e) => {
				for (let t of new Set(e.map((e) => e.target))) Q(t), t.#r?.();
			}), Oe.observe(this, { childList: !0 });
		}
		disconnectedCallback() {
			this.#n?.(), this.#n = null;
		}
	}
	class u extends e {
		static keys = a;
		static observedAttributes = t(a);
		sync() {
			let e = Z(this, a);
			X(this, "data-pt-channels", ce(e) ?? null);
		}
	}
	class d extends HTMLElement {
		static observedAttributes = t(T);
		#e = null;
		options() {
			let e = {};
			for (let [t, n] of K(T)) this.hasAttribute(t) && (e[n] = this.getAttribute(t));
			return e;
		}
		connectedCallback() {
			this.#e = z(this, this.options());
		}
		attributeChangedCallback() {
			this.#e?.update(this.options());
		}
		disconnectedCallback() {
			this.#e?.destroy(), this.#e = null;
		}
	}
	class f extends HTMLElement {
		static observedAttributes = t(B);
		#e = null;
		options() {
			let e = {};
			for (let [t, n] of K(B)) this.hasAttribute(t) && (e[n] = this.getAttribute(t));
			return e;
		}
		connectedCallback() {
			this.#e = U(this, this.options());
		}
		attributeChangedCallback() {
			this.#e?.update(this.options());
		}
		disconnectedCallback() {
			this.#e?.destroy(), this.#e = null;
		}
	}
	for (let [e, t] of [
		["pt-filmstrip", d],
		["pt-scroll-nag", f],
		["pt-frame", n],
		["pt-row", s],
		["pt-layer", l],
		["pt-anim", u]
	]) customElements.get(e) || customElements.define(e, t);
}
Ae();
// src/fallback.js
function je({ root: e = document, rootMargin: t } = {}) {
	if (typeof window > "u" || !("IntersectionObserver" in window)) return () => {};
	let n = CSS.supports("animation-timeline: view()"), r = Re(), i = n && r && ze(), a = [];
	if (r || a.push(Pe(e)), CSS.supports("width", "calc(1px * tan(atan2(1px, 1px)))") || a.push(Fe(e)), !i) {
		let r = n ? ".pt-frame--triggered, pt-frame[triggered]" : ".pt-frame--scene, pt-frame[scene], .pt-frame--triggered, pt-frame[triggered]";
		a.push(Ne(e, r, t));
	}
	return n && a.push(Me(e)), () => a.forEach((e) => e());
}
function Me(e) {
	let t = () => {
		let t = e === document ? document.getAnimations() : e.getAnimations?.({ subtree: !0 }) ?? [], n = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set();
		for (let e of t) {
			let t = e.effect?.target;
			if (e.timeline === null && e.animationName && t && getComputedStyle(t, e.effect.pseudoElement || null).animationTimeline?.includes("--")) for (let e = t; e && !r.has(e); e = e.parentElement) {
				r.add(e);
				let t = getComputedStyle(e).viewTimelineName;
				t && t !== "none" && n.add(e);
			}
		}
		if (!n.size) return;
		let i = [...n].map((e) => [
			e,
			e.style.getPropertyValue("view-timeline-name"),
			e.style.getPropertyPriority("view-timeline-name")
		]);
		for (let [e] of i) e.style.setProperty("view-timeline-name", "none", "important");
		for (let [e] of i) getComputedStyle(e).viewTimelineName;
		for (let [e, t, n] of i) t ? e.style.setProperty("view-timeline-name", t, n) : e.style.removeProperty("view-timeline-name");
		for (let [e] of i) getComputedStyle(e).viewTimelineName;
	};
	t();
	let n = requestAnimationFrame(t);
	return addEventListener("load", t), addEventListener("pageshow", t), () => {
		cancelAnimationFrame(n), removeEventListener("load", t), removeEventListener("pageshow", t);
	};
}
function Ne(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i = (e) => (r.has(e) || r.set(e, new IntersectionObserver((e) => {
		for (let t of e) t.target.dataset.ptInView = String(t.isIntersecting);
	}, { rootMargin: e })), r.get(e));
	for (let r of e.querySelectorAll(t)) i(n ?? Le(r)).observe(r);
	return () => {
		for (let e of r.values()) e.disconnect();
	};
}
function Pe(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), r = e.querySelectorAll(".pt-frame, .pt-row, pt-frame, pt-row");
	for (let e of r) {
		let r = getComputedStyle(e).getPropertyValue("--pt-stack-below").trim();
		if (!r) continue;
		n.has(r) || n.set(r, Ie(r));
		let i = n.get(r);
		i > 0 && (t.has(i) || t.set(i, [matchMedia(`(max-width: ${i}px)`), []]), t.get(i)[1].push(e));
	}
	let i = [];
	for (let [e, n] of t.values()) {
		let t = () => {
			for (let t of n) t.toggleAttribute("data-pt-stacked", e.matches), t.matches(".pt-row, pt-row") && t.toggleAttribute("data-pt-unstacked", !e.matches);
		};
		t(), e.addEventListener("change", t), i.push(() => {
			e.removeEventListener("change", t);
			for (let e of n) e.removeAttribute("data-pt-stacked"), e.removeAttribute("data-pt-unstacked");
		});
	}
	return () => i.forEach((e) => e());
}
function Fe(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map();
	for (let r of e.querySelectorAll(".pt-layer, pt-layer")) {
		let e = getComputedStyle(r).getPropertyValue("--pt-full-width-below").trim();
		if (!e) continue;
		n.has(e) || n.set(e, Ie(e));
		let i = n.get(e);
		i > 0 && (t.has(i) || t.set(i, [matchMedia(`(max-width: ${i}px)`), []]), t.get(i)[1].push(r));
	}
	let r = [];
	for (let [e, n] of t.values()) {
		let t = () => n.forEach((t) => t.toggleAttribute("data-pt-full-width", e.matches));
		t(), e.addEventListener("change", t), r.push(() => {
			e.removeEventListener("change", t), n.forEach((e) => e.removeAttribute("data-pt-full-width"));
		});
	}
	return () => r.forEach((e) => e());
}
function Ie(e) {
	if (e = e.trim(), !e) return 0;
	let t = document.createElement("div");
	t.style.cssText = `position:absolute;visibility:hidden;height:0;width:${e}`, document.body.append(t);
	let n = t.getBoundingClientRect().width;
	return t.remove(), n;
}
function Le(e) {
	let t = getComputedStyle(e), n = (e) => {
		let n = /^(-?[\d.]+)(d?vh|svh|lvh|px)?$/.exec(t.getPropertyValue(e).trim());
		if (!n) return "-50%";
		let [, r, i] = n;
		return `${-parseFloat(r)}${i === "px" ? "px" : "%"}`;
	};
	return `${n("--_pt-exit-at")} 0px ${n("--_pt-enter-at")} 0px`;
}
function Re() {
	let e = document.createElement("style");
	e.textContent = "@container style(--pt-probe: 1) { .pt-probe { --pt-probe-ok: 1; } }";
	let t = document.createElement("div");
	t.style.setProperty("--pt-probe", "1");
	let n = t.appendChild(document.createElement("div"));
	n.className = "pt-probe", document.head.append(e), document.documentElement.append(t);
	let r = getComputedStyle(n).getPropertyValue("--pt-probe-ok").trim() === "1";
	return t.remove(), e.remove(), r;
}
function ze() {
	let e = document.createElement("style");
	e.textContent = "@property --_pt-sq { syntax: \"<number>\"; inherits: true; initial-value: 0; }@keyframes pt-sq-probe { from, to { --_pt-sq: 1; } }.pt-sq-p { --_pt-sq: 0; animation: pt-sq-probe 1s linear both; }@container style(--_pt-sq: 1) { .pt-sq-c { --_pt-sq-ok: 1; } }";
	let t = document.createElement("div");
	t.className = "pt-sq-p";
	let n = t.appendChild(document.createElement("div"));
	n.className = "pt-sq-c", document.head.append(e), document.documentElement.append(t);
	let r = getComputedStyle(n).getPropertyValue("--_pt-sq-ok").trim() === "1";
	return t.remove(), e.remove(), r;
}
// src/anchor.js
var Be = ".pt-layer:not(.pt-layer--pinned, .pt-layer--overlap, .pt-anim), pt-layer:not([pinned], [overlap], .pt-anim), .pt-row, pt-row, .pt-frame, pt-frame";
function Ve({ root: e = document } = {}) {
	if (typeof window > "u") return () => {};
	let t = document.documentElement, n = t.style.overflowAnchor;
	t.style.overflowAnchor = "none";
	let r = null, i = window.innerWidth, a = 0, o = 0, s = 0, c = () => {
		let t = window.innerHeight * .35, n = null, i = Infinity;
		for (let r of e.querySelectorAll(Be)) {
			let e = r.getBoundingClientRect();
			if (e.height <= 0 || e.bottom <= 0 || e.top >= window.innerHeight) continue;
			let a = Math.abs(e.top - t);
			a < i && (i = a, n = {
				el: r,
				offset: e.top
			});
		}
		r = n;
	}, l = () => {
		if (!r?.el.isConnected || window.scrollY < 2) return;
		let e = r.el.getBoundingClientRect().top - r.offset;
		if (Math.abs(e) >= .5) {
			o = performance.now() + 300;
			let n = t.style.scrollBehavior;
			t.style.scrollBehavior = "auto", window.scrollBy({
				top: e,
				behavior: "instant"
			}), t.style.scrollBehavior = n;
		}
	}, u = () => {
		performance.now() < o || (clearTimeout(a), a = setTimeout(c, 150));
	}, d = () => {
		if (window.innerWidth === i) return;
		i = window.innerWidth;
		let e = performance.now();
		o = e + 300, s = e + 300, clearTimeout(a), l();
	}, f = null;
	return typeof ResizeObserver < "u" && document.body && (f = new ResizeObserver(() => {
		window.innerWidth === i ? performance.now() < s && l() : d();
	}), f.observe(document.body)), c(), window.addEventListener("scroll", u, { passive: !0 }), window.addEventListener("resize", d), () => {
		f?.disconnect(), window.removeEventListener("scroll", u), window.removeEventListener("resize", d), clearTimeout(a), t.style.overflowAnchor = n;
	};
}
export { f as defineWidths, z as filmstrip, je as initFallback, Ve as keepPlaceOnResize, U as scrollNag };

//# sourceMappingURL=portamento.esm.js.map