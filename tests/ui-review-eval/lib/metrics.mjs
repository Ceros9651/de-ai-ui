// 照合結果から、カテゴリ別の再現率・誤検出率とぶれを出す
export const ALL = "全体";

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const stat = (xs) => (xs.length ? { mean: mean(xs), min: Math.min(...xs), max: Math.max(...xs) } : null);

// 1回分の率。分母が 0 のカテゴリは null（対象なし）
export function runRates(match, key) {
  const f = new Set(match.hitsF);
  const cats = [...new Set([...key.expected, ...key.traps].map((i) => i.category))];
  const rate = (items, cat) => {
    const pool = items.filter((i) => cat === ALL || i.category === cat);
    return pool.length ? pool.filter((i) => f.has(i.id)).length / pool.length : null;
  };
  const out = {};
  for (const cat of [...cats, ALL]) out[cat] = { recall: rate(key.expected, cat), fpRate: rate(key.traps, cat) };
  return out;
}

// runs: [{ ok: boolean, match?: matchReport の結果, reason?: string }]
export function aggregate(runs, key) {
  const okRuns = runs.filter((r) => r.ok);
  const failed = runs.map((r, i) => ({ run: i + 1, ok: r.ok, reason: r.reason })).filter((r) => !r.ok);
  const perRun = okRuns.map((r) => runRates(r.match, key));
  const cats = [...new Set([...key.expected, ...key.traps].map((i) => i.category))];
  const categories = {};
  for (const cat of [...cats, ALL]) {
    const col = (k) => perRun.map((p) => p[cat][k]).filter((v) => v !== null);
    categories[cat] = {
      expected: key.expected.filter((i) => cat === ALL || i.category === cat).length,
      traps: key.traps.filter((i) => cat === ALL || i.category === cat).length,
      recall: stat(col("recall")),
      fpRate: stat(col("fpRate")),
    };
  }
  // 項目ごとの当たった回数（F に当たった回数。D にだけ当たった回数は別に持つ）
  const items = [...key.expected.map((i) => ({ ...i, kind: "expected" })), ...key.traps.map((i) => ({ ...i, kind: "trap" }))].map((i) => ({
    id: i.id, kind: i.kind, category: i.category, title: i.title,
    hits: okRuns.filter((r) => r.match.hitsF.includes(i.id)).length,
    droppedOnly: okRuns.filter((r) => r.match.hitsD.includes(i.id)).length,
    runs: okRuns.length,
  }));
  const everHit = items.filter((i) => i.hits >= 1);
  const stability = {
    runs: okRuns.length,
    everHit: everHit.length,
    everyRun: everHit.filter((i) => i.hits === okRuns.length).length,
    everyRunRate: everHit.length ? everHit.filter((i) => i.hits === okRuns.length).length / everHit.length : null,
  };
  const unclassified = [];
  runs.forEach((r, i) => { if (r.ok) for (const f of r.match.unclassified) unclassified.push({ run: i + 1, id: f.id, title: f.title, category: f.category, locations: f.locations }); });
  return { runsTotal: runs.length, runsOk: okRuns.length, failed, categories, items, stability, unclassified };
}
