// 撮影の固定日時を、プロジェクト設定（.ui-review/project.md）から init script に反映するための関数。
// 起動スクリプト（playwright.mjs）とテストから使う。副作用は持たない。

export const DEFAULT_ISO = "2026-01-15T12:00:00";

const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/;
const NOW_LINE = /const NOW = "[^"]*";/;

const isDateTime = (value) => {
  const m = ISO.exec(value);
  if (!m) return false;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number);
  // 2月30日のような値は Date が繰り上げるので、組み立て直して一致を確かめる
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  return date.toISOString().startsWith(value);
};

// project.md の本文（無ければ null）から固定日時を読む。
// 返り値は { iso, warning }。warning は、書かれた値が日時として読めないときだけ入る。
export function readClock(markdown) {
  const line = /^[ \t]*-[ \t]*固定日時[:：][ \t]*(.*)$/m.exec(markdown ?? "");
  if (!line) return { iso: DEFAULT_ISO, warning: null };
  const rest = line[1].trim();
  const quoted = /^`([^`]*)`/.exec(rest);
  const value = (quoted ? quoted[1] : rest.split(/[\s（(]/)[0]).trim();
  // 空と、ひな形の <…> のままは未記入
  if (value === "" || value.startsWith("<")) return { iso: DEFAULT_ISO, warning: null };
  if (isDateTime(value)) return { iso: value, warning: null };
  return {
    iso: DEFAULT_ISO,
    warning: `固定日時「${value}」は YYYY-MM-DDTHH:MM:SS の日時として読めないので、既定の ${DEFAULT_ISO} で固定します`,
  };
}

// freeze-clock.js の本文の NOW を差し替えた init script を返す
export function buildInitScript(source, iso) {
  if (!NOW_LINE.test(source)) throw new Error('freeze-clock.js に const NOW = "..."; の行がありません');
  return source.replace(NOW_LINE, () => `const NOW = "${iso}";`);
}
