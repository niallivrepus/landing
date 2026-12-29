//#region node_modules/.pnpm/solid-js@1.9.14/node_modules/solid-js/dist/solid.js
var e = {
	context: void 0,
	registry: void 0,
	effects: void 0,
	done: !1,
	getContextId() {
		return t(this.context.count);
	},
	getNextContextId() {
		return t(this.context.count++);
	}
};
function t(t) {
	let n = String(t), r = n.length - 1;
	return e.context.id + (r ? String.fromCharCode(96 + r) : "") + n;
}
function n(t) {
	e.context = t;
}
var r = (e, t) => e === t, i = Symbol("solid-proxy"), a = typeof Proxy == "function", o = Symbol("solid-track"), s = { equals: r }, c = null, l = le, u = 1, d = 2, f = {
	owned: null,
	cleanups: null,
	context: null,
	owner: null
}, p = null, m = null, h = null, g = null, _ = null, v = 0;
function y(e, t) {
	let n = h, r = p, i = e.length === 0, a = t === void 0 ? r : t, o = i ? f : {
		owned: null,
		cleanups: null,
		context: a ? a.context : null,
		owner: a
	}, s = i ? e : () => e(() => w(() => A(o)));
	p = o, h = null;
	try {
		return k(s, !0);
	} finally {
		h = n, p = r;
	}
}
function b(e, t) {
	t = t ? Object.assign({}, s, t) : s;
	let n = {
		value: e,
		observers: null,
		observerSlots: null,
		comparator: t.equals || void 0
	};
	return [re.bind(n), (e) => (typeof e == "function" && (e = m && m.running && m.sources.has(n) ? e(n.tValue) : e(n.value)), ie(n, e))];
}
function x(e, t, n) {
	O(oe(e, t, !1, u));
}
function S(e, t, n) {
	l = ue;
	let r = oe(e, t, !1, u), i = ne && te(ne);
	i && (r.suspense = i), (!n || !n.render) && (r.user = !0), _ ? _.push(r) : O(r);
}
function C(e, t, n) {
	n = n ? Object.assign({}, s, n) : s;
	let r = oe(e, t, !0, 0);
	return r.observers = null, r.observerSlots = null, r.comparator = n.equals || void 0, O(r), re.bind(r);
}
function w(e) {
	if (h === null) return e();
	let t = h;
	h = null;
	try {
		return e();
	} finally {
		h = t;
	}
}
function T(e) {
	S(() => w(e));
}
function E(e) {
	return p === null || (p.cleanups === null ? p.cleanups = [e] : p.cleanups.push(e)), e;
}
var [ee, D] = /*@__PURE__*/ b(!1);
function te(e) {
	let t;
	return p && p.context && (t = p.context[e.id]) !== void 0 ? t : e.defaultValue;
}
var ne;
function re() {
	let e = m && m.running;
	if (this.sources && (e ? this.tState : this.state)) if ((e ? this.tState : this.state) === u) O(this);
	else {
		let e = g;
		g = null, k(() => de(this), !1), g = e;
	}
	if (h) {
		let e = this.observers;
		if (!e || e[e.length - 1] !== h) {
			let t = e ? e.length : 0;
			h.sources ? (h.sources.push(this), h.sourceSlots.push(t)) : (h.sources = [this], h.sourceSlots = [t]), e ? (e.push(h), this.observerSlots.push(h.sources.length - 1)) : (this.observers = [h], this.observerSlots = [h.sources.length - 1]);
		}
	}
	return e && m.sources.has(this) ? this.tValue : this.value;
}
function ie(e, t, n) {
	let r = m && m.running && m.sources.has(e) ? e.tValue : e.value;
	if (!e.comparator || !e.comparator(r, t)) {
		if (m) {
			let r = m.running;
			(r || !n && m.sources.has(e)) && (m.sources.add(e), e.tValue = t), r || (e.value = t);
		} else e.value = t;
		e.observers && e.observers.length && k(() => {
			for (let t = 0; t < e.observers.length; t += 1) {
				let n = e.observers[t], r = m && m.running;
				r && m.disposed.has(n) || ((r ? !n.tState : !n.state) && (n.pure ? g.push(n) : _.push(n), n.observers && fe(n)), r ? n.tState = u : n.state = u);
			}
			if (g.length > 1e6) throw g = [], Error();
		}, !1);
	}
	return t;
}
function O(e) {
	if (!e.fn) return;
	A(e);
	let t = v;
	ae(e, m && m.running && m.sources.has(e) ? e.tValue : e.value, t), m && !m.running && m.sources.has(e) && queueMicrotask(() => {
		k(() => {
			m && (m.running = !0), h = p = e, ae(e, e.tValue, t), h = p = null;
		}, !1);
	});
}
function ae(e, t, n) {
	let r, i = p, a = h;
	h = p = e;
	try {
		r = e.fn(t);
	} catch (t) {
		return e.pure && (m && m.running ? (e.tState = u, e.tOwned && e.tOwned.forEach(A), e.tOwned = void 0) : (e.state = u, e.owned && e.owned.forEach(A), e.owned = null)), e.updatedAt = n + 1, ge(t);
	} finally {
		h = a, p = i;
	}
	(!e.updatedAt || e.updatedAt <= n) && (e.updatedAt != null && "observers" in e ? ie(e, r, !0) : m && m.running && e.pure ? (m.sources.has(e) || (e.value = r), m.sources.add(e), e.tValue = r) : e.value = r, e.updatedAt = n);
}
function oe(e, t, n, r = u, i) {
	let a = {
		fn: e,
		state: r,
		updatedAt: null,
		owned: null,
		sources: null,
		sourceSlots: null,
		cleanups: null,
		value: t,
		owner: p,
		context: p ? p.context : null,
		pure: n
	};
	return m && m.running && (a.state = 0, a.tState = r), p === null || p !== f && (m && m.running && p.pure ? p.tOwned ? p.tOwned.push(a) : p.tOwned = [a] : p.owned ? p.owned.push(a) : p.owned = [a]), a;
}
function se(e) {
	let t = m && m.running;
	if ((t ? e.tState : e.state) === 0) return;
	if ((t ? e.tState : e.state) === d) return de(e);
	if (e.suspense && w(e.suspense.inFallback)) return e.suspense.effects.push(e);
	let n = [e];
	for (; (e = e.owner) && (!e.updatedAt || e.updatedAt < v);) {
		if (t && m.disposed.has(e)) return;
		(t ? e.tState : e.state) && n.push(e);
	}
	for (let r = n.length - 1; r >= 0; r--) {
		if (e = n[r], t) {
			let t = e, i = n[r + 1];
			for (; (t = t.owner) && t !== i;) if (m.disposed.has(t)) return;
		}
		if ((t ? e.tState : e.state) === u) O(e);
		else if ((t ? e.tState : e.state) === d) {
			let t = g;
			g = null, k(() => de(e, n[0]), !1), g = t;
		}
	}
}
function k(e, t) {
	if (g) return e();
	let n = !1;
	t || (g = []), _ ? n = !0 : _ = [], v++;
	try {
		let t = e();
		return ce(n), t;
	} catch (e) {
		n || (_ = null), g = null, ge(e);
	}
}
function ce(e) {
	if (g &&= (le(g), null), e) return;
	let t;
	if (m) {
		if (!m.promises.size && !m.queue.size) {
			let e = m.sources, n = m.disposed;
			_.push.apply(_, m.effects), t = m.resolve;
			for (let e of _) "tState" in e && (e.state = e.tState), delete e.tState;
			m = null, k(() => {
				for (let e of n) A(e);
				for (let t of e) {
					if (t.value = t.tValue, t.owned) for (let e = 0, n = t.owned.length; e < n; e++) A(t.owned[e]);
					t.tOwned && (t.owned = t.tOwned), delete t.tValue, delete t.tOwned, t.tState = 0;
				}
				D(!1);
			}, !1);
		} else if (m.running) {
			m.running = !1, m.effects.push.apply(m.effects, _), _ = null, D(!0);
			return;
		}
	}
	let n = _;
	_ = null, n.length && k(() => l(n), !1), t && t();
}
function le(e) {
	for (let t = 0; t < e.length; t++) se(e[t]);
}
function ue(t) {
	let r, i = 0;
	for (r = 0; r < t.length; r++) {
		let e = t[r];
		e.user ? t[i++] = e : se(e);
	}
	if (e.context) {
		if (e.count) {
			e.effects ||= [], e.effects.push(...t.slice(0, i));
			return;
		}
		n();
	}
	for (e.effects && (e.done || !e.count) && (t = [...e.effects, ...t], i += e.effects.length, delete e.effects), r = 0; r < i; r++) se(t[r]);
}
function de(e, t) {
	let n = m && m.running;
	n ? e.tState = 0 : e.state = 0;
	for (let r = 0; r < e.sources.length; r += 1) {
		let i = e.sources[r];
		if (i.sources) {
			let e = n ? i.tState : i.state;
			e === u ? i !== t && (!i.updatedAt || i.updatedAt < v) && se(i) : e === d && de(i, t);
		}
	}
}
function fe(e) {
	let t = m && m.running;
	for (let n = 0; n < e.observers.length; n += 1) {
		let r = e.observers[n];
		(t ? !r.tState : !r.state) && (t ? r.tState = d : r.state = d, r.pure ? g.push(r) : _.push(r), r.observers && fe(r));
	}
}
function A(e) {
	let t;
	if (e.sources) for (; e.sources.length;) {
		let t = e.sources.pop(), n = e.sourceSlots.pop(), r = t.observers;
		if (r && r.length) {
			let e = r.pop(), i = t.observerSlots.pop();
			n < r.length && (e.sourceSlots[i] = n, r[n] = e, t.observerSlots[n] = i);
		}
	}
	if (e.tOwned) {
		for (t = e.tOwned.length - 1; t >= 0; t--) A(e.tOwned[t]);
		delete e.tOwned;
	}
	if (m && m.running && e.pure) pe(e, !0);
	else if (e.owned) {
		for (t = e.owned.length - 1; t >= 0; t--) A(e.owned[t]);
		e.owned = null;
	}
	if (e.cleanups) {
		for (t = e.cleanups.length - 1; t >= 0; t--) e.cleanups[t]();
		e.cleanups = null;
	}
	m && m.running ? e.tState = 0 : e.state = 0;
}
function pe(e, t) {
	if (t || (e.tState = 0, m.disposed.add(e)), e.owned) for (let t = 0; t < e.owned.length; t++) pe(e.owned[t]);
}
function me(e) {
	return e instanceof Error ? e : Error(typeof e == "string" ? e : "Unknown error", { cause: e });
}
function he(e, t, n) {
	try {
		for (let n of t) n(e);
	} catch (e) {
		ge(e, n && n.owner || null);
	}
}
function ge(e, t = p) {
	let n = c && t && t.context && t.context[c], r = me(e);
	if (!n) throw r;
	_ ? _.push({
		fn() {
			he(r, n, t);
		},
		state: u
	}) : he(r, n, t);
}
var _e = Symbol("fallback");
function ve(e) {
	for (let t = 0; t < e.length; t++) e[t]();
}
function ye(e, t, n = {}) {
	let r = [], i = [], a = [], s = [], c = 0, l;
	return E(() => ve(a)), () => {
		let u = e() || [], d = u.length;
		return u[o], w(() => {
			if (d === 0) return c !== 0 && (ve(a), a = [], r = [], i = [], c = 0, s = []), n.fallback && (r = [_e], i[0] = y((e) => (a[0] = e, n.fallback())), c = 1), i;
			for (r[0] === _e && (a[0](), a = [], r = [], i = [], c = 0), l = 0; l < d; l++) l < r.length && r[l] !== u[l] ? s[l](() => u[l]) : l >= r.length && (i[l] = y(f));
			for (; l < r.length; l++) a[l]();
			return c = s.length = a.length = d, r = u.slice(0), i = i.slice(0, c);
		});
		function f(e) {
			a[l] = e;
			let [n, r] = b(u[l]);
			return s[l] = r, t(n, l);
		}
	};
}
function j(e, t) {
	return w(() => e(t || {}));
}
function M() {
	return !0;
}
var be = {
	get(e, t, n) {
		return t === i ? n : e.get(t);
	},
	has(e, t) {
		return t === i ? !0 : e.has(t);
	},
	set: M,
	deleteProperty: M,
	getOwnPropertyDescriptor(e, t) {
		return {
			configurable: !0,
			enumerable: !0,
			get() {
				return e.get(t);
			},
			set: M,
			deleteProperty: M
		};
	},
	ownKeys(e) {
		return e.keys();
	}
};
function xe(e) {
	return (e = typeof e == "function" ? e() : e) ? e : {};
}
function Se() {
	for (let e = 0, t = this.length; e < t; ++e) {
		let t = this[e]();
		if (t !== void 0) return t;
	}
}
function Ce(...e) {
	let t = !1;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		t ||= !!r && i in r, e[n] = typeof r == "function" ? (t = !0, C(r)) : r;
	}
	if (a && t) return new Proxy({
		get(t) {
			for (let n = e.length - 1; n >= 0; n--) {
				let r = xe(e[n])[t];
				if (r !== void 0) return r;
			}
		},
		has(t) {
			for (let n = e.length - 1; n >= 0; n--) if (t in xe(e[n])) return !0;
			return !1;
		},
		keys() {
			let t = [];
			for (let n = 0; n < e.length; n++) t.push(...Object.keys(xe(e[n])));
			return [...new Set(t)];
		}
	}, be);
	let n = {}, r = Object.create(null);
	for (let t = e.length - 1; t >= 0; t--) {
		let i = e[t];
		if (!i) continue;
		let a = Object.getOwnPropertyNames(i);
		for (let e = a.length - 1; e >= 0; e--) {
			let t = a[e];
			if (t === "__proto__" || t === "constructor") continue;
			let o = Object.getOwnPropertyDescriptor(i, t);
			if (!r[t]) r[t] = o.get ? {
				enumerable: !0,
				configurable: !0,
				get: Se.bind(n[t] = [o.get.bind(i)])
			} : o.value === void 0 ? void 0 : o;
			else {
				let e = n[t];
				e && (o.get ? e.push(o.get.bind(i)) : o.value !== void 0 && e.push(() => o.value));
			}
		}
	}
	let o = {}, s = Object.keys(r);
	for (let e = s.length - 1; e >= 0; e--) {
		let t = s[e], n = r[t];
		n && n.get ? Object.defineProperty(o, t, n) : o[t] = n ? n.value : void 0;
	}
	return o;
}
function we(e, ...t) {
	let n = t.length;
	if (a && i in e) {
		let r = n > 1 ? t.flat() : t[0], i = t.map((t) => new Proxy({
			get(n) {
				return t.includes(n) ? e[n] : void 0;
			},
			has(n) {
				return t.includes(n) && n in e;
			},
			keys() {
				return t.filter((t) => t in e);
			}
		}, be));
		return i.push(new Proxy({
			get(t) {
				return r.includes(t) ? void 0 : e[t];
			},
			has(t) {
				return r.includes(t) ? !1 : t in e;
			},
			keys() {
				return Object.keys(e).filter((e) => !r.includes(e));
			}
		}, be)), i;
	}
	let r = [];
	for (let e = 0; e <= n; e++) r[e] = {};
	for (let i of Object.getOwnPropertyNames(e)) {
		let a = n;
		for (let e = 0; e < t.length; e++) if (t[e].includes(i)) {
			a = e;
			break;
		}
		let o = Object.getOwnPropertyDescriptor(e, i);
		!o.get && !o.set && o.enumerable && o.writable && o.configurable ? r[a][i] = o.value : Object.defineProperty(r[a], i, o);
	}
	return r;
}
var Te = (e) => `Stale read from <${e}>.`;
function Ee(e) {
	let t = "fallback" in e && { fallback: () => e.fallback };
	return C(ye(() => e.each, e.children, t || void 0));
}
function N(e) {
	let t = e.keyed, n = C(() => e.when, void 0, void 0), r = t ? n : C(n, void 0, { equals: (e, t) => !e == !t });
	return C(() => {
		let i = r();
		if (i) {
			let a = e.children;
			return typeof a == "function" && a.length > 0 ? w(() => a(t ? i : () => {
				if (!w(r)) throw Te("Show");
				return n();
			})) : a;
		}
		return e.fallback;
	}, void 0, void 0);
}
//#endregion
//#region node_modules/.pnpm/solid-js@1.9.14/node_modules/solid-js/web/dist/web.js
var De = /*#__PURE__*/ new Set([
	"className",
	"value",
	"readOnly",
	"noValidate",
	"formNoValidate",
	"isMap",
	"noModule",
	"playsInline",
	"adAuctionHeaders",
	"allowFullscreen",
	"browsingTopics",
	"defaultChecked",
	"defaultMuted",
	"defaultSelected",
	"disablePictureInPicture",
	"disableRemotePlayback",
	"preservesPitch",
	"shadowRootClonable",
	"shadowRootCustomElementRegistry",
	"shadowRootDelegatesFocus",
	"shadowRootSerializable",
	"sharedStorageWritable",
	.../* @__PURE__ */ "allowfullscreen.async.alpha.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.hidden.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.adauctionheaders.browsingtopics.credentialless.defaultchecked.defaultmuted.defaultselected.defer.disablepictureinpicture.disableremoteplayback.preservespitch.shadowrootclonable.shadowrootcustomelementregistry.shadowrootdelegatesfocus.shadowrootserializable.sharedstoragewritable".split(".")
]), Oe = /*#__PURE__*/ new Set([
	"innerHTML",
	"textContent",
	"innerText",
	"children"
]), ke = /*#__PURE__*/ Object.assign(Object.create(null), {
	className: "class",
	htmlFor: "for"
}), Ae = /*#__PURE__*/ Object.assign(Object.create(null), {
	class: "className",
	novalidate: {
		$: "noValidate",
		FORM: 1
	},
	formnovalidate: {
		$: "formNoValidate",
		BUTTON: 1,
		INPUT: 1
	},
	ismap: {
		$: "isMap",
		IMG: 1
	},
	nomodule: {
		$: "noModule",
		SCRIPT: 1
	},
	playsinline: {
		$: "playsInline",
		VIDEO: 1
	},
	readonly: {
		$: "readOnly",
		INPUT: 1,
		TEXTAREA: 1
	},
	adauctionheaders: {
		$: "adAuctionHeaders",
		IFRAME: 1
	},
	allowfullscreen: {
		$: "allowFullscreen",
		IFRAME: 1
	},
	browsingtopics: {
		$: "browsingTopics",
		IMG: 1
	},
	defaultchecked: {
		$: "defaultChecked",
		INPUT: 1
	},
	defaultmuted: {
		$: "defaultMuted",
		AUDIO: 1,
		VIDEO: 1
	},
	defaultselected: {
		$: "defaultSelected",
		OPTION: 1
	},
	disablepictureinpicture: {
		$: "disablePictureInPicture",
		VIDEO: 1
	},
	disableremoteplayback: {
		$: "disableRemotePlayback",
		AUDIO: 1,
		VIDEO: 1
	},
	preservespitch: {
		$: "preservesPitch",
		AUDIO: 1,
		VIDEO: 1
	},
	shadowrootclonable: {
		$: "shadowRootClonable",
		TEMPLATE: 1
	},
	shadowrootdelegatesfocus: {
		$: "shadowRootDelegatesFocus",
		TEMPLATE: 1
	},
	shadowrootserializable: {
		$: "shadowRootSerializable",
		TEMPLATE: 1
	},
	sharedstoragewritable: {
		$: "sharedStorageWritable",
		IFRAME: 1,
		IMG: 1
	}
});
function je(e, t) {
	let n = Ae[e];
	return typeof n == "object" ? n[t] ? n.$ : void 0 : n;
}
var Me = /*#__PURE__*/ new Set([
	"beforeinput",
	"click",
	"dblclick",
	"contextmenu",
	"focusin",
	"focusout",
	"input",
	"keydown",
	"keyup",
	"mousedown",
	"mousemove",
	"mouseout",
	"mouseover",
	"mouseup",
	"pointerdown",
	"pointermove",
	"pointerout",
	"pointerover",
	"pointerup",
	"touchend",
	"touchmove",
	"touchstart"
]), Ne = {
	xlink: "http://www.w3.org/1999/xlink",
	xml: "http://www.w3.org/XML/1998/namespace"
}, Pe = (e) => C(() => e());
function Fe(e, t, n) {
	let r = n.length, i = t.length, a = r, o = 0, s = 0, c = t[i - 1].nextSibling, l = null;
	for (; o < i || s < a;) {
		if (t[o] === n[s]) {
			o++, s++;
			continue;
		}
		for (; t[i - 1] === n[a - 1];) i--, a--;
		if (i === o) {
			let t = a < r ? s ? n[s - 1].nextSibling : n[a - s] : c;
			for (; s < a;) e.insertBefore(n[s++], t);
		} else if (a === s) for (; o < i;) (!l || !l.has(t[o])) && t[o].remove(), o++;
		else if (t[o] === n[a - 1] && n[s] === t[i - 1]) {
			let r = t[--i].nextSibling;
			e.insertBefore(n[s++], t[o++].nextSibling), e.insertBefore(n[--a], r), t[i] = n[a];
		} else {
			if (!l) {
				l = /* @__PURE__ */ new Map();
				let e = s;
				for (; e < a;) l.set(n[e], e++);
			}
			let r = l.get(t[o]);
			if (r != null) if (s < r && r < a) {
				let c = o, u = 1, d;
				for (; ++c < i && c < a && !((d = l.get(t[c])) == null || d !== r + u);) u++;
				if (u > r - s) {
					let i = t[o];
					for (; s < r;) e.insertBefore(n[s++], i);
				} else e.replaceChild(n[s++], t[o++]);
			} else o++;
			else t[o++].remove();
		}
	}
}
var Ie = "_$DX_DELEGATE";
function Le(e, t, n, r = {}) {
	let i;
	return y((r) => {
		i = r, t === document ? e() : R(t, e(), t.firstChild ? null : void 0, n);
	}, r.owner), () => {
		i(), t.textContent = "";
	};
}
function P(e, t, n, r) {
	let i, a = () => {
		let t = r ? document.createElementNS("http://www.w3.org/1998/Math/MathML", "template") : document.createElement("template");
		return t.innerHTML = e, n ? t.content.firstChild.firstChild : r ? t.firstChild : t.content.firstChild;
	}, o = t ? () => w(() => document.importNode(i ||= a(), !0)) : () => (i ||= a()).cloneNode(!0);
	return o.cloneNode = o, o;
}
function Re(e, t = window.document) {
	let n = t[Ie] || (t[Ie] = /* @__PURE__ */ new Set());
	for (let r = 0, i = e.length; r < i; r++) {
		let i = e[r];
		n.has(i) || (n.add(i), t.addEventListener(i, Xe));
	}
}
function F(e, t, n) {
	z(e) || (n == null ? e.removeAttribute(t) : e.setAttribute(t, n));
}
function ze(e, t, n, r) {
	z(e) || (r == null ? e.removeAttributeNS(t, n) : e.setAttributeNS(t, n, r));
}
function Be(e, t, n) {
	z(e) || (n ? e.setAttribute(t, "") : e.removeAttribute(t));
}
function Ve(e, t) {
	z(e) || (t == null ? e.removeAttribute("class") : e.className = t);
}
function He(e, t, n, r) {
	if (r) Array.isArray(n) ? (e[`$$${t}`] = n[0], e[`$$${t}Data`] = n[1]) : e[`$$${t}`] = n;
	else if (Array.isArray(n)) {
		let r = n[0];
		e.addEventListener(t, n[0] = (t) => r.call(e, n[1], t));
	} else e.addEventListener(t, n, typeof n != "function" && n);
}
function Ue(e, t, n = {}) {
	let r = Object.keys(t || {}), i = Object.keys(n), a, o;
	for (a = 0, o = i.length; a < o; a++) {
		let r = i[a];
		!r || r === "undefined" || t[r] || (Je(e, r, !1), delete n[r]);
	}
	for (a = 0, o = r.length; a < o; a++) {
		let i = r[a], o = !!t[i];
		!i || i === "undefined" || n[i] === o || !o || (Je(e, i, !0), n[i] = o);
	}
	return n;
}
function We(e, t, n) {
	if (!t) return n ? F(e, "style") : t;
	let r = e.style;
	if (typeof t == "string") return r.cssText = t;
	typeof n == "string" && (r.cssText = n = void 0), n ||= {}, t ||= {};
	let i, a;
	for (a in n) t[a] ?? r.removeProperty(a), delete n[a];
	for (a in t) i = t[a], i !== n[a] && (r.setProperty(a, i), n[a] = i);
	return n;
}
function I(e, t, n) {
	n == null ? e.style.removeProperty(t) : e.style.setProperty(t, n);
}
function Ge(e, t = {}, n, r) {
	let i = {};
	return r || x(() => i.children = B(e, t.children, i.children)), x(() => typeof t.ref == "function" && L(t.ref, e)), x(() => Ke(e, t, n, !0, i, !0)), i;
}
function L(e, t, n) {
	return w(() => e(t, n));
}
function R(e, t, n, r) {
	if (n !== void 0 && !r && (r = []), typeof t != "function") return B(e, t, r, n);
	x((r) => B(e, t(), r, n), r);
}
function Ke(e, t, n, r, i = {}, a = !1) {
	t ||= {};
	for (let r in i) if (!(r in t)) {
		if (r === "children") continue;
		i[r] = Ye(e, r, null, i[r], n, a, t);
	}
	for (let o in t) {
		if (o === "children") {
			r || B(e, t.children);
			continue;
		}
		let s = t[o];
		i[o] = Ye(e, o, s, i[o], n, a, t);
	}
}
function z(t) {
	return !!e.context && !e.done && (!t || t.isConnected);
}
function qe(e) {
	return e.toLowerCase().replace(/-([a-z])/g, (e, t) => t.toUpperCase());
}
function Je(e, t, n) {
	let r = t.trim().split(/\s+/);
	for (let t = 0, i = r.length; t < i; t++) e.classList.toggle(r[t], n);
}
function Ye(e, t, n, r, i, a, o) {
	let s, c, l, u, d;
	if (t === "style") return We(e, n, r);
	if (t === "classList") return Ue(e, n, r);
	if (n === r) return r;
	if (t === "ref") a || n(e);
	else if (t.slice(0, 3) === "on:") {
		let i = t.slice(3);
		r && e.removeEventListener(i, r, typeof r != "function" && r), n && e.addEventListener(i, n, typeof n != "function" && n);
	} else if (t.slice(0, 10) === "oncapture:") {
		let i = t.slice(10);
		r && e.removeEventListener(i, r, !0), n && e.addEventListener(i, n, !0);
	} else if (t.slice(0, 2) === "on") {
		let i = t.slice(2).toLowerCase(), a = Me.has(i);
		if (!a && r) {
			let t = Array.isArray(r) ? r[0] : r;
			e.removeEventListener(i, t);
		}
		(a || n) && (He(e, i, n, a), a && Re([i]));
	} else if (t.slice(0, 5) === "attr:") F(e, t.slice(5), n);
	else if (t.slice(0, 5) === "bool:") Be(e, t.slice(5), n);
	else if ((d = t.slice(0, 5) === "prop:") || (l = Oe.has(t)) || !i && ((u = je(t, e.tagName)) || (c = De.has(t))) || (s = e.nodeName.includes("-") || "is" in o)) {
		if (d) t = t.slice(5), c = !0;
		else if (z(e)) return n;
		t === "class" || t === "className" ? Ve(e, n) : s && !c && !l ? e[qe(t)] = n : e[u || t] = n;
	} else {
		let r = i && t.indexOf(":") > -1 && Ne[t.split(":")[0]];
		r ? ze(e, r, t, n) : F(e, ke[t] || t, n);
	}
	return n;
}
function Xe(t) {
	if (e.registry && e.events && e.events.find(([e, n]) => n === t)) return;
	let n = t.target, r = `$$${t.type}`, i = t.target, a = t.currentTarget, o = (e) => Object.defineProperty(t, "target", {
		configurable: !0,
		value: e
	}), s = () => {
		let e = n[r];
		if (e && !n.disabled) {
			let i = n[`${r}Data`];
			if (i === void 0 ? e.call(n, t) : e.call(n, i, t), t.cancelBubble) return;
		}
		return n.host && typeof n.host != "string" && !n.host._$host && n.contains(t.target) && o(n.host), !0;
	}, c = () => {
		for (; s() && (n = n._$host || n.parentNode || n.host););
	};
	if (Object.defineProperty(t, "currentTarget", {
		configurable: !0,
		get() {
			return n || document;
		}
	}), e.registry && !e.done && (e.done = _$HY.done = !0), t.composedPath) {
		let e = t.composedPath();
		o(e[0]);
		for (let t = 0; t < e.length - 2 && (n = e[t], s()); t++) {
			if (n._$host) {
				n = n._$host, c();
				break;
			}
			if (n.parentNode === a) break;
		}
	} else c();
	o(i);
}
function B(e, t, n, r, i) {
	let a = z(e);
	if (a) {
		!n && (n = [...e.childNodes]);
		let t = [];
		for (let e = 0; e < n.length; e++) {
			let r = n[e];
			r.nodeType === 8 && r.data.slice(0, 2) === "!$" ? r.remove() : t.push(r);
		}
		n = t;
	}
	for (; typeof n == "function";) n = n();
	if (t === n) return n;
	let o = typeof t, s = r !== void 0;
	if (e = s && n[0] && n[0].parentNode || e, o === "string" || o === "number") {
		if (a || o === "number" && (t = t.toString(), t === n)) return n;
		if (s) {
			let i = n[0];
			i && i.nodeType === 3 ? i.data !== t && (i.data = t) : i = document.createTextNode(t), n = V(e, n, r, i);
		} else n = n !== "" && typeof n == "string" ? e.firstChild.data = t : e.textContent = t;
	} else if (t == null || o === "boolean") {
		if (a) return n;
		n = V(e, n, r);
	} else if (o === "function") return x(() => {
		let i = t();
		for (; typeof i == "function";) i = i();
		n = B(e, i, n, r);
	}), () => n;
	else if (Array.isArray(t)) {
		let o = [], c = n && Array.isArray(n);
		if (Ze(o, t, n, i)) return x(() => n = B(e, o, n, r, !0)), () => n;
		if (a) {
			if (!o.length) return n;
			if (r === void 0) return n = [...e.childNodes];
			let t = o[0];
			if (t.parentNode !== e) return n;
			let i = [t];
			for (; (t = t.nextSibling) !== r;) i.push(t);
			return n = i;
		}
		if (o.length === 0) {
			if (n = V(e, n, r), s) return n;
		} else c ? n.length === 0 ? Qe(e, o, r) : Fe(e, n, o) : (n && V(e), Qe(e, o));
		n = o;
	} else if (t.nodeType) {
		if (a && t.parentNode) return n = s ? [t] : t;
		if (Array.isArray(n)) {
			if (s) return n = V(e, n, r, t);
			V(e, n, null, t);
		} else n == null || n === "" || !e.firstChild ? e.appendChild(t) : e.replaceChild(t, e.firstChild);
		n = t;
	}
	return n;
}
function Ze(e, t, n, r) {
	let i = !1;
	for (let a = 0, o = t.length; a < o; a++) {
		let o = t[a], s = n && n[e.length], c;
		if (!(o == null || o === !0 || o === !1)) if ((c = typeof o) == "object" && o.nodeType) e.push(o);
		else if (Array.isArray(o)) i = Ze(e, o, s) || i;
		else if (c === "function") if (r) {
			for (; typeof o == "function";) o = o();
			i = Ze(e, Array.isArray(o) ? o : [o], Array.isArray(s) ? s : [s]) || i;
		} else e.push(o), i = !0;
		else {
			let t = String(o);
			s && s.nodeType === 3 && s.data === t ? e.push(s) : e.push(document.createTextNode(t));
		}
	}
	return i;
}
function Qe(e, t, n = null) {
	for (let r = 0, i = t.length; r < i; r++) e.insertBefore(t[r], n);
}
function V(e, t, n, r) {
	if (n === void 0) return e.textContent = "";
	let i = r || document.createTextNode("");
	if (t.length) {
		let r = !1;
		for (let a = t.length - 1; a >= 0; a--) {
			let o = t[a];
			if (i !== o) {
				let t = o.parentNode === e;
				!r && !a ? t ? e.replaceChild(i, o) : e.insertBefore(i, n) : t && o.remove();
			} else r = !0;
		}
	} else e.insertBefore(i, n);
	return [i];
}
//#endregion
//#region src/components/gooey/goo-env/goo-kit.ts
var $e = 1 / 120, et = .064;
function tt(e, t, n, r) {
	let i = e.x, a = e.v, o = Math.min(Math.max(r, 0), et);
	for (; o > 1e-9;) {
		let e = Math.min($e, o), r = (-n.stiffness * (i - t) - n.damping * a) / n.mass;
		a += r * e, i += a * e, o -= e;
	}
	return {
		x: i,
		v: a
	};
}
function nt(e, t, n = .004) {
	return Math.abs(e.x - t) < n && Math.abs(e.v) < n * 12;
}
var rt = (e, t, n) => e + (t - e) * n, it = (e) => Math.min(1, Math.max(0, e)), H = (e, t = 2) => Math.round(e * 10 ** t) / 10 ** t, at = 1.6, ot = .64;
function st(e) {
	let t = Math.max(1, e.stiffness * at);
	return {
		stiffness: t,
		damping: 2 * Math.max(e.damping / (2 * Math.sqrt(e.stiffness * e.mass)), ot) * Math.sqrt(t * e.mass),
		mass: e.mass
	};
}
function ct(e) {
	let t = it(e / 100), n = rt(560, 120, t), r = rt(.32, .92, t);
	return st({
		stiffness: H(n, 1),
		damping: H(2 * r * Math.sqrt(n), 2),
		mass: 1
	});
}
function lt(e, t) {
	let n = Math.max(1, e.stiffness * t);
	return {
		stiffness: n,
		damping: e.damping * Math.sqrt(n / e.stiffness),
		mass: e.mass
	};
}
function ut(e, t) {
	let n = H(1.5 + it(e / 100) * 10.5, 1), r = H(10 + it(t / 100) * 30, 1);
	return {
		blur: n,
		k: r,
		t: H(r * .45, 1)
	};
}
function dt(e) {
	return `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${e.k} ${-e.t}`;
}
var ft = .24, pt = {
	k: .16,
	offset: .3
}, mt = .12, ht = "#3c2d14";
function gt() {
	let e = pt.k;
	return {
		rim: {
			w: 1,
			color: "#ffffff",
			a: .85
		},
		rimOut: {
			w: 1,
			color: ht,
			a: .2
		},
		hi: {
			dy: 2.5,
			blur: 1.2,
			color: "#ffffff",
			a: 1
		},
		hi2: {
			dy: 1,
			blur: .4,
			color: "#ffffff",
			a: .9
		},
		shade: {
			dy: -3,
			blur: 2,
			color: ht,
			a: .16
		},
		gradient: {
			dy: -14,
			blur: 10,
			color: "#8a7a60",
			a: .14
		},
		drop: {
			dy: 9,
			blur: 8,
			color: "#5b4526",
			a: .2
		},
		contact: {
			dy: 1.5,
			blur: 1.2,
			color: "#2a2014",
			a: .22
		},
		caustic: {
			dy: 7,
			blur: 6,
			alphaRow: `-0.12 -0.12 -0.12 0 ${H(3 * mt, 3)}`
		},
		spec: {
			a: .55,
			exponent: 26,
			surface: 3,
			elevation: 58
		},
		alphaRow: `${e} ${e} ${e} 0 ${pt.offset}`
	};
}
var U = {
	rimOut: null,
	gradient: null,
	contact: null,
	caustic: null
};
function _t(e, t, n = "splex") {
	let r = t === "dark";
	switch (e) {
		case "splex": return !r && n === "splex" ? gt() : {
			...U,
			rim: {
				w: 2,
				color: r ? "#ffffff" : "#000000",
				a: .2
			},
			hi: {
				dy: 2,
				blur: 1.5,
				color: r ? "#ffffff" : "#000000",
				a: .15
			},
			hi2: {
				dy: 1,
				blur: .5,
				color: r ? "#ffffff" : "#000000",
				a: .15
			},
			shade: null,
			drop: {
				dy: 10,
				blur: 5,
				color: r ? "#000000" : "#ffffff",
				a: r ? .05 : .5
			},
			spec: null,
			alphaRow: r ? `-0.24 -0.24 -0.24 0 ${H(.77, 3)}` : `${ft} ${ft} ${ft} 0 0.05`
		};
		case "slime": return {
			...U,
			rim: {
				w: 1.5,
				color: r ? "#0b3d00" : "#1d5c00",
				a: .35
			},
			hi: {
				dy: 3,
				blur: 2,
				color: "#ffffff",
				a: .55
			},
			hi2: null,
			shade: {
				dy: -4,
				blur: 3,
				color: "#0a3300",
				a: .35
			},
			drop: {
				dy: 6,
				blur: 6,
				color: r ? "#000000" : "#2b4a00",
				a: r ? .45 : .22
			},
			spec: {
				a: .7,
				exponent: 22,
				surface: 5,
				elevation: 55
			},
			alphaRow: "0 0 0 0 0.9"
		};
		case "mercury": return {
			...U,
			rim: {
				w: 1,
				color: "#111318",
				a: .55
			},
			hi: {
				dy: 2.5,
				blur: 1.5,
				color: "#ffffff",
				a: .75
			},
			hi2: null,
			shade: {
				dy: -5,
				blur: 4,
				color: "#05070b",
				a: .55
			},
			drop: {
				dy: 8,
				blur: 7,
				color: "#000000",
				a: r ? .55 : .28
			},
			spec: {
				a: 1,
				exponent: 30,
				surface: 7,
				elevation: 48
			},
			alphaRow: "0 0 0 0 1"
		};
		case "paper": return {
			...U,
			rim: {
				w: 1,
				color: r ? "#ffffff" : "#3c2d14",
				a: r ? .12 : .14
			},
			hi: {
				dy: 1,
				blur: .8,
				color: "#ffffff",
				a: r ? .12 : .95
			},
			hi2: null,
			shade: {
				dy: -1.5,
				blur: 1,
				color: r ? "#000000" : "#3c2d14",
				a: r ? .4 : .07
			},
			drop: {
				dy: 3,
				blur: 5,
				color: r ? "#000000" : "#3c2d14",
				a: r ? .55 : .16
			},
			spec: null,
			alphaRow: "0 0 0 0 1"
		};
	}
}
var W = {
	base: "#000000",
	knob: "#3a3a3a",
	alphaK: .1,
	alphaOffset: .78
};
function vt() {
	let e = W.alphaK;
	return {
		..._t("splex", "dark"),
		alphaRow: `${-e} ${-e} ${-e} 0 ${W.alphaOffset}`
	};
}
function yt() {
	return {
		...gt(),
		rim: {
			w: 1,
			color: "#ffffff",
			a: .7
		},
		rimOut: {
			w: 1,
			color: ht,
			a: .1
		},
		hi: {
			dy: 1.5,
			blur: 1,
			color: "#ffffff",
			a: .45
		},
		hi2: null,
		shade: null,
		gradient: null,
		drop: {
			dy: 6,
			blur: 8,
			color: "#5b4526",
			a: .08
		},
		contact: null,
		caustic: null,
		spec: null
	};
}
function bt(e, t = "glass") {
	return e === "dark" && t === "obsidian" ? vt() : e === "light" && t === "lite" ? yt() : e === "light" && t === "paper" ? _t("paper", "light") : _t("splex", e, "splex");
}
function xt(e, t, n = "glass") {
	return e === "dark" && n === "obsidian" && (t === "base" || t === "knob") ? t === "knob" ? W.knob : W.base : e === "light" && n === "paper" ? Tt("paper", "light", t) : Tt("splex", e, t, "splex");
}
var St = "#2c81ff", Ct = "#ff2a1f", wt = "#21dc11";
function Tt(e, t, n, r = "splex") {
	let i = t === "dark";
	if (n === "accent") return e === "mercury" ? "#3f7dff" : St;
	if (n === "danger") return Ct;
	if (n === "go") return e === "slime" ? "#1fae0c" : wt;
	switch (e) {
		case "splex": return i ? n === "knob" ? "#bdbdbd" : "#ffffff" : r === "splex" ? n === "knob" ? "#ebe7df" : "#ffffff" : n === "knob" ? "#5a5a5a" : "#000000";
		case "slime": return n === "knob" ? "#effed8" : "#8fe33a";
		case "mercury": return n === "knob" ? "#d6dae0" : "#7c828b";
		case "paper": return n === "knob" ? i ? "#33312d" : "#ffffff" : i ? "#1d1c1a" : "#f4f2ee";
	}
}
//#endregion
//#region src/components/gooey-labs/goo-lab-inbox-state.ts
function Et(e, t, n = 10) {
	return Math.abs(e - t) <= n;
}
//#endregion
//#region src/components/gooey/goo-env/goo-filter.tsx
var Dt = /*#__PURE__*/ P("<svg><feOffset in=goo></svg>", !1, !0, !1), Ot = /*#__PURE__*/ P("<svg><feGaussianBlur></svg>", !1, !0, !1), kt = /*#__PURE__*/ P("<svg><feComposite in2=goo operator=arithmetic k2=-1 k3=1></svg>", !1, !0, !1), At = /*#__PURE__*/ P("<svg><feColorMatrix></svg>", !1, !0, !1), jt = /*#__PURE__*/ P("<svg><feMergeNode in=contact></svg>", !1, !0, !1), Mt = /*#__PURE__*/ P("<svg><feMergeNode in=caustic></svg>", !1, !0, !1), Nt = /*#__PURE__*/ P("<svg><feMergeNode in=rimOut></svg>", !1, !0, !1), Pt = /*#__PURE__*/ P("<svg><feMergeNode in=tint></svg>", !1, !0, !1), Ft = /*#__PURE__*/ P("<svg><feMergeNode in=grad></svg>", !1, !0, !1), It = /*#__PURE__*/ P("<svg><feMergeNode in=shade></svg>", !1, !0, !1), Lt = /*#__PURE__*/ P("<svg><feMergeNode in=hi2></svg>", !1, !0, !1), Rt = /*#__PURE__*/ P("<svg><feMergeNode in=spec></svg>", !1, !0, !1), zt = /*#__PURE__*/ P("<svg><filter filterUnits=userSpaceOnUse color-interpolation-filters=sRGB><feGaussianBlur in=SourceAlpha result=sb></feGaussianBlur><feColorMatrix in=sb result=goo></feColorMatrix><feGaussianBlur in=SourceGraphic result=cb></feGaussianBlur><feColorMatrix in=cb result=cc></feColorMatrix><feComposite in=cc in2=goo operator=in result=body></feComposite><feOffset in=goo result=do></feOffset><feGaussianBlur in=do result=db></feGaussianBlur><feFlood></feFlood><feComposite in2=db operator=in result=dc></feComposite><feComposite in=dc in2=goo operator=out result=drop></feComposite><feMorphology in=goo operator=erode result=inner></feMorphology><feComposite in=goo in2=inner operator=out result=rimm></feComposite><feFlood></feFlood><feComposite in2=rimm operator=in result=rim></feComposite><feMerge><feMergeNode in=drop></feMergeNode><feMergeNode in=body></feMergeNode><feMergeNode in=hi></feMergeNode><feMergeNode in=rim></svg>", !1, !0, !1), Bt = /*#__PURE__*/ P("<svg><feFlood></svg>", !1, !0, !1), Vt = /*#__PURE__*/ P("<svg><feComposite in2=goo operator=in result=tint></svg>", !1, !0, !1), Ht = /*#__PURE__*/ P("<svg><feOffset in=goo result=co></svg>", !1, !0, !1), Ut = /*#__PURE__*/ P("<svg><feGaussianBlur in=co result=cbl></svg>", !1, !0, !1), Wt = /*#__PURE__*/ P("<svg><feComposite in2=cbl operator=in result=cfill></svg>", !1, !0, !1), Gt = /*#__PURE__*/ P("<svg><feComposite in=cfill in2=goo operator=out result=contact></svg>", !1, !0, !1), Kt = /*#__PURE__*/ P("<svg><feColorMatrix in=cb result=ka0></svg>", !1, !0, !1), qt = /*#__PURE__*/ P("<svg><feComposite in=ka0 in2=goo operator=in result=ka></svg>", !1, !0, !1), Jt = /*#__PURE__*/ P("<svg><feOffset in=ka result=ko></svg>", !1, !0, !1), Yt = /*#__PURE__*/ P("<svg><feGaussianBlur in=ko result=kb></svg>", !1, !0, !1), Xt = /*#__PURE__*/ P("<svg><feComposite in=kb in2=goo operator=out result=caustic></svg>", !1, !0, !1), Zt = /*#__PURE__*/ P("<svg><feMorphology in=goo operator=dilate result=outer></svg>", !1, !0, !1), Qt = /*#__PURE__*/ P("<svg><feComposite in=outer in2=goo operator=out result=rimom></svg>", !1, !0, !1), $t = /*#__PURE__*/ P("<svg><feComposite in2=rimom operator=in result=rimOut></svg>", !1, !0, !1), en = /*#__PURE__*/ P("<svg><feGaussianBlur in=goo result=bump></svg>", !1, !0, !1), tn = /*#__PURE__*/ P("<svg><feSpecularLighting in=bump specularConstant=0.9 lighting-color=#ffffff result=sl><feDistantLight azimuth=235></svg>", !1, !0, !1), nn = /*#__PURE__*/ P("<svg><feComposite in=sl in2=goo operator=in result=slc></svg>", !1, !0, !1), rn = /*#__PURE__*/ P("<svg><feColorMatrix in=slc result=spec></svg>", !1, !0, !1);
function an(e) {
	let t = e.replace("#", ""), n = parseInt(t.length === 3 ? t.replace(/(.)/g, "$1$1") : t, 16);
	return [
		(n >> 16 & 255) / 255,
		(n >> 8 & 255) / 255,
		(n & 255) / 255
	].map((e) => Math.round(e * 1e3) / 1e3);
}
function on(e) {
	let t = () => e.spec(), n = () => e.params(), r = (e, t) => {
		let n = an(t.color);
		return [
			(() => {
				var n = Dt();
				return F(n, "result", `${e}o`), x(() => F(n, "dy", t.dy)), n;
			})(),
			(() => {
				var n = Ot();
				return F(n, "in", `${e}o`), F(n, "result", `${e}b`), x(() => F(n, "stdDeviation", t.blur)), n;
			})(),
			(() => {
				var t = kt();
				return F(t, "in", `${e}b`), F(t, "result", `${e}m`), t;
			})(),
			(() => {
				var r = At();
				return F(r, "in", `${e}m`), F(r, "result", e), x(() => F(r, "values", `0 0 0 0 ${n[0]} 0 0 0 0 ${n[1]} 0 0 0 0 ${n[2]} 0 0 0 ${t.a} 0`)), r;
			})()
		];
	};
	return (() => {
		var i = zt(), a = i.firstChild, o = a.nextSibling, s = o.nextSibling, c = s.nextSibling, l = c.nextSibling.nextSibling, u = l.nextSibling, d = u.nextSibling, f = d.nextSibling.nextSibling.nextSibling, p = f.nextSibling.nextSibling, m = p.nextSibling.nextSibling, h = m.firstChild.nextSibling, g = h.nextSibling, _ = g.nextSibling;
		return R(i, j(N, {
			get when() {
				return e.tint?.();
			},
			children: (e) => [(() => {
				var t = Bt();
				return x((n) => {
					var r = e().color, i = e().a;
					return r !== n.e && F(t, "flood-color", n.e = r), i !== n.t && F(t, "flood-opacity", n.t = i), n;
				}, {
					e: void 0,
					t: void 0
				}), t;
			})(), Vt()]
		}), l), R(i, j(N, {
			get when() {
				return t().contact;
			},
			children: (e) => [
				(() => {
					var t = Ht();
					return x(() => F(t, "dy", e().dy)), t;
				})(),
				(() => {
					var t = Ut();
					return x(() => F(t, "stdDeviation", e().blur)), t;
				})(),
				(() => {
					var t = Bt();
					return x((n) => {
						var r = e().color, i = e().a;
						return r !== n.e && F(t, "flood-color", n.e = r), i !== n.t && F(t, "flood-opacity", n.t = i), n;
					}, {
						e: void 0,
						t: void 0
					}), t;
				})(),
				Wt(),
				Gt()
			]
		}), f), R(i, j(N, {
			get when() {
				return t().caustic;
			},
			children: (e) => [
				(() => {
					var t = Kt();
					return x(() => F(t, "values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${e().alphaRow}`)), t;
				})(),
				qt(),
				(() => {
					var t = Jt();
					return x(() => F(t, "dy", e().dy)), t;
				})(),
				(() => {
					var t = Yt();
					return x(() => F(t, "stdDeviation", e().blur)), t;
				})(),
				Xt()
			]
		}), f), R(i, j(N, {
			get when() {
				return t().rimOut;
			},
			children: (e) => [
				(() => {
					var t = Zt();
					return x(() => F(t, "radius", e().w)), t;
				})(),
				Qt(),
				(() => {
					var t = Bt();
					return x((n) => {
						var r = e().color, i = e().a;
						return r !== n.e && F(t, "flood-color", n.e = r), i !== n.t && F(t, "flood-opacity", n.t = i), n;
					}, {
						e: void 0,
						t: void 0
					}), t;
				})(),
				$t()
			]
		}), f), R(i, j(N, {
			get when() {
				return t().gradient;
			},
			children: (e) => r("grad", e())
		}), f), R(i, () => r("hi", t().hi), f), R(i, j(N, {
			get when() {
				return t().hi2;
			},
			children: (e) => r("hi2", e())
		}), f), R(i, j(N, {
			get when() {
				return t().shade;
			},
			children: (e) => r("shade", e())
		}), f), R(i, j(N, {
			get when() {
				return t().spec;
			},
			children: (e) => [
				(() => {
					var e = en();
					return x(() => F(e, "stdDeviation", Math.max(1.5, n().blur * .45))), e;
				})(),
				(() => {
					var t = tn(), n = t.firstChild;
					return x((r) => {
						var i = String(e().surface), a = String(e().exponent), o = e().elevation;
						return i !== r.e && F(t, "surfaceScale", r.e = i), a !== r.t && F(t, "specularExponent", r.t = a), o !== r.a && F(n, "elevation", r.a = o), r;
					}, {
						e: void 0,
						t: void 0,
						a: void 0
					}), t;
				})(),
				nn(),
				(() => {
					var t = rn();
					return x(() => F(t, "values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${e().a} 0`)), t;
				})()
			]
		}), m), R(m, j(N, {
			get when() {
				return t().contact;
			},
			get children() {
				return jt();
			}
		}), h), R(m, j(N, {
			get when() {
				return t().caustic;
			},
			get children() {
				return Mt();
			}
		}), h), R(m, j(N, {
			get when() {
				return t().rimOut;
			},
			get children() {
				return Nt();
			}
		}), h), R(m, j(N, {
			get when() {
				return e.tint?.();
			},
			get children() {
				return Pt();
			}
		}), g), R(m, j(N, {
			get when() {
				return t().gradient;
			},
			get children() {
				return Ft();
			}
		}), g), R(m, j(N, {
			get when() {
				return t().shade;
			},
			get children() {
				return It();
			}
		}), g), R(m, j(N, {
			get when() {
				return t().hi2;
			},
			get children() {
				return Lt();
			}
		}), _), R(m, j(N, {
			get when() {
				return t().spec;
			},
			get children() {
				return Rt();
			}
		}), null), x((r) => {
			var m = e.id, h = e.x, g = e.y, _ = e.width, v = e.height, y = n().blur, b = dt(n()), x = n().blur, S = `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${t().alphaRow}`, C = t().drop.dy, w = t().drop.blur, T = t().drop.color, E = t().drop.a, ee = t().rim.w, D = t().rim.color, te = t().rim.a;
			return m !== r.e && F(i, "id", r.e = m), h !== r.t && F(i, "x", r.t = h), g !== r.a && F(i, "y", r.a = g), _ !== r.o && F(i, "width", r.o = _), v !== r.i && F(i, "height", r.i = v), y !== r.n && F(a, "stdDeviation", r.n = y), b !== r.s && F(o, "values", r.s = b), x !== r.h && F(s, "stdDeviation", r.h = x), S !== r.r && F(c, "values", r.r = S), C !== r.d && F(l, "dy", r.d = C), w !== r.l && F(u, "stdDeviation", r.l = w), T !== r.u && F(d, "flood-color", r.u = T), E !== r.c && F(d, "flood-opacity", r.c = E), ee !== r.w && F(f, "radius", r.w = ee), D !== r.m && F(p, "flood-color", r.m = D), te !== r.f && F(p, "flood-opacity", r.f = te), r;
		}, {
			e: void 0,
			t: void 0,
			a: void 0,
			o: void 0,
			i: void 0,
			n: void 0,
			s: void 0,
			h: void 0,
			r: void 0,
			d: void 0,
			l: void 0,
			u: void 0,
			c: void 0,
			w: void 0,
			m: void 0,
			f: void 0
		}), i;
	})();
}
//#endregion
//#region src/components/gooey/goo-surfaces/goo-surfaces-core.ts
var sn = {
	subtle: 32,
	standard: 55,
	juicy: 75
}, cn = {
	subtle: 55,
	standard: 35,
	juicy: 22
};
function ln(e) {
	return ut(sn[e], 50);
}
function un(e) {
	return ct(cn[e]);
}
var G = (() => {
	let e = 2.4;
	return {
		W: 300,
		H: 300,
		MAX_R: 140,
		PERIOD: e,
		RINGS: 3,
		CYCLES: 2,
		gap: e / 3,
		scanEnd: 6.3999999999999995
	};
})();
function dn(e) {
	let t = Array(G.RINGS).fill(void 0);
	for (let n = 0; n < G.RINGS * G.CYCLES; n += 1) {
		let r = e - n * G.gap;
		r < 0 || r >= G.PERIOD || (t[n % G.RINGS] = {
			r: r / G.PERIOD * G.MAX_R,
			fade: 1 - r / G.PERIOD
		});
	}
	return t;
}
//#endregion
//#region src/components/gooey/goo-env/goo-moving-swap.ts
var fn = 120, pn = "-mv", K = /* @__PURE__ */ new Map(), mn = /* @__PURE__ */ new WeakMap(), hn = /* @__PURE__ */ new WeakMap(), gn = (e) => `${e}${pn}`;
function _n(e) {
	return K.set(e, (K.get(e) ?? 0) + 1), () => {
		let t = (K.get(e) ?? 1) - 1;
		t > 0 ? K.set(e, t) : K.delete(e);
	};
}
function vn(e) {
	return /#([^"')]+)/.exec(e.getAttribute("filter") ?? "")?.[1] ?? "";
}
function yn(e) {
	let t = fn - (performance.now() - (hn.get(e) ?? 0));
	if (t > 4) {
		setTimeout(yn, t, e);
		return;
	}
	hn.delete(e);
	let n = vn(e);
	n.endsWith(pn) && e.setAttribute("filter", `url(#${n.slice(0, -3)})`);
}
function bn(e) {
	if (!K.size) return;
	let t = mn.get(e);
	if (t === void 0 && (t = e.closest("g[filter]"), t && mn.set(e, t)), !t) return;
	let n = vn(t), r = n.endsWith(pn);
	!r && !K.has(n) || (r || t.setAttribute("filter", `url(#${gn(n)})`), hn.has(t) || setTimeout(yn, fn, t), hn.set(t, performance.now()));
}
//#endregion
//#region src/components/gooey/goo-env/goo-moving-filter.tsx
var xn = /*#__PURE__*/ P("<svg><feMerge result=under><feMergeNode in=dc></feMergeNode><feMergeNode in=line></svg>", !1, !0, !1), Sn = /*#__PURE__*/ P("<svg><feComposite in=under in2=goo operator=out result=cast></svg>", !1, !0, !1), Cn = /*#__PURE__*/ P("<svg><feOffset in=cb dy=-8 result=up></svg>", !1, !0, !1), wn = /*#__PURE__*/ P("<svg><feComposite in=goo in2=up operator=arithmetic k2=0.11 k3=-0.11 result=shade></svg>", !1, !0, !1), Tn = /*#__PURE__*/ P("<svg><feColorMatrix in=e1 result=edge></svg>", !1, !0, !1), En = /*#__PURE__*/ P("<svg><feMergeNode in=tint></svg>", !1, !0, !1), Dn = /*#__PURE__*/ P("<svg><feMergeNode in=shade></svg>", !1, !0, !1), On = /*#__PURE__*/ P("<svg><filter filterUnits=userSpaceOnUse color-interpolation-filters=sRGB><feGaussianBlur in=SourceGraphic result=cb></feGaussianBlur><feColorMatrix in=cb result=goo></feColorMatrix><feColorMatrix in=cb result=cc></feColorMatrix><feComposite in=cc in2=goo operator=in result=body></feComposite><feOffset in=cb result=do></feOffset><feColorMatrix in=do result=dc></feColorMatrix><feOffset in=cb dy=0.5 result=dn></feOffset><feColorMatrix in=dn result=ew></feColorMatrix><feComposite in=ew in2=goo operator=in></feComposite><feMerge><feMergeNode in=cast></feMergeNode><feMergeNode in=body></feMergeNode><feMergeNode in=edge></svg>", !1, !0, !1), kn = /*#__PURE__*/ P("<svg><feDropShadow dx=0 dy=0.5 stdDeviation=1 result=line></svg>", !1, !0, !1), An = /*#__PURE__*/ P("<svg><feFlood></svg>", !1, !0, !1), jn = /*#__PURE__*/ P("<svg><feComposite in2=goo operator=in result=tint></svg>", !1, !0, !1), Mn = /*#__PURE__*/ P("<svg><feComposite in=dc in2=goo operator=out result=cast></svg>", !1, !0, !1), Nn = .178, q = (e) => String(Math.round(e * 1e4) / 1e4);
function Pn(e) {
	if (!e.spec) return `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${e.alphaRow}`;
	let [t = 0, n = 0, r = 0, , i = 0] = e.alphaRow.trim().split(/\s+/).map(Number), a = 1 - Nn;
	return `.73 0 0 0 .27  0 .73 0 0 .27  0 0 .73 0 .27  ${q(t * a)} ${q(n * a)} ${q(r * a)} 0 ${q(i * a + Nn)}`;
}
function Fn(e, t, n) {
	let [r, i, a] = an(n), o = 1 / (e.blur * 2.507), s = e.t / e.k + (t + .8) * o, c = 1 / (1.6 * o);
	return `0 0 0 0 ${r}  0 0 0 0 ${i}  0 0 0 0 ${a}  0 0 0 ${q(-c)} ${q(c * s)}`;
}
function In(e) {
	let t = () => e.spec(), n = () => e.params();
	E(_n(e.id));
	let r = () => {
		let [e, n, r] = an(t().drop.color);
		return t().caustic ? `.5 -.25 -.25 0 ${e}  -.25 .5 -.25 0 ${n}  -.25 -.25 .5 0 ${r}  0 0 0 ${q(t().drop.a * 1.2)} 0` : `0 0 0 0 ${e}  0 0 0 0 ${n}  0 0 0 0 ${r}  0 0 0 ${q(t().drop.a)} 0`;
	}, i = () => (t().shade?.blur ?? 0) >= 2, a = () => t().rimOut ? 0 : t().rim.a + (t().rim.color === "#ffffff" ? t().hi.a * .4 : 0);
	return (() => {
		var o = On(), s = o.firstChild, c = s.nextSibling, l = c.nextSibling, u = l.nextSibling.nextSibling, d = u.nextSibling, f = d.nextSibling, p = f.nextSibling, m = p.nextSibling, h = m.nextSibling, g = h.firstChild.nextSibling.nextSibling;
		return R(o, j(N, {
			get when() {
				return t().rimOut;
			},
			children: (e) => (() => {
				var n = kn();
				return x((r) => {
					var i = e().color, a = q(e().a * (t().contact ? 3.1 : 2));
					return i !== r.e && F(n, "flood-color", r.e = i), a !== r.t && F(n, "flood-opacity", r.t = a), r;
				}, {
					e: void 0,
					t: void 0
				}), n;
			})()
		}), l), R(o, j(N, {
			get when() {
				return e.tint?.();
			},
			children: (e) => [(() => {
				var t = An();
				return x((n) => {
					var r = e().color, i = e().a;
					return r !== n.e && F(t, "flood-color", n.e = r), i !== n.t && F(t, "flood-opacity", n.t = i), n;
				}, {
					e: void 0,
					t: void 0
				}), t;
			})(), jn()]
		}), u), R(o, j(N, {
			get when() {
				return t().rimOut;
			},
			get fallback() {
				return Mn();
			},
			get children() {
				return [xn(), Sn()];
			}
		}), f), R(o, j(N, {
			get when() {
				return i();
			},
			get children() {
				return [Cn(), wn()];
			}
		}), f), R(o, j(N, {
			get when() {
				return a();
			},
			get children() {
				var e = Tn();
				return x(() => F(e, "values", `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${q(a())} 0`)), e;
			}
		}), h), R(h, j(N, {
			get when() {
				return e.tint?.();
			},
			get children() {
				return En();
			}
		}), g), R(h, j(N, {
			get when() {
				return i();
			},
			get children() {
				return Dn();
			}
		}), g), x((i) => {
			var f = gn(e.id), h = e.x, g = e.y, _ = e.width, v = e.height, y = n().blur, b = dt(n()), x = Pn(t()), S = t().drop.dy - +!!t().caustic, C = r(), w = Fn(n(), t().rim.w + (t().rimOut ? 0 : .4), t().rim.color), T = a() ? "e1" : "edge";
			return f !== i.e && F(o, "id", i.e = f), h !== i.t && F(o, "x", i.t = h), g !== i.a && F(o, "y", i.a = g), _ !== i.o && F(o, "width", i.o = _), v !== i.i && F(o, "height", i.i = v), y !== i.n && F(s, "stdDeviation", i.n = y), b !== i.s && F(c, "values", i.s = b), x !== i.h && F(l, "values", i.h = x), S !== i.r && F(u, "dy", i.r = S), C !== i.d && F(d, "values", i.d = C), w !== i.l && F(p, "values", i.l = w), T !== i.u && F(m, "result", i.u = T), i;
		}, {
			e: void 0,
			t: void 0,
			a: void 0,
			o: void 0,
			i: void 0,
			n: void 0,
			s: void 0,
			h: void 0,
			r: void 0,
			d: void 0,
			l: void 0,
			u: void 0
		}), o;
	})();
}
function Ln(e) {
	return [j(on, e), j(N, {
		get when() {
			return e.live !== !1;
		},
		get children() {
			return j(In, e);
		}
	})];
}
//#endregion
//#region src/components/gooey/goo-env/goo-ticker.ts
var J = /* @__PURE__ */ new Set(), Rn = 0, Y = 0;
function zn(e) {
	let t = Y ? Math.min(.05, (e - Y) / 1e3) : 1 / 60;
	Y = e;
	for (let n of [...J]) n(t, e) || J.delete(n);
	J.size ? Rn = requestAnimationFrame(zn) : (Rn = 0, Y = 0);
}
function Bn(e) {
	J.add(e), Rn ||= (Y = 0, requestAnimationFrame(zn));
}
function Vn(e) {
	J.delete(e);
}
//#endregion
//#region src/components/gooey/goo-env/goo-write.ts
var Hn = .08, Un = /* @__PURE__ */ new WeakMap();
function Wn(e, t) {
	let n = Un.get(e);
	if (n && n.length === t.length) {
		let r = !1;
		for (let e = 0; e < t.length; e += 1) if (Math.abs(t[e] - n[e]) >= Hn || t[e] === 0 != (n[e] === 0)) {
			r = !0;
			break;
		}
		if (!r) return !1;
		bn(e);
	}
	return Un.set(e, t), !0;
}
//#endregion
//#region src/components/gooey/goo-env/goo-env-core.ts
function Gn(e) {
	return e === "obsidian" ? "obsidian" : e === "lite" ? "lite" : e === "paper" ? "paper" : "glass";
}
function Kn(e) {
	return e === "light" ? "light" : "dark";
}
//#endregion
//#region src/components/gooey/goo-env/goo-env-dom.ts
function qn() {
	return Kn(typeof document > "u" ? null : document.documentElement.getAttribute("data-gooey-scheme"));
}
function Jn() {
	let [e, t] = b(qn()), n = new MutationObserver(() => t(qn()));
	return n.observe(document.documentElement, {
		attributes: !0,
		attributeFilter: ["data-gooey-scheme"]
	}), E(() => n.disconnect()), e;
}
function Yn() {
	return Gn(typeof document > "u" ? null : document.documentElement.getAttribute("data-gooey-finish"));
}
function Xn() {
	let [e, t] = b(Yn()), n = new MutationObserver(() => t(Yn()));
	return n.observe(document.documentElement, {
		attributes: !0,
		attributeFilter: ["data-gooey-finish"]
	}), E(() => n.disconnect()), e;
}
//#endregion
//#region src/utils/goo-surfaces.ts
function Zn() {
	return matchMedia("(prefers-reduced-motion:reduce)").matches;
}
//#endregion
//#region src/components/gooey/goo-surfaces/goo-surface-kit.tsx
var Qn = /*#__PURE__*/ P("<div><svg class=goo-sf-stage__svg aria-hidden=true style=position:absolute;overflow:visible;pointer-events:none><defs></defs><g>"), $n = /*#__PURE__*/ P("<svg><g></svg>", !1, !0, !1), er = 0;
function tr(e) {
	let t = Jn(), n = () => e ?? t(), r = Xn();
	return {
		scheme: n,
		fill: (e) => xt(n(), e, r())
	};
}
function nr(e) {
	let [t, n] = we(e, [
		"w",
		"h",
		"tier",
		"goo",
		"pad",
		"scheme",
		"blobs",
		"blobsTop",
		"children",
		"class",
		"style",
		"ref"
	]), r = Jn(), i = () => t.scheme ?? r(), a = Xn(), o = `goo-sf${er += 1}`, s = () => t.pad ?? 24;
	return (() => {
		var e = Qn(), r = e.firstChild, c = r.firstChild, l = c.nextSibling;
		return L((e) => t.ref?.(e), e), Ge(e, Ce(n, {
			get class() {
				return `goo-sf-stage${t.class ? ` ${t.class}` : ""}`;
			},
			get style() {
				return {
					position: "relative",
					width: `${t.w}px`,
					height: `${t.h}px`,
					...t.style ?? {}
				};
			}
		}), !1, !0), R(c, j(Ln, {
			get live() {
				return t.goo == null;
			},
			id: o,
			get x() {
				return -s();
			},
			get y() {
				return -s();
			},
			get width() {
				return t.w + s() * 2;
			},
			get height() {
				return t.h + s() * 2;
			},
			spec: () => bt(i(), a()),
			params: () => t.goo == null ? ln(t.tier ?? "standard") : ut(t.goo, 50)
		})), F(l, "filter", `url(#${o})`), R(l, () => t.blobs), R(r, (() => {
			var e = Pe(() => !!t.blobsTop);
			return () => e() ? (() => {
				var e = $n();
				return F(e, "filter", `url(#${o})`), R(e, () => t.blobsTop), e;
			})() : null;
		})(), null), R(e, () => t.children, null), x((e) => {
			var n = t.w + s() * 2, i = t.h + s() * 2, a = `${-s()} ${-s()} ${t.w + s() * 2} ${t.h + s() * 2}`, o = `${-s()}px`, c = `${-s()}px`;
			return n !== e.e && F(r, "width", e.e = n), i !== e.t && F(r, "height", e.t = i), a !== e.a && F(r, "viewBox", e.a = a), o !== e.o && I(r, "left", e.o = o), c !== e.i && I(r, "top", e.i = c), e;
		}, {
			e: void 0,
			t: void 0,
			a: void 0,
			o: void 0,
			i: void 0
		}), e;
	})();
}
function rr(e, t, n = "standard") {
	let r = Object.keys(e), i = { ...e }, a = { ...e }, o = Object.fromEntries(r.map((e) => [e, 0])), s = Object.fromEntries(r.map((e) => [e, 1])), c = {}, l = un(n), u = !0, d = () => {
		u && t(i);
	}, f = (e) => {
		if (!u) return !1;
		let t = !1;
		for (let n of r) {
			if (i[n] === a[n] && o[n] === 0) continue;
			let r = s[n] === 1 ? l : lt(l, s[n]), u = tt({
				x: i[n],
				v: o[n]
			}, a[n], r, e);
			nt(u, a[n], c[n]) ? (i[n] = a[n], o[n] = 0) : (i[n] = u.x, o[n] = u.v, t = !0);
		}
		return d(), t;
	}, p = () => {
		if (Zn()) {
			for (let e of r) i[e] = a[e], o[e] = 0;
			d();
			return;
		}
		Bn(f);
	};
	return T(d), E(() => {
		u = !1, Vn(f);
	}), {
		set: (e, t) => {
			a[e] = t, p();
		},
		setMany: (e) => {
			for (let t of Object.keys(e)) a[t] = e[t];
			p();
		},
		snap: (e, t) => {
			i[e] = t, a[e] = t, o[e] = 0, d();
		},
		kick: (e, t) => {
			Zn() || (o[e] += t, p());
		},
		get: (e) => i[e],
		tune: (e, t) => {
			s[e] = t;
		},
		tolerance: (e, t) => {
			c[e] = t;
		},
		render: d
	};
}
function ir(e) {
	let t = !1, n = (n) => t ? (e(n), !0) : !1;
	return E(() => {
		t = !1, Vn(n);
	}), {
		start: () => {
			t || (t = !0, Bn(n));
		},
		stop: () => {
			t = !1;
		}
	};
}
var X = (e) => (Math.round(e * 100) / 100).toString();
function Z(e, t, n, r) {
	!e || !Wn(e, [
		t,
		n,
		Math.max(0, r)
	]) || (e.setAttribute("cx", X(t)), e.setAttribute("cy", X(n)), e.setAttribute("r", X(Math.max(0, r))));
}
function ar(e, t, n, r = 1, i = 1, a) {
	e && (e.style.transform = `translate3d(${X(t)}px, ${X(n)}px, 0) translate(-50%, -50%) scale(${X(r)}, ${X(i)})`, a !== void 0 && (e.style.opacity = X(Math.max(0, Math.min(1, a)))));
}
//#endregion
//#region src/components/gooey/goo-surfaces/preview-radar.tsx
var or = /*#__PURE__*/ P("<svg class=goo-radar__you width=26 height=26 viewBox=\"0 0 24 24\"aria-hidden=true style=position:absolute;pointer-events:none><path d=\"M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z\"fill=currentColor opacity=0.85>"), sr = /*#__PURE__*/ P("<div style=display:flex;flex-direction:column;align-items:center;gap:8px>"), cr = /*#__PURE__*/ P("<svg><circle r=0></svg>", !1, !0, !1), lr = /*#__PURE__*/ P("<span class=goo-radar__tag aria-hidden=true style=opacity:0>"), ur = /*#__PURE__*/ P("<button type=button class=goo-radar__hit>"), dr = /*#__PURE__*/ P("<span class=goo-radar__initials aria-hidden=true style=opacity:0>"), fr = /*#__PURE__*/ P("<img class=goo-radar__photo alt style=opacity:0>"), pr = () => matchMedia("(prefers-reduced-motion: reduce)").matches, { W: mr, H: hr, RINGS: gr } = G, Q = {
	x: mr / 2,
	y: hr / 2
}, _r = 26, $ = 21, vr = 30, yr = [
	84,
	120,
	98,
	126,
	90,
	112
];
function br(e) {
	return e.split(/\s+/).filter(Boolean).slice(0, 2).map((e) => e[0].toUpperCase()).join("");
}
function xr(e, t, n, r, i, a) {
	let o = Math.min(1, Math.max(0, a)), s = (e + n) / 2, c = (t + r) / 2 - i, l = 1 - o;
	return {
		x: l * l * e + 2 * l * o * s + o * o * n,
		y: l * l * t + 2 * l * o * c + o * o * r
	};
}
function Sr(e) {
	let { fill: t } = tr("dark"), n = pr(), r = e.people.slice(0, yr.length), i = r.map((e, t) => {
		let n = -Math.PI / 2 + t * (Math.PI * 2 / Math.max(1, r.length)) + .4, i = yr[t];
		return {
			p: e,
			d: i,
			x: Q.x + Math.cos(n) * i,
			y: Q.y + Math.sin(n) * i
		};
	}), [a, o] = b(i.map(() => n)), s, c = [], l = [], u = [], d = [], f = { you: vr };
	i.forEach((e, t) => Object.assign(f, {
		[`r${t}`]: n ? $ : 0,
		[`x${t}`]: e.x,
		[`y${t}`]: e.y
	}));
	let p = rr(f, (t) => {
		Z(s, Q.x, Q.y, t.you), i.forEach((n, r) => {
			let i = Math.max(0, t[`r${r}`]), a = t[`x${r}`], o = t[`y${r}`];
			Z(l[r], a, o, i);
			let s = Math.max(0, i * 2 - 6);
			u[r] && (u[r].style.width = `${s}px`, u[r].style.height = `${s}px`), ar(u[r], a, o, 1, 1, +(i > 6)), ar(d[r], a, o + 32, 1, 1, +(i > 14 && !e.requested().has(n.p.id)));
		});
	}, "juicy"), m = [], h = 0, g = G.scanEnd, _ = ir((t) => {
		h += t;
		let r = h < g && !n, s = r ? dn(h) : [];
		for (let e = 0; e < gr; e += 1) {
			let t = s[e];
			for (let n = 0; n < _r; n += 1) {
				let r = c[e * _r + n];
				if (!t || t.r < 42) {
					Z(r, Q.x, Q.y, 0);
					continue;
				}
				let i = n / _r * Math.PI * 2 + e * .3;
				Z(r, Q.x + Math.cos(i) * t.r, Q.y + Math.sin(i) * t.r, 5 + 6 * t.fade);
			}
			t && i.forEach((e, n) => {
				!a()[n] && Et(e.d, t.r, 9) && (o((e) => e.map((e, t) => t === n ? !0 : e)), p.set(`r${n}`, $), p.kick(`r${n}`, 140), p.kick("you", 26));
			});
		}
		for (let e = m.length - 1; e >= 0; --e) {
			let n = m[e];
			n.t += t / .7;
			let r = i[n.i], a = xr(r.x, r.y, Q.x, Q.y, 56, n.t);
			p.snap(`x${n.i}`, a.x), p.snap(`y${n.i}`, a.y), n.t >= 1 && (p.set(`r${n.i}`, 0), p.kick("you", 110), m.splice(e, 1));
		}
		if (!r && m.length === 0) {
			for (let e of c) Z(e, Q.x, Q.y, 0);
			a().every(Boolean) || (o(i.map(() => !0)), i.forEach((t, n) => p.set(`r${n}`, e.requested().has(i[n].p.id) ? 0 : $))), h = 0;
		}
	});
	return T(() => {
		n || (o(i.map(() => !0)), i.forEach((e, t) => window.setTimeout(() => {
			p.set(`r${t}`, $), p.kick(`r${t}`, 140);
		}, t * 60)), p.kick("you", 26), e.onRescan((running) => running ? _.start() : _.stop()));
	}), (() => {
		var n = sr();
		return R(n, j(nr, {
			class: "goo-radar",
			w: mr,
			h: hr,
			scheme: "dark",
			tier: "standard",
			pad: 16,
			get blobs() {
				return [
					j(Ee, {
						get each() {
							return Array.from({ length: gr * _r });
						},
						children: (e, n) => (() => {
							var e = cr();
							return L((e) => c[n] = e, e), x(() => F(e, "fill", t("accent"))), e;
						})()
					}),
					(() => {
						var e = cr(), n = s;
						return typeof n == "function" ? L(n, e) : s = e, x(() => F(e, "fill", t("accent"))), e;
					})(),
					j(Ee, {
						each: i,
						children: (e, n) => (() => {
							var e = cr();
							return L((e) => l[n] = e, e), x(() => F(e, "fill", t("base"))), e;
						})()
					})
				];
			},
			get children() {
				return [(() => {
					var e = or();
					return x((t) => {
						var n = `${Q.x - 13}px`, r = `${Q.y - 13}px`;
						return n !== t.e && I(e, "left", t.e = n), r !== t.t && I(e, "top", t.t = r), t;
					}, {
						e: void 0,
						t: void 0
					}), e;
				})(), j(Ee, {
					each: i,
					children: (t, n) => [
						j(N, {
							get when() {
								return t().p.photo;
							},
							get fallback() {
								return (() => {
									var e = dr();
									return L((e) => u[n] = e, e), R(e, () => br(t().p.name)), e;
								})();
							},
							children: (e) => (() => {
								var t = fr();
								return L((e) => u[n] = e, t), x(() => F(t, "src", e())), t;
							})()
						}),
						(() => {
							var e = lr();
							return L((e) => d[n] = e, e), R(e, () => t().p.name.split(/\s+/)[0]), x(() => F(e, "data-route", t().p.id)), e;
						})(),
						j(N, {
							get when() {
								return Pe(() => !!a()[n])() && !e.requested().has(t().p.id);
							},
							get children() {
								var n = ur();
								return n.$$click = () => e.onConnect(t().p), x((e) => {
									var r = `${t().x - 26}px`, i = `${t().y - 26}px`, a = "Preview " + t().p.name, o = t().p.id;
									return r !== e.e && I(n, "left", e.e = r), i !== e.t && I(n, "top", e.t = i), a !== e.a && F(n, "aria-label", e.a = a), o !== e.o && F(n, "data-route", e.o = o), e;
								}, {
									e: void 0,
									t: void 0,
									a: void 0,
									o: void 0
								}), n;
							}
						})
					]
				})];
			}
		})), n;
	})();
}
function Cr(e, t, n, control) {
	return Le(() => j(Sr, {
		people: t,
		requested: () => /* @__PURE__ */ new Set(),
		onConnect: n,
		onRescan: control
	}), e);
}
Re(["click"]);
//#endregion
export { Sr as GooFindPeopleRadar, Cr as mount };
