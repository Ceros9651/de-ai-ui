async () => {
  // /ui-review のプレビュー撮影用の固定スクリプト。案の CSS を一時的に注入し、注入前後の配置の信号を返す。
  // ui-reviewer は、この全文のうち下の2つのプレースホルダだけを置き換えて browser_evaluate の function に渡す。
  // プレースホルダ以外は1文字も変えない。CSS にバッククォートと ${ を含めない（含む案は CSS を書き直す）。
  // CSS を空にすると注入せず、配置の信号と leftover だけを返す（撮影前の before と、後始末の確認に使う）。
  // 信号の形を変えたら VERSION を上げ、metrics.mjs の INJECT_VERSION も揃える。
  const VERSION = "1";
  const CSS = String.raw`/*__PREVIEW_CSS__*/`;
  const TARGET = String.raw`/*__TARGET_SELECTOR__*/`;
  const STYLE_ID = "ui-review-preview";
  const MAX_TEXT_ELEMENTS = 400;

  const settle = async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };

  // 0) 実行時点で注入済みの要素が残っているか（後始末の確認に使う）
  const leftover = document.getElementById(STYLE_ID) !== null;

  // 未置換のプレースホルダは「空」として扱う
  const css = CSS.startsWith("/*__") ? "" : CSS.trim();
  const target = TARGET.startsWith("/*__") ? "" : TARGET.trim();

  // 1) 対象の要素が見える位置へ動かす
  let targetFound = false;
  if (target) {
    try {
      const el = document.querySelector(target);
      if (el) {
        targetFound = true;
        el.scrollIntoView({ block: "center" });
      }
    } catch {
      targetFound = false;
    }
  }
  await settle();

  // 2) 配置の信号（ビューポート内の要素だけ）
  const signals = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const root = document.documentElement;
    const overflowX = Math.max(0, root.scrollWidth - vw);

    const inView = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    const textEls = [];
    let clippedText = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (el.id === STYLE_ID) continue;
      const hasOwnText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim() !== "");
      if (!hasOwnText) continue;
      const rect = el.getBoundingClientRect();
      if (!inView(rect)) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const clipsX = cs.overflowX === "hidden" || cs.overflowX === "clip";
      const clipsY = cs.overflowY === "hidden" || cs.overflowY === "clip";
      if (
        (clipsX && el.scrollWidth > el.clientWidth + 1) ||
        (clipsY && el.scrollHeight > el.clientHeight + 1) ||
        (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)
      ) {
        clippedText++;
      }
      if (textEls.length < MAX_TEXT_ELEMENTS) textEls.push({ el, rect });
    }

    let overlappingText = 0;
    for (let i = 0; i < textEls.length; i++) {
      for (let j = i + 1; j < textEls.length; j++) {
        const a = textEls[i];
        const b = textEls[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const h = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (w > 0 && h > 0 && w * h > 4) overlappingText++;
      }
    }
    return { overflowX, clippedText, overlappingText };
  };

  const before = signals();

  // 3) CSS を注入する
  let injected = false;
  if (css) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.append(style);
    injected = true;
    await settle();
    if (target) {
      try {
        const el = document.querySelector(target);
        if (el) {
          targetFound = true;
          el.scrollIntoView({ block: "center" });
          await settle();
        }
      } catch {
        // 注入前の位置のまま
      }
    }
  }

  // 4) 注入後の信号
  const after = signals();

  return {
    meta: {
      version: VERSION,
      url: location.href,
      scrollY: Math.round(window.scrollY),
      targetFound,
      injected,
      leftover,
    },
    before,
    after,
  };
}
