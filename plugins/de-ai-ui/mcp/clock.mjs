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

// ---- 撮影用の固定関数（window.__uiReview）の組み立て ----
// fixtures の本文を、起動時の init script に1つの関数として埋め込む。
// プレースホルダ付きの2つ（injectPreview・locateSource）は、原本の String.raw`/*__…__*/` の式を
// 呼び出しの引数を受ける変数に置き換える。引数が無いときは原本のプレースホルダの文字列をそのまま使うので、
// 原本の「プレースホルダのままなら空として扱う」分岐がそのまま働く。

const PLACEHOLDER_SLOTS = {
  injectPreview: [
    { literal: "String.raw`/*__PREVIEW_CSS__*/`", name: "__css", key: "css", placeholder: "/*__PREVIEW_CSS__*/", json: false },
    { literal: "String.raw`/*__TARGET_SELECTOR__*/`", name: "__target", key: "target", placeholder: "/*__TARGET_SELECTOR__*/", json: false },
  ],
  locateSource: [
    { literal: "String.raw`/*__SOURCE_ATTR__*/`", name: "__attr", key: "attr", placeholder: "/*__SOURCE_ATTR__*/", json: false },
    { literal: "String.raw`/*__SELECTORS__*/`", name: "__selectors", key: "selectors", placeholder: "/*__SELECTORS__*/", json: true },
  ],
};

// fixtures の本文の VERSION の値（`const VERSION = "2";`）を読む。1つに決まらなければエラー
export function readVersion(source, name) {
  const found = [...source.matchAll(/const VERSION = "([^"]+)";/g)];
  if (found.length !== 1) throw new Error(`${name} の VERSION を1つに決められません（${found.length} 件）`);
  return found[0][1];
}

// プレースホルダの式を変数に置き換え、引数を受ける関数で包んだ式（文字列）を返す
function wrapWithArgs(name, source) {
  const slots = PLACEHOLDER_SLOTS[name] ?? [];
  let body = source;
  const prologue = [];
  for (const slot of slots) {
    const count = body.split(slot.literal).length - 1;
    if (count !== 1) throw new Error(`${name}: プレースホルダ ${slot.placeholder} の式が1つ見つかりません（${count} 件）`);
    body = body.replace(slot.literal, () => slot.name);
    const fallback = JSON.stringify(slot.placeholder);
    prologue.push(
      slot.json
        ? `const ${slot.name} = __a.${slot.key} === undefined || __a.${slot.key} === null ? ${fallback} : JSON.stringify(__a.${slot.key});`
        : `const ${slot.name} = typeof __a.${slot.key} === "string" ? __a.${slot.key} : ${fallback};`,
    );
  }
  if (slots.length === 0) return `(\n${body}\n)`;
  return `(__args) => {\n  const __a = __args ?? {};\n  ${prologue.join("\n  ")}\n  return (\n${body}\n  )();\n}`;
}

// fixtures: { freezeClock, stabilize, measure, injectPreview, locateSource }（それぞれ本文の文字列）
export function buildUiReviewInitScript(fixtures, iso) {
  const names = ["stabilize", "measure", "injectPreview", "locateSource"];
  for (const name of names) {
    if (typeof fixtures[name] !== "string") throw new Error(`fixtures.${name} がありません`);
  }
  const version = Object.fromEntries(names.map((name) => [name, readVersion(fixtures[name], name)]));
  const api = [
    `stabilize: (\n${fixtures.stabilize}\n)`,
    `measure: (\n${fixtures.measure}\n)`,
    `injectPreview: ${wrapWithArgs("injectPreview", fixtures.injectPreview)}`,
    `locateSource: ${wrapWithArgs("locateSource", fixtures.locateSource)}`,
  ];
  return [
    buildInitScript(fixtures.freezeClock, iso),
    "",
    "(() => {",
    `  Object.defineProperty(window, "__uiReview", {`,
    `    value: Object.freeze({`,
    `      version: ${JSON.stringify(version)},`,
    ...api.map((entry) => `${entry},`),
    `    }),`,
    `    writable: false,`,
    `    configurable: false,`,
    `  });`,
    "})();",
    "",
  ].join("\n");
}
