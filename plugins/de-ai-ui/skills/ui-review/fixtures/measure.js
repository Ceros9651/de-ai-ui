async () => {
  // /ui-review の固定計測スクリプト。
  // ui-reviewer はこのファイルの全文を加工せずに browser_evaluate の function に渡す。
  // 計測ロジックを変えたら VERSION を上げる（metrics.mjs diff がバージョン違いを警告する）。
  const VERSION = "4";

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
  const H1_H3 = new Set(["H1", "H2", "H3"]);
  const LANDMARKS = new Set(["HEADER", "NAV", "MAIN", "ASIDE", "FOOTER"]);
  // 絵文字として表示される文字だけを数える（© ® ™ ↗ や、FE0F の無い ⚙ ❤ のような文字表示が既定の文字は数えない）。
  // tests/ui-review-metrics/emoji.test.mjs がこの1行を取り出して試すので、`const EMOJI = /…/フラグ;` の形を保つ。
  const EMOJI = /\p{Emoji_Presentation}|\p{Emoji}️/gu;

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
    fontFamily: dist(),
    heavy: agg(),
    headingLetterSpacing: dist(),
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

  // ---- BEGIN counted-style ----
  // G1・G2 で数えるグラデーション・影の判定。getComputedStyle の文字列だけを受け取る純粋な関数（DOM・canvas に依存しない）。
  // tests/ui-review-metrics/gradient-shadow.test.mjs がこのブロックを取り出して確かめる。
  const splitTop = (str) => {
    const out = [];
    let depth = 0, cur = "";
    for (const ch of String(str)) {
      if (ch === "(") depth++;
      else if (ch === ")") depth--;
      if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  // 色（rgb()/rgba()/transparent/その他の色関数/色名）を取り出す。rgb 系は alpha が 0 のとき透明。読めない表記は「見える」とする
  const COLOR_RE = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\([^)]*\)|\btransparent\b/gi;
  const isTransparentColor = (c) => {
    if (/^transparent$/i.test(c)) return true;
    const m = /^rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(c);
    if (!m || m[1] === undefined) return false;
    return (m[1].endsWith("%") ? parseFloat(m[1]) / 100 : parseFloat(m[1])) === 0;
  };
  const countedGradient = (bg) => {
    if (!bg || bg === "none") return false;
    for (const layer of splitTop(bg)) {
      if (!layer.includes("gradient(")) continue;
      const colors = layer.match(COLOR_RE);
      if (!colors || colors.some((c) => !isTransparentColor(c))) return true;
    }
    return false;
  };
  const countedShadow = (bs) => {
    if (!bs || bs === "none") return false;
    for (const sh of splitTop(bs)) {
      if (/\binset\b/.test(sh)) continue;
      const colors = sh.match(COLOR_RE);
      if (colors && colors.every(isTransparentColor)) continue;
      const lengths = sh.replace(COLOR_RE, " ").match(/-?[\d.]+(?:px)?/g) || [];
      const blur = lengths.length >= 3 ? parseFloat(lengths[2]) : 0;
      if (blur > 0) return true;
    }
    return false;
  };
  // ---- END counted-style ----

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
    if (countedShadow(s.boxShadow)) add(m.shadow, area);
    if (countedGradient(s.backgroundImage)) add(m.gradient, area);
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
      // 先頭ファミリ名（引用符を外して小文字）
      const family = String(s.fontFamily).split(",")[0].trim().replace(/^["']|["']$/g, "").trim().toLowerCase();
      addDist(m.fontFamily, family, area);
      if (parseInt(fw, 10) >= 600) add(m.heavy, area);
      // 見出し（h1〜h3）の字間。em（字間 ÷ 文字サイズ）を小数3桁で数える。normal は 0
      if (H1_H3.has(el.tagName)) {
        const lsPx = s.letterSpacing === "normal" ? 0 : px(s.letterSpacing);
        const em = fs ? round3(lsPx / parseFloat(s.fontSize)) : 0;
        addDist(m.headingLetterSpacing, String(em === 0 ? 0 : em), area);
      }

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

  // 第1段階で見えると判定した要素と面積（動きの第2段階と hover の集計で使う）
  const visibleMap = new Map();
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
      visibleMap.set(el, area);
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

  // ---- 動き（第2段階）: 安定化で 0s にした animation / transition の元の長さを読む ----
  // 第1段階で見えた要素だけを読む。停止 CSS は読んでいる間だけ外し、すぐ戻す。
  const motionAnim = dist();
  const motionTransition = agg();
  const motionTransitionAll = agg();
  const stabStyle = document.getElementById("ui-review-stabilize");
  const stabSheet = stabStyle && stabStyle.sheet ? stabStyle.sheet : null;
  const stabilizeStyle = !!stabSheet;
  if (stabSheet) stabSheet.disabled = true;
  for (const [el, area] of visibleMap) {
    const cs = getComputedStyle(el);
    const names = cs.animationName.split(",").map((x) => x.trim());
    const aDurs = cs.animationDuration.split(",").map((x) => parseFloat(x));
    const seen = new Set();
    names.forEach((name, i) => {
      const dur = aDurs[i % aDurs.length];
      if (name !== "none" && dur > 0 && !seen.has(name)) {
        seen.add(name);
        addDist(motionAnim, name, area);
      }
    });
    const props = cs.transitionProperty.split(",").map((x) => x.trim());
    const tDurs = cs.transitionDuration.split(",").map((x) => parseFloat(x));
    if (tDurs.some((d) => d > 0)) add(motionTransition, area);
    if (props.some((p, i) => p === "all" && tDurs[i % tDurs.length] > 0)) add(motionTransitionAll, area);
  }
  if (stabSheet) stabSheet.disabled = false;
  // stabilize.js と同じ後始末で、動きを終わらせてから2フレーム待つ
  for (const a of document.getAnimations()) {
    try {
      a.finish();
    } catch {
      try {
        a.pause();
        a.currentTime = 0;
      } catch {
        /* 止められないものは諦める */
      }
    }
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const runningAfter = document.getAnimations().filter((a) => a.playState === "running").length;
  const motionRestored = stabilizeStyle && !stabSheet.disabled && runningAfter === 0;

  // ---- hover の transform（CSSOM の :hover ルールから、第1段階で見えた要素を数える） ----
  // 読めないスタイルシート（別オリジン）は数えずに cssUnreadable へ入れる。
  let cssUnreadable = 0;
  const hoverSelectors = [];
  const MOVE_PROPS = ["transform", "translate", "scale"];
  const collectRules = (rules) => {
    for (const rule of rules) {
      if (rule.selectorText !== undefined && rule.style) {
        const sel = rule.selectorText;
        if (!sel.includes(":hover") || sel.includes("::")) continue;
        if (MOVE_PROPS.some((p) => rule.style[p] && rule.style[p] !== "none")) hoverSelectors.push(sel);
      } else if (rule.cssRules) {
        collectRules(rule.cssRules); // @media / @supports / @layer の入れ子
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    let rules = null;
    try {
      rules = sheet.cssRules;
    } catch {
      cssUnreadable++;
      continue;
    }
    collectRules(rules);
  }
  const hoverMoved = new Map();
  for (const sel of hoverSelectors) {
    let nodes;
    try {
      nodes = document.querySelectorAll(sel.replace(/:hover/g, ""));
    } catch {
      continue; // 不正なセレクタは数えない
    }
    for (const el of nodes) {
      const area = visibleMap.get(el);
      if (area !== undefined) hoverMoved.set(el, area);
    }
  }
  const hoverAgg = agg();
  for (const area of hoverMoved.values()) add(hoverAgg, area);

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
      fontFamily: finDist(m.fontFamily),
      heavy: finAgg(m.heavy),
      headingLetterSpacing: finDist(m.headingLetterSpacing),
    },
    icons: {
      svg: finAgg(m.svg),
      svgList: m.svgList,
      emoji: { ...finAgg(m.emojiElements), chars: m.emojiChars },
      emojiList: m.emojiList,
    },
    motion: {
      stabilizeStyle,
      restored: motionRestored,
      animation: finDist(motionAnim),
      transition: finAgg(motionTransition),
      transitionAll: finAgg(motionTransitionAll),
      hoverTransform: finAgg(hoverAgg),
      cssUnreadable,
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
