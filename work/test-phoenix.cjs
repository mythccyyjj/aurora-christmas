const assert = require('assert');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const load = name => fs.readFileSync(path.join(dir, name), 'utf8');

const code = [load('signature.js'), load('choreo.js'), load('phoenix.js')].join('\n');
const api = new Function(code + '\nreturn { skyPath, skySlope, phoenixFlight, auroraPhoenix };')();

// 1. Test phoenixFlight across key visit timestamps
const visits = [-1, 0, 2.5, 4.8, 7.2, 9.6];
let prevX = -Infinity;
for (const v of visits) {
  const pose = api.phoenixFlight(v, 3.8);
  assert(pose instanceof Float32Array, `pose at ${v} should be Float32Array`);
  assert.strictEqual(pose.length, 192, `pose length should be 192`);
  for (let i = 0; i < pose.length; i++) {
    assert(Number.isFinite(pose[i]), `non-finite pose[${i}] at visit=${v}`);
  }
  const team = pose[46 * 4 + 2];
  const px = pose[46 * 4 + 3];
  assert(team >= 1.0 && team <= 1.45, `teamScale ${team} out of [1.0, 1.45]`);
  if (v >= 0 && v <= 8.2) {
    assert(px > prevX, `phoenixX should move left-to-right: ${px} <= ${prevX}`);
    prevX = px;
  }
}

// 2. Verify wing flap motion & 5 trailing tail ribbons
const pA = api.phoenixFlight(2.0, 3.8);
const pB = api.phoenixFlight(2.45, 3.8);
const nearWingCosDiff = Math.abs(pA[5 * 4 + 2] - pB[5 * 4 + 2]) + Math.abs(pA[5 * 4 + 3] - pB[5 * 4 + 3]);
assert(nearWingCosDiff > 0.15, `wings must oscillate visibly, diff=${nearWingCosDiff}`);

const torsoX = pA[0];
for (let ribbon = 0; ribbon < 5; ribbon++) {
  const tipSlot = 19 + ribbon * 4 + 3;
  assert(pA[tipSlot * 4] < torsoX, `tail ribbon ${ribbon} tip x=${pA[tipSlot * 4]} should trail torso x=${torsoX}`);
}

// 3. Test auroraPhoenix default signature particle counts & bone bounds
function makeSeeded() {
  let seed = 987654321;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const counts = {};
const badBones = [];
let nonFinite = 0;
const pt = (type, x, y, z, size, col, c = 0, d = 0) => {
  counts[type] = (counts[type] || 0) + 1;
  if (![x, y, z, size, col[0], col[1], col[2], c, d].every(Number.isFinite)) nonFinite++;
  if (type === 13 || type === 14) {
    if (!Number.isInteger(z) || z < 0 || z > 44) badBones.push(z);
  }
};

api.auroraPhoenix(pt, makeSeeded(), null);
assert.strictEqual(nonFinite, 0, `found ${nonFinite} non-finite values`);
assert.strictEqual(badBones.length, 0, `invalid bone indices: ${badBones.slice(0, 5)}`);
assert(counts[13] >= 72000 && counts[13] <= 95000, `kind 13 count ${counts[13]} out of [72000, 95000]`);
assert(counts[14] >= 25 && counts[14] <= 60, `kind 14 count ${counts[14]} out of [25, 60]`);
assert(counts[15] >= 18000 && counts[15] <= 26000, `kind 15 count ${counts[15]} out of [18000, 26000]`);
assert(counts[16] > 10000, `kind 16 signature count ${counts[16]} too small`);
assert.strictEqual(counts[17], 2, `kind 17 flanking stars should be 2, got ${counts[17]}`);
assert(counts[18] >= 2800 && counts[18] <= 3800, `kind 18 count ${counts[18]} out of [2800, 3800]`);

// 4. Test custom mark override
const starXs = [];
const customCounts = {};
api.auroraPhoenix(
  (type, x) => {
    customCounts[type] = (customCounts[type] || 0) + 1;
    if (type === 17) starXs.push(x);
  },
  makeSeeded(),
  { coords: [0, 0, 0.5, 0.2, -0.5, -0.2], halfWidth: 1.2, weight: 1.1 }
);
assert.strictEqual(starXs.length, 2, 'custom mark should emit 2 flanking stars');
assert(Math.abs(Math.abs(starXs[0]) - (1.2 + 0.27 - 0.014)) < 0.05, `unexpected star x=${starXs[0]}`);
assert(customCounts[16] >= 900 && customCounts[16] <= 1200, `custom mark kind 16 count ${customCounts[16]}`);

console.log('PASS test-phoenix:', counts);
