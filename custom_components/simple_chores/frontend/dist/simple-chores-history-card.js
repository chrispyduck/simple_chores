/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const oe = globalThis, $e = oe.ShadowRoot && (oe.ShadyCSS === void 0 || oe.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, xe = Symbol(), Re = /* @__PURE__ */ new WeakMap();
let et = class {
  constructor(e, s, o) {
    if (this._$cssResult$ = !0, o !== xe) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = s;
  }
  get styleSheet() {
    let e = this.o;
    const s = this.t;
    if ($e && e === void 0) {
      const o = s !== void 0 && s.length === 1;
      o && (e = Re.get(s)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), o && Re.set(s, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const mt = (t) => new et(typeof t == "string" ? t : t + "", void 0, xe), w = (t, ...e) => {
  const s = t.length === 1 ? t[0] : e.reduce((o, i, r) => o + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(i) + t[r + 1], t[0]);
  return new et(s, t, xe);
}, ft = (t, e) => {
  if ($e) t.adoptedStyleSheets = e.map((s) => s instanceof CSSStyleSheet ? s : s.styleSheet);
  else for (const s of e) {
    const o = document.createElement("style"), i = oe.litNonce;
    i !== void 0 && o.setAttribute("nonce", i), o.textContent = s.cssText, t.appendChild(o);
  }
}, Ie = $e ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((e) => {
  let s = "";
  for (const o of e.cssRules) s += o.cssText;
  return mt(s);
})(t) : t;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: gt, defineProperty: bt, getOwnPropertyDescriptor: vt, getOwnPropertyNames: yt, getOwnPropertySymbols: $t, getPrototypeOf: xt } = Object, le = globalThis, Ue = le.trustedTypes, wt = Ue ? Ue.emptyScript : "", Ct = le.reactiveElementPolyfillSupport, Y = (t, e) => t, re = { toAttribute(t, e) {
  switch (e) {
    case Boolean:
      t = t ? wt : null;
      break;
    case Object:
    case Array:
      t = t == null ? t : JSON.stringify(t);
  }
  return t;
}, fromAttribute(t, e) {
  let s = t;
  switch (e) {
    case Boolean:
      s = t !== null;
      break;
    case Number:
      s = t === null ? null : Number(t);
      break;
    case Object:
    case Array:
      try {
        s = JSON.parse(t);
      } catch {
        s = null;
      }
  }
  return s;
} }, we = (t, e) => !gt(t, e), He = { attribute: !0, type: String, converter: re, reflect: !1, useDefault: !1, hasChanged: we };
Symbol.metadata ??= Symbol("metadata"), le.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let I = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, s = He) {
    if (s.state && (s.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((s = Object.create(s)).wrapped = !0), this.elementProperties.set(e, s), !s.noAccessor) {
      const o = Symbol(), i = this.getPropertyDescriptor(e, o, s);
      i !== void 0 && bt(this.prototype, e, i);
    }
  }
  static getPropertyDescriptor(e, s, o) {
    const { get: i, set: r } = vt(this.prototype, e) ?? { get() {
      return this[s];
    }, set(n) {
      this[s] = n;
    } };
    return { get: i, set(n) {
      const l = i?.call(this);
      r?.call(this, n), this.requestUpdate(e, l, o);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? He;
  }
  static _$Ei() {
    if (this.hasOwnProperty(Y("elementProperties"))) return;
    const e = xt(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(Y("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(Y("properties"))) {
      const s = this.properties, o = [...yt(s), ...$t(s)];
      for (const i of o) this.createProperty(i, s[i]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const s = litPropertyMetadata.get(e);
      if (s !== void 0) for (const [o, i] of s) this.elementProperties.set(o, i);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [s, o] of this.elementProperties) {
      const i = this._$Eu(s, o);
      i !== void 0 && this._$Eh.set(i, s);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const s = [];
    if (Array.isArray(e)) {
      const o = new Set(e.flat(1 / 0).reverse());
      for (const i of o) s.unshift(Ie(i));
    } else e !== void 0 && s.push(Ie(e));
    return s;
  }
  static _$Eu(e, s) {
    const o = s.attribute;
    return o === !1 ? void 0 : typeof o == "string" ? o : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), s = this.constructor.elementProperties;
    for (const o of s.keys()) this.hasOwnProperty(o) && (e.set(o, this[o]), delete this[o]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return ft(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, s, o) {
    this._$AK(e, o);
  }
  _$ET(e, s) {
    const o = this.constructor.elementProperties.get(e), i = this.constructor._$Eu(e, o);
    if (i !== void 0 && o.reflect === !0) {
      const r = (o.converter?.toAttribute !== void 0 ? o.converter : re).toAttribute(s, o.type);
      this._$Em = e, r == null ? this.removeAttribute(i) : this.setAttribute(i, r), this._$Em = null;
    }
  }
  _$AK(e, s) {
    const o = this.constructor, i = o._$Eh.get(e);
    if (i !== void 0 && this._$Em !== i) {
      const r = o.getPropertyOptions(i), n = typeof r.converter == "function" ? { fromAttribute: r.converter } : r.converter?.fromAttribute !== void 0 ? r.converter : re;
      this._$Em = i;
      const l = n.fromAttribute(s, r.type);
      this[i] = l ?? this._$Ej?.get(i) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, s, o, i = !1, r) {
    if (e !== void 0) {
      const n = this.constructor;
      if (i === !1 && (r = this[e]), o ??= n.getPropertyOptions(e), !((o.hasChanged ?? we)(r, s) || o.useDefault && o.reflect && r === this._$Ej?.get(e) && !this.hasAttribute(n._$Eu(e, o)))) return;
      this.C(e, s, o);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, s, { useDefault: o, reflect: i, wrapped: r }, n) {
    o && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, n ?? s ?? this[e]), r !== !0 || n !== void 0) || (this._$AL.has(e) || (this.hasUpdated || o || (s = void 0), this._$AL.set(e, s)), i === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (s) {
      Promise.reject(s);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [i, r] of this._$Ep) this[i] = r;
        this._$Ep = void 0;
      }
      const o = this.constructor.elementProperties;
      if (o.size > 0) for (const [i, r] of o) {
        const { wrapped: n } = r, l = this[i];
        n !== !0 || this._$AL.has(i) || l === void 0 || this.C(i, void 0, r, l);
      }
    }
    let e = !1;
    const s = this._$AL;
    try {
      e = this.shouldUpdate(s), e ? (this.willUpdate(s), this._$EO?.forEach((o) => o.hostUpdate?.()), this.update(s)) : this._$EM();
    } catch (o) {
      throw e = !1, this._$EM(), o;
    }
    e && this._$AE(s);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((s) => s.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((s) => this._$ET(s, this[s])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
I.elementStyles = [], I.shadowRootOptions = { mode: "open" }, I[Y("elementProperties")] = /* @__PURE__ */ new Map(), I[Y("finalized")] = /* @__PURE__ */ new Map(), Ct?.({ ReactiveElement: I }), (le.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ce = globalThis, ze = (t) => t, ne = Ce.trustedTypes, je = ne ? ne.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, tt = "$lit$", S = `lit$${Math.random().toFixed(9).slice(2)}$`, st = "?" + S, St = `<${st}>`, D = document, V = () => D.createComment(""), G = (t) => t === null || typeof t != "object" && typeof t != "function", Se = Array.isArray, Et = (t) => Se(t) || typeof t?.[Symbol.iterator] == "function", _e = `[ 	
\f\r]`, W = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Le = /-->/g, Fe = />/g, T = RegExp(`>|${_e}(?:([^\\s"'>=/]+)(${_e}*=${_e}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), qe = /'/g, Be = /"/g, it = /^(?:script|style|textarea|title)$/i, kt = (t) => (e, ...s) => ({ _$litType$: t, strings: e, values: s }), a = kt(1), z = Symbol.for("lit-noChange"), c = Symbol.for("lit-nothing"), We = /* @__PURE__ */ new WeakMap(), O = D.createTreeWalker(D, 129);
function ot(t, e) {
  if (!Se(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return je !== void 0 ? je.createHTML(e) : e;
}
const At = (t, e) => {
  const s = t.length - 1, o = [];
  let i, r = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", n = W;
  for (let l = 0; l < s; l++) {
    const h = t[l];
    let u, _, p = -1, b = 0;
    for (; b < h.length && (n.lastIndex = b, _ = n.exec(h), _ !== null); ) b = n.lastIndex, n === W ? _[1] === "!--" ? n = Le : _[1] !== void 0 ? n = Fe : _[2] !== void 0 ? (it.test(_[2]) && (i = RegExp("</" + _[2], "g")), n = T) : _[3] !== void 0 && (n = T) : n === T ? _[0] === ">" ? (n = i ?? W, p = -1) : _[1] === void 0 ? p = -2 : (p = n.lastIndex - _[2].length, u = _[1], n = _[3] === void 0 ? T : _[3] === '"' ? Be : qe) : n === Be || n === qe ? n = T : n === Le || n === Fe ? n = W : (n = T, i = void 0);
    const m = n === T && t[l + 1].startsWith("/>") ? " " : "";
    r += n === W ? h + St : p >= 0 ? (o.push(u), h.slice(0, p) + tt + h.slice(p) + S + m) : h + S + (p === -2 ? l : m);
  }
  return [ot(t, r + (t[s] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), o];
};
class X {
  constructor({ strings: e, _$litType$: s }, o) {
    let i;
    this.parts = [];
    let r = 0, n = 0;
    const l = e.length - 1, h = this.parts, [u, _] = At(e, s);
    if (this.el = X.createElement(u, o), O.currentNode = this.el.content, s === 2 || s === 3) {
      const p = this.el.content.firstChild;
      p.replaceWith(...p.childNodes);
    }
    for (; (i = O.nextNode()) !== null && h.length < l; ) {
      if (i.nodeType === 1) {
        if (i.hasAttributes()) for (const p of i.getAttributeNames()) if (p.endsWith(tt)) {
          const b = _[n++], m = i.getAttribute(p).split(S), C = /([.?@])?(.*)/.exec(b);
          h.push({ type: 1, index: r, name: C[2], strings: m, ctor: C[1] === "." ? Ot : C[1] === "?" ? Pt : C[1] === "@" ? Dt : he }), i.removeAttribute(p);
        } else p.startsWith(S) && (h.push({ type: 6, index: r }), i.removeAttribute(p));
        if (it.test(i.tagName)) {
          const p = i.textContent.split(S), b = p.length - 1;
          if (b > 0) {
            i.textContent = ne ? ne.emptyScript : "";
            for (let m = 0; m < b; m++) i.append(p[m], V()), O.nextNode(), h.push({ type: 2, index: ++r });
            i.append(p[b], V());
          }
        }
      } else if (i.nodeType === 8) if (i.data === st) h.push({ type: 2, index: r });
      else {
        let p = -1;
        for (; (p = i.data.indexOf(S, p + 1)) !== -1; ) h.push({ type: 7, index: r }), p += S.length - 1;
      }
      r++;
    }
  }
  static createElement(e, s) {
    const o = D.createElement("template");
    return o.innerHTML = e, o;
  }
}
function j(t, e, s = t, o) {
  if (e === z) return e;
  let i = o !== void 0 ? s._$Co?.[o] : s._$Cl;
  const r = G(e) ? void 0 : e._$litDirective$;
  return i?.constructor !== r && (i?._$AO?.(!1), r === void 0 ? i = void 0 : (i = new r(t), i._$AT(t, s, o)), o !== void 0 ? (s._$Co ??= [])[o] = i : s._$Cl = i), i !== void 0 && (e = j(t, i._$AS(t, e.values), i, o)), e;
}
class Tt {
  constructor(e, s) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = s;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: s }, parts: o } = this._$AD, i = (e?.creationScope ?? D).importNode(s, !0);
    O.currentNode = i;
    let r = O.nextNode(), n = 0, l = 0, h = o[0];
    for (; h !== void 0; ) {
      if (n === h.index) {
        let u;
        h.type === 2 ? u = new ee(r, r.nextSibling, this, e) : h.type === 1 ? u = new h.ctor(r, h.name, h.strings, this, e) : h.type === 6 && (u = new Nt(r, this, e)), this._$AV.push(u), h = o[++l];
      }
      n !== h?.index && (r = O.nextNode(), n++);
    }
    return O.currentNode = D, i;
  }
  p(e) {
    let s = 0;
    for (const o of this._$AV) o !== void 0 && (o.strings !== void 0 ? (o._$AI(e, o, s), s += o.strings.length - 2) : o._$AI(e[s])), s++;
  }
}
class ee {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, s, o, i) {
    this.type = 2, this._$AH = c, this._$AN = void 0, this._$AA = e, this._$AB = s, this._$AM = o, this.options = i, this._$Cv = i?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const s = this._$AM;
    return s !== void 0 && e?.nodeType === 11 && (e = s.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, s = this) {
    e = j(this, e, s), G(e) ? e === c || e == null || e === "" ? (this._$AH !== c && this._$AR(), this._$AH = c) : e !== this._$AH && e !== z && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Et(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== c && G(this._$AH) ? this._$AA.nextSibling.data = e : this.T(D.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: s, _$litType$: o } = e, i = typeof o == "number" ? this._$AC(e) : (o.el === void 0 && (o.el = X.createElement(ot(o.h, o.h[0]), this.options)), o);
    if (this._$AH?._$AD === i) this._$AH.p(s);
    else {
      const r = new Tt(i, this), n = r.u(this.options);
      r.p(s), this.T(n), this._$AH = r;
    }
  }
  _$AC(e) {
    let s = We.get(e.strings);
    return s === void 0 && We.set(e.strings, s = new X(e)), s;
  }
  k(e) {
    Se(this._$AH) || (this._$AH = [], this._$AR());
    const s = this._$AH;
    let o, i = 0;
    for (const r of e) i === s.length ? s.push(o = new ee(this.O(V()), this.O(V()), this, this.options)) : o = s[i], o._$AI(r), i++;
    i < s.length && (this._$AR(o && o._$AB.nextSibling, i), s.length = i);
  }
  _$AR(e = this._$AA.nextSibling, s) {
    for (this._$AP?.(!1, !0, s); e !== this._$AB; ) {
      const o = ze(e).nextSibling;
      ze(e).remove(), e = o;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class he {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, s, o, i, r) {
    this.type = 1, this._$AH = c, this._$AN = void 0, this.element = e, this.name = s, this._$AM = i, this.options = r, o.length > 2 || o[0] !== "" || o[1] !== "" ? (this._$AH = Array(o.length - 1).fill(new String()), this.strings = o) : this._$AH = c;
  }
  _$AI(e, s = this, o, i) {
    const r = this.strings;
    let n = !1;
    if (r === void 0) e = j(this, e, s, 0), n = !G(e) || e !== this._$AH && e !== z, n && (this._$AH = e);
    else {
      const l = e;
      let h, u;
      for (e = r[0], h = 0; h < r.length - 1; h++) u = j(this, l[o + h], s, h), u === z && (u = this._$AH[h]), n ||= !G(u) || u !== this._$AH[h], u === c ? e = c : e !== c && (e += (u ?? "") + r[h + 1]), this._$AH[h] = u;
    }
    n && !i && this.j(e);
  }
  j(e) {
    e === c ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class Ot extends he {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === c ? void 0 : e;
  }
}
class Pt extends he {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== c);
  }
}
class Dt extends he {
  constructor(e, s, o, i, r) {
    super(e, s, o, i, r), this.type = 5;
  }
  _$AI(e, s = this) {
    if ((e = j(this, e, s, 0) ?? c) === z) return;
    const o = this._$AH, i = e === c && o !== c || e.capture !== o.capture || e.once !== o.once || e.passive !== o.passive, r = e !== c && (o === c || i);
    i && this.element.removeEventListener(this.name, this, o), r && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Nt {
  constructor(e, s, o) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = s, this.options = o;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    j(this, e);
  }
}
const Mt = Ce.litHtmlPolyfillSupport;
Mt?.(X, ee), (Ce.litHtmlVersions ??= []).push("3.3.3");
const Rt = (t, e, s) => {
  const o = s?.renderBefore ?? e;
  let i = o._$litPart$;
  if (i === void 0) {
    const r = s?.renderBefore ?? null;
    o._$litPart$ = i = new ee(e.insertBefore(V(), r), r, void 0, s ?? {});
  }
  return i._$AI(t), i;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ee = globalThis;
class f extends I {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const s = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Rt(s, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return z;
  }
}
f._$litElement$ = !0, f.finalized = !0, Ee.litElementHydrateSupport?.({ LitElement: f });
const It = Ee.litElementPolyfillSupport;
It?.({ LitElement: f });
(Ee.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ut = { attribute: !0, type: String, converter: re, reflect: !1, hasChanged: we }, Ht = (t = Ut, e, s) => {
  const { kind: o, metadata: i } = s;
  let r = globalThis.litPropertyMetadata.get(i);
  if (r === void 0 && globalThis.litPropertyMetadata.set(i, r = /* @__PURE__ */ new Map()), o === "setter" && ((t = Object.create(t)).wrapped = !0), r.set(s.name, t), o === "accessor") {
    const { name: n } = s;
    return { set(l) {
      const h = e.get.call(this);
      e.set.call(this, l), this.requestUpdate(n, h, t, !0, l);
    }, init(l) {
      return l !== void 0 && this.C(n, void 0, t, l), l;
    } };
  }
  if (o === "setter") {
    const { name: n } = s;
    return function(l) {
      const h = this[n];
      e.call(this, l), this.requestUpdate(n, h, t, !0, l);
    };
  }
  throw Error("Unsupported decorator location: " + o);
};
function v(t) {
  return (e, s) => typeof s == "object" ? Ht(t, e, s) : ((o, i, r) => {
    const n = i.hasOwnProperty(r);
    return i.constructor.createProperty(r, o), n ? Object.getOwnPropertyDescriptor(i, r) : void 0;
  })(t, e, s);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function d(t) {
  return v({ ...t, state: !0, attribute: !1 });
}
function y(t) {
  return (e) => {
    customElements.get(t) || customElements.define(t, e);
  };
}
const P = "simple_chores", rt = "sensor.simple_chore_", ke = "sensor.simple_chore_privilege_", nt = "sensor.simple_chore_meta_", at = "sensor.simple_chore_category_", ct = "mdi:clipboard-list-outline", lt = "mdi:star";
function zt(t) {
  const e = Math.floor(t / 60), s = t % 60;
  return e === 0 ? `${s} min` : s === 0 ? `${e} hr` : `${e} hr ${s} min`;
}
function N(t) {
  const e = /* @__PURE__ */ new Map();
  for (const [s, o] of Object.entries(t)) {
    if (!s.startsWith(rt) || s.startsWith(ke) || s.startsWith(nt) || s.startsWith(at)) continue;
    const i = o.attributes, r = i.chore_slug;
    if (!r) continue;
    let n = e.get(r);
    n || (n = {
      slug: r,
      name: i.chore_name ?? r,
      description: i.description ?? "",
      frequency: i.frequency ?? "daily",
      icon: i.icon ?? ct,
      // default_points is the chore's shared value; older/unrefreshed
      // sensors may not have it yet, so fall back to this assignee's
      // resolved points rather than leaving the definition unset.
      points: i.default_points ?? i.points ?? 0,
      category: i.category ?? null,
      suggestedDuration: i.suggested_duration || null,
      assignees: []
    }, e.set(r, n)), n.assignees.push({
      assignee: i.assignee,
      entityId: s,
      state: o.state,
      points: i.points ?? n.points,
      activeSince: i.active_since ?? null,
      timerEndsAt: i.timer_ends_at ?? null
    });
  }
  for (const s of e.values())
    s.assignees.sort((o, i) => o.assignee.localeCompare(i.assignee));
  return [...e.values()].sort((s, o) => s.name.localeCompare(o.name));
}
function ae(t) {
  const e = /* @__PURE__ */ new Map();
  for (const [s, o] of Object.entries(t)) {
    if (!s.startsWith(ke)) continue;
    const i = o.attributes, r = i.privilege_slug;
    if (!r) continue;
    let n = e.get(r);
    n || (n = {
      slug: r,
      name: i.privilege_name ?? r,
      icon: i.icon ?? lt,
      behavior: i.behavior ?? "automatic",
      linkedChores: i.linked_chores ?? [],
      assignees: []
    }, e.set(r, n)), n.assignees.push({
      assignee: i.assignee,
      entityId: s,
      state: o.state,
      disableUntil: i.disable_until,
      disableReason: i.disable_reason
    });
  }
  for (const s of e.values())
    s.assignees.sort((o, i) => o.assignee.localeCompare(i.assignee));
  return [...e.values()].sort((s, o) => s.name.localeCompare(o.name));
}
function L(t, e) {
  const s = /* @__PURE__ */ new Set();
  for (const o of t)
    for (const i of o.assignees) s.add(i.assignee);
  for (const o of e)
    for (const i of o.assignees) s.add(i.assignee);
  return [...s].sort((o, i) => o.localeCompare(i));
}
function jt(t) {
  return t ? t.map((e) => ({
    id: e.id,
    timestamp: e.timestamp,
    action: e.action,
    choreSlug: e.chore_slug,
    choreName: e.chore_name ?? e.chore_slug,
    category: e.category ?? null,
    assignee: e.assignee,
    pointsDelta: e.points_delta ?? 0,
    pointsTotal: e.points_total ?? 0,
    pointsMissed: e.points_missed ?? 0,
    missedTotal: e.missed_total ?? null,
    reason: e.reason ?? null,
    durationMinutes: e.duration_minutes ?? null,
    penalty: e.penalty ?? null,
    undone: e.undone ?? !1
  })) : [];
}
function Lt(t) {
  switch (t) {
    case "completed":
      return "Completed";
    case "uncompleted":
      return "Un-completed";
    case "reset":
      return "Reset";
    case "missed":
      return "Missed";
    case "adjusted":
      return "Adjusted";
    case "points_reset":
      return "Points reset";
    case "undone":
      return "Undone";
    case "privilege_enabled":
      return "Privilege enabled";
    case "privilege_disabled":
      return "Privilege disabled";
    case "privilege_temporarily_disabled":
      return "Temporarily disabled";
    default:
      return t;
  }
}
function Ft(t) {
  return t === "completed" || t === "privilege_enabled" ? "state-good" : t === "uncompleted" || t === "undone" || t === "privilege_disabled" ? "state-bad" : t === "missed" || t === "adjusted" || t === "privilege_temporarily_disabled" ? "state-warn" : "state-neutral";
}
var qt = Object.defineProperty, Bt = Object.getOwnPropertyDescriptor, Ae = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? Bt(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && qt(e, s, i), i;
};
const Wt = 7, Ke = "simple-chores-history-card-editor-assignees";
let J = class extends f {
  constructor() {
    super(...arguments), this._config = {
      type: "custom:simple-chores-history-card",
      assignee: ""
    };
  }
  setConfig(t) {
    this._config = t;
  }
  render() {
    if (!this.hass) return c;
    const t = this._config, e = L(N(this.hass.states), []);
    return a`
      <div class="form">
        <label>
          Assignee
          <input
            type="text"
            list=${Ke}
            placeholder="e.g. alice"
            .value=${t.assignee ?? ""}
            @input=${(s) => this._update({ assignee: s.target.value })}
          />
        </label>
        <datalist id=${Ke}>
          ${e.map((s) => a`<option value=${s}></option>`)}
        </datalist>

        <label>
          Title (optional)
          <input
            type="text"
            placeholder="No header"
            .value=${t.title ?? ""}
            @input=${(s) => this._update({ title: s.target.value })}
          />
        </label>

        <label>
          Days to show
          <input
            type="number"
            min="1"
            .value=${String(t.days ?? Wt)}
            @input=${(s) => {
      const o = Number(s.target.value);
      Number.isFinite(o) && o > 0 && this._update({ days: o });
    }}
          />
        </label>

        <div class="hint">Event types to show</div>
        <div class="checkboxes">
          <label class="checkbox-item">
            <input
              type="checkbox"
              .checked=${t.show_completed ?? !0}
              @change=${(s) => this._update({
      show_completed: s.target.checked
    })}
            />
            Completed
          </label>
          <label class="checkbox-item">
            <input
              type="checkbox"
              .checked=${t.show_uncompleted ?? !0}
              @change=${(s) => this._update({
      show_uncompleted: s.target.checked
    })}
            />
            Uncompleted
          </label>
          <label class="checkbox-item">
            <input
              type="checkbox"
              .checked=${t.show_missed ?? !0}
              @change=${(s) => this._update({ show_missed: s.target.checked })}
            />
            Missed
          </label>
          <label class="checkbox-item">
            <input
              type="checkbox"
              .checked=${t.show_reset ?? !1}
              @change=${(s) => this._update({ show_reset: s.target.checked })}
            />
            Reset
          </label>
        </div>
      </div>
    `;
  }
  /** Merge `changes` into the config, drop an empty title, then notify Lovelace. */
  _update(t) {
    const e = { ...this._config, ...t };
    e.title || delete e.title, this._config = e, this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: e },
        bubbles: !0,
        composed: !0
      })
    );
  }
};
J.styles = w`
    .form {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 8px 0;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    input[type="text"],
    input[type="number"] {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
    }
    .hint {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .checkboxes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
    }
    .checkbox-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
  `;
Ae([
  v({ attribute: !1 })
], J.prototype, "hass", 2);
Ae([
  d()
], J.prototype, "_config", 2);
J = Ae([
  y("simple-chores-history-card-editor")
], J);
var Kt = Object.defineProperty, Yt = Object.getOwnPropertyDescriptor, F = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? Yt(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && Kt(e, s, i), i;
};
const Ye = 7, Vt = 1440 * 60 * 1e3;
let E = class extends f {
  constructor() {
    super(...arguments), this._entries = null, this._error = null, this._loading = !1;
  }
  setConfig(t) {
    if (!t.assignee)
      throw new Error("simple-chores-history-card: 'assignee' is required");
    this._config = t;
  }
  updated(t) {
    this.hass && this._config && this._entries === null && !this._loading && this._loadHistory();
  }
  getCardSize() {
    return 1 + Math.min(this._config?.days ?? Ye, 10);
  }
  static getStubConfig() {
    return { assignee: "" };
  }
  static async getConfigElement() {
    return document.createElement("simple-chores-history-card-editor");
  }
  async _loadHistory() {
    this._loading = !0;
    try {
      const t = await this.hass.callWS({
        type: "call_service",
        domain: P,
        service: "get_history",
        service_data: {},
        return_response: !0
      });
      this._entries = jt(t?.response?.entries);
    } catch (t) {
      this._error = t instanceof Error ? t.message : String(t);
    } finally {
      this._loading = !1;
    }
  }
  _actionEnabled(t) {
    switch (t) {
      case "completed":
        return this._config.show_completed ?? !0;
      case "uncompleted":
        return this._config.show_uncompleted ?? !0;
      case "missed":
        return this._config.show_missed ?? !0;
      case "reset":
        return this._config.show_reset ?? !1;
      default:
        return !0;
    }
  }
  render() {
    if (!this._config) return c;
    const t = this._config.days ?? Ye, e = Date.now() - t * Vt, s = (this._entries ?? []).filter(
      (o) => o.assignee === this._config.assignee && this._actionEnabled(o.action) && new Date(o.timestamp).getTime() >= e
    ).sort((o, i) => i.timestamp.localeCompare(o.timestamp));
    return a`
      <ha-card header=${this._config.title ?? c}>
        <div class="card-content">
          ${this._error ? a`<p class="error">${this._error}</p>` : this._entries === null ? a`<p class="empty">Loading&hellip;</p>` : s.length === 0 ? a`<p class="empty">Nothing to show yet.</p>` : this._renderTable(s)}
        </div>
      </ha-card>
    `;
  }
  _renderTable(t) {
    const e = [];
    let s = null;
    for (const o of t) {
      const i = this._dateKey(o.timestamp);
      i !== s && (e.push(
        a`<div class="date-header">${this._formatDate(o.timestamp)}</div>`
      ), s = i), e.push(this._renderRow(o));
    }
    return a`
      <div class="table">
        <div class="row col-header">
          <div class="cell time">Time</div>
          <div class="cell event">Event</div>
          <div class="cell chore">Chore</div>
          <div class="cell col-span-header">Earned</div>
          <div class="cell col-span-header">Missed</div>
        </div>
        ${e}
      </div>
    `;
  }
  _renderRow(t) {
    const e = t.pointsDelta > 0 ? "points-positive" : t.pointsDelta < 0 ? "points-negative" : "", s = t.pointsDelta > 0 ? `+${t.pointsDelta}` : t.pointsDelta;
    return a`
      <div class="row ${t.undone ? "row-undone" : ""}">
        <div class="cell time">${this._formatTime(t.timestamp)}</div>
        <div class="cell event">
          <span class="state-chip ${Ft(t.action)}">
            ${Lt(t.action)}
          </span>
        </div>
        <div class="cell chore">${t.choreName}</div>
        <div class="cell delta ${e}">
          ${t.pointsDelta !== 0 ? s : c}
        </div>
        <div class="cell earned">${t.pointsTotal}</div>
        <div class="cell delta points-negative">
          ${t.pointsMissed > 0 ? `+${t.pointsMissed}` : c}
        </div>
        <div class="cell missed">${t.missedTotal ?? "—"}</div>
      </div>
    `;
  }
  /** Grouping key only - not for display, so locale/format changes can't split a day. */
  _dateKey(t) {
    const e = new Date(t);
    return Number.isNaN(e.getTime()) ? t : e.toDateString();
  }
  _formatDate(t) {
    const e = new Date(t);
    return Number.isNaN(e.getTime()) ? t : e.toLocaleDateString(void 0, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }
  _formatTime(t) {
    const e = new Date(t);
    return Number.isNaN(e.getTime()) ? t : e.toLocaleTimeString(void 0, { hour: "numeric", minute: "2-digit" });
  }
};
E.styles = w`
    .card-content {
      padding: 4px 16px 16px;
    }
    .empty,
    .error {
      padding: 8px 0;
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
    }
    .table {
      overflow-x: auto;
    }
    .date-header {
      padding: 12px 0 4px;
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
    }
    .date-header:first-of-type {
      padding-top: 0;
    }
    .row {
      display: grid;
      grid-template-columns: 0.6fr 0.9fr 1.6fr 0.35fr 0.25fr 0.35fr 0.25fr;
      gap: 6px;
      align-items: center;
      padding: 4px 0;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      font-size: 13px;
      min-width: 460px;
    }
    /* Each .row is its own grid, so fr-tracks only line up across rows if
       no cell's content can force its track wider than its fr share - the
       default min-width:auto on grid items sizes to content otherwise
       (most visibly .chore, where a long name ignores its white-space:
       nowrap + ellipsis and just widens the track instead of truncating). */
    .cell {
      min-width: 0;
    }
    .row:last-child {
      border-bottom: none;
    }
    .row-undone {
      opacity: 0.7;
    }
    .row-undone .cell.chore,
    .row-undone .state-chip {
      text-decoration: line-through;
    }
    .col-header {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    /* Covers its delta+total column pair, so those two can be narrower
       individually while the label still reads clearly across both. */
    .col-span-header {
      grid-column: span 2;
      text-align: center;
    }
    .cell.chore {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--primary-text-color, #212121);
    }
    .cell.earned,
    .cell.missed,
    .cell.delta {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .cell.delta {
      font-size: 11px;
    }
    .points-positive {
      color: #2e7d32;
    }
    .points-negative {
      color: var(--error-color, #db4437);
    }
    .state-chip {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .state-good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .state-warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .state-bad {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .state-neutral {
      background: rgba(0, 0, 0, 0.06);
      color: var(--secondary-text-color, #727272);
    }
  `;
F([
  v({ attribute: !1 })
], E.prototype, "hass", 2);
F([
  d()
], E.prototype, "_config", 2);
F([
  d()
], E.prototype, "_entries", 2);
F([
  d()
], E.prototype, "_error", 2);
F([
  d()
], E.prototype, "_loading", 2);
E = F([
  y("simple-chores-history-card")
], E);
window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-history-card",
  name: "Chore History",
  description: "Shows one assignee's recent Simple Chores activity.",
  preview: !1
});
const be = 5, Te = [43, 123, 185], Oe = [219, 68, 55];
function U(t, e) {
  if (Array.isArray(t) && t.length === 3 && t.every((s) => Number.isFinite(s)))
    return t.map((s) => Math.min(255, Math.max(0, Math.round(s))));
  if (typeof t == "string") {
    let s = t.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(s) && (s = [...s].map((o) => o + o).join("")), /^[0-9a-f]{6}$/i.test(s))
      return [0, 2, 4].map((o) => parseInt(s.slice(o, o + 2), 16));
  }
  return e;
}
function Gt(t, e, s, o) {
  const i = e > 0 ? Math.min(1, Math.max(0, t / e)) : 1;
  return s.map((r, n) => Math.round(r + (o[n] - r) * i));
}
const Pe = "chore-menu", ht = [
  { id: Pe, label: "Show chore options" },
  {
    id: "complete-chore",
    label: "Complete chore",
    operation: (t) => t === "Complete" ? null : "complete"
  },
  {
    id: "start-chore",
    label: "Start chore (mark in progress)",
    // Starting a finished chore would silently take its points back -
    // that's what "Mark incomplete" is for.
    operation: (t) => t === "Complete" || t === "Active" ? null : "start"
  },
  {
    id: "start-or-complete-chore",
    label: "Start chore, then complete it",
    operation: (t) => t === "Complete" ? null : t === "Active" ? "complete" : "start"
  },
  {
    id: "reopen-chore",
    label: "Mark incomplete",
    operation: (t) => t === "Complete" ? "incomplete" : t === "Active" ? "stop" : null
  }
], De = {
  tap: Pe,
  hold: "reopen-chore",
  double_tap: "none"
};
function dt(t) {
  return ht.find((e) => e.id === t);
}
function Xt(t) {
  const e = Number(t.attributes.suggested_duration);
  if (!(e > 0)) return;
  const s = Math.floor(e / 60), o = Math.round(e % 60);
  return `${String(s).padStart(2, "0")}:${String(o).padStart(2, "0")}:00`;
}
const x = {
  complete: { id: "complete", icon: "mdi:check", label: "Complete" },
  incomplete: { id: "incomplete", icon: "mdi:checkbox-blank-outline", label: "Mark incomplete" },
  start: { id: "start", icon: "mdi:play", label: "Start" },
  pause: { id: "pause", icon: "mdi:pause", label: "Pause" },
  resume: { id: "resume", icon: "mdi:play", label: "Resume" },
  stop: { id: "stop", icon: "mdi:stop", label: "Stop" }
};
function Jt(t, e) {
  const s = t.state;
  if (s === "Not Requested") return [];
  if (s === "Complete") return [x.incomplete];
  if (!e) return [x.complete];
  if (s !== "Active") return [x.complete, x.start];
  const o = e.state === "active" ? x.pause : e.state === "paused" ? x.resume : x.start;
  return [x.complete, o, x.stop];
}
function Ve(t) {
  if (typeof t != "string") return NaN;
  const e = t.split(":").map(Number);
  return e.length !== 3 || e.some((s) => Number.isNaN(s)) ? NaN : e[0] * 3600 + e[1] * 60 + e[2];
}
function Zt(t, e, s, o = Date.now()) {
  if (t.state !== "Active") return null;
  if (s) {
    if (e?.state === "paused") {
      const n = Ve(e.attributes.remaining);
      return Number.isNaN(n) ? null : { remaining: n, paused: !0 };
    }
    if (e?.state === "active") {
      const n = Date.parse(e.attributes.finishes_at ?? "");
      if (!Number.isNaN(n)) return { remaining: Math.round((n - o) / 1e3), paused: !1 };
      const l = Ve(e.attributes.remaining);
      return Number.isNaN(l) ? null : { remaining: l, paused: !1 };
    }
    return null;
  }
  const i = t.attributes.timer_paused_remaining;
  if (typeof i == "number") return { remaining: i, paused: !0 };
  const r = Date.parse(t.attributes.timer_ends_at ?? "");
  return Number.isNaN(r) ? null : { remaining: Math.round((r - o) / 1e3), paused: !1 };
}
function Qt(t) {
  const e = Math.max(0, Math.round(t)), s = Math.floor(e / 3600), o = Math.floor(e % 3600 / 60), i = String(e % 60).padStart(2, "0");
  return s > 0 ? `${s}:${String(o).padStart(2, "0")}:${i}` : `${o}:${i}`;
}
var es = Object.defineProperty, ts = Object.getOwnPropertyDescriptor, de = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? ts(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && es(e, s, i), i;
};
const se = "simple-chores-chore-card-editor-entities", me = {
  entity: "Chore",
  show_description: "Show description",
  show_points: "Show points",
  show_duration: "Show suggested duration",
  color_by_points: "Color points badge by value",
  high_points: "High value threshold (points)",
  low_points_color: "Low value color",
  high_points_color: "High value color",
  interactions: "Interactions",
  tap_behavior: "Tap behavior",
  hold_behavior: "Hold behavior",
  double_tap_behavior: "Double tap behavior",
  tap_action: "Tap action",
  hold_action: "Hold action",
  double_tap_action: "Double tap action",
  timer_entity: "Timer"
}, K = ["tap", "hold", "double_tap"], H = "other", Ge = [
  ...ht.map((t) => ({ value: t.id, label: t.label })),
  { value: "none", label: "Do nothing" },
  { value: H, label: "Other Home Assistant action…" }
], ss = ["more-info", "toggle", "navigate", "url", "perform-action", "assist"];
function ie(t, e) {
  const s = e?.action ?? De[t];
  return s === "none" || dt(s) ? s : H;
}
const is = {
  timer_entity: "A timer helper to run while a chore is in progress, for its suggested duration. Without one, the options panel has no start/pause/stop.",
  color_by_points: "Blends from the low color at 0 points to the high color at the threshold and above."
}, Xe = ["low_points_color", "high_points_color"], fe = {
  low_points_color: Te,
  high_points_color: Oe
};
function os(t) {
  return "#" + t.map((e) => e.toString(16).padStart(2, "0")).join("");
}
function rs(t, e) {
  return t.every((s, o) => s === e[o]);
}
const ns = { show_description: !0, show_points: !0 };
async function as() {
  if (customElements.get("ha-form")) return !0;
  try {
    await (await window.loadCardHelpers?.())?.createCardElement({ type: "entities", entities: [] })?.constructor?.getConfigElement?.();
  } catch {
  }
  return !!customElements.get("ha-form");
}
let M = class extends f {
  constructor() {
    super(...arguments), this._config = {
      type: "custom:simple-chores-chore-card",
      entity: ""
    }, this._haForm = null;
  }
  setConfig(t) {
    this._config = t;
  }
  // --- Hooks for subclasses (see simple-chores-chore-list-card-editor) ----
  /** The ha-form field(s) choosing what the card shows. */
  _targetSchema() {
    return [
      {
        name: "entity",
        required: !0,
        selector: { entity: { include_entities: this._choreEntityIds() } }
      }
    ];
  }
  /** Plain-input fallback for _targetSchema(). */
  _renderFallbackTarget() {
    const t = this._choreEntityIds().map((e) => {
      const s = this.hass.states[e].attributes;
      return { id: e, label: `${s.chore_name ?? e} (${s.assignee ?? "?"})` };
    });
    return a`
      <label>
        Chore entity
        <input
          type="text"
          list=${se}
          placeholder="sensor.simple_chore_..."
          .value=${this._config.entity ?? ""}
          @input=${(e) => this._update({ entity: e.target.value })}
        />
      </label>
      <datalist id=${se}>
        ${t.map((e) => a`<option value=${e.id}>${e.label}</option>`)}
      </datalist>
    `;
  }
  /** Extra boolean options (default false) shown after the show_* toggles. */
  _extraToggles() {
    return [];
  }
  /** Extra ha-form fields, shown after the points-color fields. */
  _extraSchema() {
    return [];
  }
  /** Plain-input fallback for _extraSchema(). */
  _renderFallbackExtras() {
    return c;
  }
  /** Defaults for _extraSchema() fields, so the form shows what the card uses. */
  _extraDefaults() {
    return {};
  }
  /** Helper text under a field, if any. */
  _helper(t) {
    return is[t];
  }
  _label(t) {
    return me[t] ?? t;
  }
  _choreEntityIds() {
    return Object.entries(this.hass.states).filter(([t, e]) => pe(t, e)).map(([t]) => t).sort();
  }
  connectedCallback() {
    super.connectedCallback(), this._haForm === null && as().then((t) => this._haForm = t);
  }
  render() {
    return !this.hass || this._haForm === null ? c : this._haForm ? this._renderHaForm() : this._renderFallback();
  }
  /** Config with defaults filled in, so the form shows what the card uses. */
  _formData() {
    const t = this._config;
    return {
      ...ns,
      ...this._extraDefaults(),
      ...t,
      high_points: t.high_points ?? be,
      low_points_color: U(t.low_points_color, Te),
      high_points_color: U(t.high_points_color, Oe),
      ...Object.fromEntries(
        K.map((e) => [`${e}_behavior`, ie(e, t[`${e}_action`])])
      )
    };
  }
  _renderHaForm() {
    const t = this._config.color_by_points ? [
      {
        name: "high_points",
        selector: { number: { min: 1, step: 1, mode: "box" } }
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "low_points_color", selector: { color_rgb: {} } },
          { name: "high_points_color", selector: { color_rgb: {} } }
        ]
      }
    ] : [], e = [
      ...this._targetSchema(),
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_description", selector: { boolean: {} } },
          { name: "show_points", selector: { boolean: {} } },
          { name: "show_duration", selector: { boolean: {} } },
          ...this._extraToggles().map((s) => ({ name: s, selector: { boolean: {} } }))
        ]
      },
      { name: "color_by_points", selector: { boolean: {} } },
      ...t,
      ...this._extraSchema(),
      {
        type: "expandable",
        name: "interactions",
        flatten: !0,
        icon: "mdi:gesture-tap",
        schema: K.flatMap((s) => [
          {
            name: `${s}_behavior`,
            selector: { select: { mode: "dropdown", options: Ge } }
          },
          ...ie(s, this._config[`${s}_action`]) === H ? [{ name: `${s}_action`, selector: { ui_action: { actions: ss } } }] : []
        ]).concat([{ name: "timer_entity", selector: { entity: { domain: "timer" } } }])
      }
    ];
    return a`
      <ha-form
        .hass=${this.hass}
        .data=${this._formData()}
        .schema=${e}
        .computeLabel=${(s) => this._label(s.name)}
        .computeHelper=${(s) => this._helper(s.name)}
        @value-changed=${(s) => this._update(s.detail.value)}
      ></ha-form>
    `;
  }
  _renderFallback() {
    const t = this._config;
    return a`
      <div class="form">
        ${this._renderFallbackTarget()}

        <label class="checkbox-item">
          <input
            type="checkbox"
            .checked=${t.show_description ?? !0}
            @change=${(e) => this._update({ show_description: e.target.checked })}
          />
          Show description
        </label>
        <label class="checkbox-item">
          <input
            type="checkbox"
            .checked=${t.show_points ?? !0}
            @change=${(e) => this._update({ show_points: e.target.checked })}
          />
          Show points
        </label>
        <label class="checkbox-item">
          <input
            type="checkbox"
            .checked=${t.show_duration ?? !1}
            @change=${(e) => this._update({ show_duration: e.target.checked })}
          />
          Show suggested duration
        </label>
        ${this._extraToggles().map(
      (e) => a`
            <label class="checkbox-item">
              <input
                type="checkbox"
                .checked=${!!t[e]}
                @change=${(s) => this._update({ [e]: s.target.checked })}
              />
              ${this._label(e)}
            </label>
          `
    )}
        <label class="checkbox-item">
          <input
            type="checkbox"
            .checked=${t.color_by_points ?? !1}
            @change=${(e) => this._update({ color_by_points: e.target.checked })}
          />
          Color points badge by value
        </label>
        ${t.color_by_points ? this._renderFallbackColorFields() : c}
        ${this._renderFallbackExtras()}
        ${K.map((e) => {
      const s = ie(e, t[`${e}_action`]);
      return a`
            <label>
              ${me[`${e}_behavior`]}
              <select
                class="behavior"
                @change=${(o) => this._update({
        [`${e}_behavior`]: o.target.value
      })}
              >
                ${Ge.map(
        (o) => a`<option value=${o.value} ?selected=${o.value === s}>
                      ${o.label}
                    </option>`
      )}
              </select>
              ${s === H ? a`<span class="hint">Edit this action in YAML.</span>` : c}
            </label>
          `;
    })}
        <label>
          Timer helper
          <input
            type="text"
            class="timer-entity"
            list="${se}-timers"
            placeholder="timer.chores"
            .value=${t.timer_entity ?? ""}
            @input=${(e) => this._update({ timer_entity: e.target.value.trim() })}
          />
        </label>
        <datalist id="${se}-timers">
          ${Object.keys(this.hass.states).filter((e) => e.startsWith("timer.")).sort().map((e) => a`<option value=${e}></option>`)}
        </datalist>
      </div>
    `;
  }
  _renderFallbackColorFields() {
    const t = this._formData();
    return a`
      <label>
        High value threshold (points)
        <input
          type="number"
          min="1"
          .value=${String(t.high_points)}
          @input=${(e) => {
      const s = Number(e.target.value);
      Number.isFinite(s) && s > 0 && this._update({ high_points: s });
    }}
        />
      </label>
      <div class="colors">
        ${Xe.map(
      (e) => a`
            <label class="color-item">
              <input
                type="color"
                .value=${os(t[e])}
                @input=${(s) => this._update({
        [e]: U(
          s.target.value,
          fe[e]
        )
      })}
              />
              ${me[e]}
            </label>
          `
    )}
      </div>
    `;
  }
  /**
   * Merge `changes` into the config, drop values equal to their defaults
   * (show_description/show_points true, show_duration and color_by_points false, default threshold/colors, unset
   * actions) so the YAML stays minimal, then notify Lovelace. The color
   * settings are kept while color_by_points is off, so toggling it back on
   * restores them.
   */
  _update(t) {
    const e = { ...this._config, ...t };
    for (const s of K) {
      const o = `${s}_behavior`, i = `${s}_action`, r = e[o];
      delete e[o], r !== void 0 && (r !== H ? e[i] = { action: r } : ie(s, e[i]) !== H && (e[i] = { action: "more-info" }));
    }
    for (const s of this._extraToggles())
      e[s] || delete e[s];
    for (const [s, o] of Object.entries(this._extraDefaults()))
      (e[s] === void 0 || e[s] === o) && delete e[s];
    e.show_description !== !1 && delete e.show_description, e.show_points !== !1 && delete e.show_points, e.show_duration || delete e.show_duration, e.timer_entity || delete e.timer_entity, e.color_by_points || delete e.color_by_points, (e.high_points === void 0 || e.high_points === be) && delete e.high_points;
    for (const s of Xe) {
      const o = e[s];
      (o === void 0 || rs(U(o, fe[s]), fe[s])) && delete e[s];
    }
    for (const s of K) {
      const o = `${s}_action`, i = e[o], r = i?.action === De[s] && Object.keys(i).length === 1;
      (!i || r) && delete e[o];
    }
    this._config = e, this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: e },
        bubbles: !0,
        composed: !0
      })
    );
  }
};
M.styles = w`
    .form {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 8px 0;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .hint {
      font-size: 12px;
    }
    input[type="text"],
    input[type="number"],
    select {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
    }
    .colors {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
    }
    .color-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
    .checkbox-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
  `;
de([
  v({ attribute: !1 })
], M.prototype, "hass", 2);
de([
  d()
], M.prototype, "_config", 2);
de([
  d()
], M.prototype, "_haForm", 2);
M = de([
  y("simple-chores-chore-card-editor")
], M);
var cs = Object.defineProperty, ls = Object.getOwnPropertyDescriptor, q = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? ls(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && cs(e, s, i), i;
};
const hs = 500, ds = 250, ps = 10;
function pe(t, e) {
  return t.startsWith(rt) && !t.startsWith(ke) && !t.startsWith(nt) && !t.startsWith(at) && (e === void 0 || !!e.attributes?.chore_slug);
}
let k = class extends f {
  constructor() {
    super(...arguments), this._pressConsumed = !1, this._pressStart = null, this._activating = !1, this._menuOpen = !1, this._clockTick = 0, this._keyboardPress = !1;
  }
  setConfig(t) {
    if (!t.entity)
      throw new Error("simple-chores-chore-card: 'entity' is required");
    t.entity !== this._config?.entity && (this._lastState = void 0), this._config = t;
  }
  getCardSize() {
    return 2;
  }
  static getStubConfig(t) {
    return { entity: Object.entries(t?.states ?? {}).find(
      ([s, o]) => pe(s, o)
    )?.[0] ?? "" };
  }
  static async getConfigElement() {
    return document.createElement("simple-chores-chore-card-editor");
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._clearTimers(), this._stopClock(), this._menuOpen = !1;
  }
  connectedCallback() {
    super.connectedCallback(), this.hasUpdated && this._syncClock();
  }
  shouldUpdate(t) {
    if (t.has("_config") || !this._config || t.has("_menuOpen") || t.has("_clockTick") || t.has("_activating"))
      return !0;
    const e = t.get("hass");
    if (!e) return !0;
    const s = this._config.timer_entity;
    return e.states[this._config.entity] !== this.hass.states[this._config.entity] || s !== void 0 && e.states[s] !== this.hass.states[s];
  }
  willUpdate() {
    const t = this._config && this.hass?.states[this._config.entity]?.state;
    t !== void 0 && (t === "Active" && this._lastState !== void 0 && this._lastState !== "Active" ? this._activating = !0 : t !== "Active" && (this._activating = !1), this._lastState = t);
  }
  render() {
    if (!this._config || !this.hass) return c;
    const t = this.hass.states[this._config.entity];
    if (!t)
      return a`
        <ha-card>
          <div class="warning">Entity not found: ${this._config.entity}</div>
        </ha-card>
      `;
    const e = t.attributes, s = t.state, o = e.chore_name ?? e.friendly_name ?? this._config.entity, i = e.description ?? "", r = e.icon ?? ct, n = e.points ?? e.default_points, l = s === "Complete", h = s === "Active", u = this._config.show_description ?? !0, _ = this._config.show_points ?? !0, p = this._config.show_duration && e.suggested_duration > 0 ? e.suggested_duration : null, b = this._timerStatus(t), m = b?.remaining ?? null, C = b?.paused ?? !1;
    return a`
      <ha-card
        class="chore ${l ? "complete" : s === "Not Requested" ? "not-requested" : "outstanding"} ${h ? "active" : ""} ${this._menuOpen ? "menu-open" : ""} ${this._activating ? "activating" : ""}"
        tabindex="0"
        role="button"
        aria-label="${o}: ${s}"
        aria-expanded=${this._menuOpen ? "true" : "false"}
        aria-disabled=${s === "Not Requested" ? "true" : "false"}
        @pointerdown=${this._onPointerDown}
        @pointermove=${this._onPointerMove}
        @pointerup=${this._onPointerUp}
        @pointercancel=${this._cancelPress}
        @pointerleave=${this._cancelPress}
        @contextmenu=${(ue) => ue.preventDefault()}
        @keydown=${this._onKeyDown}
        @animationend=${(ue) => {
      ue.animationName === "sc-activate" && (this._activating = !1);
    }}
      >
        <div class="icon-wrap">
          <ha-icon class="icon" .icon=${r}></ha-icon>
          ${l ? a`<span class="check"><ha-icon .icon=${"mdi:check"}></ha-icon></span>` : h ? a`<span class="in-progress" title="In progress">
                  <ha-icon .icon=${"mdi:progress-clock"}></ha-icon>
                </span>` : c}
        </div>
        <div class="text">
          <div class="name">${o}</div>
          ${i && u ? a`<div class="description">${i}</div>` : c}
          ${p !== null ? a`<div class="duration" title="Suggested duration">
                <ha-icon .icon=${"mdi:timer-outline"}></ha-icon>
                <span>${zt(p)}</span>
              </div>` : c}
          ${m !== null ? a`<div class="timer ${C ? "paused" : ""} ${m <= 0 ? "done" : ""}">
                <ha-icon .icon=${C ? "mdi:timer-pause-outline" : "mdi:timer-outline"}></ha-icon>
                <span>
                  ${m <= 0 ? "Time's up!" : `${Qt(m)} left${C ? " · paused" : ""}`}
                </span>
              </div>` : c}
        </div>
        ${n !== void 0 && _ ? this._renderBadge(n) : c}
        ${this._renderMenu(t)}
      </ha-card>
    `;
  }
  /**
   * The slide-in options panel. Always rendered (hidden while closed) so it
   * can animate out as well as in. Pointer events inside it are kept from
   * reaching the card's own gesture handlers.
   */
  _renderMenu(t) {
    const e = this._menuOpen, s = Jt(t, this._timerEntity()), o = (i) => i.stopPropagation();
    return a`
      <div
        class="scrim ${e ? "open" : ""}"
        @pointerdown=${(i) => {
      i.stopPropagation(), this._closeMenu();
    }}
        @pointerup=${o}
      ></div>
      <div
        class="menu ${e ? "open" : ""}"
        role="menu"
        aria-hidden=${e ? "false" : "true"}
        @pointerdown=${o}
        @pointerup=${o}
      >
        ${s.map(
      (i, r) => a`
            <button
              class="menu-item ${i.id}"
              role="menuitem"
              style="--i: ${r}"
              tabindex=${e ? "0" : "-1"}
              @click=${(n) => {
        n.stopPropagation(), this._closeMenu(), this._run(i.id);
      }}
            >
              <ha-icon .icon=${i.icon}></ha-icon>
              <span>${i.label}</span>
            </button>
          `
    )}
      </div>
    `;
  }
  _openMenu() {
    this._menuOpen = !0, this._keyboardPress && this.updateComplete.then(
      () => this.shadowRoot?.querySelector(".menu-item")?.focus({ preventScroll: !0 })
    );
  }
  _closeMenu() {
    this._menuOpen && (this._menuOpen = !1, this.shadowRoot?.querySelector("ha-card")?.focus({ preventScroll: !0 }));
  }
  updated() {
    this._syncClock();
  }
  /** The configured timer helper's state, if it's set and exists. */
  _timerEntity() {
    const t = this._config.timer_entity;
    return t ? this.hass.states[t] : void 0;
  }
  _timerStatus(t) {
    return Zt(t, this._timerEntity(), !!this._config.timer_entity);
  }
  /** Tick every second while a timer is running; stop otherwise. */
  _syncClock() {
    const t = this._config && this.hass?.states[this._config.entity], e = t ? this._timerStatus(t) : null, s = e !== null && !e.paused;
    s && this._clockInterval === void 0 ? this._clockInterval = setInterval(() => this._clockTick++, 1e3) : s || this._stopClock();
  }
  _stopClock() {
    clearInterval(this._clockInterval), this._clockInterval = void 0;
  }
  _renderBadge(t) {
    const e = this._config;
    if (!e.color_by_points)
      return a`<div class="badge" title="${t} points">${t}</div>`;
    const [s, o, i] = Gt(
      t,
      e.high_points ?? be,
      U(e.low_points_color, Te),
      U(e.high_points_color, Oe)
    );
    return a`<div
      class="badge points-colored"
      style="--sc-badge-color: rgb(${s}, ${o}, ${i})"
      title="${t} points"
    >
      ${t}
    </div>`;
  }
  // --- Gestures -----------------------------------------------------------
  _onPointerDown(t) {
    t.button !== void 0 && t.button !== 0 || this._menuOpen || (this._pressConsumed = !1, this._pressStart = { x: t.clientX, y: t.clientY }, clearTimeout(this._holdTimer), this._holdTimer = setTimeout(() => {
      this._pressConsumed = !0, this._handleAction("hold");
    }, hs));
  }
  _onPointerMove(t) {
    if (!this._pressStart) return;
    const e = t.clientX - this._pressStart.x, s = t.clientY - this._pressStart.y;
    Math.hypot(e, s) > ps && this._cancelPress();
  }
  _onPointerUp() {
    clearTimeout(this._holdTimer);
    const t = this._pressStart !== null;
    this._pressStart = null, !(!t || this._pressConsumed) && (!this._config.double_tap_action || this._config.double_tap_action.action === "none" ? this._handleAction("tap") : this._tapTimer !== void 0 ? (clearTimeout(this._tapTimer), this._tapTimer = void 0, this._handleAction("double_tap")) : this._tapTimer = setTimeout(() => {
      this._tapTimer = void 0, this._handleAction("tap");
    }, ds));
  }
  _cancelPress() {
    clearTimeout(this._holdTimer), this._pressStart = null, this._pressConsumed = !0;
  }
  _clearTimers() {
    clearTimeout(this._holdTimer), clearTimeout(this._tapTimer), this._tapTimer = void 0;
  }
  _onKeyDown(t) {
    if (t.key === "Escape" && this._menuOpen) {
      t.preventDefault(), this._closeMenu();
      return;
    }
    if (t.target === t.currentTarget && (t.key === "Enter" || t.key === " ")) {
      t.preventDefault(), this._keyboardPress = !0;
      try {
        this._handleAction("tap");
      } finally {
        this._keyboardPress = !1;
      }
    }
  }
  // --- Actions ------------------------------------------------------------
  _handleAction(t) {
    if (this.hass.states[this._config.entity]?.state === "Not Requested") return;
    const e = this._config[`${t}_action`]?.action ?? De[t];
    if (e === "none") return;
    if (e === Pe) {
      this._menuOpen ? this._closeMenu() : this._openMenu();
      return;
    }
    const s = dt(e);
    if (s?.operation) {
      const o = this.hass.states[this._config.entity], i = o && s.operation(o.state);
      i && this._run(i);
      return;
    }
    this._fire("hass-action", {
      config: {
        entity: this._config.entity,
        tap_action: this._config.tap_action,
        hold_action: this._config.hold_action,
        double_tap_action: this._config.double_tap_action
      },
      action: t
    });
  }
  /**
   * Carry out a chore operation: the chore service, plus the matching call
   * on the timer helper when one is configured. The chore goes first, so a
   * failed chore update never leaves the timer running on its own.
   */
  async _run(t) {
    const e = this.hass.states[this._config.entity];
    if (!e) return;
    const s = {
      chore_slug: e.attributes.chore_slug,
      user: e.attributes.assignee
    }, o = this._config.timer_entity, i = this._timerEntity()?.state, r = (n, l = {}) => o ? this.hass.callService("timer", n, { entity_id: o, ...l }) : void 0;
    try {
      switch (t) {
        case "complete":
          await this.hass.callService(P, "mark_complete", s), (i === "active" || i === "paused") && await r("cancel");
          break;
        case "incomplete":
          await this.hass.callService(P, "mark_pending", s);
          break;
        case "start": {
          (e.state !== "Active" || o) && await this.hass.callService(P, "mark_active", {
            ...s,
            ...o ? { timer_entity: o } : {}
          });
          const n = Xt(e);
          await r("start", n ? { duration: n } : {});
          break;
        }
        case "pause":
          await r("pause");
          break;
        case "resume":
          await r("start");
          break;
        case "stop":
          await this.hass.callService(P, "mark_pending", s), (i === "active" || i === "paused") && await r("cancel");
          break;
      }
      this._fire("haptic", t === "complete" ? "success" : "light");
    } catch (n) {
      this._fire("hass-notification", {
        message: `Couldn't update chore: ${n instanceof Error ? n.message : String(n)}`
      });
    }
  }
  _fire(t, e) {
    this.dispatchEvent(new CustomEvent(t, { detail: e, bubbles: !0, composed: !0 }));
  }
};
k.styles = w`
    :host {
      --sc-badge-color: var(--primary-color, #03a9f4);
      --sc-active-color: var(--accent-color, #ff9800);
      --sc-badge-active-color: var(--sc-active-color);
      --sc-complete-check-color: var(--success-color, #43a047);
    }
    ha-card.chore {
      position: relative;
      display: flex;
      align-items: center;
      gap: 24px;
      min-height: 96px;
      padding: 16px 56px 16px 24px;
      box-sizing: border-box;
      cursor: pointer;
      outline: none;
      /* Clips the options panel while it's slid out past the right edge.
         clip (unlike hidden) can't be scrolled, even programmatically. */
      overflow: hidden;
      overflow: clip;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
    }
    ha-card.chore:focus-visible {
      box-shadow: 0 0 0 2px var(--primary-color);
    }
    /* Cards keep the theme's own card background in every state; outstanding
       vs complete is told apart by the faded content of complete chores. */
    /* In progress: ringed in the theme's accent color. */
    ha-card.active {
      box-shadow: 0 0 0 2px var(--sc-active-color);
    }
    ha-card.active .icon {
      color: var(--sc-active-color);
    }
    ha-card.active:focus-visible {
      box-shadow:
        0 0 0 2px var(--sc-active-color),
        0 0 0 4px var(--primary-color);
    }
    /* One-off "just started" pop: a quick bounce with an accent ripple. */
    ha-card.activating {
      animation: sc-activate 700ms ease-out;
    }
    ha-card.activating .icon-wrap {
      animation: sc-activate-icon 700ms ease-out;
    }
    @keyframes sc-activate {
      0% {
        box-shadow: 0 0 0 0 var(--sc-active-color);
      }
      40% {
        box-shadow:
          0 0 0 2px var(--sc-active-color),
          0 0 0 10px color-mix(in srgb, var(--sc-active-color) 35%, transparent);
      }
      100% {
        box-shadow:
          0 0 0 2px var(--sc-active-color),
          0 0 0 18px transparent;
      }
    }
    @keyframes sc-activate-icon {
      0% {
        transform: scale(1);
      }
      35% {
        transform: scale(1.18);
      }
      100% {
        transform: scale(1);
      }
    }
    .in-progress {
      position: absolute;
      right: -8px;
      bottom: -8px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--sc-active-color);
      display: flex;
      align-items: center;
      justify-content: center;
      --mdc-icon-size: 22px;
      color: var(--text-primary-color, #fff);
      animation: sc-pulse 2s ease-in-out infinite;
    }
    /* Gentle ongoing pulse so an in-progress chore reads as "live". */
    @keyframes sc-pulse {
      0%,
      100% {
        box-shadow: 0 0 0 0 color-mix(in srgb, var(--sc-active-color) 60%, transparent);
      }
      50% {
        box-shadow: 0 0 0 6px transparent;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      ha-card.activating,
      ha-card.activating .icon-wrap,
      .in-progress,
      .menu.open .menu-item {
        animation: none;
      }
      .menu,
      .menu.open,
      .scrim {
        transition: none;
      }
    }
    ha-card.complete .icon,
    ha-card.complete .text,
    ha-card.complete .badge,
    ha-card.not-requested .icon,
    ha-card.not-requested .text,
    ha-card.not-requested .badge {
      opacity: 0.5;
    }
    /* Not requested: a complete chore's look, with the whole card at 50% -
       back to full strength while its options panel is open, so the panel
       itself stays readable. */
    ha-card.not-requested {
      cursor: default;
      opacity: 0.5;
      transition: opacity 200ms ease;
    }
    ha-card.not-requested.menu-open {
      opacity: 1;
    }
    .icon-wrap {
      position: relative;
      flex: 0 0 auto;
      width: 64px;
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .icon {
      --mdc-icon-size: 56px;
      color: var(--primary-text-color);
    }
    .check {
      position: absolute;
      right: -8px;
      bottom: -8px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--sc-complete-check-color);
      display: flex;
      align-items: center;
      justify-content: center;
      --mdc-icon-size: 22px;
      color: var(--text-primary-color, #fff);
    }
    .text {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .name {
      font-size: 2em;
      line-height: 1.2;
      color: var(--primary-text-color);
    }
    .description {
      font-size: 1.05em;
      line-height: 1.35;
      color: var(--primary-text-color);
    }
    .duration {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 1.05em;
      color: var(--secondary-text-color);
      --mdc-icon-size: 20px;
    }
    .timer {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 1.05em;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      color: var(--sc-active-color);
      --mdc-icon-size: 20px;
    }
    .timer.paused {
      color: var(--secondary-text-color);
    }
    .timer.done {
      color: var(--error-color, #db4437);
    }
    /* Options panel: slides in from the right over a light scrim. */
    .scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: color-mix(
        in srgb,
        var(--ha-card-background, var(--card-background-color, #fff)) 55%,
        transparent
      );
      opacity: 0;
      pointer-events: none;
      transition: opacity 200ms ease;
    }
    .scrim.open {
      opacity: 1;
      pointer-events: auto;
    }
    .menu {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      z-index: 2;
      max-width: 100%;
      box-sizing: border-box;
      display: flex;
      align-items: stretch;
      gap: 8px;
      padding: 8px;
      background: var(--ha-card-background, var(--card-background-color, #fff));
      box-shadow: -6px 0 16px rgba(0, 0, 0, 0.18);
      transform: translateX(calc(100% + 20px));
      visibility: hidden;
      transition:
        transform 240ms cubic-bezier(0.4, 0, 0.2, 1),
        visibility 0s linear 240ms;
      cursor: default;
    }
    .menu.open {
      transform: none;
      visibility: visible;
      transition: transform 240ms cubic-bezier(0.2, 0, 0, 1);
    }
    .menu-item {
      --sc-item-color: var(--primary-color);
      flex: 0 0 auto;
      min-width: 76px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 6px 10px;
      border: none;
      border-radius: 12px;
      font: inherit;
      font-size: 0.95em;
      font-weight: 500;
      color: var(--sc-item-color);
      background: color-mix(in srgb, var(--sc-item-color) 14%, transparent);
      cursor: pointer;
      --mdc-icon-size: 30px;
      -webkit-tap-highlight-color: transparent;
    }
    .menu-item:hover {
      background: color-mix(in srgb, var(--sc-item-color) 24%, transparent);
    }
    .menu-item:focus-visible {
      outline: 2px solid var(--sc-item-color);
      outline-offset: 1px;
    }
    .menu.open .menu-item {
      animation: sc-item-in 260ms cubic-bezier(0.2, 0, 0, 1) both;
      animation-delay: calc(var(--i) * 45ms);
    }
    @keyframes sc-item-in {
      from {
        opacity: 0;
        transform: translateX(16px);
      }
    }
    .menu-item.complete {
      --sc-item-color: var(--success-color, #43a047);
    }
    .menu-item.start,
    .menu-item.resume,
    .menu-item.pause {
      --sc-item-color: var(--sc-active-color);
    }
    .menu-item.stop {
      --sc-item-color: var(--error-color, #db4437);
    }
    .menu-item.incomplete {
      --sc-item-color: var(--secondary-text-color);
    }
    .badge {
      position: absolute;
      top: 8px;
      right: 8px;
      min-width: 32px;
      height: 32px;
      padding: 0 6px;
      box-sizing: border-box;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 15px;
      font-variant-numeric: tabular-nums;
      color: var(--text-primary-color, #fff);
      background: var(--sc-badge-color);
    }
    ha-card.active .badge:not(.points-colored) {
      background: var(--sc-badge-active-color);
    }
    .warning {
      padding: 16px;
      color: var(--error-color, #db4437);
    }
  `;
q([
  v({ attribute: !1 })
], k.prototype, "hass", 2);
q([
  d()
], k.prototype, "_config", 2);
q([
  d()
], k.prototype, "_activating", 2);
q([
  d()
], k.prototype, "_menuOpen", 2);
q([
  d()
], k.prototype, "_clockTick", 2);
k = q([
  y("simple-chores-chore-card")
], k);
window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-chore-card",
  name: "Chore",
  description: "Shows a single Simple Chores chore with its points and completion state.",
  preview: !0
});
var us = Object.defineProperty, _s = Object.getOwnPropertyDescriptor, pt = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? _s(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && us(e, s, i), i;
};
const Je = "simple-chores-chore-list-card-editor-assignees", ge = {
  assignee: "Assignee",
  show_not_requested: "Show not requested chores",
  completed_last: "Move completed chores to the end",
  hide_completed: "Hide completed chores",
  hide_completed_after: "Hide completed chores after (seconds)"
}, ms = {
  hide_completed_after: "How long a completed chore stays visible before it fades out."
};
let ce = class extends M {
  constructor() {
    super(...arguments), this._config = {
      type: "custom:simple-chores-chore-list-card",
      assignee: ""
    };
  }
  _assignees() {
    return L(N(this.hass.states), []);
  }
  _targetSchema() {
    return [
      {
        name: "assignee",
        required: !0,
        selector: {
          select: {
            options: this._assignees(),
            custom_value: !0,
            mode: "dropdown"
          }
        }
      }
    ];
  }
  _renderFallbackTarget() {
    return a`
      <label>
        Assignee
        <input
          type="text"
          list=${Je}
          placeholder="username"
          .value=${this._config.assignee ?? ""}
          @input=${(t) => this._update({ assignee: t.target.value })}
        />
      </label>
      <datalist id=${Je}>
        ${this._assignees().map((t) => a`<option value=${t}></option>`)}
      </datalist>
    `;
  }
  _extraToggles() {
    return ["show_not_requested", "completed_last"];
  }
  _extraDefaults() {
    return { hide_completed: !0, hide_completed_after: ve };
  }
  _hideCompleted() {
    return this._config.hide_completed ?? !0;
  }
  _extraSchema() {
    return [
      { name: "hide_completed", selector: { boolean: {} } },
      ...this._hideCompleted() ? [
        {
          name: "hide_completed_after",
          selector: {
            number: { min: 0, step: 1, mode: "box", unit_of_measurement: "s" }
          }
        }
      ] : []
    ];
  }
  _renderFallbackExtras() {
    const t = this._config.hide_completed_after ?? ve;
    return a`
      <label class="checkbox-item">
        <input
          type="checkbox"
          .checked=${this._hideCompleted()}
          @change=${(e) => this._update({ hide_completed: e.target.checked })}
        />
        ${ge.hide_completed}
      </label>
      ${this._hideCompleted() ? a`<label>
            ${ge.hide_completed_after}
            <input
              type="number"
              min="0"
              class="hide-after"
              .value=${String(t)}
              @input=${(e) => {
      const s = Number(e.target.value);
      Number.isFinite(s) && s >= 0 && this._update({ hide_completed_after: s });
    }}
            />
          </label>` : c}
    `;
  }
  _helper(t) {
    return ms[t] ?? super._helper(t);
  }
  _label(t) {
    return ge[t] ?? super._label(t);
  }
};
pt([
  d()
], ce.prototype, "_config", 2);
ce = pt([
  y("simple-chores-chore-list-card-editor")
], ce);
var fs = Object.defineProperty, gs = Object.getOwnPropertyDescriptor, B = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? gs(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && fs(e, s, i), i;
};
const ve = 30, bs = 300, vs = 250, ys = [
  "type",
  "assignee",
  "show_not_requested",
  "hide_completed",
  "hide_completed_after",
  "completed_last"
];
function $s(t, e, s = !1) {
  const o = e.toLowerCase();
  return Object.entries(t).filter(
    ([i, r]) => pe(i, r) && String(r.attributes.assignee ?? "").toLowerCase() === o && (s || r.state !== "Not Requested")
  ).map(([i, r]) => ({
    id: i,
    name: String(r.attributes.chore_name ?? i)
  })).sort((i, r) => i.name.localeCompare(r.name) || i.id.localeCompare(r.id)).map((i) => i.id);
}
function Ze() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1;
}
let A = class extends f {
  constructor() {
    super(...arguments), this._entityIds = [], this._tick = 0, this._cards = /* @__PURE__ */ new Map(), this._hiding = /* @__PURE__ */ new Map(), this._hidden = /* @__PURE__ */ new Set(), this._allDone = !1, this._firstSeenComplete = /* @__PURE__ */ new Map(), this._prevRects = null;
  }
  setConfig(t) {
    if (!t.assignee)
      throw new Error("simple-chores-chore-list-card: 'assignee' is required");
    this._config = t;
  }
  getCardSize() {
    return Math.max(1, this._entityIds.length * 2);
  }
  static getStubConfig(t) {
    return { assignee: (t ? L(N(t.states), []) : [])[0] ?? "" };
  }
  static async getConfigElement() {
    return document.createElement("simple-chores-chore-list-card-editor");
  }
  connectedCallback() {
    super.connectedCallback(), this._config && this._tick++;
  }
  disconnectedCallback() {
    super.disconnectedCallback(), clearTimeout(this._hideTimer);
  }
  /** When a completed chore should be hidden, or null if it shouldn't be. */
  _hideAt(t, e) {
    const s = this.hass.states[t];
    if (!s || s.state !== "Complete")
      return this._firstSeenComplete.delete(t), null;
    if (!(this._config.hide_completed ?? !0)) return null;
    let o = s.last_changed ? Date.parse(s.last_changed) : NaN;
    Number.isNaN(o) && (this._firstSeenComplete.has(t) || this._firstSeenComplete.set(t, e), o = this._firstSeenComplete.get(t));
    const i = Math.max(0, this._config.hide_completed_after ?? ve);
    return o + i * 1e3;
  }
  willUpdate(t) {
    if (!(!this._config || !this.hass)) {
      if (t.has("_config"))
        for (const [e, s] of this._cards) s.setConfig(this._childConfig(e));
      (t.has("hass") || t.has("_config") || t.has("_tick")) && this._refreshEntityIds();
      for (const e of [...this._cards.keys()])
        this._entityIds.includes(e) || this._cards.delete(e);
      for (const e of this._entityIds) {
        let s = this._cards.get(e);
        s || (s = document.createElement("simple-chores-chore-card"), s.setConfig(this._childConfig(e)), this._cards.set(e, s)), s.hass = this.hass;
      }
    }
  }
  _refreshEntityIds() {
    const t = Date.now(), e = new Set(this._entityIds);
    let s = 1 / 0;
    const o = $s(
      this.hass.states,
      this._config.assignee,
      this._config.show_not_requested ?? !1
    ), i = o.filter((r) => {
      const n = this._hideAt(r, t);
      return n === null || n > t ? (this._hiding.has(r) && this._cancelHide(r), this._hidden.delete(r), n !== null && (s = Math.min(s, n)), !0) : this._hiding.has(r) ? !0 : this._hidden.has(r) ? !1 : e.has(r) && this._cards.get(r)?.isConnected ? (this._startHide(r), !0) : !1;
    });
    if (this._config.completed_last) {
      const r = (n) => this.hass.states[n]?.state === "Complete" ? 1 : 0;
      i.sort((n, l) => r(n) - r(l));
    }
    if (this._allDone = i.length === 0 && o.length > 0, clearTimeout(this._hideTimer), s !== 1 / 0 && this.isConnected) {
      const r = Math.min(s - t, 2147483647);
      this._hideTimer = setTimeout(() => this._tick++, r);
    }
    i.join("|") !== this._entityIds.join("|") && (this._prevRects = this._captureRects(), this._entityIds = i);
  }
  _startHide(t) {
    const e = this._cards.get(t);
    e.style.pointerEvents = "none";
    const s = () => {
      this._hiding.has(t) && (this._hiding.delete(t), this._hidden.add(t), this._tick++);
    };
    if (typeof e.animate != "function" || Ze()) {
      this._hiding.set(t, null), queueMicrotask(s);
      return;
    }
    const o = e.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(0.96)" }
      ],
      { duration: bs, easing: "ease-in", fill: "forwards" }
    );
    this._hiding.set(t, o), o.onfinish = s;
  }
  _cancelHide(t) {
    this._hiding.get(t)?.cancel(), this._hiding.delete(t);
    const e = this._cards.get(t);
    e && (e.style.pointerEvents = "");
  }
  _captureRects() {
    if (Ze()) return null;
    const t = /* @__PURE__ */ new Map();
    for (const [e, s] of this._cards)
      s.isConnected && t.set(e, s.getBoundingClientRect());
    return t;
  }
  updated() {
    const t = this._prevRects;
    if (this._prevRects = null, !!t)
      for (const [e, s] of this._cards) {
        const o = t.get(e);
        if (!o || typeof s.animate != "function" || this._hiding.has(e)) continue;
        const i = o.top - s.getBoundingClientRect().top;
        Math.abs(i) < 1 || s.animate(
          [{ transform: `translateY(${i}px)` }, { transform: "translateY(0)" }],
          { duration: vs, easing: "ease-out" }
        );
      }
  }
  _childConfig(t) {
    const e = { ...this._config };
    for (const s of ys) delete e[s];
    return { ...e, type: "custom:simple-chores-chore-card", entity: t };
  }
  render() {
    return !this._config || !this.hass ? c : this._entityIds.length === 0 ? a`<ha-card class="empty">
        ${this._allDone ? "All done!" : `No chores for ${this._config.assignee}`}
      </ha-card>` : a`${this._entityIds.map((t) => this._cards.get(t))}`;
  }
};
A.styles = w`
    :host {
      display: flex;
      flex-direction: column;
      /* Same spacing HA's own vertical-stack card uses between cards. */
      gap: var(--vertical-stack-card-gap, var(--stack-card-gap, 8px));
      background: none;
    }
    .empty {
      padding: 16px;
      color: var(--secondary-text-color);
    }
  `;
B([
  v({ attribute: !1 })
], A.prototype, "hass", 2);
B([
  d()
], A.prototype, "_config", 2);
B([
  d()
], A.prototype, "_entityIds", 2);
B([
  d()
], A.prototype, "_tick", 2);
B([
  d()
], A.prototype, "_allDone", 2);
A = B([
  y("simple-chores-chore-list-card")
], A);
window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-chore-list-card",
  name: "Chore list",
  description: "Shows every Simple Chores chore for one assignee as a list of chore cards.",
  preview: !0
});
var xs = Object.defineProperty, ws = Object.getOwnPropertyDescriptor, ut = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? ws(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && xs(e, s, i), i;
};
const Cs = {
  timer_entity: "Only show the chore driving this timer helper. Leave empty to show whichever chore most recently started a timer."
};
let ye = class extends ce {
  constructor() {
    super(...arguments), this._config = {
      type: "custom:simple-chores-active-chore-card",
      assignee: ""
    };
  }
  _extraToggles() {
    return [];
  }
  _extraDefaults() {
    return {};
  }
  _extraSchema() {
    return [];
  }
  _renderFallbackExtras() {
    return a``;
  }
  _helper(t) {
    return Cs[t] ?? super._helper(t);
  }
};
ut([
  d()
], ye.prototype, "_config", 2);
ye = ut([
  y("simple-chores-active-chore-card-editor")
], ye);
var Ss = Object.defineProperty, Es = Object.getOwnPropertyDescriptor, Ne = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? Es(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && Ss(e, s, i), i;
};
function ks(t) {
  const e = t.attributes;
  return !!e.timer_entity || !!e.timer_ends_at || typeof e.timer_paused_remaining == "number";
}
function As(t) {
  const e = t.attributes;
  for (const s of [e.timer_started_at, e.active_since, t.last_changed]) {
    const o = typeof s == "string" ? Date.parse(s) : NaN;
    if (!Number.isNaN(o)) return o;
  }
  return -1 / 0;
}
function Ts(t, e, s) {
  const o = e.toLowerCase();
  let i = null;
  for (const [r, n] of Object.entries(t)) {
    if (!pe(r, n) || n.state !== "Active" || String(n.attributes.assignee ?? "").toLowerCase() !== o || (s ? n.attributes.timer_entity !== s : !ks(n))) continue;
    const l = As(n);
    (!i || l > i.at || l === i.at && r < i.id) && (i = { id: r, at: l });
  }
  return i?.id ?? null;
}
let Z = class extends f {
  setConfig(t) {
    if (!t.assignee)
      throw new Error("simple-chores-active-chore-card: 'assignee' is required");
    this._config = t;
  }
  getCardSize() {
    return 2;
  }
  static getStubConfig(t) {
    return { assignee: (t ? L(N(t.states), []) : [])[0] ?? "" };
  }
  static async getConfigElement() {
    return document.createElement("simple-chores-active-chore-card-editor");
  }
  willUpdate() {
    if (!this._config || !this.hass) return;
    const t = Ts(
      this.hass.states,
      this._config.assignee,
      this._config.timer_entity
    );
    if (!t) {
      this._card = void 0, this._cardKey = void 0;
      return;
    }
    const e = this._childConfig(t), s = JSON.stringify(e);
    this._card || (this._card = document.createElement("simple-chores-chore-card")), s !== this._cardKey && (this._card.setConfig(e), this._cardKey = s), this._card.hass = this.hass;
  }
  _childConfig(t) {
    const { type: e, assignee: s, ...o } = this._config, i = o.timer_entity ?? (this.hass.states[t]?.attributes.timer_entity || void 0);
    return {
      ...o,
      ...i ? { timer_entity: i } : {},
      type: "custom:simple-chores-chore-card",
      entity: t
    };
  }
  render() {
    return !this._config || !this.hass ? c : this._card ? a`${this._card}` : a`<ha-card class="empty">No active chore for ${this._config.assignee}</ha-card>`;
  }
};
Z.styles = w`
    :host {
      display: block;
    }
    .empty {
      padding: 16px;
      color: var(--secondary-text-color);
    }
  `;
Ne([
  v({ attribute: !1 })
], Z.prototype, "hass", 2);
Ne([
  d()
], Z.prototype, "_config", 2);
Z = Ne([
  y("simple-chores-active-chore-card")
], Z);
window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-active-chore-card",
  name: "Active chore",
  description: "Shows the Simple Chores chore currently driving one assignee's timer.",
  preview: !0
});
const Os = [
  { id: "1h", label: "1 hour" },
  { id: "3h", label: "3 hours" },
  { id: "today", label: "Rest of today" },
  { id: "1d", label: "24 hours" },
  { id: "1w", label: "1 week" },
  { id: "custom", label: "Custom…" }
];
function Ps(t, e, s, o = /* @__PURE__ */ new Date()) {
  switch (t) {
    case "1h":
      return 60;
    case "3h":
      return 180;
    case "1d":
      return 1440;
    case "1w":
      return 10080;
    case "today": {
      const i = new Date(o);
      return i.setHours(24, 0, 0, 0), Math.max(1, Math.ceil((i.getTime() - o.getTime()) / 6e4));
    }
    default: {
      const i = Math.floor(Number(e));
      return !Number.isFinite(i) || i < 1 ? 0 : i * (s === "days" ? 1440 : 60);
    }
  }
}
function _t(t) {
  try {
    const e = new Date(t), s = /* @__PURE__ */ new Date(), o = e.toDateString() === s.toDateString(), i = e.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
    return o ? `until ${i}` : `until ${e.toLocaleDateString()} ${i}`;
  } catch {
    return "";
  }
}
function Ds(t, e, s) {
  const i = (t.linkedChores.length ? s.filter((r) => t.linkedChores.includes(r.slug)) : s).map((r) => r.assignees.find((n) => n.assignee === e)).filter((r) => !!r && r.state !== "Not Requested");
  return i.length === 0 ? null : {
    done: i.filter((r) => r.state === "Complete").length,
    total: i.length
  };
}
var Ns = Object.defineProperty, Ms = Object.getOwnPropertyDescriptor, $ = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? Ms(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && Ns(e, s, i), i;
};
let g = class extends f {
  constructor() {
    super(...arguments), this.assignee = "", this.slug = "", this._preset = "1h", this._customAmount = "2", this._customUnit = "hours", this._reason = "", this._busy = !1, this._error = null, this._onKeydown = (t) => {
      t.key === "Escape" && this._close();
    }, this._close = () => {
      this.dispatchEvent(new CustomEvent("closed", { bubbles: !0, composed: !0 }));
    };
  }
  connectedCallback() {
    super.connectedCallback(), window.addEventListener("keydown", this._onKeydown);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.removeEventListener("keydown", this._onKeydown);
  }
  _lookup() {
    const t = this.assignee.toLowerCase();
    for (const e of ae(this.hass.states)) {
      if (e.slug !== this.slug) continue;
      const s = e.assignees.find((o) => o.assignee.toLowerCase() === t);
      if (s) return { privilege: e, status: s };
    }
    return null;
  }
  async _call(t, e) {
    this._busy = !0, this._error = null;
    try {
      return await this.hass.callService(P, t, e), !0;
    } catch (s) {
      return this._error = s instanceof Error ? s.message : String(s), !1;
    } finally {
      this._busy = !1;
    }
  }
  async _block(t) {
    const e = Ps(this._preset, this._customAmount, this._customUnit);
    if (e < 1) {
      this._error = "Enter how long to block it for.";
      return;
    }
    const s = this._reason.trim();
    await this._call("temporarily_disable_privilege", {
      user: t,
      privilege_slug: this.slug,
      duration: e,
      ...s ? { reason: s } : {}
    }) && this._close();
  }
  _adjust(t, e) {
    return this._call("adjust_temporary_disable", {
      user: t,
      privilege_slug: this.slug,
      adjustment: e
    });
  }
  async _done(t, e) {
    const s = this._reasonEdit?.trim();
    s !== void 0 && s !== (e ?? "") && !await this._call("adjust_temporary_disable", {
      user: t,
      privilege_slug: this.slug,
      adjustment: 0,
      reason: s
    }) || this._close();
  }
  async _unblock(t) {
    await this._call("clear_temporary_disable", {
      user: t,
      privilege_slug: this.slug
    }) && this._close();
  }
  render() {
    if (!this.hass) return c;
    const t = this._lookup();
    if (!t) return c;
    const { privilege: e, status: s } = t, o = s.state === "Temporarily Disabled";
    return a`
      <div class="overlay" @click=${(i) => i.target === i.currentTarget && this._close()}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="header">
            <h2>${o ? `${e.name} is blocked` : `Block ${e.name}`}</h2>
            <button class="icon" title="Close" @click=${this._close}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="body">
            ${o ? this._renderEdit(s) : this._renderNew(s)}
            ${this._error ? a`<div class="error" role="alert">${this._error}</div>` : c}
          </div>
          <div class="footer">
            ${o ? a`
                  <button
                    class="unblock"
                    ?disabled=${this._busy}
                    @click=${() => this._unblock(s.assignee)}
                  >
                    <ha-icon icon="mdi:lock-open-variant-outline"></ha-icon>Unblock now
                  </button>
                  <span class="spacer"></span>
                  <button
                    class="primary"
                    ?disabled=${this._busy}
                    @click=${() => this._done(s.assignee, s.disableReason)}
                  >
                    Done
                  </button>
                ` : a`
                  <span class="spacer"></span>
                  <button @click=${this._close}>Cancel</button>
                  <button
                    class="danger"
                    ?disabled=${this._busy}
                    @click=${() => this._block(s.assignee)}
                  >
                    Block
                  </button>
                `}
          </div>
        </div>
      </div>
    `;
  }
  _renderNew(t) {
    return a`
      <p class="hint">
        ${t.assignee} won't be able to use this until the block ends, even
        if they finish their chores. You can unblock at any time.
      </p>
      <div class="presets">
        ${Os.map(
      (e) => a`
            <button
              class="preset ${this._preset === e.id ? "selected" : ""}"
              aria-pressed=${this._preset === e.id ? "true" : "false"}
              @click=${() => this._preset = e.id}
            >
              ${e.label}
            </button>
          `
    )}
      </div>
      ${this._preset === "custom" ? a`<div class="custom">
            <input
              type="number"
              min="1"
              aria-label="How long"
              .value=${this._customAmount}
              @input=${(e) => this._customAmount = e.target.value}
            />
            <select
              aria-label="Unit"
              @change=${(e) => this._customUnit = e.target.value}
            >
              <option value="hours" ?selected=${this._customUnit === "hours"}>hours</option>
              <option value="days" ?selected=${this._customUnit === "days"}>days</option>
            </select>
          </div>` : c}
      <label>
        Reason <span class="optional">(optional)</span>
        <input
          type="text"
          .value=${this._reason}
          @input=${(e) => this._reason = e.target.value}
        />
      </label>
    `;
  }
  _renderEdit(t) {
    const e = (s, o) => a`
      <button
        class="preset"
        ?disabled=${this._busy}
        @click=${() => this._adjust(t.assignee, o)}
      >
        ${s}
      </button>
    `;
    return a`
      <div class="until">
        <ha-icon icon="mdi:cancel"></ha-icon>
        <span
          >Blocked${t.disableUntil ? ` ${_t(t.disableUntil)}` : ""}${t.disableReason ? `: ${t.disableReason}` : ""}</span
        >
      </div>
      <div class="group-label">Change the time</div>
      <div class="adjust">
        ${e("− 1 hour", -60)} ${e("+ 1 hour", 60)} ${e("− 1 day", -1440)}
        ${e("+ 1 day", 1440)}
      </div>
      <label>
        Reason <span class="optional">(optional)</span>
        <input
          type="text"
          .value=${this._reasonEdit ?? t.disableReason ?? ""}
          @input=${(s) => this._reasonEdit = s.target.value}
        />
      </label>
    `;
  }
};
g.styles = w`
    :host {
      --hover-bg: color-mix(in srgb, var(--primary-text-color, #000) 16%, transparent);
    }
    .overlay {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(0, 0, 0, 0.5);
      font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif);
    }
    .dialog {
      width: 100%;
      max-width: 420px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 14px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 12px 0 20px;
    }
    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 10px 20px 16px;
      overflow-y: auto;
    }
    .footer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px 18px;
    }
    .spacer {
      flex: 1;
    }
    .hint {
      margin: 0;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
      font-size: 13px;
    }
    /* A larger version of the status pill shown on the card's rows. */
    .until {
      display: flex;
      align-self: flex-start;
      align-items: center;
      gap: 8px;
      padding: 8px 16px 8px 12px;
      border-radius: 999px;
      font-size: 15px;
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
      font-weight: 500;
    }
    .group-label {
      margin-bottom: -6px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--secondary-text-color, #727272);
    }
    .presets,
    .adjust {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .adjust {
      grid-template-columns: repeat(2, 1fr);
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .optional {
      font-size: 12px;
      opacity: 0.8;
    }
    input[type="text"],
    input[type="number"],
    select {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
      box-sizing: border-box;
    }
    .custom {
      display: flex;
      gap: 8px;
    }
    .custom input {
      width: 90px;
    }
    button {
      font: inherit;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 36px;
      padding: 6px 14px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      cursor: pointer;
    }
    button ha-icon {
      --mdc-icon-size: 18px;
    }
    button:hover:not(:disabled) {
      background: var(--hover-bg);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    button.icon {
      border: none;
      background: none;
      padding: 6px;
      min-height: 0;
      border-radius: 50%;
      color: var(--secondary-text-color, #727272);
    }
    button.preset.selected {
      border-color: var(--primary-color, #03a9f4);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.14);
      color: var(--primary-color, #03a9f4);
      font-weight: 500;
    }
    button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: #fff;
    }
    button.danger {
      background: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
      color: #fff;
    }
    button.unblock {
      border-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
    }
  `;
$([
  v({ attribute: !1 })
], g.prototype, "hass", 2);
$([
  v()
], g.prototype, "assignee", 2);
$([
  v()
], g.prototype, "slug", 2);
$([
  d()
], g.prototype, "_preset", 2);
$([
  d()
], g.prototype, "_customAmount", 2);
$([
  d()
], g.prototype, "_customUnit", 2);
$([
  d()
], g.prototype, "_reason", 2);
$([
  d()
], g.prototype, "_reasonEdit", 2);
$([
  d()
], g.prototype, "_busy", 2);
$([
  d()
], g.prototype, "_error", 2);
g = $([
  y("simple-chores-privilege-block-dialog")
], g);
var Rs = Object.defineProperty, Is = Object.getOwnPropertyDescriptor, Me = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? Is(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && Rs(e, s, i), i;
};
const Qe = "simple-chores-privilege-card-editor-assignees";
let Q = class extends f {
  constructor() {
    super(...arguments), this._config = {
      type: "custom:simple-chores-privilege-card",
      assignee: ""
    };
  }
  setConfig(t) {
    this._config = t;
  }
  render() {
    if (!this.hass) return c;
    const t = this._config, e = L(
      N(this.hass.states),
      ae(this.hass.states)
    ), s = ae(this.hass.states), o = new Set(t.privileges ?? []);
    return a`
      <div class="form">
        <label>
          Person
          <input
            type="text"
            list=${Qe}
            placeholder="e.g. alice"
            .value=${t.assignee ?? ""}
            @input=${(i) => this._update({ assignee: i.target.value })}
          />
        </label>
        <datalist id=${Qe}>
          ${e.map((i) => a`<option value=${i}></option>`)}
        </datalist>

        <label class="checkbox-item">
          <input
            type="checkbox"
            .checked=${t.show_title !== !1}
            @change=${(i) => this._update({ show_title: i.target.checked })}
          />
          Show a title (turn off to use a heading card instead)
        </label>

        ${t.show_title !== !1 ? a`<label>
              Title (optional)
              <input
                type="text"
                placeholder="e.g. Alice's privileges"
                .value=${t.title ?? ""}
                @input=${(i) => this._update({ title: i.target.value })}
              />
            </label>` : c}

        <div class="hint">
          Privileges to show. Leave all unticked to show every privilege this
          person has.
        </div>
        <div class="checkboxes">
          ${s.length === 0 ? a`<span class="hint">No privileges defined yet.</span>` : s.map(
      (i) => a`
                  <label class="checkbox-item">
                    <input
                      type="checkbox"
                      .checked=${o.has(i.slug)}
                      @change=${(r) => {
        const n = new Set(o);
        r.target.checked ? n.add(i.slug) : n.delete(i.slug), this._update({ privileges: [...n] });
      }}
                    />
                    ${i.name}
                  </label>
                `
    )}
        </div>
      </div>
    `;
  }
  _update(t) {
    const e = { ...this._config, ...t };
    e.title || delete e.title, e.show_title !== !1 && delete e.show_title, e.privileges?.length || delete e.privileges, this._config = e, this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: e },
        bubbles: !0,
        composed: !0
      })
    );
  }
};
Q.styles = w`
    .form {
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 8px 0;
    }
    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    input[type="text"] {
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 10px;
    }
    .hint {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .checkboxes {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
    }
    .checkbox-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
  `;
Me([
  v({ attribute: !1 })
], Q.prototype, "hass", 2);
Me([
  d()
], Q.prototype, "_config", 2);
Q = Me([
  y("simple-chores-privilege-card-editor")
], Q);
var Us = Object.defineProperty, Hs = Object.getOwnPropertyDescriptor, te = (t, e, s, o) => {
  for (var i = o > 1 ? void 0 : o ? Hs(e, s) : e, r = t.length - 1, n; r >= 0; r--)
    (n = t[r]) && (i = (o ? n(e, s, i) : n(i)) || i);
  return o && i && Us(e, s, i), i;
};
let R = class extends f {
  constructor() {
    super(...arguments), this._busy = !1, this._error = null;
  }
  setConfig(t) {
    if (!t.assignee)
      throw new Error("simple-chores-privilege-card: 'assignee' is required");
    this._config = t;
  }
  getCardSize() {
    return 3;
  }
  static getStubConfig(t) {
    return { assignee: (t ? L(N(t.states), []) : [])[0] ?? "" };
  }
  static async getConfigElement() {
    return document.createElement("simple-chores-privilege-card-editor");
  }
  /**
   * Only administrators get controls: everyone else sees status only. This
   * is a UI gate (like the admin panel's sidebar gating) - HA doesn't
   * restrict who may call this integration's privilege services.
   */
  _canEdit() {
    return this.hass?.user?.is_admin === !0;
  }
  _title() {
    if (this._config.show_title === !1) return "";
    if (this._config.title !== void 0) return this._config.title;
    const t = this._config.assignee;
    return `${t.charAt(0).toUpperCase()}${t.slice(1)}'s privileges`;
  }
  /** This assignee's privileges, each narrowed to just their own status. */
  _rows() {
    const t = this._config.assignee.toLowerCase(), e = this._config.privileges?.length ? new Set(this._config.privileges) : null, s = [];
    for (const o of ae(this.hass.states)) {
      if (e && !e.has(o.slug)) continue;
      const i = o.assignees.find((r) => r.assignee.toLowerCase() === t);
      i && s.push({ privilege: o, status: i });
    }
    return s;
  }
  async _call(t, e) {
    this._busy = !0, this._error = null;
    try {
      return await this.hass.callService(P, t, e), !0;
    } catch (s) {
      return this._error = s instanceof Error ? s.message : String(s), !1;
    } finally {
      this._busy = !1;
    }
  }
  _toggleManual(t, e) {
    return this._canEdit() ? this._call(e.state === "Enabled" ? "disable_privilege" : "enable_privilege", {
      user: e.assignee,
      privilege_slug: t.slug
    }) : Promise.resolve(!1);
  }
  /** Open the block / edit-block modal for one privilege. */
  _openDialog(t, e) {
    if (!this._canEdit()) return;
    this._closeDialog();
    const s = document.createElement(
      "simple-chores-privilege-block-dialog"
    );
    s.assignee = e.assignee, s.slug = t.slug, s.hass = this.hass, s.addEventListener("closed", () => this._closeDialog()), document.body.appendChild(s), this._dialog = s;
  }
  _closeDialog() {
    this._dialog?.remove(), this._dialog = void 0;
  }
  updated() {
    this.hass && (this._dialog && !this._canEdit() && this._closeDialog(), this._dialog && (this._dialog.hass = this.hass));
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._closeDialog();
  }
  render() {
    if (!this._config || !this.hass) return c;
    const t = this._rows(), e = N(this.hass.states), s = this._title();
    return a`
      <ha-card>
        ${s ? a`<div class="title">${s}</div>` : c}
        ${this._error ? a`<div class="error" role="alert">${this._error}</div>` : c}
        ${t.length === 0 ? a`<div class="empty">No privileges for ${this._config.assignee}</div>` : t.map(({ privilege: o, status: i }) => this._renderRow(o, i, e))}
      </ha-card>
    `;
  }
  _renderRow(t, e, s) {
    const o = e.state === "Temporarily Disabled", i = e.state === "Enabled", r = t.behavior === "manual", n = e.state === "Disabled" && !r ? Ds(t, e.assignee, s) : null, l = i ? "good" : o ? "bad" : "warn", h = o ? a`<ha-icon icon="mdi:cancel"></ha-icon>Blocked${e.disableUntil ? a` ${_t(e.disableUntil)}` : c}${e.disableReason ? a`: ${e.disableReason}` : c}` : i ? a`<ha-icon icon="mdi:check-circle-outline"></ha-icon>Allowed` : r ? a`<ha-icon icon="mdi:toggle-switch-off-outline"></ha-icon>Turned off` : a`<ha-icon icon="mdi:progress-clock"></ha-icon>Not earned yet`;
    return a`
      <div class="item">
        <div class="line">
          <ha-icon class="icon ${l}" .icon=${t.icon || lt}></ha-icon>
          <div class="info">
            <div class="name">${t.name}</div>
            <div class="status">
              <span class="pill ${l}">${h}</span>
              ${n ? a`<span class="progress"
                    >${n.done} of ${n.total} chore${n.total === 1 ? "" : "s"} done</span
                  >` : c}
            </div>
          </div>
          <div class="actions">
            ${this._canEdit() ? a`${r && !o ? a`<button
                  ?disabled=${this._busy}
                  @click=${() => this._toggleManual(t, e)}
                >
                  <ha-icon
                    icon=${i ? "mdi:toggle-switch-off-outline" : "mdi:toggle-switch"}
                  ></ha-icon
                  >${i ? "Turn off" : "Turn on"}
                </button>` : c}
            ${o ? a`<button
                  class="strong"
                  ?disabled=${this._busy}
                  @click=${() => this._openDialog(t, e)}
                >
                  <ha-icon icon="mdi:pencil-outline"></ha-icon>Edit block
                </button>` : a`<button
                  ?disabled=${this._busy}
                  @click=${() => this._openDialog(t, e)}
                >
                  <ha-icon icon="mdi:cancel"></ha-icon>Block…
                </button>`}` : c}
          </div>
        </div>
      </div>
    `;
  }
};
R.styles = w`
    :host {
      display: block;
      --hover-bg: color-mix(in srgb, var(--primary-text-color, #000) 16%, transparent);
    }
    ha-card {
      padding: 8px 16px 12px;
    }
    .title {
      font-size: 18px;
      font-weight: 500;
      padding: 8px 0;
    }
    .empty,
    .error {
      padding: 12px 0;
      font-size: 14px;
    }
    .empty {
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
    }
    .item {
      padding: 10px 0;
    }
    /* Dividers only between rows, so nothing draws above the first one
       whether or not a title (or error) precedes it. */
    .item + .item {
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .line {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .icon {
      --mdc-icon-size: 28px;
      flex-shrink: 0;
      color: var(--secondary-text-color, #727272);
    }
    .icon.good {
      color: var(--success-color, #2e7d32);
    }
    .icon.bad {
      color: var(--error-color, #db4437);
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    .name {
      font-size: 15px;
      font-weight: 500;
    }
    .status {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
      margin-top: 2px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .pill ha-icon {
      --mdc-icon-size: 14px;
    }
    .pill.good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .pill.warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .pill.bad {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .progress {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    button {
      font: inherit;
      font-size: 13px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: 30px;
      padding: 3px 12px 3px 8px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 999px;
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #727272);
      cursor: pointer;
      white-space: nowrap;
    }
    button ha-icon {
      --mdc-icon-size: 16px;
    }
    button:hover:not(:disabled) {
      background: var(--hover-bg);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    button.strong {
      border-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
      font-weight: 500;
    }
  `;
te([
  v({ attribute: !1 })
], R.prototype, "hass", 2);
te([
  d()
], R.prototype, "_config", 2);
te([
  d()
], R.prototype, "_busy", 2);
te([
  d()
], R.prototype, "_error", 2);
R = te([
  y("simple-chores-privilege-card")
], R);
window.customCards = window.customCards ?? [];
window.customCards.push({
  type: "simple-chores-privilege-card",
  name: "Privileges",
  description: "Manage one assignee's Simple Chores privileges: block, unblock, and turn manual ones on or off.",
  preview: !0
});
