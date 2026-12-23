// RED -> GREEN regression tests covering all 4 Important findings from final code review.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const load = name => fs.readFileSync(path.join(dir, name), 'utf8');

// 1. Finding #1: kind=-3 backdrop parallax must be bounded periodic sway (seamless 24s loop + castle stays inside 9:16 frame)
const crystalSrc = load('crystal.js');
const softSrc = load('soft.js');
assert(!/roll\(-spin\s*\*\s*\.?22\)/.test(crystalSrc), 'crystal.js must NOT use monotonic roll(-spin * 0.22) for kind=-3');
assert(!/angle\s*\*\s*0?\.22/.test(softSrc), 'soft.js must NOT use monotonic angle * 0.22 for kind=-3');
assert(/sin\(spin\)/.test(crystalSrc), 'crystal.js kind=-3 parallax must use periodic sin(spin)');

// 2. Finding #2: All 6 faces of all 6 gift boxes must survive modulo-2 (budget(4)) and modulo-4 (soft.js) decimation
const sceneCode = [load('signature.js'), load('choreo.js'), load('phoenix.js'), load('forest.js')].join('\n');
const { auroraScene } = new Function(sceneCode + '\nreturn { auroraScene };')();
const scene = auroraScene(null);
const d = scene.data;
// Count top-face/bow points (y > -3.26) vs bottom-face points (y < -3.65) on kind=3 gift boxes under stride-2 and stride-4
let kept2Top = 0, kept2Bot = 0, kept4Top = 0, kept4Bot = 0;
for (let i = 0; i < d.length; i += 12) {
  const k = Math.round(d[i + 7]);
  if (k !== 3 || d[i + 11] < 0.5) continue; // gift boxes only (d === 1.0)
  const idx = i / 12;
  const y = d[i + 1];
  const isTop = y > -3.28;
  const isBot = y < -3.66;
  if (idx % 2 === 0) { if (isTop) kept2Top++; if (isBot) kept2Bot++; }
  if (idx % 4 === 0) { if (isTop) kept4Top++; if (isBot) kept4Bot++; }
}
// Previously kept2Top / kept4Top lost faces 0,2,4 (entire top face!) — verify healthy balance (top/bot ratio > 0.75)
const ratio2 = kept2Top / Math.max(1, kept2Bot);
const ratio4 = kept4Top / Math.max(1, kept4Bot);
assert(ratio2 > 0.85, `stride-2 decimation erased gift box top faces: kept2Top=${kept2Top} kept2Bot=${kept2Bot} ratio=${ratio2.toFixed(2)}`);
assert(ratio4 > 0.85, `stride-4 decimation erased gift box top faces: kept4Top=${kept4Top} kept4Bot=${kept4Bot} ratio=${ratio4.toFixed(2)}`);

// 3. Finding #3: soft.js must NOT collapse k===8 and k===10 onto a single zero-thickness cone r = 4.5 - 3*hh
assert(!/k\s*===\s*8\s*\|\|\s*k\s*===\s*10/.test(softSrc), 'soft.js must separate k===8 (star topper dust) and k===10 (volumetric fireflies)');

// 4. Finding #4: player.js useCanvas() must remove webglcontextlost listener and dispose old WebGL2 renderer
const playerSrc = load('player.js');
const useCanvasMatch = playerSrc.match(/function useCanvas\([^)]*\)\s*\{[\s\S]*?\n\}/);
assert(useCanvasMatch, 'useCanvas function not found in player.js');
assert(/removeEventListener\(['"]webglcontextlost['"]/.test(useCanvasMatch[0]), 'useCanvas() must remove webglcontextlost listener');
assert(/renderer\?\.\s*dispose\?\.\(\)/.test(useCanvasMatch[0]), 'useCanvas() must dispose prior WebGL2 renderer');

console.log(`PASS test-review-fixes: ratio2=${ratio2.toFixed(2)} ratio4=${ratio4.toFixed(2)}, all 4 Important fixes verified`);
