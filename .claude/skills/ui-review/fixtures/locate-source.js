async () => {
  // /ui-review のソース位置の読み取り用の固定スクリプト。症状のセレクタごとに、要素自身または最寄りの祖先が持つ
  // ソース位置の属性の値と段数を返す。値の解釈は `node metrics.mjs source` が行う（ここでは解釈しない）。
  // プレースホルダ2つ（属性名・セレクタ）以外は変えない。値にバッククォートと ${ を含めない。
  // SELECTORS は {"<症状キー>": "<CSS セレクタ>", ...} の JSON。例: {"S1-F1": ".card h2"}
  // 返り値の形を変えたら VERSION を上げる。
  const VERSION = "1";
  const ATTR_RAW = String.raw`/*__SOURCE_ATTR__*/`;
  const SELECTORS_RAW = String.raw`/*__SELECTORS__*/`;
  const attr = ATTR_RAW.startsWith("/*__") ? "" : ATTR_RAW.trim();
  let selectors = {};
  let selectorsError = "";
  if (!SELECTORS_RAW.startsWith("/*__")) {
    try {
      selectors = JSON.parse(SELECTORS_RAW);
    } catch (e) {
      selectorsError = String(e.message || e);
    }
  }

  const results = {};
  for (const [key, selector] of Object.entries(selectors)) {
    let el = null;
    try {
      el = document.querySelector(selector);
    } catch (e) {
      results[key] = { found: false, reason: "セレクタが不正" };
      continue;
    }
    if (!el) {
      results[key] = { found: false, reason: "要素なし" };
      continue;
    }
    let depth = 0;
    let cur = el;
    let value = null;
    while (cur && attr) {
      const v = cur.getAttribute(attr);
      if (v) {
        value = v;
        break;
      }
      cur = cur.parentElement;
      depth++;
    }
    results[key] = { found: true, value, depth: value === null ? null : depth };
  }

  const pageCount = attr ? document.querySelectorAll(`[${CSS.escape(attr)}]`).length : 0;
  return {
    meta: { version: VERSION, attr, url: location.href, selectorsError },
    pageCount,
    results,
  };
}
