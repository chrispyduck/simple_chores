/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const W = globalThis, J = W.ShadowRoot && (W.ShadyCSS === void 0 || W.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Q = Symbol(), ae = /* @__PURE__ */ new WeakMap();
let _e = class {
  constructor(e, i, s) {
    if (this._$cssResult$ = !0, s !== Q) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = i;
  }
  get styleSheet() {
    let e = this.o;
    const i = this.t;
    if (J && e === void 0) {
      const s = i !== void 0 && i.length === 1;
      s && (e = ae.get(i)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && ae.set(i, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const ze = (t) => new _e(typeof t == "string" ? t : t + "", void 0, Q), ve = (t, ...e) => {
  const i = t.length === 1 ? t[0] : e.reduce((s, o, a) => s + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(o) + t[a + 1], t[0]);
  return new _e(i, t, Q);
}, Me = (t, e) => {
  if (J) t.adoptedStyleSheets = e.map((i) => i instanceof CSSStyleSheet ? i : i.styleSheet);
  else for (const i of e) {
    const s = document.createElement("style"), o = W.litNonce;
    o !== void 0 && s.setAttribute("nonce", o), s.textContent = i.cssText, t.appendChild(s);
  }
}, ne = J ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((e) => {
  let i = "";
  for (const s of e.cssRules) i += s.cssText;
  return ze(i);
})(t) : t;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Fe, defineProperty: Re, getOwnPropertyDescriptor: Oe, getOwnPropertyNames: je, getOwnPropertySymbols: qe, getPrototypeOf: Ie } = Object, Y = globalThis, re = Y.trustedTypes, He = re ? re.emptyScript : "", Le = Y.reactiveElementPolyfillSupport, O = (t, e) => t, B = { toAttribute(t, e) {
  switch (e) {
    case Boolean:
      t = t ? He : null;
      break;
    case Object:
    case Array:
      t = t == null ? t : JSON.stringify(t);
  }
  return t;
}, fromAttribute(t, e) {
  let i = t;
  switch (e) {
    case Boolean:
      i = t !== null;
      break;
    case Number:
      i = t === null ? null : Number(t);
      break;
    case Object:
    case Array:
      try {
        i = JSON.parse(t);
      } catch {
        i = null;
      }
  }
  return i;
} }, ee = (t, e) => !Fe(t, e), le = { attribute: !0, type: String, converter: B, reflect: !1, useDefault: !1, hasChanged: ee };
Symbol.metadata ??= Symbol("metadata"), Y.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let E = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, i = le) {
    if (i.state && (i.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((i = Object.create(i)).wrapped = !0), this.elementProperties.set(e, i), !i.noAccessor) {
      const s = Symbol(), o = this.getPropertyDescriptor(e, s, i);
      o !== void 0 && Re(this.prototype, e, o);
    }
  }
  static getPropertyDescriptor(e, i, s) {
    const { get: o, set: a } = Oe(this.prototype, e) ?? { get() {
      return this[i];
    }, set(n) {
      this[i] = n;
    } };
    return { get: o, set(n) {
      const l = o?.call(this);
      a?.call(this, n), this.requestUpdate(e, l, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? le;
  }
  static _$Ei() {
    if (this.hasOwnProperty(O("elementProperties"))) return;
    const e = Ie(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(O("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(O("properties"))) {
      const i = this.properties, s = [...je(i), ...qe(i)];
      for (const o of s) this.createProperty(o, i[o]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const i = litPropertyMetadata.get(e);
      if (i !== void 0) for (const [s, o] of i) this.elementProperties.set(s, o);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [i, s] of this.elementProperties) {
      const o = this._$Eu(i, s);
      o !== void 0 && this._$Eh.set(o, i);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const i = [];
    if (Array.isArray(e)) {
      const s = new Set(e.flat(1 / 0).reverse());
      for (const o of s) i.unshift(ne(o));
    } else e !== void 0 && i.push(ne(e));
    return i;
  }
  static _$Eu(e, i) {
    const s = i.attribute;
    return s === !1 ? void 0 : typeof s == "string" ? s : typeof e == "string" ? e.toLowerCase() : void 0;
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
    const e = /* @__PURE__ */ new Map(), i = this.constructor.elementProperties;
    for (const s of i.keys()) this.hasOwnProperty(s) && (e.set(s, this[s]), delete this[s]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Me(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, i, s) {
    this._$AK(e, s);
  }
  _$ET(e, i) {
    const s = this.constructor.elementProperties.get(e), o = this.constructor._$Eu(e, s);
    if (o !== void 0 && s.reflect === !0) {
      const a = (s.converter?.toAttribute !== void 0 ? s.converter : B).toAttribute(i, s.type);
      this._$Em = e, a == null ? this.removeAttribute(o) : this.setAttribute(o, a), this._$Em = null;
    }
  }
  _$AK(e, i) {
    const s = this.constructor, o = s._$Eh.get(e);
    if (o !== void 0 && this._$Em !== o) {
      const a = s.getPropertyOptions(o), n = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : B;
      this._$Em = o;
      const l = n.fromAttribute(i, a.type);
      this[o] = l ?? this._$Ej?.get(o) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, i, s, o = !1, a) {
    if (e !== void 0) {
      const n = this.constructor;
      if (o === !1 && (a = this[e]), s ??= n.getPropertyOptions(e), !((s.hasChanged ?? ee)(a, i) || s.useDefault && s.reflect && a === this._$Ej?.get(e) && !this.hasAttribute(n._$Eu(e, s)))) return;
      this.C(e, i, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, i, { useDefault: s, reflect: o, wrapped: a }, n) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, n ?? i ?? this[e]), a !== !0 || n !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (i = void 0), this._$AL.set(e, i)), o === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (i) {
      Promise.reject(i);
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
        for (const [o, a] of this._$Ep) this[o] = a;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [o, a] of s) {
        const { wrapped: n } = a, l = this[o];
        n !== !0 || this._$AL.has(o) || l === void 0 || this.C(o, void 0, a, l);
      }
    }
    let e = !1;
    const i = this._$AL;
    try {
      e = this.shouldUpdate(i), e ? (this.willUpdate(i), this._$EO?.forEach((s) => s.hostUpdate?.()), this.update(i)) : this._$EM();
    } catch (s) {
      throw e = !1, this._$EM(), s;
    }
    e && this._$AE(i);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((i) => i.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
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
    this._$Eq &&= this._$Eq.forEach((i) => this._$ET(i, this[i])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
E.elementStyles = [], E.shadowRootOptions = { mode: "open" }, E[O("elementProperties")] = /* @__PURE__ */ new Map(), E[O("finalized")] = /* @__PURE__ */ new Map(), Le?.({ ReactiveElement: E }), (Y.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const te = globalThis, ce = (t) => t, G = te.trustedTypes, de = G ? G.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, $e = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, xe = "?" + x, We = `<${xe}>`, A = document, j = () => A.createComment(""), q = (t) => t === null || typeof t != "object" && typeof t != "function", ie = Array.isArray, Be = (t) => ie(t) || typeof t?.[Symbol.iterator] == "function", V = `[ 	
\f\r]`, F = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, pe = /-->/g, he = />/g, k = RegExp(`>|${V}(?:([^\\s"'>=/]+)(${V}*=${V}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ue = /'/g, ge = /"/g, ke = /^(?:script|style|textarea|title)$/i, Ge = (t) => (e, ...i) => ({ _$litType$: t, strings: e, values: i }), r = Ge(1), P = Symbol.for("lit-noChange"), c = Symbol.for("lit-nothing"), me = /* @__PURE__ */ new WeakMap(), C = A.createTreeWalker(A, 129);
function we(t, e) {
  if (!ie(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return de !== void 0 ? de.createHTML(e) : e;
}
const Ye = (t, e) => {
  const i = t.length - 1, s = [];
  let o, a = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", n = F;
  for (let l = 0; l < i; l++) {
    const d = t[l];
    let f, b, g = -1, v = 0;
    for (; v < d.length && (n.lastIndex = v, b = n.exec(d), b !== null); ) v = n.lastIndex, n === F ? b[1] === "!--" ? n = pe : b[1] !== void 0 ? n = he : b[2] !== void 0 ? (ke.test(b[2]) && (o = RegExp("</" + b[2], "g")), n = k) : b[3] !== void 0 && (n = k) : n === k ? b[0] === ">" ? (n = o ?? F, g = -1) : b[1] === void 0 ? g = -2 : (g = n.lastIndex - b[2].length, f = b[1], n = b[3] === void 0 ? k : b[3] === '"' ? ge : ue) : n === ge || n === ue ? n = k : n === pe || n === he ? n = F : (n = k, o = void 0);
    const $ = n === k && t[l + 1].startsWith("/>") ? " " : "";
    a += n === F ? d + We : g >= 0 ? (s.push(f), d.slice(0, g) + $e + d.slice(g) + x + $) : d + x + (g === -2 ? l : $);
  }
  return [we(t, a + (t[i] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class I {
  constructor({ strings: e, _$litType$: i }, s) {
    let o;
    this.parts = [];
    let a = 0, n = 0;
    const l = e.length - 1, d = this.parts, [f, b] = Ye(e, i);
    if (this.el = I.createElement(f, s), C.currentNode = this.el.content, i === 2 || i === 3) {
      const g = this.el.content.firstChild;
      g.replaceWith(...g.childNodes);
    }
    for (; (o = C.nextNode()) !== null && d.length < l; ) {
      if (o.nodeType === 1) {
        if (o.hasAttributes()) for (const g of o.getAttributeNames()) if (g.endsWith($e)) {
          const v = b[n++], $ = o.getAttribute(g).split(x), L = /([.?@])?(.*)/.exec(v);
          d.push({ type: 1, index: a, name: L[2], strings: $, ctor: L[1] === "." ? Ve : L[1] === "?" ? Xe : L[1] === "@" ? Ze : K }), o.removeAttribute(g);
        } else g.startsWith(x) && (d.push({ type: 6, index: a }), o.removeAttribute(g));
        if (ke.test(o.tagName)) {
          const g = o.textContent.split(x), v = g.length - 1;
          if (v > 0) {
            o.textContent = G ? G.emptyScript : "";
            for (let $ = 0; $ < v; $++) o.append(g[$], j()), C.nextNode(), d.push({ type: 2, index: ++a });
            o.append(g[v], j());
          }
        }
      } else if (o.nodeType === 8) if (o.data === xe) d.push({ type: 2, index: a });
      else {
        let g = -1;
        for (; (g = o.data.indexOf(x, g + 1)) !== -1; ) d.push({ type: 7, index: a }), g += x.length - 1;
      }
      a++;
    }
  }
  static createElement(e, i) {
    const s = A.createElement("template");
    return s.innerHTML = e, s;
  }
}
function z(t, e, i = t, s) {
  if (e === P) return e;
  let o = s !== void 0 ? i._$Co?.[s] : i._$Cl;
  const a = q(e) ? void 0 : e._$litDirective$;
  return o?.constructor !== a && (o?._$AO?.(!1), a === void 0 ? o = void 0 : (o = new a(t), o._$AT(t, i, s)), s !== void 0 ? (i._$Co ??= [])[s] = o : i._$Cl = o), o !== void 0 && (e = z(t, o._$AS(t, e.values), o, s)), e;
}
class Ke {
  constructor(e, i) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = i;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: i }, parts: s } = this._$AD, o = (e?.creationScope ?? A).importNode(i, !0);
    C.currentNode = o;
    let a = C.nextNode(), n = 0, l = 0, d = s[0];
    for (; d !== void 0; ) {
      if (n === d.index) {
        let f;
        d.type === 2 ? f = new H(a, a.nextSibling, this, e) : d.type === 1 ? f = new d.ctor(a, d.name, d.strings, this, e) : d.type === 6 && (f = new Je(a, this, e)), this._$AV.push(f), d = s[++l];
      }
      n !== d?.index && (a = C.nextNode(), n++);
    }
    return C.currentNode = A, o;
  }
  p(e) {
    let i = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, i), i += s.strings.length - 2) : s._$AI(e[i])), i++;
  }
}
class H {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, i, s, o) {
    this.type = 2, this._$AH = c, this._$AN = void 0, this._$AA = e, this._$AB = i, this._$AM = s, this.options = o, this._$Cv = o?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const i = this._$AM;
    return i !== void 0 && e?.nodeType === 11 && (e = i.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, i = this) {
    e = z(this, e, i), q(e) ? e === c || e == null || e === "" ? (this._$AH !== c && this._$AR(), this._$AH = c) : e !== this._$AH && e !== P && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Be(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== c && q(this._$AH) ? this._$AA.nextSibling.data = e : this.T(A.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: i, _$litType$: s } = e, o = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = I.createElement(we(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === o) this._$AH.p(i);
    else {
      const a = new Ke(o, this), n = a.u(this.options);
      a.p(i), this.T(n), this._$AH = a;
    }
  }
  _$AC(e) {
    let i = me.get(e.strings);
    return i === void 0 && me.set(e.strings, i = new I(e)), i;
  }
  k(e) {
    ie(this._$AH) || (this._$AH = [], this._$AR());
    const i = this._$AH;
    let s, o = 0;
    for (const a of e) o === i.length ? i.push(s = new H(this.O(j()), this.O(j()), this, this.options)) : s = i[o], s._$AI(a), o++;
    o < i.length && (this._$AR(s && s._$AB.nextSibling, o), i.length = o);
  }
  _$AR(e = this._$AA.nextSibling, i) {
    for (this._$AP?.(!1, !0, i); e !== this._$AB; ) {
      const s = ce(e).nextSibling;
      ce(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class K {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, i, s, o, a) {
    this.type = 1, this._$AH = c, this._$AN = void 0, this.element = e, this.name = i, this._$AM = o, this.options = a, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = c;
  }
  _$AI(e, i = this, s, o) {
    const a = this.strings;
    let n = !1;
    if (a === void 0) e = z(this, e, i, 0), n = !q(e) || e !== this._$AH && e !== P, n && (this._$AH = e);
    else {
      const l = e;
      let d, f;
      for (e = a[0], d = 0; d < a.length - 1; d++) f = z(this, l[s + d], i, d), f === P && (f = this._$AH[d]), n ||= !q(f) || f !== this._$AH[d], f === c ? e = c : e !== c && (e += (f ?? "") + a[d + 1]), this._$AH[d] = f;
    }
    n && !o && this.j(e);
  }
  j(e) {
    e === c ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class Ve extends K {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === c ? void 0 : e;
  }
}
class Xe extends K {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== c);
  }
}
class Ze extends K {
  constructor(e, i, s, o, a) {
    super(e, i, s, o, a), this.type = 5;
  }
  _$AI(e, i = this) {
    if ((e = z(this, e, i, 0) ?? c) === P) return;
    const s = this._$AH, o = e === c && s !== c || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, a = e !== c && (s === c || o);
    o && this.element.removeEventListener(this.name, this, s), a && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Je {
  constructor(e, i, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = i, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    z(this, e);
  }
}
const Qe = te.litHtmlPolyfillSupport;
Qe?.(I, H), (te.litHtmlVersions ??= []).push("3.3.3");
const et = (t, e, i) => {
  const s = i?.renderBefore ?? e;
  let o = s._$litPart$;
  if (o === void 0) {
    const a = i?.renderBefore ?? null;
    s._$litPart$ = o = new H(e.insertBefore(j(), a), a, void 0, i ?? {});
  }
  return o._$AI(t), o;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const se = globalThis;
class N extends E {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const i = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = et(i, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return P;
  }
}
N._$litElement$ = !0, N.finalized = !0, se.litElementHydrateSupport?.({ LitElement: N });
const tt = se.litElementPolyfillSupport;
tt?.({ LitElement: N });
(se.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const it = { attribute: !0, type: String, converter: B, reflect: !1, hasChanged: ee }, st = (t = it, e, i) => {
  const { kind: s, metadata: o } = i;
  let a = globalThis.litPropertyMetadata.get(o);
  if (a === void 0 && globalThis.litPropertyMetadata.set(o, a = /* @__PURE__ */ new Map()), s === "setter" && ((t = Object.create(t)).wrapped = !0), a.set(i.name, t), s === "accessor") {
    const { name: n } = i;
    return { set(l) {
      const d = e.get.call(this);
      e.set.call(this, l), this.requestUpdate(n, d, t, !0, l);
    }, init(l) {
      return l !== void 0 && this.C(n, void 0, t, l), l;
    } };
  }
  if (s === "setter") {
    const { name: n } = i;
    return function(l) {
      const d = this[n];
      e.call(this, l), this.requestUpdate(n, d, t, !0, l);
    };
  }
  throw Error("Unsupported decorator location: " + s);
};
function M(t) {
  return (e, i) => typeof i == "object" ? st(t, e, i) : ((s, o, a) => {
    const n = o.hasOwnProperty(a);
    return o.constructor.createProperty(a, s), n ? Object.getOwnPropertyDescriptor(o, a) : void 0;
  })(t, e, i);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function p(t) {
  return M({ ...t, state: !0, attribute: !1 });
}
function Ce(t) {
  return (e) => {
    customElements.get(t) || customElements.define(t, e);
  };
}
const ot = [
  { id: "1h", label: "1 hour" },
  { id: "3h", label: "3 hours" },
  { id: "today", label: "Rest of today" },
  { id: "1d", label: "24 hours" },
  { id: "1w", label: "1 week" },
  { id: "custom", label: "Custom…" }
];
function at(t, e, i, s = /* @__PURE__ */ new Date()) {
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
      const o = new Date(s);
      return o.setHours(24, 0, 0, 0), Math.max(1, Math.ceil((o.getTime() - s.getTime()) / 6e4));
    }
    default: {
      const o = Math.floor(Number(e));
      return !Number.isFinite(o) || o < 1 ? 0 : o * (i === "days" ? 1440 : 60);
    }
  }
}
function Ae(t) {
  try {
    const e = new Date(t), i = /* @__PURE__ */ new Date(), s = e.toDateString() === i.toDateString(), o = e.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
    return s ? `Until ${o}` : `Until ${e.toLocaleDateString()} ${o}`;
  } catch {
    return "";
  }
}
function nt(t, e, i) {
  const o = (t.linkedChores.length ? i.filter((a) => t.linkedChores.includes(a.slug)) : i).map((a) => a.assignees.find((n) => n.assignee === e)).filter((a) => !!a && a.state !== "Not Requested");
  return o.length === 0 ? null : {
    done: o.filter((a) => a.state === "Complete").length,
    total: o.length
  };
}
const De = "simple_chores", rt = "sensor.simple_chore_", Ee = "sensor.simple_chore_privilege_", Se = "sensor.simple_chore_meta_", Ue = "sensor.simple_chore_category_", lt = "number.simple_chore_meta_", Te = "sensor.simple_chore_meta_settings", ct = ["daily", "weekly", "manual", "once"], dt = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday"
], S = "mdi:clipboard-list-outline", U = "mdi:star", T = "mdi:tag-outline", oe = "";
function pt() {
  return {
    slug: "",
    name: "",
    description: "",
    frequency: "daily",
    icon: S,
    points: 1,
    pointsByAssignee: {},
    category: oe,
    suggestedDuration: "",
    assignees: []
  };
}
const Ne = 1440;
function ht(t) {
  const e = Math.floor(Number(t.trim()));
  return !Number.isFinite(e) || e <= 0 ? 0 : Math.min(e, Ne);
}
function fe(t) {
  const e = Math.floor(t / 60), i = t % 60;
  return e === 0 ? `${i} min` : i === 0 ? `${e} hr` : `${e} hr ${i} min`;
}
function ut(t) {
  const e = {};
  for (const i of t.assignees)
    i.points !== t.points && (e[i.assignee] = i.points);
  return {
    slug: t.slug,
    name: t.name,
    description: t.description,
    frequency: t.frequency,
    icon: t.icon,
    points: t.points,
    pointsByAssignee: e,
    category: t.category ?? oe,
    suggestedDuration: t.suggestedDuration ? String(t.suggestedDuration) : "",
    assignees: t.assignees.map((i) => i.assignee)
  };
}
function gt() {
  return {
    slug: "",
    name: "",
    icon: T
  };
}
function mt(t) {
  return {
    slug: t.slug,
    name: t.name,
    icon: t.icon
  };
}
function ft() {
  return {
    slug: "",
    name: "",
    icon: U,
    behavior: "automatic",
    linkedChores: [],
    assignees: []
  };
}
function bt(t) {
  return {
    slug: t.slug,
    name: t.name,
    icon: t.icon,
    behavior: t.behavior,
    linkedChores: [...t.linkedChores],
    assignees: t.assignees.map((e) => e.assignee)
  };
}
function w(t) {
  return t.toLowerCase().replace(/\s+/g, "-").replace(/-/g, "_").replace(/[^a-z0-9_]/g, "").replace(/_+/g, "_");
}
function yt(t) {
  const e = /* @__PURE__ */ new Map();
  for (const [i, s] of Object.entries(t)) {
    if (!i.startsWith(rt) || i.startsWith(Ee) || i.startsWith(Se) || i.startsWith(Ue)) continue;
    const o = s.attributes, a = o.chore_slug;
    if (!a) continue;
    let n = e.get(a);
    n || (n = {
      slug: a,
      name: o.chore_name ?? a,
      description: o.description ?? "",
      frequency: o.frequency ?? "daily",
      icon: o.icon ?? S,
      // default_points is the chore's shared value; older/unrefreshed
      // sensors may not have it yet, so fall back to this assignee's
      // resolved points rather than leaving the definition unset.
      points: o.default_points ?? o.points ?? 0,
      category: o.category ?? null,
      suggestedDuration: o.suggested_duration || null,
      assignees: []
    }, e.set(a, n)), n.assignees.push({
      assignee: o.assignee,
      entityId: i,
      state: s.state,
      points: o.points ?? n.points,
      activeSince: o.active_since ?? null,
      timerEndsAt: o.timer_ends_at ?? null
    });
  }
  for (const i of e.values())
    i.assignees.sort((s, o) => s.assignee.localeCompare(o.assignee));
  return [...e.values()].sort((i, s) => i.name.localeCompare(s.name));
}
function Z(t) {
  const e = /* @__PURE__ */ new Map();
  for (const [i, s] of Object.entries(t)) {
    if (!i.startsWith(Ee)) continue;
    const o = s.attributes, a = o.privilege_slug;
    if (!a) continue;
    let n = e.get(a);
    n || (n = {
      slug: a,
      name: o.privilege_name ?? a,
      icon: o.icon ?? U,
      behavior: o.behavior ?? "automatic",
      linkedChores: o.linked_chores ?? [],
      assignees: []
    }, e.set(a, n)), n.assignees.push({
      assignee: o.assignee,
      entityId: i,
      state: s.state,
      disableUntil: o.disable_until,
      disableReason: o.disable_reason
    });
  }
  for (const i of e.values())
    i.assignees.sort((s, o) => s.assignee.localeCompare(o.assignee));
  return [...e.values()].sort((i, s) => i.name.localeCompare(s.name));
}
function _t(t) {
  const e = [];
  for (const [i, s] of Object.entries(t)) {
    if (!i.startsWith(Ue)) continue;
    const o = s.attributes, a = o.category_slug;
    a && e.push({
      slug: a,
      name: o.category_name ?? a,
      icon: o.icon ?? T,
      entityId: i,
      choreCount: Number(s.state) || 0
    });
  }
  return e.sort((i, s) => i.name.localeCompare(s.name));
}
const D = {
  autoFinalizeEnabled: !0,
  autoFinalizeDelayMinutes: 60,
  newDayTime: "02:00:00",
  newWeekDay: "monday",
  newWeekTime: "02:00:00"
};
function vt(t) {
  const e = t[Te];
  if (!e) return { ...D };
  const i = e.attributes;
  return {
    autoFinalizeEnabled: i.auto_finalize_enabled ?? D.autoFinalizeEnabled,
    autoFinalizeDelayMinutes: i.auto_finalize_delay_minutes ?? D.autoFinalizeDelayMinutes,
    newDayTime: i.new_day_time ?? D.newDayTime,
    newWeekDay: i.new_week_day ?? D.newWeekDay,
    newWeekTime: i.new_week_time ?? D.newWeekTime
  };
}
function $t(t) {
  const e = [];
  for (const [i, s] of Object.entries(t)) {
    if (!i.startsWith(Se) || i === Te) continue;
    const o = s.attributes, a = o.assignee;
    a && e.push({
      assignee: a,
      entityId: i,
      totalPoints: o.total_points ?? 0,
      pointsEarned: o.points_earned ?? 0,
      pointsMissed: o.points_missed ?? 0,
      pointsPossible: o.points_possible ?? 0,
      totalPending: o.total_pending ?? 0,
      totalActive: o.total_active ?? 0,
      totalComplete: o.total_complete ?? 0
    });
  }
  return e.sort((i, s) => i.assignee.localeCompare(s.assignee));
}
function xt(t) {
  const e = [];
  for (const [i, s] of Object.entries(t)) {
    if (!i.startsWith(lt)) continue;
    const o = s.attributes.assignee;
    o && e.push({
      assignee: o,
      entityId: i,
      value: Number(s.state) || 0
    });
  }
  return e.sort((i, s) => i.assignee.localeCompare(s.assignee));
}
function kt(t, e) {
  const i = /* @__PURE__ */ new Set();
  for (const s of t)
    for (const o of s.assignees) i.add(o.assignee);
  for (const s of e)
    for (const o of s.assignees) i.add(o.assignee);
  return [...i].sort((s, o) => s.localeCompare(o));
}
function wt(t) {
  const e = {};
  for (const i of t)
    i.username && (e[i.username.toLowerCase()] = i.name);
  return e;
}
function Pe(t, e) {
  return e[t.toLowerCase()] ?? t;
}
const Ct = [
  "completed",
  "uncompleted",
  "reset",
  "missed",
  "adjusted",
  "points_reset",
  "undone",
  "privilege_enabled",
  "privilege_disabled",
  "privilege_temporarily_disabled"
];
function At(t) {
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
function be(t) {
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
function ye(t) {
  return t === "completed" || t === "privilege_enabled" ? "state-good" : t === "uncompleted" || t === "undone" || t === "privilege_disabled" ? "state-bad" : t === "missed" || t === "adjusted" || t === "privilege_temporarily_disabled" ? "state-warn" : "state-neutral";
}
function X(t) {
  const e = Math.max(0, Math.floor(t)), i = Math.floor(e / 3600), s = Math.floor(e % 3600 / 60), o = e % 60, a = (n) => String(n).padStart(2, "0");
  return i > 0 ? `${i}:${a(s)}:${a(o)}` : `${s}:${a(o)}`;
}
function Dt(t, e, i) {
  const s = e ? Date.parse(e) : NaN;
  if (!Number.isNaN(s)) {
    const a = (s - i) / 1e3;
    return a > 0 ? { label: `${X(Math.ceil(a))} left`, overdue: !1 } : { label: `${X(-a)} over`, overdue: !0 };
  }
  const o = t ? Date.parse(t) : NaN;
  return Number.isNaN(o) ? null : { label: `${X((i - o) / 1e3)} elapsed`, overdue: !1 };
}
class Et {
  constructor(e) {
    this._host = e, this._names = {}, this._requested = !1, e.addController(this);
  }
  hostUpdated() {
    this._requested || !this._host.hass || (this._requested = !0, this._load(this._host.hass));
  }
  name(e) {
    return Pe(e, this._names);
  }
  async _load(e) {
    try {
      this._names = await e.callWS({ type: `${De}/assignee_names` }) ?? {}, this._host.requestUpdate();
    } catch (i) {
      console.warn("simple-chores: failed to load assignee names", i);
    }
  }
}
var St = Object.defineProperty, Ut = Object.getOwnPropertyDescriptor, _ = (t, e, i, s) => {
  for (var o = s > 1 ? void 0 : s ? Ut(e, i) : e, a = t.length - 1, n; a >= 0; a--)
    (n = t[a]) && (o = (s ? n(e, i, o) : n(o)) || o);
  return s && o && St(e, i, o), o;
};
let y = class extends N {
  constructor() {
    super(...arguments), this.assignee = "", this.slug = "", this._preset = "1h", this._customAmount = "2", this._customUnit = "hours", this._reason = "", this._busy = !1, this._error = null, this._onKeydown = (t) => {
      t.key === "Escape" && this._close();
    }, this._names = new Et(this), this._close = () => {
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
    for (const e of Z(this.hass.states)) {
      if (e.slug !== this.slug) continue;
      const i = e.assignees.find((s) => s.assignee.toLowerCase() === t);
      if (i) return { privilege: e, status: i };
    }
    return null;
  }
  async _call(t, e) {
    this._busy = !0, this._error = null;
    try {
      return await this.hass.callService(De, t, e), !0;
    } catch (i) {
      return this._error = i instanceof Error ? i.message : String(i), !1;
    } finally {
      this._busy = !1;
    }
  }
  async _block(t) {
    const e = at(this._preset, this._customAmount, this._customUnit);
    if (e < 1) {
      this._error = "Enter how long to block it for.";
      return;
    }
    const i = this._reason.trim();
    await this._call("temporarily_disable_privilege", {
      user: t,
      privilege_slug: this.slug,
      duration: e,
      ...i ? { reason: i } : {}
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
    const i = this._reasonEdit?.trim();
    i !== void 0 && i !== (e ?? "") && !await this._call("adjust_temporary_disable", {
      user: t,
      privilege_slug: this.slug,
      adjustment: 0,
      reason: i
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
    const { privilege: e, status: i } = t, s = i.state === "Temporarily Disabled";
    return r`
      <div class="overlay" @click=${(o) => o.target === o.currentTarget && this._close()}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="header">
            <h2>${s ? `${e.name} is blocked` : `Block ${e.name}`}</h2>
            <button class="icon" title="Close" @click=${this._close}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="body">
            ${s ? this._renderEdit(i) : this._renderNew(i)}
            ${this._error ? r`<div class="error" role="alert">${this._error}</div>` : c}
          </div>
          <div class="footer">
            ${s ? r`
                  <button
                    class="unblock"
                    ?disabled=${this._busy}
                    @click=${() => this._unblock(i.assignee)}
                  >
                    <ha-icon icon="mdi:lock-open-variant-outline"></ha-icon>Unblock now
                  </button>
                  <span class="spacer"></span>
                  <button
                    class="primary"
                    ?disabled=${this._busy}
                    @click=${() => this._done(i.assignee, i.disableReason)}
                  >
                    Done
                  </button>
                ` : r`
                  <span class="spacer"></span>
                  <button @click=${this._close}>Cancel</button>
                  <button
                    class="danger"
                    ?disabled=${this._busy}
                    @click=${() => this._block(i.assignee)}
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
    return r`
      <p class="hint">
        ${this._names.name(t.assignee)} won't be able to use this until the block ends, even
        if they finish their chores. You can unblock at any time.
      </p>
      <div class="presets">
        ${ot.map(
      (e) => r`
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
      ${this._preset === "custom" ? r`<div class="custom">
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
    const e = (i, s) => r`
      <button
        class="preset"
        ?disabled=${this._busy}
        @click=${() => this._adjust(t.assignee, s)}
      >
        ${i}
      </button>
    `;
    return r`
      <div class="until">
        <ha-icon icon="mdi:cancel"></ha-icon>
        <span
          >Blocked${t.disableUntil ? ` ${Ae(t.disableUntil).replace(/^Until/, "until")}` : ""}</span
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
          @input=${(i) => this._reasonEdit = i.target.value}
        />
      </label>
    `;
  }
};
y.styles = ve`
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
_([
  M({ attribute: !1 })
], y.prototype, "hass", 2);
_([
  M()
], y.prototype, "assignee", 2);
_([
  M()
], y.prototype, "slug", 2);
_([
  p()
], y.prototype, "_preset", 2);
_([
  p()
], y.prototype, "_customAmount", 2);
_([
  p()
], y.prototype, "_customUnit", 2);
_([
  p()
], y.prototype, "_reason", 2);
_([
  p()
], y.prototype, "_reasonEdit", 2);
_([
  p()
], y.prototype, "_busy", 2);
_([
  p()
], y.prototype, "_error", 2);
y = _([
  Ce("simple-chores-privilege-block-dialog")
], y);
var Tt = Object.defineProperty, Nt = Object.getOwnPropertyDescriptor, u = (t, e, i, s) => {
  for (var o = s > 1 ? void 0 : s ? Nt(e, i) : e, a = t.length - 1, n; a >= 0; a--)
    (n = t[a]) && (o = (s ? n(e, i, o) : n(o)) || o);
  return s && o && Tt(e, i, o), o;
};
const m = "simple_chores", R = "__uncategorized__", Pt = {
  "Not Requested": "Not needed",
  Pending: "To do",
  Active: "In progress",
  Complete: "Done"
}, zt = {
  chores: "mdi:broom",
  privileges: "mdi:star-circle-outline",
  categories: "mdi:shape-outline",
  users: "mdi:account-multiple-outline",
  history: "mdi:history",
  settings: "mdi:cog-outline"
};
let h = class extends N {
  constructor() {
    super(...arguments), this.narrow = !1, this._tab = "chores", this._dialog = null, this._busy = !1, this._error = null, this._bulkUser = "", this._categoryFilter = "", this._choreSort = "name", this._userDisplayNames = {}, this._settingsDraft = null, this._resetPointsDialog = null, this._undoDialog = null, this._startDialog = null, this._goalDialog = null, this._adjustDialog = null, this._now = Date.now(), this._hasActiveChore = !1, this._untilFlash = {}, this._lastDisableUntil = {}, this._historyEntries = null, this._historyLoading = !1, this._historyUserFilter = "", this._historyCategoryFilter = "", this._historyChoreFilter = "", this._historyActionFilter = [], this._loadedUserDisplayNames = !1, this._openMenu = null, this._toast = null, this._showAdvanced = !1, this._linkedMode = "all", this._closeMenu = () => {
      this._openMenu = null;
    }, this._openResetPointsDialog = (t) => {
      this._error = null, this._resetPointsDialog = {
        user: t.length === 1 ? t[0] : "",
        resetTotal: !1
      };
    }, this._onResetPointsOverlayClick = (t) => {
      t.target === t.currentTarget && (this._resetPointsDialog = null);
    }, this._openHistoryTab = () => {
      this._tab = "history", this._historyEntries === null && this._loadHistory();
    }, this._openUndoDialog = (t) => {
      this._error = null, this._undoDialog = {
        entryId: t.id,
        choreName: t.choreName,
        assignee: t.assignee,
        awarded: t.pointsDelta,
        reason: "",
        penalty: 0
      };
    }, this._onUndoOverlayClick = (t) => {
      t.target === t.currentTarget && (this._undoDialog = null);
    }, this._onOverlayClick = (t) => {
      t.target === t.currentTarget && this._closeDialog();
    }, this._dismissError = () => {
      this._error = null;
    }, this._closeDialog = () => {
      this._dialog = null;
    }, this._openCreateChore = () => {
      this._error = null, this._dialog = { kind: "chore", draft: pt() };
    }, this._openCreatePrivilege = () => {
      this._error = null, this._linkedMode = "all", this._dialog = { kind: "privilege", draft: ft() };
    }, this._openCreateCategory = () => {
      this._error = null, this._dialog = { kind: "category", draft: gt() };
    };
  }
  updated(t) {
    this._blockModal && this.hass && (this._blockModal.hass = this.hass), t.has("hass") && !this.hass?.user?.is_admin && (this._error = "You must be an administrator to manage chores and privileges."), this.hass && !this._loadedUserDisplayNames && (this._loadedUserDisplayNames = !0, this._loadUserDisplayNames());
  }
  willUpdate(t) {
    t.has("_dialog") && !this._dialog && (this._showAdvanced = !1), t.has("hass") && this.hass && (this._detectUntilChanges(), this._hasActiveChore = Object.entries(this.hass.states).some(
      ([e, i]) => e.startsWith("sensor.simple_chore_") && i.state === "Active"
    ));
  }
  connectedCallback() {
    super.connectedCallback(), this._clockInterval = window.setInterval(() => {
      this._hasActiveChore && (this._now = Date.now());
    }, 1e3);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._closeBlockModal(), window.clearInterval(this._clockInterval), this._clockInterval = void 0;
  }
  /**
   * Compare each privilege assignee's `disableUntil` against what we last
   * saw, so a server-side change (extending/shortening a block, or a fresh
   * block appearing) can flash the "until" date instead of silently
   * updating - easy to miss otherwise since it's just text in a chip.
   */
  _detectUntilChanges() {
    const t = Z(this.hass.states);
    let e = null;
    for (const i of t)
      for (const s of i.assignees) {
        const o = this._disableReasonKey(i.slug, s.assignee), a = this._lastDisableUntil[o];
        a !== void 0 && a !== s.disableUntil && (e = e ?? {}, e[o] = !0, this._scheduleUntilFlashClear(o)), this._lastDisableUntil[o] = s.disableUntil;
      }
    e && (this._untilFlash = { ...this._untilFlash, ...e });
  }
  _scheduleUntilFlashClear(t) {
    setTimeout(() => {
      if (!this._untilFlash[t]) return;
      const { [t]: e, ...i } = this._untilFlash;
      this._untilFlash = i;
    }, 900);
  }
  /**
   * Fetch every HA user's display name, keyed by their lowercased login
   * username, so assignees (stored as usernames - see README) can be shown
   * as people's actual names. Best-effort: falls back to raw usernames
   * everywhere if this fails, rather than blocking the panel on it.
   */
  async _loadUserDisplayNames() {
    try {
      const t = await this.hass.callWS({
        type: "config/auth/list"
      });
      this._userDisplayNames = wt(t);
    } catch (t) {
      console.warn("simple-chores-panel: failed to load user display names", t);
    }
  }
  _displayName(t) {
    return Pe(t, this._userDisplayNames);
  }
  render() {
    if (!this.hass) return c;
    const t = yt(this.hass.states), e = Z(this.hass.states), i = _t(this.hass.states), s = vt(this.hass.states), o = $t(this.hass.states), a = xt(this.hass.states), n = kt(t, e);
    return r`
      <div class="toolbar">
        <ha-icon icon="mdi:clipboard-check-outline"></ha-icon>
        <span class="toolbar-title">Chores</span>
        ${this._busy ? r`<ha-icon class="spin" icon="mdi:loading"></ha-icon>` : c}
      </div>

      <div class="content">
        ${this._error ? r`
              <div class="banner error">
                <span>${this._error}</span>
                <button class="icon-button" @click=${this._dismissError}>
                  <ha-icon icon="mdi:close"></ha-icon>
                </button>
              </div>
            ` : c}

        <div class="tabs">
          ${[
      ["chores", "Chores"],
      ["privileges", "Privileges"],
      ["categories", "Categories"],
      ["users", "Users"],
      ["history", "History"],
      ["settings", "Settings"]
    ].map(
      ([l, d]) => r`
              <button
                class="tab ${this._tab === l ? "active" : ""}"
                @click=${() => l === "history" ? this._openHistoryTab() : this._selectTab(l)}
              >
                <ha-icon icon=${zt[l]}></ha-icon>
                ${d}
              </button>
            `
    )}
        </div>

        ${this._tab === "chores" ? this._renderChoresTab(t, i, n) : this._tab === "privileges" ? this._renderPrivilegesTab(e, t, n) : this._tab === "categories" ? this._renderCategoriesTab(i, n) : this._tab === "users" ? this._renderUsersTab(n, o, a) : this._tab === "history" ? this._renderHistoryTab(t, i, n) : this._renderSettingsTab(s, n)}
      </div>

      ${this._dialog ? this._renderDialog(t, i, n) : c}
      ${this._resetPointsDialog ? this._renderResetPointsDialog(n) : c}
      ${this._undoDialog ? this._renderUndoDialog() : c}
      ${this._startDialog ? this._renderStartDialog() : c}
      ${this._goalDialog ? this._renderGoalDialog() : c}
      ${this._adjustDialog ? this._renderAdjustDialog() : c}
      ${this._toast ? r`<div class="toast" role="status">${this._toast}</div>` : c}
      ${this._openMenu ? r`<div class="menu-backdrop" @click=${this._closeMenu}></div>` : c}
    `;
  }
  _selectTab(t) {
    this._tab = t, this._openMenu = null;
  }
  _toggleMenu(t) {
    this._openMenu = this._openMenu === t ? null : t;
  }
  /** Show a short confirmation at the bottom of the panel. */
  _notify(t) {
    this._toast = t, window.clearTimeout(this._toastTimer), this._toastTimer = window.setTimeout(() => {
      this._toast = null;
    }, 2500);
  }
  // --- Chores tab ----------------------------------------------------
  _renderChoresTab(t, e, i) {
    const s = t.filter((n) => {
      if (this._categoryFilter) {
        if (this._categoryFilter === R) {
          if (n.category) return !1;
        } else if (n.category !== this._categoryFilter)
          return !1;
      }
      return !(this._bulkUser && !n.assignees.some((l) => l.assignee === this._bulkUser));
    }), o = this._sortChores(s, e), a = this._categoryFilter && this._categoryFilter !== R;
    return r`
      <div class="actions-row">
        <button class="primary" @click=${this._openCreateChore}>
          <ha-icon icon="mdi:plus"></ha-icon> New chore
        </button>
        <div class="spacer"></div>
        <div class="menu-wrap">
          <button
            title="Reset or roll over chores for everyone (or just the person picked below)"
            @click=${() => this._toggleMenu("day")}
          >
            <ha-icon icon="mdi:calendar-refresh-outline"></ha-icon> Day actions
            <ha-icon icon="mdi:menu-down"></ha-icon>
          </button>
          ${this._openMenu === "day" ? r`
                <div class="menu menu-right" role="menu">
                  <button class="menu-item" @click=${() => this._resetCompleted(t)}>
                    <ha-icon icon="mdi:broom"></ha-icon>
                    <span>
                      Clear completed chores
                      <small>Put every done chore back to "not needed"</small>
                    </span>
                  </button>
                  <button class="menu-item" @click=${() => this._startNewDay()}>
                    <ha-icon icon="mdi:weather-sunset-up"></ha-icon>
                    <span>
                      Start a new day
                      <small>Score today's chores, then reset them</small>
                    </span>
                  </button>
                  ${a ? r`
                        <button
                          class="menu-item"
                          @click=${() => this._categoryAction(
      this._categoryFilter,
      "finalize_by_category"
    )}
                        >
                          <ha-icon icon="mdi:flag-checkered"></ha-icon>
                          <span>
                            Finish up this category
                            <small>
                              Clear done chores in the chosen category; chores
                              still to do count as missed
                            </small>
                          </span>
                        </button>
                      ` : c}
                </div>
              ` : c}
        </div>
      </div>

      <div class="filter-bar">
        <ha-icon icon="mdi:filter-variant"></ha-icon>
        ${this._renderBulkUserPicker(i)}
        ${this._renderCategoryFilterPicker(e)}
        ${this._renderChoreSortPicker()}
      </div>

      ${this._renderPointsSummary(s)}
      ${this._renderDurationSummary(s)}

      ${o.length === 0 ? r`<p class="empty">
            ${t.length === 0 ? "No chores yet. Create one to get started." : "No chores match the current filters."}
            ${t.length === 0 ? r`<br /><button class="primary" @click=${this._openCreateChore}>
                  <ha-icon icon="mdi:plus"></ha-icon> Add your first chore
                </button>` : c}
          </p>` : r`<div class="card-grid">
            ${o.map((n) => this._renderChoreCard(n, e))}
          </div>`}
    `;
  }
  _renderChoreSortPicker() {
    const t = [
      { value: "name", label: "Sort by name" },
      { value: "points", label: "Sort by points (most first)" },
      { value: "frequency", label: "Sort by how often" },
      { value: "category", label: "Sort by category" }
    ];
    return r`
      <select
        class="user-picker"
        title="Sort chores"
        .value=${this._choreSort}
        @change=${(e) => this._choreSort = e.target.value}
      >
        ${t.map((e) => r`<option value=${e.value}>${e.label}</option>`)}
      </select>
    `;
  }
  _sortChores(t, e) {
    const i = [...t], s = (o) => o ? e.find((a) => a.slug === o)?.name ?? o : "";
    switch (this._choreSort) {
      case "points":
        i.sort((o, a) => a.points - o.points || o.name.localeCompare(a.name));
        break;
      case "frequency":
        i.sort(
          (o, a) => o.frequency.localeCompare(a.frequency) || o.name.localeCompare(a.name)
        );
        break;
      case "category":
        i.sort(
          (o, a) => s(o.category).localeCompare(s(a.category)) || o.name.localeCompare(a.name)
        );
        break;
      case "name":
      default:
        i.sort((o, a) => o.name.localeCompare(a.name));
    }
    return i;
  }
  /**
   * A "points possible" line summing each displayed assignee's points
   * across the currently-filtered chores - "if you did everything shown
   * here, how many points could you earn". Respects the same per-assignee
   * filter the chore cards themselves apply (see _renderChoreCard).
   */
  _renderPointsSummary(t) {
    const e = /* @__PURE__ */ new Map();
    for (const s of t)
      for (const o of s.assignees)
        this._bulkUser && o.assignee !== this._bulkUser || e.set(o.assignee, (e.get(o.assignee) ?? 0) + o.points);
    if (e.size === 0) return c;
    const i = [...e.entries()].sort((s, o) => s[0].localeCompare(o[0]));
    return r`
      <div class="points-summary">
        <ha-icon icon="mdi:star-outline"></ha-icon>
        <span>Points possible:</span>
        ${i.map(
      ([s, o], a) => r`
            ${a > 0 ? r`<span class="points-summary-sep">·</span>` : c}
            <span
              ><strong>${this._displayName(s)}</strong> ${o}</span
            >
          `
    )}
      </div>
    `;
  }
  /**
   * A "time estimated" line, the duration counterpart to the points
   * summary: each displayed assignee's total suggested_duration across the
   * currently-filtered chores. Chores without a suggested duration count as
   * 0, and the line is hidden entirely when nothing shown has one.
   */
  _renderDurationSummary(t) {
    const e = /* @__PURE__ */ new Map();
    for (const s of t)
      if (s.suggestedDuration)
        for (const o of s.assignees)
          this._bulkUser && o.assignee !== this._bulkUser || e.set(
            o.assignee,
            (e.get(o.assignee) ?? 0) + s.suggestedDuration
          );
    if (e.size === 0) return c;
    const i = [...e.entries()].sort((s, o) => s[0].localeCompare(o[0]));
    return r`
      <div class="points-summary duration-summary">
        <ha-icon icon="mdi:timer-outline"></ha-icon>
        <span>Time estimated:</span>
        ${i.map(
      ([s, o], a) => r`
            ${a > 0 ? r`<span class="points-summary-sep">·</span>` : c}
            <span
              ><strong>${this._displayName(s)}</strong> ${fe(
        o
      )}</span
            >
          `
    )}
      </div>
    `;
  }
  _renderCategoryFilterPicker(t) {
    return r`
      <select
        class="user-picker"
        title="Filter chores by category"
        .value=${this._categoryFilter}
        @change=${(e) => this._categoryFilter = e.target.value}
      >
        <option value="">All categories</option>
        <option value=${R}>Uncategorized</option>
        ${t.map(
      (e) => r`<option value=${e.slug}>${e.name}</option>`
    )}
      </select>
    `;
  }
  _renderBulkUserPicker(t) {
    return r`
      <select
        class="user-picker"
        title="Filter the chores shown below, and limit Reset completed / Start new day, to one assignee"
        .value=${this._bulkUser}
        @change=${(e) => this._bulkUser = e.target.value}
      >
        <option value="">Everyone</option>
        ${t.map(
      (e) => r`<option value=${e}>${this._displayName(e)}</option>`
    )}
      </select>
    `;
  }
  _renderChoreCard(t, e) {
    const i = t.assignees.some((a) => a.points !== t.points), s = `${t.points} pt${t.points === 1 ? "" : "s"}${i ? " (default)" : ""}`, o = t.category ? e.find((a) => a.slug === t.category)?.name ?? t.category : null;
    return r`
      <div class="card">
        <div class="card-header">
          <ha-icon .icon=${t.icon || S}></ha-icon>
          <div class="card-title">
            <div class="name">${t.name}</div>
          </div>
          <div class="card-actions">
            <button
              class="icon-button"
              title="Edit"
              @click=${() => this._openEditChore(t)}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </button>
            <button
              class="icon-button danger"
              title="Delete"
              @click=${() => this._deleteChore(t)}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </button>
          </div>
        </div>
        <div class="card-details">
            <div class="meta-chips">
              <span class="meta-chip" title="How often">
                <ha-icon icon="mdi:repeat"></ha-icon>${t.frequency}
              </span>
              <span class="meta-chip" title="Points">
                <ha-icon icon="mdi:star-outline"></ha-icon>${s}
              </span>
              ${o ? r`<span class="meta-chip" title="Category">
                    <ha-icon icon="mdi:shape-outline"></ha-icon>${o}
                  </span>` : c}
              ${t.suggestedDuration ? r`<span class="meta-chip" title="Typical time">
                    <ha-icon icon="mdi:clock-outline"></ha-icon>~${fe(
      t.suggestedDuration
    )}
                  </span>` : c}
            </div>
            ${t.description ? r`<div class="description">${t.description}</div>` : c}
        </div>
        <div class="assignee-list">
          ${t.assignees.filter((a) => !this._bulkUser || a.assignee === this._bulkUser).map((a) => this._renderChoreAssigneeRow(t, a))}
        </div>
      </div>
    `;
  }
  /**
   * One person's row on a chore card: their status, one obvious next-step
   * button for the current state, and a "more" menu for everything else.
   */
  _renderChoreAssigneeRow(t, e) {
    const i = `${t.slug}:${e.assignee}`, s = e.assignee, o = () => this._markChore(t.slug, s, "mark_pending"), a = () => this._markChore(t.slug, s, "mark_complete"), n = () => this._markChore(t.slug, s, "mark_not_requested"), l = e.state === "Not Requested" ? { label: "Request", icon: "mdi:plus-circle-outline", run: o } : e.state === "Complete" ? {
      label: "Clear now",
      icon: "mdi:flag-checkered",
      run: () => this._finalizeOne(t.slug, s),
      title: "Finish up and reset it now, instead of waiting for auto-clear"
    } : { label: "Mark done", icon: "mdi:check-circle-outline", run: a };
    return r`
      <div class="assignee-row ${e.state === "Active" ? "active-row" : ""}">
        <span class="assignee-name">${this._displayName(e.assignee)}</span>
        ${e.points !== t.points ? r`<span class="points-override-badge" title="Custom points for this person"
              >${e.points}pt</span
            >` : c}
        <span class="state-chip ${this._choreStateClass(e.state)}"
          >${Pt[e.state] ?? e.state}</span
        >
        ${e.state === "Active" ? this._renderActivityClock(e) : c}
        <div class="row-actions">
          <button
            class="action-chip primary-action"
            title=${l.title ?? l.label}
            @click=${l.run}
          >
            <ha-icon icon=${l.icon}></ha-icon>
            <span>${l.label}</span>
          </button>
          <div class="menu-wrap">
            <button
              class="icon-button"
              title="More actions"
              aria-haspopup="menu"
              @click=${() => this._toggleMenu(i)}
            >
              <ha-icon icon="mdi:dots-vertical"></ha-icon>
            </button>
            ${this._openMenu === i ? r`
                  <div class="menu menu-right" role="menu">
                    <button
                      class="menu-item"
                      @click=${() => {
      this._closeMenu(), this._openStartDialog(t, e.assignee);
    }}
                    >
                      <ha-icon icon="mdi:timer-play-outline"></ha-icon>
                      <span>${e.state === "Active" ? "Restart timer" : "Start with a timer"}</span>
                    </button>
                    ${e.state !== "Pending" && l.label !== "Request" ? r`<button class="menu-item" @click=${() => (this._closeMenu(), o())}>
                          <ha-icon icon="mdi:plus-circle-outline"></ha-icon>
                          <span>Request it</span>
                        </button>` : c}
                    ${e.state !== "Complete" && l.label !== "Mark done" ? r`<button class="menu-item" @click=${() => (this._closeMenu(), a())}>
                          <ha-icon icon="mdi:check-circle-outline"></ha-icon>
                          <span>Mark done</span>
                        </button>` : c}
                    ${e.state !== "Not Requested" ? r`<button class="menu-item" @click=${() => (this._closeMenu(), n())}>
                          <ha-icon icon="mdi:close-circle-outline"></ha-icon>
                          <span>
                            Not needed today
                            <small>Take it off their list</small>
                          </span>
                        </button>` : c}
                  </div>
                ` : c}
          </div>
        </div>
      </div>
    `;
  }
  _renderActivityClock(t) {
    const e = Dt(t.activeSince, t.timerEndsAt, this._now);
    return e ? r`<span
      class="activity-clock ${e.overdue ? "overdue" : ""}"
      title=${t.activeSince ? `Started ${new Date(t.activeSince).toLocaleTimeString()}` : ""}
      ><ha-icon icon=${e.overdue ? "mdi:timer-alert-outline" : "mdi:timer-outline"}></ha-icon
      >${e.label}</span
    >` : c;
  }
  _choreStateClass(t) {
    return t === "Active" ? "state-active" : t === "Complete" ? "state-good" : t === "Pending" ? "state-warn" : "state-neutral";
  }
  // --- Privileges tab --------------------------------------------------
  _renderPrivilegesTab(t, e, i) {
    return r`
      <div class="actions-row">
        <button class="primary" @click=${this._openCreatePrivilege}>
          <ha-icon icon="mdi:plus"></ha-icon> New privilege
        </button>
        <span class="hint">
          Privileges are rewards, like screen time, that people earn by doing
          their chores.
        </span>
      </div>

      ${t.length === 0 ? r`<p class="empty">
            No privileges yet. Create one to get started.<br />
            <button class="primary" @click=${this._openCreatePrivilege}>
              <ha-icon icon="mdi:plus"></ha-icon> Add your first privilege
            </button>
          </p>` : r`<div class="card-grid">
            ${t.map((s) => this._renderPrivilegeCard(s, e, i))}
          </div>`}
    `;
  }
  _renderPrivilegeCard(t, e, i) {
    const s = t.linkedChores.map((o) => ({
      slug: o,
      name: e.find((a) => a.slug === o)?.name ?? o
    }));
    return r`
      <div class="card">
        <div class="card-header">
          <ha-icon .icon=${t.icon || U}></ha-icon>
          <div class="card-title">
            <div class="name">${t.name}</div>
          </div>
          <div class="card-actions">
            <button
              class="icon-button"
              title="Edit"
              @click=${() => this._openEditPrivilege(t)}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </button>
            <button
              class="icon-button danger"
              title="Delete"
              @click=${() => this._deletePrivilege(t)}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </button>
          </div>
        </div>
        <div class="card-details">
            <div class="description">
              ${t.behavior === "manual" ? "You turn this on and off yourself." : s.length ? "Earned by finishing:" : "Earned by finishing every chore that's been requested."}
            </div>
            ${t.behavior === "automatic" && s.length ? r`<div class="meta-chips">
                  ${s.map(
      (o) => r`<span class="meta-chip">${o.name}</span>`
    )}
                </div>` : c}
        </div>
        <div class="assignee-list">
          ${t.assignees.map(
      (o) => this._renderPrivilegeRow(t, o, e)
    )}
        </div>
      </div>
    `;
  }
  _renderPrivilegeRow(t, e, i) {
    const s = e.state === "Temporarily Disabled", o = this._disableReasonKey(t.slug, e.assignee), a = t.behavior === "manual", n = e.state === "Disabled" && !a ? nt(t, e.assignee, i) : null, l = s ? [e.disableUntil ? Ae(e.disableUntil) : "", e.disableReason].filter(Boolean).join(": ") : "", d = s ? r`<ha-icon icon="mdi:cancel"></ha-icon>Blocked` : e.state === "Enabled" ? r`<ha-icon icon="mdi:check-circle-outline"></ha-icon>Allowed` : a ? r`<ha-icon icon="mdi:toggle-switch-off-outline"></ha-icon>Turned off` : r`<ha-icon icon="mdi:progress-clock"></ha-icon>Not earned yet`;
    return r`
      <div class="assignee-row privilege-row">
        <div class="assignee-main">
          <span class="assignee-name">${this._displayName(e.assignee)}</span>
          <span class="state-chip with-icon ${this._privilegeStateClass(e.state)}"
            >${d}</span
          >
          ${l ? r`<span
                class="progress-text until-date ${this._untilFlash[o] ? "until-flash" : ""}"
                >${l}</span
              >` : c}
          ${n ? r`<span class="progress-text"
                >${n.done} of ${n.total} chore${n.total === 1 ? "" : "s"} done</span
              >` : c}
          <div class="row-actions">
            ${a && !s ? r`<button
                  class="action-chip"
                  @click=${() => this._setManualPrivilege(t, e.assignee, e.state !== "Enabled")}
                >
                  <ha-icon
                    icon=${e.state === "Enabled" ? "mdi:toggle-switch-off-outline" : "mdi:toggle-switch"}
                  ></ha-icon>
                  <span>${e.state === "Enabled" ? "Turn off" : "Turn on"}</span>
                </button>` : c}
            ${s ? r`<button
                  class="action-chip primary-action"
                  title="Change the end time or reason, or unblock"
                  @click=${() => this._openBlockModal(t, e.assignee)}
                >
                  <ha-icon icon="mdi:pencil-outline"></ha-icon>
                  <span>Edit block</span>
                </button>` : r`<button
                  class="action-chip"
                  title="Block this privilege for a while"
                  @click=${() => this._openBlockModal(t, e.assignee)}
                >
                  <ha-icon icon="mdi:cancel"></ha-icon>
                  <span>Block…</span>
                </button>`}
          </div>
        </div>
      </div>
    `;
  }
  async _setManualPrivilege(t, e, i) {
    await this._call(
      m,
      i ? "enable_privilege" : "disable_privilege",
      { user: e, privilege_slug: t.slug }
    ) && this._notify(i ? "Turned on ✓" : "Turned off ✓");
  }
  _openBlockModal(t, e) {
    this._error = null, this._closeBlockModal();
    const i = document.createElement(
      "simple-chores-privilege-block-dialog"
    );
    i.assignee = e, i.slug = t.slug, i.hass = this.hass, i.addEventListener("closed", () => this._closeBlockModal()), document.body.appendChild(i), this._blockModal = i;
  }
  _closeBlockModal() {
    this._blockModal?.remove(), this._blockModal = void 0;
  }
  _privilegeStateClass(t) {
    return t === "Enabled" ? "state-good" : t === "Temporarily Disabled" ? "state-bad" : "state-warn";
  }
  // --- Categories tab --------------------------------------------------
  _renderCategoriesTab(t, e) {
    return r`
      <div class="actions-row">
        <button class="primary" @click=${this._openCreateCategory}>
          <ha-icon icon="mdi:plus"></ha-icon> New category
        </button>
        <div class="spacer"></div>
        ${this._renderBulkUserPicker(e)}
      </div>

      ${t.length === 0 ? r`<p class="empty">
            No categories yet. Categories group chores (like Kitchen or
            Bedroom) so you can filter and manage them together.<br />
            <button class="primary" @click=${this._openCreateCategory}>
              <ha-icon icon="mdi:plus"></ha-icon> Add your first category
            </button>
          </p>` : r`<div class="card-grid">
            ${t.map((i) => this._renderCategoryCard(i))}
          </div>`}
    `;
  }
  _renderCategoryCard(t) {
    const e = `${t.choreCount} chore${t.choreCount === 1 ? "" : "s"}`;
    return r`
      <div class="card">
        <div class="card-header">
          <ha-icon .icon=${t.icon || T}></ha-icon>
          <div class="card-title">
            <div class="name">${t.name}</div>
            <div class="meta">${e}</div>
          </div>
          <div class="card-actions">
            <button
              class="icon-button"
              title="Edit"
              @click=${() => this._openEditCategory(t)}
            >
              <ha-icon icon="mdi:pencil"></ha-icon>
            </button>
            <button
              class="icon-button danger"
              title="Delete"
              @click=${() => this._deleteCategory(t)}
            >
              <ha-icon icon="mdi:delete"></ha-icon>
            </button>
          </div>
        </div>
        <div class="row-actions category-actions">
          <button
            class="action-chip"
            title="Request every chore in this category"
            @click=${() => this._categoryAction(t.slug, "mark_pending_by_category")}
          >
            <ha-icon icon="mdi:plus-circle-outline"></ha-icon>
            <span>Request</span>
          </button>
          <button
            class="action-chip"
            title="Mark every chore in this category as done"
            @click=${() => this._categoryAction(t.slug, "mark_complete_by_category")}
          >
            <ha-icon icon="mdi:check-circle-outline"></ha-icon>
            <span>Mark done</span>
          </button>
          <button
            class="action-chip"
            title="Take every chore in this category off the list"
            @click=${() => this._categoryAction(t.slug, "mark_not_requested_by_category")}
          >
            <ha-icon icon="mdi:close-circle-outline"></ha-icon>
            <span>Not needed</span>
          </button>
          <button
            class="action-chip"
            title="Clear done chores in this category; chores still to do count as missed"
            @click=${() => this._categoryAction(t.slug, "finalize_by_category")}
          >
            <ha-icon icon="mdi:flag-checkered"></ha-icon>
            <span>Finalize</span>
          </button>
        </div>
      </div>
    `;
  }
  // --- Settings tab ------------------------------------------------------
  _renderSettingsTab(t, e) {
    this._settingsDraft || (this._settingsDraft = {
      autoFinalizeEnabled: t.autoFinalizeEnabled,
      autoFinalizeDelayMinutes: t.autoFinalizeDelayMinutes,
      newDayTime: t.newDayTime,
      newWeekDay: t.newWeekDay,
      newWeekTime: t.newWeekTime
    });
    const i = this._settingsDraft, s = i.autoFinalizeEnabled !== t.autoFinalizeEnabled || i.autoFinalizeDelayMinutes !== t.autoFinalizeDelayMinutes || i.newDayTime !== t.newDayTime || i.newWeekDay !== t.newWeekDay || i.newWeekTime !== t.newWeekTime;
    return r`
      <div class="settings-section">
        <h3>Tidy up finished chores</h3>
        <p class="hint">
          Once a chore is marked done, clear it from the list after a short
          wait. Points are already awarded, so this never changes them.
        </p>

        <label class="checkbox-item settings-toggle">
          <input
            type="checkbox"
            .checked=${i.autoFinalizeEnabled}
            @change=${(o) => {
      i.autoFinalizeEnabled = o.target.checked, this.requestUpdate();
    }}
          />
          Clear finished chores automatically
        </label>

        <label>
          Wait this many minutes first
          <input
            type="number"
            min="1"
            ?disabled=${!i.autoFinalizeEnabled}
            .value=${String(i.autoFinalizeDelayMinutes)}
            @input=${(o) => {
      i.autoFinalizeDelayMinutes = Number(o.target.value) || 1, this.requestUpdate();
    }}
          />
        </label>
      </div>

      <div class="settings-section">
        <h3>When does a new day start?</h3>
        <p class="hint">
          Daily chores come back at this time. Weekly chores come back at
          the start of the chosen day.
        </p>

        <label>
          New day starts at
          <input
            type="time"
            step="1"
            .value=${i.newDayTime}
            @input=${(o) => {
      i.newDayTime = o.target.value, this.requestUpdate();
    }}
          />
        </label>

        <label>
          Week starts on
          <select
            .value=${i.newWeekDay}
            @change=${(o) => {
      i.newWeekDay = o.target.value, this.requestUpdate();
    }}
          >
            ${dt.map(
      (o) => r`<option value=${o} ?selected=${o === i.newWeekDay}>
                ${o[0].toUpperCase()}${o.slice(1)}
              </option>`
    )}
          </select>
        </label>

        <label>
          Week starts at
          <input
            type="time"
            step="1"
            .value=${i.newWeekTime}
            @input=${(o) => {
      i.newWeekTime = o.target.value, this.requestUpdate();
    }}
          />
        </label>

      </div>

      ${s ? r`<div class="save-bar" role="status">
            <span>You have unsaved changes</span>
            <button @click=${() => this._settingsDraft = null}>Discard</button>
            <button
              class="primary"
              ?disabled=${this._busy}
              @click=${() => this._saveSettings()}
            >
              Save changes
            </button>
          </div>` : c}

      <div class="danger-zone">
        <h3>Danger zone: these can't be undone</h3>
        <div class="danger-zone-row">
          <div class="danger-zone-text">
            <div class="danger-zone-title">Reset points</div>
            <p class="hint">
              Clears daily point stats (earned/missed) for one or every
              assignee. Optionally wipes their lifetime point total too.
              This cannot be undone.
            </p>
          </div>
          <button class="danger" @click=${() => this._openResetPointsDialog(e)}>
            Reset points&hellip;
          </button>
        </div>
        <div class="danger-zone-row">
          <div class="danger-zone-text">
            <div class="danger-zone-title">Clear chore history</div>
            <p class="hint">
              Permanently deletes every entry in the History tab's chore
              audit log. Point totals are not affected. This cannot be
              undone.
            </p>
          </div>
          <button class="danger" @click=${() => this._clearHistory()}>
            Clear history&hellip;
          </button>
        </div>
      </div>
    `;
  }
  async _saveSettings() {
    const t = this._settingsDraft;
    if (!t) return;
    await this._call(m, "update_settings", {
      auto_finalize_enabled: t.autoFinalizeEnabled,
      auto_finalize_delay_minutes: t.autoFinalizeDelayMinutes,
      new_day_time: t.newDayTime,
      new_week_day: t.newWeekDay,
      new_week_time: t.newWeekTime
    }) && (this._settingsDraft = null, this._notify("Settings saved ✓"));
  }
  _renderResetPointsDialog(t) {
    const e = this._resetPointsDialog;
    return e ? r`
      <div class="overlay" @click=${this._onResetPointsOverlayClick}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Reset points</h2>
            <button
              class="icon-button"
              @click=${() => this._resetPointsDialog = null}
            >
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <p class="hint danger-text">
              This clears daily point stats and cannot be undone.
            </p>
            <label>
              Assignee
              <select
                .value=${e.user}
                @change=${(i) => {
      e.user = i.target.value, this.requestUpdate();
    }}
              >
                <option value="">All users</option>
                ${t.map(
      (i) => r`<option value=${i}>${this._displayName(i)}</option>`
    )}
              </select>
            </label>
            <label class="checkbox-item">
              <input
                type="checkbox"
                .checked=${e.resetTotal}
                @change=${(i) => {
      e.resetTotal = i.target.checked, this.requestUpdate();
    }}
              />
              Also reset lifetime total points
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${() => this._resetPointsDialog = null}>Cancel</button>
            <button
              class="danger"
              ?disabled=${this._busy}
              @click=${() => this._confirmResetPoints()}
            >
              Reset points
            </button>
          </div>
        </div>
      </div>
    ` : c;
  }
  async _confirmResetPoints() {
    const t = this._resetPointsDialog;
    if (!t) return;
    await this._call(m, "reset_points", {
      ...t.user ? { user: t.user } : {},
      reset_total: t.resetTotal
    }) && (this._resetPointsDialog = null);
  }
  // --- Users tab -----------------------------------------------------
  _renderUsersTab(t, e, i) {
    const s = new Map(e.map((a) => [a.assignee, a])), o = new Map(i.map((a) => [a.assignee, a]));
    return r`
      ${t.length === 0 ? r`<p class="empty">
            No assignees yet. Add one to a chore or privilege to get started.
          </p>` : r`<div class="card-grid">
            ${t.map(
      (a) => this._renderUserCard(a, s.get(a), o.get(a))
    )}
          </div>`}
    `;
  }
  _renderUserCard(t, e, i) {
    const s = e?.totalPoints ?? 0, o = e?.pointsEarned ?? 0, a = e?.pointsMissed ?? 0, n = e?.pointsPossible ?? 0;
    return r`
      <div class="card">
        <div class="user-card-header">
          <div class="user-identity">
            <ha-icon icon="mdi:account-outline"></ha-icon>
            <span class="name">${this._displayName(t)}</span>
          </div>
          <div class="user-totals">
            <button
              class="user-points-total"
              title="Lifetime total points - click to adjust"
              @click=${() => this._openAdjustDialog(t)}
            >
              <span class="user-points-label">points</span>
              <span class="user-points-value">${s}</span>
            </button>
            ${i ? r`<button
                  class="user-goal"
                  title="Edit point goal"
                  @click=${() => this._openGoalDialog(t, i)}
                >
                  <span class="user-points-label">goal</span>
                  <span class="user-goal-value">${i.value}</span>
                </button>` : c}
          </div>
        </div>
        <div class="points-stats">
          <div class="points-stat">
            <span class="points-stat-value">${o}</span>
            <span class="points-stat-label">earned today</span>
          </div>
          <div class="points-stat">
            <span class="points-stat-value">${a}</span>
            <span class="points-stat-label">missed</span>
          </div>
          <div class="points-stat">
            <span class="points-stat-value">${n}</span>
            <span class="points-stat-label">possible today</span>
          </div>
        </div>
      </div>
    `;
  }
  _openGoalDialog(t, e) {
    this._error = null, this._goalDialog = {
      entityId: e.entityId,
      assignee: t,
      value: String(e.value)
    };
  }
  _renderGoalDialog() {
    const t = this._goalDialog;
    if (!t) return c;
    const e = () => this._goalDialog = null;
    return r`
      <div
        class="overlay"
        @click=${(i) => {
      i.target === i.currentTarget && e();
    }}
      >
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Point goal for ${this._displayName(t.assignee)}</h2>
            <button class="icon-button" @click=${e}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <label>
              Point goal
              <input
                type="number"
                min="0"
                class="goal-input"
                .value=${t.value}
                @input=${(i) => {
      t.value = i.target.value, this.requestUpdate();
    }}
                @keydown=${(i) => {
      i.key === "Enter" && this._saveGoal();
    }}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${e}>Cancel</button>
            <button
              class="primary"
              ?disabled=${this._busy || !t.value.trim()}
              @click=${() => this._saveGoal()}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    `;
  }
  /** Save the edited point goal via the standard `number.set_value` service. */
  async _saveGoal() {
    const t = this._goalDialog;
    if (!t || !t.value.trim()) return;
    const e = Math.max(0, Math.round(Number(t.value) || 0));
    await this._call("number", "set_value", {
      entity_id: t.entityId,
      value: e
    }) && (this._goalDialog = null);
  }
  _openAdjustDialog(t) {
    this._error = null, this._adjustDialog = { assignee: t, adjustment: "", reason: "" };
  }
  _renderAdjustDialog() {
    const t = this._adjustDialog;
    if (!t) return c;
    const e = () => this._adjustDialog = null, i = (s) => {
      s.key === "Enter" && this._applyPointsAdjustment();
    };
    return r`
      <div
        class="overlay"
        @click=${(s) => {
      s.target === s.currentTarget && e();
    }}
      >
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Adjust points for ${this._displayName(t.assignee)}</h2>
            <button class="icon-button" @click=${e}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <label>
              Points to add (negative to subtract)
              <input
                type="number"
                class="adjust-input"
                placeholder="±points"
                .value=${t.adjustment}
                @input=${(s) => {
      t.adjustment = s.target.value, this.requestUpdate();
    }}
                @keydown=${i}
              />
            </label>
            <label>
              Reason (optional)
              <input
                type="text"
                class="adjust-reason-input"
                .value=${t.reason}
                @input=${(s) => {
      t.reason = s.target.value;
    }}
                @keydown=${i}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${e}>Cancel</button>
            <button
              class="primary"
              ?disabled=${this._busy || !Number(t.adjustment)}
              @click=${() => this._applyPointsAdjustment()}
            >
              Apply adjustment
            </button>
          </div>
        </div>
      </div>
    `;
  }
  async _applyPointsAdjustment() {
    const t = this._adjustDialog, e = Number(t?.adjustment);
    if (!t || !e) return;
    const i = t.reason.trim();
    await this._call(m, "adjust_points", {
      user: t.assignee,
      adjustment: e,
      ...i ? { reason: i } : {}
    }) && (this._adjustDialog = null);
  }
  /**
   * Fetch the chore audit log via the get_history service's response data.
   * There's no entity backing this (unlike chores/privileges/categories) -
   * a growing list of history entries doesn't fit in entity attributes - so
   * this calls the service directly over the websocket connection and asks
   * for its response, the same way `_loadUserDisplayNames` uses `callWS`
   * for a websocket command with no `hass.callService` equivalent.
   */
  async _loadHistory() {
    this._historyLoading = !0;
    try {
      const t = await this.hass.callWS({
        type: "call_service",
        domain: m,
        service: "get_history",
        service_data: {},
        return_response: !0
      });
      this._historyEntries = At(t?.response?.entries);
    } catch (t) {
      this._error = t instanceof Error ? t.message : String(t);
    } finally {
      this._historyLoading = !1;
    }
  }
  async _clearHistory() {
    if (!confirm("Permanently delete every chore history entry? This cannot be undone."))
      return;
    await this._call(m, "reset_history", {}) && (this._historyEntries = []);
  }
  _renderHistoryTab(t, e, i) {
    const s = this._historyEntries ?? [], a = [...s.filter((l) => {
      if (this._historyUserFilter && l.assignee !== this._historyUserFilter)
        return !1;
      if (this._historyCategoryFilter) {
        if (this._historyCategoryFilter === R) {
          if (l.category) return !1;
        } else if (l.category !== this._historyCategoryFilter)
          return !1;
      }
      return !(this._historyChoreFilter && l.choreSlug !== this._historyChoreFilter || this._historyActionFilter.length > 0 && !this._historyActionFilter.includes(l.action));
    })].sort((l, d) => d.timestamp.localeCompare(l.timestamp)), n = [...t].sort((l, d) => l.name.localeCompare(d.name));
    return r`
      <div class="actions-row">
        <select
          class="user-picker"
          title="Filter history by assignee"
          .value=${this._historyUserFilter}
          @change=${(l) => this._historyUserFilter = l.target.value}
        >
          <option value="">All assignees</option>
          ${i.map(
      (l) => r`<option value=${l}>${this._displayName(l)}</option>`
    )}
        </select>
        <select
          class="user-picker"
          title="Filter history by category"
          .value=${this._historyCategoryFilter}
          @change=${(l) => this._historyCategoryFilter = l.target.value}
        >
          <option value="">All categories</option>
          <option value=${R}>Uncategorized</option>
          ${e.map((l) => r`<option value=${l.slug}>${l.name}</option>`)}
        </select>
        <select
          class="user-picker"
          title="Filter history by chore"
          .value=${this._historyChoreFilter}
          @change=${(l) => this._historyChoreFilter = l.target.value}
        >
          <option value="">All chores</option>
          ${n.map((l) => r`<option value=${l.slug}>${l.name}</option>`)}
        </select>
        <div
          class="chip-toggle-group"
          role="group"
          aria-label="Filter history by event type"
        >
          ${Ct.map((l) => {
      const d = this._historyActionFilter.includes(l);
      return r`
              <button
                type="button"
                class="chip-toggle ${ye(l)} ${d ? "selected" : ""}"
                aria-pressed=${d}
                @click=${() => this._toggleHistoryActionFilter(l)}
              >
                ${be(l)}
              </button>
            `;
    })}
        </div>
        <div class="spacer"></div>
        <button ?disabled=${this._historyLoading} @click=${() => this._loadHistory()}>
          ${this._historyLoading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      ${this._historyEntries === null ? r`<p class="empty">Loading history&hellip;</p>` : a.length === 0 ? r`<p class="empty">
              ${s.length === 0 ? "No chore history yet. Complete a chore to get started." : "No history entries match the current filters."}
            </p>` : r`
              <div class="history-list">
                <div class="history-row history-header">
                  <div class="history-cell history-time">Time</div>
                  <div class="history-cell history-chore">Chore</div>
                  <div class="history-cell history-assignee">Assignee</div>
                  <div class="history-cell history-action">Action</div>
                  <div class="history-cell history-earned">Earned</div>
                  <div class="history-cell history-missed">Missed</div>
                  <div class="history-cell history-undo">Undo</div>
                </div>
                ${a.map((l) => this._renderHistoryRow(l, e))}
              </div>
            `}
    `;
  }
  _renderHistoryRow(t, e) {
    const i = t.category ? e.find((n) => n.slug === t.category)?.name ?? t.category : null, s = t.pointsDelta > 0 ? "points-positive" : t.pointsDelta < 0 ? "points-negative" : "", o = t.pointsDelta > 0 ? `+${t.pointsDelta}` : t.pointsDelta, a = t.action === "completed" && !t.undone && !!this.hass.user?.is_admin;
    return r`
      <div class="history-row ${t.undone ? "history-row-undone" : ""}">
        <div class="history-cell history-time">
          ${this._formatHistoryTimestamp(t.timestamp)}
        </div>
        <div class="history-cell history-chore">
          <div class="name">${t.choreName}</div>
          ${i ? r`<div class="meta">${i}</div>` : c}
          ${t.reason ? r`<div class="meta">"${t.reason}"</div>` : c}
          ${t.penalty ? r`<div class="meta points-negative">Penalty: -${t.penalty}</div>` : c}
        </div>
        <div class="history-cell history-assignee">
          ${this._displayName(t.assignee)}
        </div>
        <div class="history-cell history-action">
          <span class="state-chip ${ye(t.action)}">
            ${be(t.action)}
          </span>
        </div>
        <div class="history-cell history-earned" title="Points balance after this entry">
          ${t.pointsTotal}
          ${t.pointsDelta !== 0 ? r`<div class="meta ${s}">${o}</div>` : c}
        </div>
        <div
          class="history-cell history-missed"
          title="Cumulative missed points after this entry"
        >
          ${t.missedTotal ?? "—"}
          ${t.pointsMissed > 0 ? r`<div class="meta points-negative">+${t.pointsMissed}</div>` : c}
        </div>
        <div class="history-cell history-undo">
          ${a ? r`
                <button
                  type="button"
                  class="action-chip history-undo-button"
                  title="Reverse this completion's points"
                  @click=${() => this._openUndoDialog(t)}
                >
                  <ha-icon icon="mdi:undo"></ha-icon>
                  <span>Undo</span>
                </button>
              ` : t.undone ? r`<span class="meta">Undone</span>` : r`<span class="meta">—</span>`}
        </div>
      </div>
    `;
  }
  _openStartDialog(t, e) {
    this._error = null, this._startDialog = {
      slug: t.slug,
      choreName: t.name,
      assignee: e,
      // Pre-fill the timer with the chore's suggested duration, if any.
      timerMinutes: t.suggestedDuration ? String(t.suggestedDuration) : ""
    };
  }
  _renderStartDialog() {
    const t = this._startDialog;
    if (!t) return c;
    const e = () => this._startDialog = null;
    return r`
      <div
        class="overlay"
        @click=${(i) => {
      i.target === i.currentTarget && e();
    }}
      >
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Start chore</h2>
            <button class="icon-button" @click=${e}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <p class="hint">
              Marks "${t.choreName}" active for ${this._displayName(t.assignee)}.
              It stays outstanding until marked complete.
            </p>
            <label>
              Timer (minutes, optional)
              <input
                type="number"
                min="1"
                max="1440"
                placeholder="No timer"
                .value=${t.timerMinutes}
                @input=${(i) => {
      t.timerMinutes = i.target.value, this.requestUpdate();
    }}
                @keydown=${(i) => {
      i.key === "Enter" && this._confirmStart();
    }}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${e}>Cancel</button>
            <button class="primary" ?disabled=${this._busy} @click=${() => this._confirmStart()}>
              Start
            </button>
          </div>
        </div>
      </div>
    `;
  }
  async _confirmStart() {
    const t = this._startDialog;
    if (!t) return;
    const e = Math.floor(Number(t.timerMinutes)), i = {
      chore_slug: t.slug,
      user: t.assignee
    };
    t.timerMinutes.trim() && e > 0 && (i.timer_minutes = Math.min(e, 1440)), await this._call(m, "mark_active", i) && (this._startDialog = null);
  }
  _renderUndoDialog() {
    const t = this._undoDialog;
    if (!t) return c;
    const e = t.awarded + t.penalty;
    return r`
      <div class="overlay" @click=${this._onUndoOverlayClick}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>Undo completion</h2>
            <button class="icon-button" @click=${() => this._undoDialog = null}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            <p class="hint danger-text">
              Reverses "${t.choreName}" for ${this._displayName(t.assignee)},
              clawing back the ${t.awarded} point(s) it awarded${t.penalty ? r` plus a ${t.penalty}-point penalty (${e} total)` : c}. This cannot be undone.
            </p>
            <label>
              Reason
              <input
                type="text"
                placeholder="Why is this being undone?"
                .value=${t.reason}
                @input=${(i) => {
      t.reason = i.target.value, this.requestUpdate();
    }}
              />
            </label>
            <label>
              Penalty (extra points to withhold)
              <input
                type="number"
                min="0"
                .value=${String(t.penalty)}
                @input=${(i) => {
      t.penalty = Math.max(
        0,
        Number(i.target.value) || 0
      ), this.requestUpdate();
    }}
              />
            </label>
          </div>
          <div class="dialog-footer">
            <button @click=${() => this._undoDialog = null}>Cancel</button>
            <button class="danger" ?disabled=${this._busy} @click=${() => this._confirmUndo()}>
              Undo completion
            </button>
          </div>
        </div>
      </div>
    `;
  }
  async _confirmUndo() {
    const t = this._undoDialog;
    if (!t) return;
    await this._call(m, "undo_completion", {
      entry_id: t.entryId,
      penalty: t.penalty,
      ...t.reason.trim() ? { reason: t.reason.trim() } : {}
    }) && (this._undoDialog = null, await this._loadHistory());
  }
  _toggleHistoryActionFilter(t) {
    this._historyActionFilter = this._historyActionFilter.includes(t) ? this._historyActionFilter.filter((e) => e !== t) : [...this._historyActionFilter, t];
  }
  _formatHistoryTimestamp(t) {
    const e = new Date(t);
    return Number.isNaN(e.getTime()) ? t : e.toLocaleString();
  }
  // --- Dialog ------------------------------------------------------------
  _renderDialog(t, e, i) {
    if (!this._dialog) return c;
    const s = this._dialog.kind, o = this._dialog.original ? "Edit" : "New", a = s === "chore" ? "chore" : s === "privilege" ? "privilege" : "category";
    return r`
      <div class="overlay" @click=${this._onOverlayClick}>
        <div class="dialog" role="dialog" aria-modal="true">
          <div class="dialog-header">
            <h2>${o} ${a}</h2>
            <button class="icon-button" @click=${this._closeDialog}>
              <ha-icon icon="mdi:close"></ha-icon>
            </button>
          </div>
          <div class="dialog-body">
            ${s === "chore" ? this._renderChoreForm(e, i) : s === "privilege" ? this._renderPrivilegeForm(t, i) : this._renderCategoryForm()}
          </div>
          <div class="dialog-footer">
            <button @click=${this._closeDialog}>Cancel</button>
            <button
              class="primary"
              ?disabled=${this._busy}
              @click=${() => s === "chore" ? this._saveChoreDialog() : s === "privilege" ? this._savePrivilegeDialog() : this._saveCategoryDialog()}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    `;
  }
  _renderChoreForm(t, e) {
    const i = this._dialog.draft, s = !!this._dialog.original, o = w(i.slug || i.name), a = s && o && o !== this._dialog.original, n = {
      daily: "Comes back every day",
      weekly: "Comes back once a week",
      manual: "Only when someone requests it",
      once: "One time only, then it's removed"
    };
    return r`
      <div class="form-section">
        <h4>The basics</h4>
        <label>
          Name
          <input
            type="text"
            placeholder="e.g. Unload the dishwasher"
            .value=${i.name}
            @input=${(l) => {
      i.name = l.target.value, this.requestUpdate();
    }}
          />
        </label>

        <label>
          Notes <span class="optional">(optional)</span>
          <input
            type="text"
            .value=${i.description}
            @input=${(l) => {
      i.description = l.target.value, this.requestUpdate();
    }}
          />
        </label>

        <label>
          Category
          <select
            .value=${i.category}
            @change=${(l) => {
      i.category = l.target.value, this.requestUpdate();
    }}
          >
            <option value=${oe} ?selected=${!i.category}>
              No category
            </option>
            ${t.map(
      (l) => r`<option value=${l.slug} ?selected=${l.slug === i.category}>
                  ${l.name}
                </option>`
    )}
          </select>
        </label>

        ${this._renderIconField(i.icon, S, (l) => {
      i.icon = l, this.requestUpdate();
    })}
      </div>

      <div class="form-section">
        <h4>When &amp; how much</h4>
        <div class="form-row">
          <label>
            Repeats
            <select
              .value=${i.frequency}
              @change=${(l) => {
      i.frequency = l.target.value, this.requestUpdate();
    }}
            >
              ${ct.map(
      (l) => r`<option value=${l} ?selected=${l === i.frequency}>
                    ${l[0].toUpperCase()}${l.slice(1)}
                  </option>`
    )}
            </select>
          </label>

          <label>
            Points earned
            <input
              type="number"
              min="0"
              .value=${String(i.points)}
              @input=${(l) => {
      i.points = Number(l.target.value) || 0, this.requestUpdate();
    }}
            />
          </label>
        </div>
        <span class="hint">${n[i.frequency]}</span>

        <label>
          Typical time in minutes <span class="optional">(optional)</span>
          <input
            type="number"
            min="1"
            max=${String(Ne)}
            placeholder="e.g. 15"
            .value=${i.suggestedDuration}
            @input=${(l) => {
      i.suggestedDuration = l.target.value, this.requestUpdate();
    }}
          />
        </label>
      </div>

      <div class="form-section">
        <h4>Who does it</h4>
        ${this._renderAssigneeEditor(i, e)}
        ${this._renderPointsByAssigneeEditor(i)}
      </div>

      ${this._renderAdvanced(i, s, o, a)}
    `;
  }
  /**
   * Per-assignee point override inputs, one row per currently-listed
   * assignee. An input left matching the shared "Points" field above
   * follows it automatically; typing a different value overrides it just
   * for that assignee (see ChoreDraft.pointsByAssignee).
   */
  _renderPointsByAssigneeEditor(t) {
    if (t.assignees.length === 0) return c;
    const e = Object.keys(t.pointsByAssignee).length;
    return r`
      <details class="points-details" ?open=${e > 0}>
        <summary>Give different people different points</summary>
        <span class="hint"
          >Each person earns the points above unless you change their
          number here.</span
        >
        <div class="points-override-list">
          ${t.assignees.map((i) => {
      const s = t.pointsByAssignee[i] ?? t.points;
      return r`
              <div class="points-override-row">
                <span class="points-override-name">${this._displayName(i)}</span>
                <input
                  type="number"
                  min="0"
                  class="points-override-input"
                  .value=${String(s)}
                  @input=${(o) => {
        const a = Number(o.target.value) || 0, n = { ...t.pointsByAssignee };
        a === t.points ? delete n[i] : n[i] = a, t.pointsByAssignee = n, this.requestUpdate();
      }}
                />
              </div>
            `;
    })}
        </div>
      </details>
    `;
  }
  _renderPrivilegeForm(t, e) {
    const i = this._dialog.draft, s = !!this._dialog.original, o = w(i.slug || i.name), a = s && o && o !== this._dialog.original;
    return r`
      <label>
        Name
        <input
          type="text"
          .value=${i.name}
          @input=${(n) => {
      i.name = n.target.value, this.requestUpdate();
    }}
        />
      </label>

      <div class="form-section">
        <h4>How is it earned?</h4>
        <div class="radio-group">
          <label class="radio-item">
            <input
              type="radio"
              name="privilege-behavior"
              .checked=${i.behavior === "automatic"}
              @change=${() => {
      i.behavior = "automatic", this.requestUpdate();
    }}
            />
            <span>
              <strong>Automatically</strong>
              <small>Allowed once the chores below are done</small>
            </span>
          </label>
          <label class="radio-item">
            <input
              type="radio"
              name="privilege-behavior"
              .checked=${i.behavior === "manual"}
              @change=${() => {
      i.behavior = "manual", this.requestUpdate();
    }}
            />
            <span>
              <strong>Manually</strong>
              <small>You turn it on and off yourself</small>
            </span>
          </label>
        </div>

        ${i.behavior === "automatic" ? r`
              <div class="radio-group">
                <label class="radio-item">
                  <input
                    type="radio"
                    name="privilege-linked"
                    .checked=${this._linkedMode === "all"}
                    @change=${() => this._linkedMode = "all"}
                  />
                  <span>
                    <strong>All requested chores</strong>
                    <small>Whatever is on their list that day</small>
                  </span>
                </label>
                <label class="radio-item">
                  <input
                    type="radio"
                    name="privilege-linked"
                    .checked=${this._linkedMode === "specific"}
                    @change=${() => this._linkedMode = "specific"}
                  />
                  <span>
                    <strong>Only certain chores</strong>
                    <small>Pick which ones below</small>
                  </span>
                </label>
              </div>
              ${this._linkedMode === "specific" ? r`<div class="checkbox-list">
                    ${t.length === 0 ? r`<span class="hint">No chores defined yet.</span>` : t.map(
      (n) => r`
                            <label class="checkbox-item">
                              <input
                                type="checkbox"
                                .checked=${i.linkedChores.includes(n.slug)}
                                @change=${(l) => {
        const d = l.target.checked;
        i.linkedChores = d ? [...i.linkedChores, n.slug] : i.linkedChores.filter((f) => f !== n.slug), this.requestUpdate();
      }}
                              />
                              ${n.name}
                            </label>
                          `
    )}
                  </div>` : c}
            ` : c}
      </div>

      ${this._renderIconField(i.icon, U, (n) => {
      i.icon = n, this.requestUpdate();
    })}

      ${this._renderAssigneeEditor(i, e)}
      ${this._renderAdvanced(i, s, o, a)}
    `;
  }
  _renderCategoryForm() {
    const t = this._dialog.draft, e = !!this._dialog.original, i = w(t.slug || t.name), s = e && i && i !== this._dialog.original;
    return r`
      <label>
        Name
        <input
          type="text"
          .value=${t.name}
          @input=${(o) => {
      t.name = o.target.value, this.requestUpdate();
    }}
        />
      </label>

      ${this._renderAdvanced(t, e, i, s)}

      ${this._renderIconField(t.icon, T, (o) => {
      t.icon = o, this.requestUpdate();
    })}
    `;
  }
  /**
   * Collapsed-by-default "Advanced" section holding the technical ID (slug),
   * which is auto-generated from the name and rarely needs touching.
   */
  _renderAdvanced(t, e, i, s) {
    return r`
      <div class="advanced">
        <button
          type="button"
          class="link-button"
          aria-expanded=${this._showAdvanced ? "true" : "false"}
          @click=${() => this._showAdvanced = !this._showAdvanced}
        >
          <ha-icon
            icon=${this._showAdvanced ? "mdi:chevron-down" : "mdi:chevron-right"}
          ></ha-icon>
          Advanced
        </button>
        ${this._showAdvanced ? r`
              <label>
                Internal ID
                <input
                  type="text"
                  .value=${t.slug}
                  placeholder=${i || "made from the name"}
                  @input=${(o) => {
      t.slug = o.target.value, this.requestUpdate();
    }}
                />
                ${s ? r`<span class="hint">Will be renamed to "${i}"</span>` : e ? r`<span class="hint">
                        Used by automations. Changing it renames the entity IDs.
                      </span>` : r`<span class="hint">
                        Will be saved as "${i}". It's made from the
                        name, so you can normally leave this alone.
                      </span>`}
              </label>
            ` : c}
      </div>
    `;
  }
  _renderIconField(t, e, i) {
    return r`
      <label>
        Icon
        <div class="icon-field">
          <ha-icon .icon=${t || e}></ha-icon>
          <input
            type="text"
            .value=${t}
            placeholder=${e}
            @input=${(s) => i(s.target.value)}
          />
        </div>
      </label>
    `;
  }
  _renderAssigneeEditor(t, e) {
    return r`
      <label>
        Who is this for?
        <div class="chip-list">
          ${t.assignees.map(
      (i) => r`
              <span class="chip">
                ${this._displayName(i)}
                <button
                  class="chip-remove"
                  @click=${() => {
        t.assignees = t.assignees.filter((s) => s !== i), this.requestUpdate();
      }}
                >
                  ✕
                </button>
              </span>
            `
    )}
          <input
            type="text"
            list="simple-chores-known-assignees"
            placeholder="Type a name, press Enter"
            @keydown=${(i) => this._onAssigneeKeydown(i, t)}
            @blur=${(i) => this._commitAssigneeInput(i.target, t)}
          />
        </div>
      </label>
      <datalist id="simple-chores-known-assignees">
        ${e.map(
      (i) => r`<option value=${i} label=${this._displayName(i)}></option>`
    )}
      </datalist>
    `;
  }
  _onAssigneeKeydown(t, e) {
    t.key !== "Enter" && t.key !== "," || (t.preventDefault(), this._commitAssigneeInput(t.target, e));
  }
  _commitAssigneeInput(t, e) {
    const i = t.value.trim().replace(/,$/, "");
    i && !e.assignees.includes(i) && (e.assignees = [...e.assignees, i]), t.value = "", this.requestUpdate();
  }
  _openEditChore(t) {
    this._error = null, this._dialog = {
      kind: "chore",
      original: t.slug,
      draft: ut(t)
    };
  }
  _openEditPrivilege(t) {
    this._error = null, this._linkedMode = t.linkedChores.length ? "specific" : "all", this._dialog = {
      kind: "privilege",
      original: t.slug,
      draft: bt(t)
    };
  }
  _openEditCategory(t) {
    this._error = null, this._dialog = {
      kind: "category",
      original: t.slug,
      draft: mt(t)
    };
  }
  /**
   * Build the `new_slug` field for an update_* service call, if the slug
   * field was actually edited to something new - `{}` otherwise, so
   * spreading this into the call data is a no-op when nothing changed.
   */
  _renameField(t, e) {
    const i = w(e);
    return i && i !== t ? { new_slug: i } : {};
  }
  async _call(t, e, i) {
    this._busy = !0;
    try {
      return await this.hass.callService(t, e, i), !0;
    } catch (s) {
      return this._error = s instanceof Error ? s.message : String(s), !1;
    } finally {
      this._busy = !1;
    }
  }
  async _markChore(t, e, i) {
    const s = await this._call(m, i, { chore_slug: t, user: e });
    return s && this._notify(
      i === "mark_complete" ? "Marked as done ✓" : i === "mark_pending" ? "Requested ✓" : "Taken off the list ✓"
    ), s;
  }
  /**
   * Immediately finalize one completed chore for one assignee - the same
   * reset auto-finalize performs after its delay, triggered on demand.
   */
  async _finalizeOne(t, e) {
    const i = await this._call(m, "finalize_one", {
      chore_slug: t,
      user: e
    });
    return i && this._notify("Cleared ✓"), i;
  }
  _scopeLabel() {
    return this._bulkUser ? this._displayName(this._bulkUser) : "everyone";
  }
  async _resetCompleted(t) {
    this._closeMenu();
    const e = t.reduce(
      (s, o) => s + o.assignees.filter(
        (a) => a.state === "Complete" && (!this._bulkUser || a.assignee === this._bulkUser)
      ).length,
      0
    );
    if (e === 0) {
      this._notify("Nothing is marked done right now");
      return;
    }
    if (!confirm(
      `Clear ${e} completed chore${e === 1 ? "" : "s"} for ${this._scopeLabel()}? They'll go back to "not needed".`
    ))
      return;
    const i = this._bulkUser ? { user: this._bulkUser } : {};
    await this._call(m, "reset_completed", i) && this._notify("Completed chores cleared ✓");
  }
  async _startNewDay() {
    if (this._closeMenu(), !confirm(
      `Start a new day for ${this._scopeLabel()}? Chores marked done earn their points and are reset; chores still to do count as missed.`
    ))
      return;
    const t = this._bulkUser ? { user: this._bulkUser } : {};
    await this._call(m, "start_new_day", t) && this._notify("New day started ✓");
  }
  _categoryAction(t, e) {
    this._closeMenu();
    const i = {
      category_slug: t,
      ...this._bulkUser ? { user: this._bulkUser } : {}
    };
    return this._call(m, e, i).then((s) => (s && this._notify("Done ✓"), s));
  }
  async _deleteChore(t) {
    const e = t.assignees.map((i) => this._displayName(i.assignee)).join(", ");
    confirm(
      `Delete "${t.name}"? This removes it for every assignee (${e}).`
    ) && await this._call(m, "delete_chore", { slug: t.slug });
  }
  async _deletePrivilege(t) {
    const e = t.assignees.map((i) => this._displayName(i.assignee)).join(", ");
    confirm(
      `Delete "${t.name}"? This removes it for every assignee (${e}).`
    ) && await this._call(m, "delete_privilege", { slug: t.slug });
  }
  async _deleteCategory(t) {
    confirm(
      `Delete "${t.name}"? Chores must be uncategorized or reassigned first.`
    ) && await this._call(m, "delete_category", { slug: t.slug });
  }
  /** Key identifying one privilege/assignee row (for the "until" flash). */
  _disableReasonKey(t, e) {
    return `${t}:${e}`;
  }
  async _saveChoreDialog() {
    const t = this._dialog, e = t.draft;
    if (!e.name.trim()) {
      this._error = "Name is required.";
      return;
    }
    if (e.assignees.length === 0) {
      this._error = "At least one assignee is required.";
      return;
    }
    const i = e.assignees.join(","), s = Object.entries(e.pointsByAssignee).filter(([n]) => e.assignees.includes(n)).map(([n, l]) => `${n}:${l}`).join(","), o = ht(e.suggestedDuration);
    (t.original ? await this._call(m, "update_chore", {
      slug: t.original,
      name: e.name,
      description: e.description,
      frequency: e.frequency,
      assignees: i,
      icon: e.icon || S,
      points: e.points,
      points_by_assignee: s,
      category: e.category,
      suggested_duration: o,
      ...this._renameField(t.original, e.slug || e.name)
    }) : await this._call(m, "create_chore", {
      name: e.name,
      slug: w(e.slug || e.name),
      description: e.description,
      frequency: e.frequency,
      assignees: i,
      icon: e.icon || S,
      points: e.points,
      points_by_assignee: s,
      category: e.category,
      suggested_duration: o
    })) && (this._dialog = null);
  }
  async _saveCategoryDialog() {
    const t = this._dialog, e = t.draft;
    if (!e.name.trim()) {
      this._error = "Name is required.";
      return;
    }
    (t.original ? await this._call(m, "update_category", {
      slug: t.original,
      name: e.name,
      icon: e.icon || T,
      ...this._renameField(t.original, e.slug || e.name)
    }) : await this._call(m, "create_category", {
      name: e.name,
      slug: w(e.slug || e.name),
      icon: e.icon || T
    })) && (this._dialog = null);
  }
  async _savePrivilegeDialog() {
    const t = this._dialog, e = t.draft;
    if (!e.name.trim()) {
      this._error = "Name is required.";
      return;
    }
    if (e.assignees.length === 0) {
      this._error = "At least one assignee is required.";
      return;
    }
    const i = e.assignees.join(",");
    if (e.behavior === "automatic" && this._linkedMode === "specific" && e.linkedChores.length === 0) {
      this._error = 'Pick at least one chore, or choose "All requested chores".';
      return;
    }
    const s = this._linkedMode === "all" ? "" : e.linkedChores.join(",");
    (t.original ? await this._call(m, "update_privilege", {
      slug: t.original,
      name: e.name,
      icon: e.icon || U,
      behavior: e.behavior,
      linked_chores: s,
      assignees: i,
      ...this._renameField(t.original, e.slug || e.name)
    }) : await this._call(m, "create_privilege", {
      name: e.name,
      slug: w(e.slug || e.name),
      icon: e.icon || U,
      behavior: e.behavior,
      linked_chores: s,
      assignees: i
    })) && (this._dialog = null);
  }
};
h.styles = ve`
    :host {
      /* Hover/press tints that stay visible in both light and dark themes. */
      --hover-bg: color-mix(in srgb, var(--primary-text-color, #000) 16%, transparent);
      --press-bg: color-mix(in srgb, var(--primary-text-color, #000) 28%, transparent);
      display: block;
      height: 100vh;
      overflow-y: auto;
      background: var(--primary-background-color, #fafafa);
      color: var(--primary-text-color, #212121);
      padding-bottom: env(safe-area-inset-bottom);
      box-sizing: border-box;
      font-family: var(
        --paper-font-body1_-_font-family,
        Roboto,
        system-ui,
        sans-serif
      );
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      height: 64px;
      padding: 0 16px;
      background: var(--app-header-background-color, var(--primary-color, #03a9f4));
      color: var(--app-header-text-color, #fff);
      box-sizing: border-box;
    }

    .toolbar-title {
      font-size: 20px;
      font-weight: 400;
      flex: 1;
    }

    .spin {
      animation: spin 1.2s linear infinite;
    }
    @keyframes spin {
      from {
        transform: rotate(0deg);
      }
      to {
        transform: rotate(360deg);
      }
    }

    .content {
      max-width: 960px;
      margin: 0 auto;
      padding: 16px;
      box-sizing: border-box;
    }

    .banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 8px;
      margin-bottom: 16px;
    }
    .banner.error {
      background: var(--error-color, #db4437);
      color: #fff;
    }
    .banner button {
      color: inherit;
    }

    .tabs {
      display: flex;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      margin-bottom: 16px;
    }
    .tabs {
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tabs::-webkit-scrollbar {
      display: none;
    }
    .tab {
      background: none;
      border: none;
      border-bottom: 2px solid transparent;
      padding: 8px 14px;
      font-size: 14px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      min-height: 40px;
    }
    .tab ha-icon {
      --mdc-icon-size: 18px;
    }
    .tab.active {
      color: var(--primary-color, #03a9f4);
      border-bottom-color: var(--primary-color, #03a9f4);
    }

    .actions-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }
    .spacer {
      flex: 1;
    }

    button {
      font: inherit;
      cursor: pointer;
    }

    button.primary,
    button.danger:not(.icon-button),
    .actions-row button,
    .dialog-footer button {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    button.primary,
    .dialog-footer button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: #fff;
    }
    /* :not(.icon-button) keeps this out of the circular icon-button.danger
       delete buttons below, which have their own (transparent-background)
       danger styling. */
    button.danger:not(.icon-button),
    .dialog-footer button.danger {
      background: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
      color: #fff;
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }

    select.user-picker {
      border-radius: 8px;
      border: 1px solid var(--divider-color, #e0e0e0);
      padding: 8px 10px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
    }

    .icon-button {
      border: none;
      background: none;
      padding: 6px;
      min-width: 34px;
      min-height: 34px;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      border-radius: 50%;
      display: inline-flex;
      color: var(--secondary-text-color, #727272);
      transition: transform 0.12s ease, background 0.12s ease;
    }
    .icon-button:hover {
      background: var(--hover-bg);
    }
    .icon-button:active {
      transform: scale(0.88);
      background: var(--press-bg);
    }
    .icon-button.danger {
      color: var(--error-color, #db4437);
    }

    .action-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #727272);
      border-radius: 999px;
      padding: 3px 10px 3px 7px;
      min-height: 28px;
      font: inherit;
      font-size: 12px;
      white-space: nowrap;
      transition: transform 0.12s ease, background 0.12s ease;
    }
    .action-chip ha-icon {
      --mdc-icon-size: 16px;
    }
    .action-chip:hover:not(:disabled) {
      background: var(--hover-bg);
    }
    .action-chip:active:not(:disabled) {
      transform: scale(0.94);
      background: var(--press-bg);
    }
    .action-chip:disabled {
      opacity: 0.5;
      cursor: default;
    }

    .empty {
      color: var(--secondary-text-color, #727272);
      text-align: center;
      padding: 32px 0;
      line-height: 2;
    }

    /* --- filters, menus, toast ---------------------------------------- */
    .filter-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 14px;
      color: var(--secondary-text-color, #727272);
    }
    .filter-bar select.user-picker {
      padding: 5px 8px;
      font-size: 13px;
    }
    .menu-wrap {
      position: relative;
      display: inline-flex;
    }
    .menu-backdrop {
      position: fixed;
      inset: 0;
      z-index: 20;
    }
    .menu {
      position: absolute;
      top: 100%;
      z-index: 21;
      margin-top: 4px;
      min-width: 220px;
      max-width: min(320px, 90vw);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 10px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
      padding: 4px;
      display: flex;
      flex-direction: column;
    }
    .menu-right {
      right: 0;
    }
    button.menu-item,
    .actions-row button.menu-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      width: 100%;
      border: none;
      background: none;
      border-radius: 8px;
      padding: 8px 10px;
      text-align: left;
      font-size: 13px;
      color: var(--primary-text-color, #212121);
    }
    button.menu-item:hover {
      background: var(--hover-bg);
    }
    .menu-item ha-icon {
      color: var(--secondary-text-color, #727272);
      flex-shrink: 0;
    }
    .menu-item small {
      display: block;
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(24px + env(safe-area-inset-bottom));
      transform: translateX(-50%);
      z-index: 40;
      background: var(--primary-text-color, #323232);
      color: var(--card-background-color, #fff);
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      animation: toast-in 0.18s ease;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translate(-50%, 8px);
      }
    }

    /* --- chore / privilege cards -------------------------------------- */
    .meta-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
    }
    .meta-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      text-transform: capitalize;
      color: var(--secondary-text-color, #727272);
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
      border-radius: 999px;
      padding: 2px 10px 2px 6px;
    }
    .meta-chip ha-icon {
      --mdc-icon-size: 14px;
    }
    .card-title .description,
    .description {
      margin-top: 6px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .action-chip.primary-action {
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.1);
      border-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
      font-weight: 500;
    }
    .state-chip.with-icon {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .state-chip.with-icon ha-icon {
      --mdc-icon-size: 14px;
    }
    .progress-text {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    .assignee-main > .row-actions {
      margin-left: auto;
    }

    /* --- forms -------------------------------------------------------- */
    .form-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .form-section h4 {
      margin: 0;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--primary-color, #03a9f4);
    }
    .optional {
      font-size: 12px;
      opacity: 0.8;
    }
    .advanced {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    button.link-button {
      align-self: flex-start;
      border: none;
      background: none;
      padding: 4px 0;
      color: var(--secondary-text-color, #727272);
      font-size: 13px;
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }
    button.link-button ha-icon {
      --mdc-icon-size: 18px;
    }
    .points-details summary {
      cursor: pointer;
      font-size: 13px;
      color: var(--primary-color, #03a9f4);
      margin-bottom: 8px;
    }
    .radio-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    label.radio-item {
      flex-direction: row;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 10px;
      color: var(--primary-text-color, #212121);
      font-size: 14px;
      cursor: pointer;
    }
    label.radio-item small {
      display: block;
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }
    label.radio-item:has(input:checked) {
      border-color: var(--primary-color, #03a9f4);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.08);
    }

    .save-bar {
      position: sticky;
      bottom: 12px;
      z-index: 5;
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: 420px;
      margin-top: 16px;
      padding: 10px 14px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--primary-color, #03a9f4);
      border-radius: 12px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
    }
    .save-bar span {
      flex: 1;
      font-size: 14px;
    }
    .save-bar button {
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 8px;
      padding: 8px 14px;
    }
    .save-bar button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: #fff;
    }

    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
    }

    .card {
      background: var(--card-background-color, #fff);
      border-radius: 12px;
      box-shadow: var(
        --ha-card-box-shadow,
        0 2px 4px rgba(0, 0, 0, 0.1)
      );
      padding: 16px;
    }

    .card-header {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .card-title {
      flex: 1;
      min-width: 0;
    }
    .card-title .name {
      font-size: 16px;
      font-weight: 500;
    }
    .card-title .meta {
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
      text-transform: capitalize;
    }
    .card-actions {
      display: flex;
      gap: 0;
    }
    .card-header {
      align-items: center;
    }
    .card-details {
      margin-top: 2px;
    }
    .card-details .description {
      margin-top: 6px;
    }

    .assignee-list {
      margin-top: 12px;
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .assignee-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 0;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .assignee-row:last-child {
      border-bottom: none;
    }
    .assignee-row.active-row {
      margin: 0 -8px;
      padding: 8px;
      border-radius: 8px;
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.1);
      box-shadow: inset 3px 0 0 var(--primary-color, #03a9f4);
    }
    .activity-clock {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--primary-color, #03a9f4);
    }
    .activity-clock ha-icon {
      --mdc-icon-size: 16px;
    }
    .activity-clock.overdue {
      color: var(--error-color, #db4437);
      font-weight: 500;
    }
    .assignee-row.privilege-row {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }
    .assignee-name {
      flex: 1;
      font-size: 14px;
    }
    .row-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      margin-left: auto;
    }
    .category-actions {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .assignee-main {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .state-chip {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .until-date {
      display: inline-block;
    }
    .until-flash {
      animation: until-pulse 0.9s ease;
    }
    @keyframes until-pulse {
      0% {
        transform: scale(1);
      }
      25% {
        transform: scale(1.18);
        color: var(--primary-color, #03a9f4);
      }
      100% {
        transform: scale(1);
      }
    }
    .state-active {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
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

    .chip-toggle-group {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .actions-row button.chip-toggle {
      border: 1px solid transparent;
      cursor: pointer;
      font: inherit;
      font-size: 12px;
      border-radius: 999px;
      padding: 2px 8px;
      opacity: 0.45;
    }
    .actions-row button.chip-toggle.selected {
      border-color: currentColor;
      opacity: 1;
    }
    .actions-row button.chip-toggle.state-good {
      background: rgba(76, 175, 80, 0.15);
      color: #2e7d32;
    }
    .actions-row button.chip-toggle.state-warn {
      background: rgba(255, 152, 0, 0.15);
      color: #ef6c00;
    }
    .actions-row button.chip-toggle.state-bad {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .actions-row button.chip-toggle.state-neutral {
      background: rgba(0, 0, 0, 0.06);
      color: var(--secondary-text-color, #727272);
    }

    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 5vh 16px;
      z-index: 10;
      overflow-y: auto;
    }
    .dialog {
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      border-radius: 12px;
      width: 100%;
      max-width: 480px;
      display: flex;
      flex-direction: column;
      max-height: 90vh;
    }
    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 16px 0 20px;
    }
    .dialog-header h2 {
      font-size: 18px;
      font-weight: 500;
      margin: 0;
    }
    .dialog-body {
      padding: 8px 20px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .dialog-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px 20px;
    }

    label {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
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
    .form-row {
      display: flex;
      gap: 12px;
    }
    .form-row label {
      flex: 1;
    }
    .hint {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }

    .icon-field {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .icon-field input {
      flex: 1;
    }

    .checkbox-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-height: 160px;
      overflow-y: auto;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px;
    }
    .checkbox-item {
      flex-direction: row;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }

    .settings-section {
      background: var(--card-background-color, #fff);
      border-radius: 12px;
      box-shadow: var(--ha-card-box-shadow, 0 2px 4px rgba(0, 0, 0, 0.1));
      padding: 16px;
      max-width: 420px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .settings-section h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
    }
    .settings-toggle {
      font-size: 14px;
    }

    .danger-zone {
      max-width: 420px;
      margin-top: 20px;
      border: 1px solid var(--error-color, #db4437);
      border-radius: 12px;
      padding: 16px;
      background: rgba(219, 68, 55, 0.05);
    }
    .danger-zone h3 {
      margin: 0 0 12px;
      font-size: 16px;
      font-weight: 500;
      color: var(--error-color, #db4437);
    }
    .danger-zone-row {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .danger-zone-text {
      flex: 1;
      min-width: 180px;
    }
    .danger-zone-title {
      font-size: 14px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
      margin-bottom: 2px;
    }
    .danger-zone .hint {
      margin: 0;
    }
    .danger-text {
      color: var(--error-color, #db4437);
    }

    .points-summary {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
      margin-bottom: 12px;
    }
    .points-summary ha-icon {
      --mdc-icon-size: 16px;
      color: var(--primary-color, #03a9f4);
    }
    .points-summary strong {
      color: var(--primary-text-color, #212121);
      font-weight: 500;
    }
    .points-summary-sep {
      opacity: 0.5;
    }
    .points-summary + .duration-summary {
      margin-top: -6px;
    }

    /* The list owns the column tracks and every row borrows them (subgrid),
       so a wide cell in one row can't shift that row out of alignment. */
    .history-list {
      display: grid;
      grid-template-columns: 1.2fr 1.5fr 0.9fr auto 0.8fr 0.7fr auto;
      column-gap: 8px;
      align-content: start;
      background: var(--card-background-color, #fff);
      border-radius: 12px;
      box-shadow: var(--ha-card-box-shadow, 0 2px 4px rgba(0, 0, 0, 0.1));
      overflow-x: auto;
    }
    .history-row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      align-items: center;
      padding: 10px 14px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      font-size: 13px;
      min-width: 760px;
    }
    .history-row:last-child {
      border-bottom: none;
    }
    /* A reversed completion stays in the log (it's an audit trail) but
       reads as struck-through, matching the done-and-undone state. */
    .history-row-undone {
      opacity: 0.7;
    }
    .history-row-undone .history-cell.history-chore .name,
    .history-row-undone .history-action .state-chip {
      text-decoration: line-through;
    }
    .history-header {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      background: rgba(0, 0, 0, 0.03);
    }
    .history-time {
      white-space: nowrap;
    }
    .history-cell.history-chore .name {
      font-weight: 500;
      color: var(--primary-text-color, #212121);
    }
    .history-cell .meta {
      font-size: 11px;
      color: var(--secondary-text-color, #727272);
    }
    .history-cell.history-undo {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      text-align: right;
    }
    .history-undo-button {
      font-size: 11px;
      padding: 2px 8px 2px 6px;
      white-space: nowrap;
    }
    .history-undo-button ha-icon {
      --mdc-icon-size: 14px;
    }
    .history-earned,
    .history-missed {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    /* .meta prefix matches ".history-cell .meta"'s specificity so these
       actually win (a delta is always rendered as class="meta
       points-positive" or "meta points-negative" - see _renderHistoryRow). */
    .meta.points-positive {
      color: #2e7d32;
    }
    .meta.points-negative {
      color: var(--error-color, #db4437);
    }

    .user-card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .user-identity {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .user-identity .name {
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .user-points-total,
    .user-goal {
      width: 5em;
    }
    .user-totals {
      display: flex;
      gap: 20px;
      flex-shrink: 0;
    }
    .user-points-total,
    .user-goal {
      display: flex;
      flex-direction: column;
      align-items: center;
      font: inherit;
      background: none;
      border: none;
      border-radius: 8px;
      padding: 0;
      cursor: pointer;
    }
    .user-points-total:hover .user-points-value,
    .user-goal:hover .user-goal-value {
      text-decoration: underline;
    }
    .user-points-value,
    .user-goal-value {
      font-size: 28px;
      font-weight: 600;
      line-height: 1.1;
      color: var(--primary-color, #03a9f4);
    }
    .user-points-label {
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color, #727272);
    }

    .points-stats {
      display: flex;
      gap: 16px;
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--divider-color, #e0e0e0);
    }
    .points-stat {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .points-stat-value {
      font-size: 18px;
      font-weight: 500;
      color: var(--primary-text-color, #212121);
    }
    .points-stat-label {
      font-size: 11px;
      color: var(--secondary-text-color, #727272);
      text-align: center;
    }

    .points-override-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px;
      max-height: 160px;
      overflow-y: auto;
    }
    .points-override-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .points-override-name {
      font-size: 14px;
      color: var(--primary-text-color, #212121);
    }
    .points-override-input {
      width: 70px;
      font: inherit;
      font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 6px 8px;
    }
    .points-override-badge {
      font-size: 11px;
      font-weight: 500;
      color: var(--primary-color, #03a9f4);
      background: rgba(3, 169, 244, 0.12);
      border-radius: 999px;
      padding: 2px 7px;
    }

    .chip-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 6px;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: rgba(3, 169, 244, 0.12);
      color: var(--primary-color, #03a9f4);
      border-radius: 999px;
      padding: 4px 6px 4px 10px;
      font-size: 13px;
    }
    .chip-remove {
      border: none;
      background: none;
      color: inherit;
      cursor: pointer;
      padding: 0 2px;
      font-size: 12px;
    }
    .chip-list input {
      border: none;
      flex: 1;
      min-width: 120px;
      padding: 4px;
    }
    .chip-list input:focus {
      outline: none;
    }
  `;
u([
  M({ attribute: !1 })
], h.prototype, "hass", 2);
u([
  M({ type: Boolean })
], h.prototype, "narrow", 2);
u([
  p()
], h.prototype, "_tab", 2);
u([
  p()
], h.prototype, "_dialog", 2);
u([
  p()
], h.prototype, "_busy", 2);
u([
  p()
], h.prototype, "_error", 2);
u([
  p()
], h.prototype, "_bulkUser", 2);
u([
  p()
], h.prototype, "_categoryFilter", 2);
u([
  p()
], h.prototype, "_choreSort", 2);
u([
  p()
], h.prototype, "_userDisplayNames", 2);
u([
  p()
], h.prototype, "_settingsDraft", 2);
u([
  p()
], h.prototype, "_resetPointsDialog", 2);
u([
  p()
], h.prototype, "_undoDialog", 2);
u([
  p()
], h.prototype, "_startDialog", 2);
u([
  p()
], h.prototype, "_goalDialog", 2);
u([
  p()
], h.prototype, "_adjustDialog", 2);
u([
  p()
], h.prototype, "_now", 2);
u([
  p()
], h.prototype, "_untilFlash", 2);
u([
  p()
], h.prototype, "_historyEntries", 2);
u([
  p()
], h.prototype, "_historyLoading", 2);
u([
  p()
], h.prototype, "_historyUserFilter", 2);
u([
  p()
], h.prototype, "_historyCategoryFilter", 2);
u([
  p()
], h.prototype, "_historyChoreFilter", 2);
u([
  p()
], h.prototype, "_historyActionFilter", 2);
u([
  p()
], h.prototype, "_openMenu", 2);
u([
  p()
], h.prototype, "_toast", 2);
u([
  p()
], h.prototype, "_showAdvanced", 2);
u([
  p()
], h.prototype, "_linkedMode", 2);
h = u([
  Ce("simple-chores-panel")
], h);
