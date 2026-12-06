// node --test "tests/ui-review-metrics/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { samePng, decodePng } from "../../plugins/de-ai-ui/skills/ui-review/fixtures/metrics.mjs";

// テスト用の PNG を組み立てる（フィルタは行ごとに変える）
const crc32 = (buf) => {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

// pixels: 行ごとの配列（channels 個ずつの値）。filters: 行ごとのフィルタ種別（0〜4）。
// 出力の PNG は、フィルタを掛けてから deflate する。
const makePng = (width, height, colorType, pixels, filters) => {
  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = [];
  let prev = new Array(stride).fill(0);
  for (let y = 0; y < height; y++) {
    const cur = pixels[y];
    const f = filters[y % filters.length];
    raw.push(f);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let pred;
      switch (f) {
        case 0: pred = 0; break;
        case 1: pred = a; break;
        case 2: pred = b; break;
        case 3: pred = Math.floor((a + b) / 2); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          break;
        }
      }
      raw.push((cur[x] - pred + 256) & 0xff);
    }
    prev = cur;
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.from(raw))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

// 3x3 の RGB 画像。行ごとにフィルタを変える（ここでは 1・3・4。0 と 2 は rgba2 の側で通す）
const rgb3 = () => [
  [10, 20, 30, 40, 50, 60, 70, 80, 90],
  [100, 110, 120, 130, 140, 150, 160, 170, 180],
  [5, 6, 7, 200, 201, 202, 9, 9, 9],
];
const rgba2 = () => [
  [1, 2, 3, 255, 4, 5, 6, 255],
  [7, 8, 9, 128, 10, 11, 12, 0],
];

test("decodePng は同じ画素をフィルタを戻して返す（RGB, フィルタ 1・3・4）", () => {
  const png = makePng(3, 3, 2, rgb3(), [1, 3, 4]);
  const img = decodePng(png);
  assert.equal(img.width, 3);
  assert.equal(img.height, 3);
  assert.equal(img.channels, 3);
  assert.deepEqual([...img.pixels], rgb3().flat());
});

test("decodePng は RGBA も読む", () => {
  const png = makePng(2, 2, 6, rgba2(), [0, 2]);
  const img = decodePng(png);
  assert.equal(img.channels, 4);
  assert.deepEqual([...img.pixels], rgba2().flat());
});

test("同一の画像は「差分なし」", () => {
  const a = makePng(3, 3, 2, rgb3(), [4]);
  const b = makePng(3, 3, 2, rgb3(), [0]); // フィルタが違っても画素が同じなら同じ
  assert.equal(samePng(a, b), "差分なし");
});

test("1画素だけ違うと、その画素の数と範囲を出す", () => {
  const changed = rgb3();
  changed[1][4] = 0; // (x=1, y=1) の R
  const a = makePng(3, 3, 2, rgb3(), [0]);
  const b = makePng(3, 3, 2, changed, [0]);
  assert.equal(samePng(a, b), "差分 1 画素（範囲 x=1, y=1, w=1, h=1）");
});

test("離れた2画素の範囲は両方を囲む", () => {
  const changed = rgb3();
  changed[0][0] = 0; // (0,0)
  changed[2][8] = 0; // (2,2) の B
  const a = makePng(3, 3, 2, rgb3(), [0]);
  const b = makePng(3, 3, 2, changed, [0]);
  assert.equal(samePng(a, b), "差分 2 画素（範囲 x=0, y=0, w=3, h=3）");
});

test("サイズが違うとサイズを出す", () => {
  const a = makePng(3, 3, 2, rgb3(), [0]);
  const b = makePng(2, 2, 6, rgba2(), [0]);
  assert.equal(samePng(a, b), "サイズ違い: 3x3 / 2x2");
});

test("パレット（colorType 3）はエラーにする", () => {
  const png = makePng(3, 3, 2, rgb3(), [0]);
  // IHDR の colorType を 3 に書き換える（CRC は見ないのでそのままでよい）
  const bad = Buffer.from(png);
  bad[25] = 3; // 署名8 + IHDR の長さ4 + 型4 + 幅4 + 高さ4 + bitDepth1 の次が colorType（オフセット25）
  assert.throws(() => decodePng(bad), /未対応の PNG/);
});

test("PNG でないファイルはエラーにする", () => {
  assert.throws(() => decodePng(Buffer.from("not a png file at all")), /PNG ではありません/);
});
