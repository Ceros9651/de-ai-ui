async () => {
  // /ui-review のプレビュー撮影用の固定スクリプト。案の CSS を注入し、注入前後の崩れの信号を返す。
  // プレースホルダ2つ（CSS・TARGET）以外は変えない。CSS にバッククォートと ${ を含めない。CSS 空なら注入しない。
  // 信号: overflowX / clippedText / overlappingText（fixed・sticky は除く）/ contrastFailing（背景が画像・グラデの文字は除く）
  // 信号の形を変えたら VERSION を上げ、metrics.mjs の INJECT_VERSION も揃える。
  const VERSION = "2";
  const CSS = String.raw`/*__PREVIEW_CSS__*/`;
  const TARGET = String.raw`/*__TARGET_SELECTOR__*/`;
  const ID = "ui-review-preview";
  const css = CSS.startsWith("/*__") ? "" : CSS.trim();
  const target = TARGET.startsWith("/*__") ? "" : TARGET.trim();
  const settle = async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
  const leftover = document.getElementById(ID) !== null;
  let targetFound = false;
  const goto = async () => {
    if (!target) return;
    try {
      const el = document.querySelector(target);
      if (el) {
        targetFound = true;
        el.scrollIntoView({ block: "center" });
        await settle();
      }
    } catch {
      /* セレクタ不正は先頭のまま */
    }
  };

  const rgb = (s) => {
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
    if (!m) return s === "transparent" ? { r: 0, g: 0, b: 0, a: 0 } : null;
    const a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a };
  };
  const over = (t, b) => ({
    r: t.r * t.a + b.r * (1 - t.a),
    g: t.g * t.a + b.g * (1 - t.a),
    b: t.b * t.a + b.b * (1 - t.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  // 祖先をたどって実効背景を求める。画像・グラデ・解析できない色があれば null（判定しない）
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== "none") return null;
      const c = rgb(cs.backgroundColor);
      if (!c) return null;
      if (c.a > 0) layers.push(c);
      if (c.a >= 1) break;
    }
    return layers.reduceRight((acc, c) => over(c, acc), { r: 255, g: 255, b: 255, a: 1 });
  };
  const fixedLike = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const p = getComputedStyle(n).position;
      if (p === "fixed" || p === "sticky") return true;
    }
    return false;
  };

  const signals = () => {
    const vw = innerWidth;
    const vh = innerHeight;
    const overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
    const items = [];
    let clippedText = 0;
    let contrastFailing = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (el.id === ID) continue;
      if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim() !== "")) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const cx = cs.overflowX === "hidden" || cs.overflowX === "clip";
      const cy = cs.overflowY === "hidden" || cs.overflowY === "clip";
      if (
        (cx && el.scrollWidth > el.clientWidth + 1) ||
        (cy && el.scrollHeight > el.clientHeight + 1) ||
        (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)
      ) {
        clippedText++;
      }
      const fg = rgb(cs.color);
      const bg = fg && bgOf(el);
      if (fg && bg) {
        const f = over(fg, bg);
        const [hi, lo] = [lum(f), lum(bg)].sort((a, b) => b - a);
        const fs = parseFloat(cs.fontSize);
        const large = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
        if ((hi + 0.05) / (lo + 0.05) < (large ? 3 : 4.5)) contrastFailing++;
      }
      if (items.length < 400 && !fixedLike(el)) items.push({ el, r });
    }
    let overlappingText = 0;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w > 0 && h > 0 && w * h > 4) overlappingText++;
      }
    }
    return { overflowX, clippedText, overlappingText, contrastFailing };
  };

  await settle();
  await goto();
  const before = signals();
  let injected = false;
  if (css) {
    const s = document.createElement("style");
    s.id = ID;
    s.textContent = css;
    document.head.append(s);
    injected = true;
    await settle();
    await goto();
  }
  const after = signals();
  return {
    meta: { version: VERSION, url: location.href, scrollY: Math.round(scrollY), targetFound, injected, leftover },
    before,
    after,
  };
}
