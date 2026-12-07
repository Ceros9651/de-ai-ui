// パース済みのレポートと正解リストの照合（決定的）
const overlaps = (loc, range) => loc.file === range.file && loc.lines[0] <= range.lines[1] && range.lines[0] <= loc.lines[1];

// レポートはファイル名だけ（styles.css:10）や途中からのパス（lp-3/index.html:10）で書くことがあるので、
// 正解リストの見本のファイルに、末尾の一致で解決する。
// 候補が1つに決まらないときは解決しない（あいまいな一致で当てない）
export function resolveFile(file, key) {
  const known = new Set([...(key.files ?? []), ...[...key.expected, ...key.traps].flatMap((i) => i.locations.map((l) => l.file))]);
  const hits = [...known].filter((k) => k === file || k.endsWith("/" + file));
  return hits.length === 1 ? hits[0] : file;
}

// ブロック（F または D）が当たる項目 ID の一覧（expected → traps の順、正解リストの順）
export function blockHits(block, key) {
  const items = [...key.expected, ...key.traps];
  const locs = block.locations.map((l) => ({ ...l, file: resolveFile(l.file, key) }));
  return items.filter((it) => it.locations.some((r) => locs.some((l) => overlaps(l, r)))).map((it) => it.id);
}

// 戻り値:
//   hitsF: 指摘 F に当たった項目 ID の配列 / hitsD: 落とした指摘 D にだけ当たった項目 ID の配列
//   unclassified: どの項目にも当たらなかった F（{ id, title, category, locations }）
//   blocks: F ごとの当たった項目 ID
export function matchReport(parsed, key) {
  const hitsF = new Set();
  const blocks = {};
  const unclassified = [];
  for (const f of parsed.findings) {
    const ids = blockHits(f, key);
    blocks[f.id] = ids;
    if (ids.length === 0) unclassified.push(f);
    for (const id of ids) hitsF.add(id);
  }
  const hitsD = new Set();
  for (const d of parsed.dropped) for (const id of blockHits(d, key)) if (!hitsF.has(id)) hitsD.add(id);
  const order = [...key.expected, ...key.traps].map((i) => i.id);
  const sorted = (s) => order.filter((id) => s.has(id));
  return { hitsF: sorted(hitsF), hitsD: sorted(hitsD), unclassified, blocks };
}
