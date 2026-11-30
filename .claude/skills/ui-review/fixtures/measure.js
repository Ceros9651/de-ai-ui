async () => {
  // /ui-review の固定計測スクリプト。
  // ui-reviewer はこのファイルの全文を加工せずに browser_evaluate の function に渡す。
  // 計測ロジックを変えたら VERSION を上げる（metrics.mjs diff がバージョン違いを警告する）。
  const VERSION = "1";

  // ---- レイアウトを落ち着かせる ----
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  window.scrollTo(0, 0);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const root = document.documentElement;
  const docW = Math.max(root.scrollWidth, window.innerWidth);
  const docH = Math.max(root.scrollHeight, window.innerHeight);
  const docArea = docW * docH;
  const viewH = window.innerHeight;

  const round1 = (v) => Math.round(v * 10) / 10;
  const round2 = (v) => Math.round(v * 100) / 100;
  const round3 = (v) => Math.round(v * 1000) / 1000;
  const ratio = (area) => round3(docArea ? area / docArea : 0);

  // ---- computed style のキャッシュ（要素ごとに1回だけ取る） ----
  const styleCache = new Map();
  const styleOf = (el) => {
    let s = styleCache.get(el);
    if (!s) {
      s = getComputedStyle(el);
      styleCache.set(el, s);
    }
    return s;
  };

  // ---- 色の解析（rgb/rgba は直接、それ以外は canvas で sRGB に直す） ----
  const colorCache = new Map();
  let ctx = null;
  const parseColor = (str) => {
    if (colorCache.has(str)) return colorCache.get(str);
    let c = null;
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(str);
    if (m) {
      let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      c = { r: +m[1], g: +m[2], b: +m[3], a };
    } else if (str === "transparent") {
      c = { r: 0, g: 0, b: 0, a: 0 };
    } else {
      if (!ctx) {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        ctx = cv.getContext("2d", { willReadFrequently: true });
      }
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgba(0,0,0,0)";
      ctx.fillStyle = str;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      c = { r: d[0], g: d[1], b: d[2], a: round3(d[3] / 255) };
    }
    colorCache.set(str, c);
    return c;
  };
  const hex = (c) =>
    "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const blend = (top, bottom) => {
    // top を不透明な bottom の上に重ねる
    const a = top.a;
    return {
      r: top.r * a + bottom.r * (1 - a),
      g: top.g * a + bottom.g * (1 - a),
      b: top.b * a + bottom.b * (1 - a),
      a: 1,
    };
  };
  const luminance = (c) => {
    const ch = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
  };
  const contrastRatio = (a, b) => {
    const l1 = luminance(a);
    const l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  // キャンバスの色（どの祖先にも不透明な背景がないときの土台）
  const rootScheme = styleOf(root).colorScheme || "normal";
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const canvasDark =
    rootScheme.includes("dark") && (!rootScheme.includes("light") || prefersDark);
  const canvasColor = canvasDark ? { r: 18, g: 18, b: 18, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };

  // ---- セレクタ（同じ DOM なら同じ文字列） ----
  const selectorOf = (el) => {
    const parts = [];
    let cur = el;
    for (let depth = 0; cur && cur.nodeType === 1 && depth < 4; depth++) {
      const tag = cur.tagName.toLowerCase();
      let part = tag;
      if (cur.id) {
        part += "#" + CSS.escape(cur.id);
        parts.unshift(part);
        break;
      }
      const classes = Array.from(cur.classList).slice(0, 2);
      if (classes.length) part += "." + classes.map((c) => CSS.escape(c)).join(".");
      const parent = cur.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((c) => c.tagName === cur.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(cur) + 1})`;
      }
      parts.unshift(part);
      if (tag === "body") break;
      cur = parent;
    }
    return parts.join(" > ");
  };

  // ---- 集計用のヘルパ ----
  const agg = () => ({ count: 0, area: 0 });
  const add = (a, area) => {
    a.count += 1;
    a.area += area;
  };
  const finAgg = (a) => ({ count: a.count, area: a.area, areaRatio: ratio(a.area) });
  const dist = () => new Map();
  const addDist = (d, key, area) => {
    let a = d.get(key);
    if (!a) d.set(key, (a = agg()));
    add(a, area);
  };
  const finDist = (d) => {
    const keys = Array.from(d.keys()).sort((x, y) => {
      const nx = parseFloat(x);
      const ny = parseFloat(y);
      if (!isNaN(nx) && !isNaN(ny) && nx !== ny) return nx - ny;
      return x < y ? -1 : x > y ? 1 : 0;
    });
    const out = {};
    for (const k of keys) out[k] = finAgg(d.get(k));
    return { kinds: keys.length, values: out };
  };
  const px = (v) => {
    const n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  };

  // ---- 走査 ----
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HEAD", "META", "LINK", "TITLE"]);
  const BOXY_TAGS = new Set(["IMG", "VIDEO", "CANVAS", "INPUT", "BUTTON", "SELECT", "TEXTAREA", "IFRAME"]);
  const HEADINGS = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
  const LANDMARKS = new Set(["HEADER", "NAV", "MAIN", "ASIDE", "FOOTER"]);
  const EMOJI = /\p{Extended_Pictographic}/gu;

  const m = {
    elements: agg(),
    radius: dist(),
    radiusAny: agg(),
    radiusGe8: agg(),
    shadow: agg(),
    gradient: agg(),
    backdrop: agg(),
    padding: dist(),
    margin: dist(),
    gap: dist(),
    textElements: agg(),
    center: agg(),
    fontSize: dist(),
    fontWeight: dist(),
    svg: agg(),
    svgList: [],
    emojiElements: agg(),
    emojiChars: 0,
    emojiList: [],
    firstView: [],
    cChecked: agg(),
    cFailing: agg(),
    cUndetermined: agg(),
    cMin: null,
    cList: [],
  };

  const directText = (el) => {
    let t = "";
    for (const n of el.childNodes) if (n.nodeType === 3) t += n.nodeValue;
    return t;
  };

  const isBoxed = (el, s) => {
    if (BOXY_TAGS.has(el.tagName)) return true;
    if (parseColor(s.backgroundColor).a > 0) return true;
    if (s.backgroundImage && s.backgroundImage !== "none") return true;
    if (s.boxShadow && s.boxShadow !== "none") return true;
    for (const side of ["Top", "Right", "Bottom", "Left"]) {
      if (px(s["border" + side + "Width"]) > 0 && s["border" + side + "Style"] !== "none" &&
          parseColor(s["border" + side + "Color"]).a > 0) return true;
    }
    return false;
  };

  const maxRadius = (s, w, h) => {
    let max = 0;
    for (const k of ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"]) {
      // "12px" / "50%" / "10px 20px"（楕円）→ 大きい方を px で取る
      for (const part of String(s[k]).split(/\s+/)) {
        let v = 0;
        if (part.endsWith("%")) v = (parseFloat(part) / 100) * Math.min(w, h);
        else v = px(part);
        if (v > max) max = v;
      }
    }
    // 箱の短辺の半分を超える角丸は見た目が同じなので丸める
    return round1(Math.min(max, Math.min(w, h) / 2));
  };

  const effectiveBackground = (el) => {
    // 祖先方式: 自分から上へ background-color を集め、画像があれば判定不能
    const layers = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const s = styleOf(cur);
      if (s.backgroundImage && s.backgroundImage !== "none") return null;
      const c = parseColor(s.backgroundColor);
      if (c.a > 0) {
        layers.push(c);
        if (c.a >= 1) break;
      }
      cur = cur.parentElement;
    }
    let bg = canvasColor;
    for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
    return bg;
  };

  const visit = (el, w, h, area, top, s) => {
    add(m.elements, area);

    // 角丸（見える箱だけ）
    if (isBoxed(el, s)) {
      const r = maxRadius(s, w, h);
      if (r > 0) {
        addDist(m.radius, String(r), area);
        add(m.radiusAny, area);
        if (r >= 8) add(m.radiusGe8, area);
      }
    }
    if (s.boxShadow && s.boxShadow !== "none") add(m.shadow, area);
    if (s.backgroundImage && s.backgroundImage.includes("gradient(")) add(m.gradient, area);
    const bf = s.backdropFilter || s.webkitBackdropFilter;
    if (bf && bf !== "none") add(m.backdrop, area);

    // 余白: 要素ごとに、4辺のうちの異なる値をそれぞれ1回数える
    for (const [d, prop] of [[m.padding, "padding"], [m.margin, "margin"]]) {
      const vals = new Set();
      for (const side of ["Top", "Right", "Bottom", "Left"]) {
        const v = round1(px(s[prop + side]));
        if (v !== 0) vals.add(String(v));
      }
      for (const v of vals) addDist(d, v, area);
    }
    if (/(flex|grid)/.test(s.display)) {
      const vals = new Set();
      for (const g of [s.rowGap, s.columnGap]) {
        if (g && g !== "normal") {
          const v = round1(px(g));
          if (v !== 0) vals.add(String(v));
        }
      }
      for (const v of vals) addDist(m.gap, v, area);
    }

    // 文字を直接含む要素
    const text = directText(el);
    if (/\S/.test(text)) {
      add(m.textElements, area);
      if (s.textAlign === "center" || s.textAlign === "-webkit-center") add(m.center, area);
      const fs = round1(px(s.fontSize));
      const fw = String(s.fontWeight);
      addDist(m.fontSize, String(fs), area);
      addDist(m.fontWeight, fw, area);

      const emojis = text.match(EMOJI);
      if (emojis) {
        add(m.emojiElements, area);
        m.emojiChars += emojis.length;
        if (m.emojiList.length < 20) m.emojiList.push({ selector: selectorOf(el), top, chars: emojis.length });
      }

      // コントラスト
      const bg = effectiveBackground(el);
      if (!bg) {
        add(m.cUndetermined, area);
      } else {
        const fgRaw = parseColor(s.color);
        const fg = fgRaw.a < 1 ? blend(fgRaw, bg) : fgRaw;
        const cr = round2(contrastRatio(fg, bg));
        const large = fs >= 24 || (fs >= 18.66 && parseInt(fw, 10) >= 700);
        const threshold = large ? 3 : 4.5;
        add(m.cChecked, area);
        if (m.cMin === null || cr < m.cMin) m.cMin = cr;
        if (cr < threshold) add(m.cFailing, area);
        m.cList.push({
          selector: selectorOf(el),
          ratio: cr,
          threshold,
          fontSize: fs,
          fontWeight: fw,
          color: hex(fg),
          background: hex(bg),
        });
      }
    }

    // 見える範囲に入る見出し・ランドマーク
    if (HEADINGS.has(el.tagName) || LANDMARKS.has(el.tagName)) {
      if (m.firstView.length < 30) {
        m.firstView.push({
          selector: selectorOf(el),
          tag: el.tagName.toLowerCase(),
          top,
          inFirstView: top < viewH,
          text: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
        });
      }
    }
  };

  const walk = (el, parentOpacity) => {
    if (SKIP.has(el.tagName)) return;
    if (el.getAttribute("aria-hidden") === "true") return;
    const s = styleOf(el);
    if (s.display === "none") return;
    if (s.contentVisibility === "hidden") return;

    const opacity = parentOpacity * parseFloat(s.opacity || "1");
    const rect = el.getBoundingClientRect();
    const x0 = Math.max(0, rect.left + window.scrollX);
    const y0 = Math.max(0, rect.top + window.scrollY);
    const x1 = Math.min(docW, rect.right + window.scrollX);
    const y1 = Math.min(docH, rect.bottom + window.scrollY);
    const w = Math.max(0, x1 - x0);
    const h = Math.max(0, y1 - y0);
    const area = Math.round(w * h);
    const visible =
      s.visibility !== "hidden" && s.visibility !== "collapse" &&
      opacity > 0 && w > 1 && h > 1 && area > 0;

    const isSvg = el.tagName.toLowerCase() === "svg";
    if (visible) {
      const top = Math.round(rect.top + window.scrollY);
      if (isSvg) {
        add(m.elements, area);
        add(m.svg, area);
        if (m.svgList.length < 20) m.svgList.push({ selector: selectorOf(el), top, width: Math.round(w), height: Math.round(h) });
      } else {
        visit(el, w, h, area, top, s);
      }
    }
    if (isSvg) return; // svg の中身は数えない
    for (const child of el.children) walk(child, opacity);
  };

  walk(document.body, 1);

  m.cList.sort((a, b) => a.ratio - b.ratio || (a.selector < b.selector ? -1 : a.selector > b.selector ? 1 : 0));

  return {
    meta: {
      version: VERSION,
      url: location.href,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      colorScheme: prefersDark ? "dark" : "light",
      documentSize: { width: docW, height: docH },
      measuredAt: new Date().toISOString(),
    },
    elements: finAgg(m.elements),
    borderRadius: {
      any: finAgg(m.radiusAny),
      ge8: finAgg(m.radiusGe8),
      distribution: finDist(m.radius),
    },
    boxShadow: finAgg(m.shadow),
    gradient: finAgg(m.gradient),
    backdropFilter: finAgg(m.backdrop),
    spacing: {
      padding: finDist(m.padding),
      margin: finDist(m.margin),
      gap: finDist(m.gap),
    },
    textAlignCenter: {
      textElements: finAgg(m.textElements),
      center: finAgg(m.center),
    },
    typography: {
      fontSize: finDist(m.fontSize),
      fontWeight: finDist(m.fontWeight),
    },
    icons: {
      svg: finAgg(m.svg),
      svgList: m.svgList,
      emoji: { ...finAgg(m.emojiElements), chars: m.emojiChars },
      emojiList: m.emojiList,
    },
    firstView: { viewportHeight: viewH, items: m.firstView },
    contrast: {
      checked: finAgg(m.cChecked),
      failing: finAgg(m.cFailing),
      undetermined: finAgg(m.cUndetermined),
      minRatio: m.cMin,
      worst: m.cList.slice(0, 20),
    },
  };
}
