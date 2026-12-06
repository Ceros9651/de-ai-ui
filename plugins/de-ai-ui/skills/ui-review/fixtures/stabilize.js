async () => {
  // /ui-review の撮影前の安定化スクリプト。撮影（browser_take_screenshot）の前に毎回、全文を変えずに browser_evaluate へ渡す。
  // 1) Web フォントの読み込みを待つ  2) animation / transition / キャレットを止める CSS を1回だけ入れる
  // 3) 実行中のアニメーションを終わらせる（無限のものは止める）  4) 2フレーム待つ
  // 5) 日付が init-script（freeze-clock.js）で固定されているかを確かめる
  // 何度実行しても結果の形は同じ。ページを読み込み直したら、撮影の前にもう一度実行する。
  // 返り値の形を変えたら VERSION を上げる。
  const VERSION = "1";
  const STYLE_ID = "ui-review-stabilize";
  const CSS =
    "*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; caret-color: transparent !important; scroll-behavior: auto !important; }";

  // 1) フォント
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const fontList = document.fonts ? Array.from(document.fonts) : [];
  const fonts = {
    status: document.fonts ? document.fonts.status : "unsupported",
    loaded: fontList.filter((f) => f.status === "loaded").length,
    failed: fontList.filter((f) => f.status === "error").length,
    failedFamilies: fontList.filter((f) => f.status === "error").map((f) => f.family),
  };

  // 2) 停止 CSS（既にあれば入れない）
  let styleInjected = false;
  if (!document.getElementById(STYLE_ID)) {
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.append(s);
    styleInjected = true;
  }

  // 3) 実行中のアニメーションを終わらせる。finish できないもの（無限など）は止める
  let finished = 0;
  let paused = 0;
  for (const a of document.getAnimations()) {
    try {
      a.finish();
      finished++;
    } catch {
      try {
        a.pause();
        a.currentTime = 0;
        paused++;
      } catch {
        /* 止められないものは諦める */
      }
    }
  }

  // 4) 2フレーム待つ
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const running = document.getAnimations().filter((a) => a.playState === "running").length;

  // 5) 日付の固定。init-script が読まれていれば window.__uiReviewClock がある
  const reducedMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : null;
  const c = window.__uiReviewClock;
  let clock;
  if (!c) {
    clock = { fixed: false, iso: null, reason: "init-script が読まれていない" };
  } else {
    const stable = Date.now() === c.now && new Date().getTime() === c.now && Date.now() === c.now;
    clock = stable
      ? { fixed: true, iso: c.iso, reason: null }
      : { fixed: false, iso: c.iso, reason: "値が一致しない" };
  }

  return {
    meta: { version: VERSION, url: location.href },
    fonts,
    motion: { reducedMotion, styleInjected, finished, paused, running },
    clock,
  };
}
