// /de-ai-ui:ui-review の日付固定（Playwright MCP の --init-script で読ませる）。
// 起動スクリプト（mcp/playwright.mjs）が、下の NOW を利用者の .ui-review/project.md の固定日時に差し替えた写しを読ませる。
// ページのスクリプトより前に実行されるので、読み込み時に描画される「今月」の見出しや集計も固定される。
// 固定日時を変えるときは、このファイルではなく project.md の「撮影の固定日時」を書き換えて、Claude Code（MCP）を再起動する。
(() => {
  // 既定値。ローカル時刻（タイムゾーンの指定なし）。月の中旬・正午にして、月末や日付の境目を避ける
  const NOW = "2026-01-15T12:00:00";

  const RealDate = Date;
  const fixedMs = new RealDate(NOW).getTime();

  function FixedDate(...args) {
    // Date(...) を new なしで呼んだときは文字列を返す
    if (!new.target) return new RealDate(fixedMs).toString();
    // 引数なしの new Date() は固定値。引数ありは元の Date にそのまま渡す
    if (args.length === 0) return Reflect.construct(RealDate, [fixedMs], new.target);
    return Reflect.construct(RealDate, args, new.target);
  }
  // instanceof Date を保つため、プロトタイプは元の Date と同じにする
  FixedDate.prototype = RealDate.prototype;
  FixedDate.now = () => fixedMs;
  FixedDate.parse = RealDate.parse;
  FixedDate.UTC = RealDate.UTC;

  window.Date = FixedDate;

  // 撮影前の安定化スクリプト（stabilize.js）が固定されているかを確かめるための情報
  Object.defineProperty(window, "__uiReviewClock", {
    value: Object.freeze({ now: fixedMs, iso: NOW }),
    writable: false,
    configurable: false,
  });
})();
