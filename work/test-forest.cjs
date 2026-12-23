const assert = require('assert');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const load = name => fs.readFileSync(path.join(dir, name), 'utf8');

const code = [load('signature.js'), load('choreo.js'), load('phoenix.js'), load('forest.js')].join('\n');
const api = new Function(code + '\nreturn { auroraScene };')();

const t0 = Date.now();
const scene = api.auroraScene(null);
const elapsed = Date.now() - t0;

assert(elapsed < 3500, `auroraScene took too long: ${elapsed}ms`);
assert(scene.data instanceof Float32Array, 'scene.data must be Float32Array');
assert.strictEqual(scene.data.length % 12, 0, 'scene.data must have 12-float stride');

const total = scene.data.length / 12;
assert(total >= 760000 && total <= 840000, `total particles ${total} out of [760000, 840000]`);

const requiredKinds = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
for (const k of requiredKinds) {
  assert(scene.counts[k] > 0, `missing particles for kind ${k}`);
}

assert(scene.counts[-5] >= 18000, `kind -5 count ${scene.counts[-5]} < 18000`);
assert(scene.counts[-4] >= 20000, `kind -4 count ${scene.counts[-4]} < 20000`);
assert(scene.counts[-3] >= 65000, `kind -3 count ${scene.counts[-3]} < 65000`);
assert(scene.counts[-2] >= 40000, `kind -2 count ${scene.counts[-2]} < 40000`);
assert(scene.counts[-1] >= 28000, `kind -1 count ${scene.counts[-1]} < 28000`);
assert(scene.counts[1] >= 300000, `kind 1 count ${scene.counts[1]} < 300000`);
assert(scene.counts[2] >= 55000, `kind 2 count ${scene.counts[2]} < 55000`);
assert(scene.counts[3] >= 22000, `kind 3 count ${scene.counts[3]} < 22000`);
assert(scene.counts[4] >= 80, `kind 4 count ${scene.counts[4]} < 80`);
assert(scene.counts[7] >= 12000, `kind 7 count ${scene.counts[7]} < 12000`);
assert(scene.counts[9] >= 10, `kind 9 count ${scene.counts[9]} < 10`);

let nonFinite = 0, badCol = 0, moonPts = 0, giftBoxPts = 0;
const d = scene.data;
for (let i = 0; i < d.length; i += 12) {
  for (let j = 0; j < 12; j++) {
    if (!Number.isFinite(d[i + j])) nonFinite++;
  }
  const r = d[i + 4], g = d[i + 5], b = d[i + 6], k = d[i + 7];
  if (r < 0 || g < 0 || b < 0 || r > 2.6 || g > 2.6 || b > 2.6) badCol++;
  if (k === -5 && d[i + 10] > 0.5) moonPts++;
  if (k === 3 && d[i + 1] < -2.85 && Math.hypot(d[i], d[i + 2]) >= 0.95 && Math.hypot(d[i], d[i + 2]) <= 2.75) {
    giftBoxPts++;
  }
}

assert.strictEqual(nonFinite, 0, `found ${nonFinite} non-finite floats`);
assert.strictEqual(badCol, 0, `found ${badCol} out-of-range RGB values`);
assert(moonPts >= 3500, `crescent moon point count ${moonPts} < 3500`);
assert(giftBoxPts >= 20000, `gift box point count ${giftBoxPts} < 20000`);

console.log(`PASS test-forest: total=${total} in ${elapsed}ms (moon=${moonPts}, gifts=${giftBoxPts})`, scene.counts);
