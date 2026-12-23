// Aurora Ice Phoenix, 5 aurora tail ribbons, 2 companion crystal butterflies, stardust wake & signature.
function auroraPhoenix(pt, random, mark = null) {
  const R = (a, b) => a + random() * (b - a);
  const G = () => random() + random() + random() - 1.5;
  const { PI, cos, sin, sqrt, max, min, abs } = Math;
  const mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
  const mul = (c, q) => [c[0] * q, c[1] * q, c[2] * q];

  // Polar crystal + aurora + champagne palette
  const pearl = [0.92, 0.98, 1.0];
  const iceCyan = [0.36, 0.90, 1.0];
  const auroraMint = [0.16, 0.96, 0.78];
  const glacialBlue = [0.22, 0.62, 1.0];
  const violet = [0.68, 0.42, 1.0];
  const roseGold = [1.0, 0.70, 0.76];
  const champagne = [1.0, 0.86, 0.56];

  const sigGrain = () => {
    const q = random();
    return q < 0.45 ? pearl : q < 0.78 ? champagne : iceCyan;
  };

  function dot(k, x, y, bone, weight, scale = 1, ink = pearl) {
    const col = typeof ink === 'function' ? ink() : ink;
    pt(k, x, y, bone, R(1.18, 2.35) * scale, mul(col, weight), random(), random());
  }

  // Smooth filled profile between lower & upper curves along x
  function shape(bone, keys, amount, energy = 1, ink = pearl) {
    const knot = (i, j) => keys[max(0, min(keys.length - 1, i))][j];
    for (let i = 0; i < amount; i++) {
      const x = R(keys[0][0], keys[keys.length - 1][0]);
      let j = 0;
      while (j < keys.length - 2 && x > keys[j + 1][0]) j++;
      const u = (x - keys[j][0]) / (keys[j + 1][0] - keys[j][0]);
      const interp = col => {
        const a = knot(j - 1, col), b = knot(j, col), c = knot(j + 1, col), d = knot(j + 2, col);
        return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
      };
      const low = interp(1), high = interp(2);
      const side = cos(2 * PI * random());
      const y = (high + low) * 0.5 + side * (high - low) * 0.5;
      const rim = abs(side) ** 10;
      const col = typeof ink === 'function' ? ink((x - keys[0][0]) / (keys[keys.length - 1][0] - keys[0][0]), rim) : ink;
      dot(13, x + 0.008 * G(), y + 0.011 * G(), bone, energy * R(0.28, 1.08) * (0.34 + 0.82 * rim), 0.94, col);
    }
  }

  // Luminous feather/plume beam along a polyline of [x, y, halfWidth]
  function beam(bone, points, rate = 260, power = 1, ink = pearl, scale = 0.92) {
    for (let j = 1; j < points.length; j++) {
      const [x0, y0, w0] = points[j - 1], [x1, y1, w1] = points[j];
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
      if (L < 1e-4) continue;
      const count = Math.ceil(L * rate * (1 + 2.0 * (w0 + w1)));
      for (let i = 0; i < count; i++) {
        const u = random(), w = (1 - u) * w0 + u * w1, side = cos(2 * PI * random());
        const s = w * side + 0.005 * G();
        const tGlobal = (j - 1 + u) / (points.length - 1);
        const col = typeof ink === 'function' ? ink(tGlobal, abs(side)) : ink;
        dot(13, x0 + dx * u + s * dy / L, y0 + dy * u - s * dx / L, bone,
          R(0.32, 1.15) * power * (0.48 + 0.52 * abs(side) ** 6), scale, col);
      }
    }
  }

  // Layered wing feather fan attached to a wing bone (local +x along spar, feathers trail toward -y/-x)
  function featherFan(bone, count, span, lenBase, lenTip, sweepBack, power, colFn) {
    for (let f = 0; f < count; f++) {
      const frac = count === 1 ? 0.5 : f / (count - 1);
      const sx = frac * span;
      const flen = lenBase + (lenTip - lenBase) * frac;
      const bend = sweepBack * (0.7 + 0.5 * frac);
      const pts = [
        [sx, 0.02, 0.042],
        [sx - bend * 0.35, -flen * 0.34, 0.056],
        [sx - bend * 0.78, -flen * 0.72, 0.038],
        [sx - bend * 1.12, -flen, 0.006]
      ];
      beam(bone, pts, 510, power * (0.82 + 0.26 * frac), (u, rim) => colFn(frac, u, rim), 0.9);
    }
  }

  // --- 1. TORSO (bone 0): Sleek luminous phoenix body ---
  shape(0, [
    [-1.02, -0.05,  0.07],
    [-0.74, -0.17,  0.22],
    [-0.36, -0.25,  0.34],
    [ 0.08, -0.26,  0.36],
    [ 0.45, -0.17,  0.31],
    [ 0.70, -0.03,  0.22],
    [ 0.78,  0.06,  0.14]
  ], 9800, 1.02, (u, rim) => mix(mix(iceCyan, pearl, 0.35 + 0.45 * u), champagne, rim * 0.38));

  // Breast filigree highlight curves
  beam(0, [[-0.88, 0.02, 0.025], [-0.35, -0.18, 0.032], [0.25, -0.19, 0.035], [0.68, 0.02, 0.022]], 420, 1.15,
    u => mix(iceCyan, champagne, u));
  beam(0, [[-0.85, 0.06, 0.02], [-0.25, 0.28, 0.03], [0.35, 0.30, 0.03], [0.68, 0.16, 0.02]], 400, 1.05,
    u => mix(glacialBlue, pearl, u));

  // --- 2. NECK (bone 1) & HEAD + REGAL CREST (bone 2) ---
  shape(1, [
    [-0.08, -0.07, 0.13],
    [ 0.12, -0.02, 0.19],
    [ 0.32,  0.12, 0.30],
    [ 0.50,  0.25, 0.42]
  ], 3400, 1.02, u => mix(iceCyan, pearl, 0.4 + 0.5 * u));
  beam(1, [[-0.04, 0.03, 0.022], [0.18, 0.09, 0.024], [0.46, 0.32, 0.018]], 460, 1.12, pearl);

  // Head & sculpted beak
  shape(2, [
    [-0.12, -0.08, 0.16],
    [ 0.06, -0.11, 0.19],
    [ 0.24, -0.07, 0.14],
    [ 0.42, -0.03, 0.05],
    [ 0.54, -0.05, 0.00]
  ], 2400, 1.08, u => u > 0.65 ? champagne : pearl);
  // Flowing 3-plume aurora crown crest sweeping gracefully backward
  beam(2, [[0.06, 0.14, 0.022], [-0.14, 0.30, 0.020], [-0.42, 0.36, 0.016], [-0.74, 0.29, 0.005]], 540, 1.25,
    u => mix(pearl, champagne, u));
  beam(2, [[0.02, 0.11, 0.018], [-0.20, 0.22, 0.016], [-0.52, 0.21, 0.012], [-0.82, 0.12, 0.004]], 480, 1.12,
    u => mix(iceCyan, violet, u));
  beam(2, [[-0.02, 0.06, 0.014], [-0.24, 0.11, 0.012], [-0.54, 0.06, 0.004]], 420, 1.0,
    u => mix(auroraMint, champagne, u));

  // --- 3. NEAR WING (bones 3-6 primary spar & feathers, 7-10 secondary fans) ---
  const nearWingCol = (frac, u, rim) => {
    const base = mix(pearl, iceCyan, min(1, u * 0.9 + 0.15));
    const tip = mix(base, frac > 0.65 ? champagne : violet, max(0, (u - 0.52) * 1.65));
    return mix(tip, pearl, rim * 0.32);
  };
  // Bright structural leading edge spar across bones 3..6
  for (const [b, len, w] of [[3, 0.86, 0.068], [4, 0.88, 0.055], [5, 0.84, 0.042], [6, 0.96, 0.026]]) {
    beam(b, [[0, 0, w], [len * 0.5, 0.03, w * 0.85], [len, 0, w * 0.6]], 560, 1.18,
      u => mix(pearl, champagne, b === 6 ? u : u * 0.35), 0.96);
  }
  featherFan(3, 6, 0.82, 0.58, 0.78, 0.28, 0.98, nearWingCol);
  featherFan(4, 7, 0.86, 0.76, 1.04, 0.36, 1.04, nearWingCol);
  featherFan(5, 8, 0.82, 0.96, 1.24, 0.45, 1.10, nearWingCol);
  // Dramatic fanned primary tip feathers on bone 6
  for (let f = 0; f < 7; f++) {
    const q = f / 6;
    const tx = 0.25 + q * 0.98;
    const ty = -0.18 - (1 - q) * 0.72;
    beam(6, [[q * 0.38, 0.01, 0.032], [tx * 0.62, ty * 0.45, 0.034], [tx, ty, 0.005]], 480, 1.16,
      u => mix(mix(pearl, iceCyan, u * 0.7), q > 0.45 ? champagne : auroraMint, u * u));
  }
  // Lush secondary feather plumes (bones 7-10)
  featherFan(7, 4, 0.68, 0.48, 0.64, 0.22, 0.84, (f, u) => mix(glacialBlue, auroraMint, u));
  featherFan(8, 4, 0.72, 0.56, 0.74, 0.28, 0.86, (f, u) => mix(iceCyan, violet, u));
  featherFan(9, 4, 0.66, 0.58, 0.76, 0.32, 0.88, (f, u) => mix(iceCyan, champagne, u * u));
  featherFan(10, 3, 0.54, 0.52, 0.66, 0.28, 0.88, (f, u) => mix(pearl, roseGold, u));

  // --- 4. FAR WING (bones 11-18, cooler slightly softer ice-violet depth) ---
  const farWingCol = (frac, u) => mix(mix(glacialBlue, iceCyan, 0.5), violet, min(1, u * 0.85 + frac * 0.25));
  for (const [b, len, w] of [[11, 0.82, 0.056], [12, 0.84, 0.046], [13, 0.80, 0.036], [14, 0.88, 0.022]]) {
    beam(b, [[0, 0, w], [len * 0.5, 0.025, w * 0.82], [len, 0, w * 0.55]], 440, 0.84,
      u => mix(iceCyan, violet, u * 0.5), 0.90);
  }
  featherFan(11, 5, 0.76, 0.52, 0.68, 0.24, 0.74, farWingCol);
  featherFan(12, 5, 0.80, 0.66, 0.88, 0.30, 0.78, farWingCol);
  featherFan(13, 6, 0.76, 0.80, 1.02, 0.38, 0.82, farWingCol);
  for (let f = 0; f < 6; f++) {
    const q = f / 5;
    const tx = 0.24 + q * 0.92, ty = -0.15 - (1 - q) * 0.62;
    beam(14, [[q * 0.35, 0.01, 0.026], [tx * 0.6, ty * 0.45, 0.028], [tx, ty, 0.005]], 380, 0.86,
      u => mix(iceCyan, q > 0.5 ? champagne : violet, u));
  }
  featherFan(15, 3, 0.60, 0.44, 0.56, 0.20, 0.66, farWingCol);
  featherFan(16, 3, 0.64, 0.48, 0.62, 0.24, 0.68, farWingCol);
  featherFan(17, 3, 0.58, 0.50, 0.64, 0.26, 0.70, farWingCol);
  featherFan(18, 2, 0.48, 0.46, 0.56, 0.24, 0.72, farWingCol);

  // --- 5. FIVE FLOWING AURORA TAIL RIBBONS (bones 19-38) ---
  const tailPalettes = [
    [auroraMint, iceCyan],
    [iceCyan, glacialBlue],
    [pearl, champagne],
    [glacialBlue, violet],
    [violet, roseGold]
  ];
  const tailLens = [0.86, 0.98, 1.12, 0.96, 0.82];
  for (let r = 0; r < 5; r++) {
    const [cA, cB] = tailPalettes[r];
    for (let seg = 0; seg < 4; seg++) {
      const slot = 19 + r * 4 + seg;
      const step = tailLens[r] * (1 - seg * 0.08);
      const w0 = (r === 2 ? 0.088 : 0.068) * (1 - seg * 0.16);
      const w1 = w0 * 0.82;
      const segFade = 1.08 - seg * 0.12;
      // Silk ribbon core extending from 0 to -step
      beam(slot, [
        [0, 0, w0],
        [-step * 0.35, 0.025 * (r - 2), w0 * 0.94],
        [-step * 0.72, -0.02 * (r - 2), w1 * 0.92],
        [-step, 0, seg === 3 ? 0.012 : w1]
      ], r === 2 ? 840 : 680, segFade, u => mix(cA, cB, (seg + u) / 4), 0.92);
      // Shimmering feather eye / diamond flourish at ribbon tip (seg === 3)
      if (seg === 3) {
        const tipX = -step;
        for (let k = 0; k < 380; k++) {
          const a = 2 * PI * random(), rad = sqrt(random());
          const ex = tipX + 0.22 * rad * cos(a) - 0.14;
          const ey = 0.11 * rad * sin(a);
          dot(13, ex, ey, slot, R(0.45, 1.25) * (0.45 + 0.65 * rad ** 4), 0.95, rad > 0.75 ? champagne : cB);
        }
      }
    }
  }

  // --- 6. TWO COMPANION SWALLOWTAIL CRYSTAL BUTTERFLIES (bones 39-44) ---
  function crystalButterfly(base, cMain, cEdge) {
    // Slender glowing body + delicate twin curved antennae
    beam(base, [[-0.26, 0, 0.028], [0.24, 0, 0.026]], 400, 1.15, pearl, 0.88);
    beam(base, [[0.22, 0.02, 0.008], [0.38, 0.14, 0.006], [0.46, 0.22, 0.004]], 260, 1.0, cEdge, 0.72);
    beam(base, [[0.22, -0.02, 0.008], [0.38, -0.14, 0.006], [0.46, -0.22, 0.004]], 260, 1.0, cEdge, 0.72);
    // Distinct sweeping forewing (larger, angled forward-out) + graceful hindwing (smaller, sweeping back)
    for (let side = 0; side < 2; side++) {
      const sgn = side === 0 ? 1 : -1;
      const b = base + 1 + side;
      for (let i = 0; i < 650; i++) {
        // Forewing lobe
        const t = R(0.05, PI * 0.95), rim = random() < 0.36;
        const r = rim ? R(0.90, 1.0) : sqrt(random());
        const fx = (0.04 + 0.52 * sin(t) * (0.75 + 0.35 * cos(t))) * r;
        const fy = (0.10 + 0.62 * sin(t * 0.92)) * r * sgn;
        dot(13, fx, fy, b, R(0.45, 1.18) * (rim ? 1.3 : 0.72), 0.86, rim ? cEdge : mix(pearl, cMain, r));
      }
      for (let i = 0; i < 380; i++) {
        // Hindwing lobe with swallowtail taper
        const t = R(0.08, PI * 0.92), rim = random() < 0.36;
        const r = rim ? R(0.90, 1.0) : sqrt(random());
        const hx = (-0.06 - 0.42 * sin(t)) * r;
        const hy = (0.06 + 0.38 * sin(t)) * r * sgn;
        dot(13, hx, hy, b, R(0.42, 1.12) * (rim ? 1.25 : 0.68), 0.84, rim ? cEdge : mix(cMain, violet, r * 0.6));
      }
    }
  }
  crystalButterfly(39, iceCyan, champagne);
  crystalButterfly(42, violet, roseGold);

  // --- 7. HERO GLINT ACCENTS (kind = 14): Eyes, crown, wingtips, tail jewels, butterflies ---
  pt(14, 0.16, 0.05, 2, 11.5, [0.04, 0.16, 0.28], 1);       // dark sapphire eye pupil
  pt(14, 0.18, 0.06, 2, 26, iceCyan, 0);                     // eye crystal glint
  pt(14, 0.54, -0.05, 2, 34, champagne, 0);                  // beak star glint
  pt(14, -0.74, 0.29, 2, 38, champagne, 0);                  // crown crest tip star
  pt(14, -0.82, 0.12, 2, 30, iceCyan, 0);
  // Primary wingtip glints (near & far)
  for (const [x, y, b, col, sz] of [
    [1.23, -0.18, 6, champagne, 46], [0.95, -0.45, 6, pearl, 36], [0.64, -0.68, 6, iceCyan, 32],
    [0.82, 0.02, 5, pearl, 34], [0.85, 0.02, 4, iceCyan, 30], [0.82, 0.02, 3, pearl, 28],
    [1.16, -0.15, 14, iceCyan, 34], [0.88, -0.40, 14, violet, 28], [0.78, 0.02, 13, pearl, 26],
    [0.45, 0.02, 0, pearl, 32], [-0.45, 0.08, 0, iceCyan, 28]
  ]) pt(14, x, y, b, sz, col, 0);
  // 5 aurora tail jewel tips
  for (let r = 0; r < 5; r++) {
    const tipSlot = 19 + r * 4 + 3;
    const tipX = -tailLens[r] * 0.76 - 0.16;
    pt(14, tipX, 0, tipSlot, r === 2 ? 48 : 34, r === 2 ? champagne : tailPalettes[r][1], 0);
    pt(14, -tailLens[r] * 0.4, 0, 19 + r * 4 + 1, 24, tailPalettes[r][0], 0);
  }
  // Companion butterfly glints
  for (const [b, col] of [[39, champagne], [40, iceCyan], [41, pearl], [42, roseGold], [43, violet], [44, pearl]]) {
    pt(14, 0.08, 0, b, 28, col, 0);
  }

  // --- 8. WING STARDUST & WIDE AURORA WAKE (kind = 15, ~22,000 particles) ---
  const wakeBones = [4, 5, 6, 12, 13, 14, 22, 26, 30, 34, 38];
  for (let i = 0; i < 22000; i++) {
    const wake = i >= 9500;
    const bone = wake ? 0 : wakeBones[i % wakeBones.length];
    const u = random(), spread = G();
    const h = random();
    const col = h < 0.30 ? auroraMint : h < 0.62 ? iceCyan : h < 0.84 ? violet : h < 0.94 ? champagne : roseGold;
    pt(15, u, spread, bone, R(1.15, 3.25), mul(col, R(0.45, 1.10)), wake ? 1 : 0, random());
  }

  // --- 9. SIGNATURE / UPLOADED LOGO (kind = 16), FLANKING STARS (17), RISING DUST (18) ---
  const ink = mark ? '' : atob(goldInk);
  const rail = mark ? max(1.0, mark.halfWidth + 0.27) : 2.64;
  if (mark) {
    const { coords, weight } = mark;
    for (let i = 0; i < coords.length; i += 2) {
      pt(16, coords[i] + 0.0035 * G(), coords[i + 1] + 0.0035 * G(), 0,
        R(1.25, 2.02) * weight, mul(sigGrain(), R(0.55, 1.08)), random(), random());
    }
  }
  for (let i = 0; i < ink.length; i += 4) {
    const glyph = ink.charCodeAt(i), y = ink.charCodeAt(i + 1), l = ink.charCodeAt(i + 2), r = ink.charCodeAt(i + 3);
    for (let j = l; j < r; j += 0.92) {
      if (random() > 0.82) continue;
      const x = (glyph - 2) * 1.01 + (j - 120) * 0.00483;
      const vy = (123 - y) * 0.00483;
      pt(16, x + 0.003 * G(), vy + 0.003 * G(), glyph, R(1.25, 1.98), mul(sigGrain(), R(0.55, 1.08)), random(), random());
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 550; i++) {
      const u = random(), x = side * (rail + min(0.95, 3.34 - rail) * u);
      const col = u < 0.45 ? pearl : mix(iceCyan, champagne, u);
      pt(16, x, 0.024 + 0.01 * G(), 2 + 2 * side, R(1.35, 2.4), mul(col, 0.72 * (1 - u)), random(), random());
    }
    pt(17, side * (rail - 0.014), 0.024, 0, 56, pearl, 0, random());
  }
  for (let i = 0; i < 3200; i++) {
    const x = R(-3.2, 3.2);
    const col = random() < 0.6 ? iceCyan : random() < 0.85 ? pearl : champagne;
    pt(18, x, 0.72 * G(), 0, 1.05 + random() ** 3 * 2.55, mul(col, R(0.22, 0.75)), random(), random());
  }
}
