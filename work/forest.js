// 800k-particle panoramic Aurora Crystal Wonderland scene generator.
function auroraScene(mark = null) {
  const TAU = Math.PI * 2, PI = Math.PI;
  const { sin, cos, exp, pow, sqrt, abs, max, min } = Math;
  let seed = 20261225;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const R = (a, b) => a + random() * (b - a);
  const G = () => random() + random() + random() - 1.5;
  const mix = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
  const mul = (a, q) => [a[0] * q, a[1] * q, a[2] * q];

  let data = new Float32Array(840000 * 12), used = 0;
  const counts = {};
  function pt(type, x, y, z, size, col, c = 0, d = 0) {
    if (used === data.length) {
      const bigger = new Float32Array(used * 2);
      bigger.set(data);
      data = bigger;
    }
    data[used++] = x; data[used++] = y; data[used++] = z; data[used++] = size;
    data[used++] = col[0]; data[used++] = col[1]; data[used++] = col[2]; data[used++] = type;
    data[used++] = random(); data[used++] = random(); data[used++] = c; data[used++] = d;
    counts[type] = (counts[type] || 0) + 1;
  }

  // Shared Aurora Crystal palette
  const deepTeal    = [0.025, 0.24, 0.36];
  const glacialTeal = [0.075, 0.56, 0.72];
  const iceCyan     = [0.34, 0.88, 1.00];
  const auroraMint  = [0.14, 0.96, 0.78];
  const frostWhite  = [0.90, 0.97, 1.00];
  const violet      = [0.64, 0.38, 1.00];
  const roseCrystal = [1.00, 0.62, 0.78];
  const champagne   = [1.00, 0.84, 0.52];
  const warmGold    = [1.00, 0.66, 0.24];

  // =========================================================================
  // 1. DEEP SKY: MILKY WAY STAR BAND + DEEP STARS + ICE CRESCENT MOON (kind -5)
  // =========================================================================
  for (let i = 0; i < 6500; i++) {
    const u = random(), q = random();
    const col = q < 0.62 ? [0.58, 0.84, 1.0] : q < 0.84 ? [0.78, 0.70, 1.0] : champagne;
    pt(-5, random(), random(), R(0.05, 0.95), 0.85 + u ** 5 * 2.9, mul(col, R(0.10, 0.62)), 0, random());
  }
  // Diagonal Milky Way ribbon sweeping from lower-left sky to upper-right sky
  for (let i = 0; i < 10000; i++) {
    const along = random();
    const across = G() * 0.145;
    const x = along;
    const y = 0.42 + 0.42 * along + 0.055 * sin(along * 7.2) + across;
    if (y < 0.18 || y > 1.02) continue;
    const densityFade = exp(-across * across * 38);
    const q = random();
    const col = q < 0.45 ? [0.46, 0.76, 1.0] : q < 0.76 ? [0.68, 0.54, 1.0] : q < 0.92 ? frostWhite : champagne;
    pt(-5, x, y, R(0.1, 0.9), 0.75 + random() ** 4 * 2.2, mul(col, R(0.07, 0.36) * (0.4 + 0.6 * densityFade)), 0.15, random());
  }
  // Sculpted glowing ice crescent moon (tagged c > 0.5; shader maps local (dx,dy) aspect-correctly)
  for (let i = 0; i < 5500; i++) {
    const isHalo = i >= 4700;
    if (isHalo) {
      const a = R(0, TAU), r = R(0.085, 0.22);
      pt(-5, r * cos(a), r * sin(a), 0.8, R(1.2, 3.0), mul(iceCyan, R(0.06, 0.22) * (1 - (r - 0.085) / 0.15)), 1.0, 0.1);
      continue;
    }
    // Sample crescent disk: inside R=0.095, outside shadow circle centered at (-0.036, 0.022) of radius 0.082
    let x = 0, y = 0, ok = false;
    for (let tries = 0; tries < 16; tries++) {
      const rimBias = random() < 0.32;
      const a = R(0, TAU), r = rimBias ? R(0.086, 0.095) : sqrt(random()) * 0.095;
      x = r * cos(a); y = r * sin(a);
      const sd = Math.hypot(x + 0.034, y - 0.022);
      if (sd > 0.080) { ok = true; break; }
    }
    if (!ok) continue;
    const edgeGlow = exp(-((Math.hypot(x, y) - 0.093) ** 2) * 3200);
    const col = mix(iceCyan, frostWhite, 0.55 + 0.45 * edgeGlow);
    pt(-5, x, y, 0.9, R(1.15, 2.35), mul(col, R(0.32, 0.92) * (0.65 + 0.55 * edgeGlow)), 1.0, 0.9);
  }

  // =========================================================================
  // 2. FLOATING AURORA CURTAIN DUST FILAMENTS (kind -4, 24,000 particles)
  // =========================================================================
  for (let i = 0; i < 24000; i++) {
    const band = i % 3; // 3 depth curtains across the polar sky
    const u = R(-1.05, 1.05);
    const v = random(); // vertical position along curtain [0=bright lower rim, 1=fading upper rays]
    const verticalPower = pow(1 - v, 1.65) * smoothstepJS(0, 0.08, v);
    const col = v < 0.34
      ? mix(auroraMint, iceCyan, v / 0.34)
      : mix(iceCyan, v < 0.72 ? violet : roseCrystal, (v - 0.34) / 0.66);
    pt(-4, u, v, band, R(1.2, 3.1), mul(col, R(0.14, 0.54) * verticalPower), band * 0.33, random());
  }

  function smoothstepJS(e0, e1, x) {
    const t = max(0, min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // =========================================================================
  // 3. DISTANT 3D PANORAMA: ALPINE PEAKS + CRYSTAL CASTLE + 8 PINES (kind -3)
  // =========================================================================
  function ridgeHeight(x) {
    // Dramatic symmetrical-yet-organic alpine peaks framed around the tree
    let h = -3.65;
    const peaks = [
      [-13.5, 4.6, 2.8], [-9.2, 4.2, 2.5], [-5.4, 3.55, 1.95], [-2.85, 2.35, 1.55],
      [ 0.15, 1.65, 2.1], [ 3.05, 2.75, 1.7], [ 5.85, 3.95, 2.05], [ 9.8, 4.5, 2.6], [14.0, 4.8, 2.9]
    ];
    for (const [cx, amp, w] of peaks) {
      const d = abs(x - cx) / w;
      h += amp * exp(-d * d * 1.15);
    }
    h += 0.24 * sin(x * 1.9) + 0.14 * cos(x * 4.1);
    return h;
  }
  // 3A. Alpine Snow Peaks (42,000 particles) with crisp silvery-cyan illuminated ridges
  for (let i = 0; i < 42000; i++) {
    const x = R(-16.0, 16.0);
    const zLayer = random() < 0.52 ? R(-12.4, -10.2) : R(-10.0, -8.2);
    const topY = ridgeHeight(x) + (zLayer < -10.1 ? 0.62 : -0.14);
    const crestBias = random() < 0.42;
    const drop = crestBias ? pow(random(), 3.6) * 0.40 : pow(random(), 1.35) * max(0.3, topY + 3.85);
    const y = topY - drop;
    const snowRim = exp(-drop * 4.2);
    const col = mix([0.10, 0.28, 0.58], mix(iceCyan, frostWhite, 0.72), snowRim * 0.92);
    const dim = zLayer < -10.1 ? 0.64 : 0.88;
    pt(-3, x + 0.04 * G(), y + 0.035 * G(), zLayer + 0.08 * G(),
      R(1.25, 2.55) + snowRim * 0.75, mul(col, R(0.28, 0.88) * dim), 0.1, snowRim);
  }

  // 3B. Fairy-Tale Multi-Spire Crystal Castle (left-rear bluff) & Alpine Spire Pavilion (right-rear bluff)
  // Positioned at x = -2.85 and +3.25 so BOTH frame the tree cleanly in 9:16 portrait AND 16:9 desktop!
  const castleX = -2.85, castleZ = -9.45, castleY = -3.18;
  function castleTower(ox, oz, baseY, rad, bodyH, spireH, pts, hasWindows = true) {
    const cx = ox, cz = oz;
    for (let i = 0; i < pts; i++) {
      const q = random();
      if (q < 0.46) {
        const a = R(0, TAU), h = random(), rib = (i % 6 === 0);
        const ang = rib ? Math.floor(random() * 8) * TAU / 8 : a;
        const y = baseY + h * bodyH;
        const col = rib ? mix(iceCyan, frostWhite, 0.78) : mix([0.18, 0.44, 0.84], iceCyan, h * 0.65);
        pt(-3, cx + rad * cos(ang), y, cz + rad * sin(ang), R(1.15, 2.3), mul(col, rib ? R(0.68, 1.2) : R(0.32, 0.72)), 0.3, h);
      } else if (q < 0.84) {
        const h = random(), a = R(0, TAU), r = rad * 1.16 * (1 - h);
        const col = mix(iceCyan, h > 0.68 ? frostWhite : violet, h * 0.8);
        pt(-3, cx + r * cos(a), baseY + bodyH + h * spireH, cz + r * sin(a),
          R(1.15, 2.4), mul(col, R(0.45, 1.05) * (0.68 + 0.48 * h)), 0.35, h);
      } else if (hasWindows) {
        // Distinct tall Gothic arched warm-golden windows (discrete window bays, not continuous bands!)
        const bay = (Math.floor(random() * 3) - 1) * 0.46;
        const row = Math.floor(random() * 2);
        const wa = bay + R(-0.075, 0.075);
        const wy = baseY + bodyH * (0.28 + row * 0.36) + R(-0.11, 0.11);
        pt(-3, cx + (rad + 0.025) * sin(wa), wy, cz + (rad + 0.025) * cos(wa),
          R(1.6, 2.85), mul(mix(warmGold, champagne, random()), R(0.82, 1.38)), 0.6, 1.0);
      } else {
        const a = R(0, TAU);
        pt(-3, cx + rad * 1.08 * cos(a), baseY + bodyH, cz + rad * 1.08 * sin(a), R(1.3, 2.3), mul(frostWhite, 0.9), 0.3, 1);
      }
    }
    pt(-3, cx, baseY + bodyH + spireH + 0.06, cz, 5.2, mul(champagne, 1.45), 0.8, 1.0);
  }
  castleTower(castleX,        castleZ,        castleY,        0.36, 1.55, 1.38, 3900, true);
  castleTower(castleX - 0.58, castleZ + 0.12, castleY - 0.08, 0.24, 1.18, 0.96, 2400, true);
  castleTower(castleX + 0.58, castleZ + 0.08, castleY - 0.06, 0.25, 1.24, 1.00, 2500, true);
  castleTower(castleX - 0.28, castleZ - 0.30, castleY + 0.12, 0.20, 1.42, 1.16, 1900, false);
  castleTower(castleX + 0.30, castleZ - 0.28, castleY + 0.10, 0.19, 1.36, 1.08, 1800, false);
  // Right-rear Alpine Crystal Observatory / Chapel Spire (balances 9:16 portrait & 16:9 landscape!)
  castleTower(3.15, -9.65, -3.22, 0.28, 1.22, 1.18, 2900, true);
  for (let i = 0; i < 600; i++) {
    const u = R(-0.62, 0.62), h = random();
    const isGate = abs(u) < 0.13 && h < 0.58;
    const col = isGate ? mix(warmGold, champagne, random()) : mix(glacialTeal, frostWhite, h * 0.72);
    pt(-3, castleX + u, castleY - 0.04 + h * 0.72, castleZ + 0.29, R(1.2, 2.4),
      mul(col, isGate ? R(0.88, 1.35) : R(0.36, 0.74)), isGate ? 0.6 : 0.3, h);
  }

  // 3C. 8 Distant Luminous Frosted Pines flanking the valley (20,000 particles)
  const distantPines = [
    [-4.65, -7.4, -3.52, 2.45, 0.84],
    [-2.10, -8.2, -3.50, 2.05, 0.72],
    [-6.50, -8.4, -3.40, 2.85, 0.98],
    [-9.20, -9.2, -3.25, 3.15, 1.08],
    [ 2.35, -7.8, -3.52, 2.25, 0.78],
    [ 4.15, -7.2, -3.48, 2.70, 0.94],
    [ 6.40, -8.3, -3.38, 2.98, 1.04],
    [ 9.10, -9.0, -3.25, 3.20, 1.10]
  ];
  for (const [px, pz, py, ph, pr] of distantPines) {
    for (let i = 0; i < 2500; i++) {
      const h = random(), tier = (h * 6) % 1;
      const rad = pr * (1 - h * 0.92) * (0.45 + 0.55 * (1 - tier)) * sqrt(random());
      const a = R(0, TAU);
      const tip = smoothstepJS(0.52, 1.0, rad / max(0.08, pr * (1 - h * 0.9)));
      const col = mix(glacialTeal, mix(iceCyan, frostWhite, tip * 0.82), 0.28 + 0.52 * h + 0.22 * tip);
      pt(-3, px + rad * cos(a), py + h * ph, pz + rad * sin(a),
        R(1.15, 2.55), mul(col, R(0.28, 0.78)), 0.2, h);
    }
  }

  // =========================================================================
  // 4. POLAR SNOWFIELD & FROZEN LAKE SHORE CRYSTALS (kind -2, 46,000 particles)
  // =========================================================================
  for (let i = 0; i < 46000; i++) {
    const x = R(-14.5, 14.5), z = R(-9.5, 6.2);
    const lakeDist = Math.hypot(x * 0.52, (z - 2.6) * 0.85);
    const inLake = lakeDist < 2.25;
    if (inLake && random() < 0.72) continue; // Keep foreground ice-lake clean so shader mirror reflections pop!
    const h = -3.80 + 0.025 * G() + 0.12 * sin(x * 0.85 + z * 1.1) * sin(z * 0.55) + 0.022 * abs(x);
    const q = random(), light = 0.16 + 0.84 * pow(random(), 3);
    const cPick = random();
    const col = cPick < 0.72 ? [0.34, 0.78, 1.0] : cPick < 0.90 ? frostWhite : cPick < 0.96 ? violet : champagne;
    pt(-2, x, h, z, 1.35 + q * q * 2.55, mul(col, light * (inLake ? 0.42 : 0.92)), random(), inLake ? 1 : 0);
  }

  // =========================================================================
  // 5. DUAL-LAYER ROTATING STAR-ORBIT MAGIC RING (kind -1, 34,000 particles)
  // =========================================================================
  // Outer ring (r ≈ 3.12, clockwise, with hexagram geometry ticks) + Inner ring (r ≈ 2.22, counter-clockwise)
  for (let i = 0; i < 20000; i++) {
    const a = R(0, TAU), v = random(), b = R(0, TAU);
    const s = (random() < 0.22 ? 0.48 : 0.095) * G();
    const r = 3.12 + 0.13 * sin(6 * a) + 0.11 * cos(3 * a + b * 0.2) + s;
    const y = -3.70 + 0.04 * cos(b) + 0.055 * sin(3 * a) + 0.11 * G() * abs(s);
    const col = random() < 0.58 ? iceCyan : random() < 0.84 ? frostWhite : auroraMint;
    pt(-1, r * sin(a), y, r * cos(a), 1.18 + 2.35 * v ** 4, mul(col, R(0.18, 0.72)), a, 0.2);
  }
  // Hexagram rune chords etched inside outer magic ring
  for (let tri = 0; tri < 2; tri++) {
    for (let e = 0; e < 3; e++) {
      const a0 = (tri * 60 + e * 120) * PI / 180;
      const a1 = (tri * 60 + (e + 1) * 120) * PI / 180;
      const r = 3.04;
      for (let i = 0; i < 550; i++) {
        const u = random();
        const x = r * (sin(a0) * (1 - u) + sin(a1) * u) + 0.025 * G();
        const z = r * (cos(a0) * (1 - u) + cos(a1) * u) + 0.025 * G();
        pt(-1, x, -3.72 + 0.015 * G(), z, R(1.1, 2.2), mul(mix(iceCyan, champagne, 0.35), R(0.22, 0.65)), u * TAU, 0.2);
      }
    }
  }
  // Inner counter-rotating champagne-silver stardust whorl
  for (let i = 0; i < 10700; i++) {
    const a = R(0, TAU), v = random(), b = R(0, TAU);
    const s = (random() < 0.2 ? 0.34 : 0.08) * G();
    const r = 2.22 + 0.10 * sin(3 * a) + s;
    const y = -3.66 + 0.035 * cos(b) + 0.06 * G() * abs(s);
    const col = random() < 0.55 ? champagne : random() < 0.85 ? frostWhite : roseCrystal;
    pt(-1, r * sin(a), y, r * cos(a), 1.15 + 2.25 * v ** 4, mul(col, R(0.16, 0.68)), a, 0.8);
  }

  // =========================================================================
  // 6. FROSTED SILVER TRUNK & INNER GLOWING CRYSTAL CORE (kind 0, 8,000)
  // =========================================================================
  for (let i = 0; i < 8000; i++) {
    const h = random(), a = R(0, TAU);
    const isCore = i >= 4200;
    const r = (1 - h * 0.92) * (isCore ? (0.28 + 0.14 * random()) : (0.16 + 0.06 * random()));
    const col = isCore ? mix(auroraMint, iceCyan, h) : mix([0.24, 0.34, 0.52], champagne, 0.32 * random());
    pt(0, sin(a) * r, -3.74 + h * 6.85, cos(a) * r, R(1.1, 3.4), mul(col, isCore ? R(0.16, 0.52) : R(0.22, 0.72)), h, isCore ? 1 : 0);
  }

  // =========================================================================
  // 7. HERO 16-LEVEL FROSTED CRYSTAL CHRISTMAS TREE (kind 1, ~335,000)
  // =========================================================================
  const lampSpots = [], ornamentSpots = [], icicleSpots = [];
  const levels = 16;
  const baseY = -3.14;
  for (let k = 0; k < levels; k++) {
    const t = k / levels, h = 1 - t;
    const Y = baseY + 6.46 * t;
    const r = 0.15 + 2.74 * pow(h, 0.95);
    const n = Math.round(9 + 14 * h), phase = k * 2.38 + random();
    for (let j = 0; j < n; j++) {
      const theta = (j + R(-0.26, 0.26)) * TAU / n + phase;
      const span = r * R(0.87, 1.04);
      const drift = R(-0.13, 0.13), lean = R(-0.12, 0.12);
      const lift = R(0.75, 1.22) * (0.35 + 0.65 * h);
      const tip = R(0.06, 0.31) * (0.45 + h * 0.55);
      const oy = Y + R(-0.10, 0.10), S = sin(theta), C = cos(theta);
      const sway = R(0, TAU);
      function branch(u, side = 0, dy = 0) {
        const radial = span * (0.07 + 0.93 * u);
        const lateral = drift * span * u * u + 0.04 * sin(u * 8 + sway) * u + side;
        const y = oy + lift * max(0, 1 - u) ** 1.65 + tip * u ** 6 + lean * u + 0.036 * sin(10 * u + sway) + dy;
        return [radial * S + lateral * C, y, radial * C - lateral * S];
      }
      const branches = Math.round(11 + 21 * span);
      const shade = R(0.62, 1.24);
      for (let b = 0; b < branches; b++) {
        const u = 0.08 + 0.92 * (b + random()) / branches;
        const hand = (b % 2) * 2 - 1;
        const length = (0.085 + 0.118 * span) * R(0.64, 1.26) * (0.32 + 0.95 * (1 - u ** 3));
        const vert = R(-0.24, 0.74), wing = R(0.34, 0.95) * hand;
        const tufts = 7 + Math.round(length * 12);
        const hue = random();
        const baseCol = mix(deepTeal, hue > 0.72 ? auroraMint : glacialTeal, R(0.28, 0.80));
        const frost = random() < 0.38;
        const tipCol = mix(hue > 0.75 ? auroraMint : iceCyan, frostWhite, frost ? R(0.62, 1.0) : R(0.18, 0.55));
        const brightness = shade * R(0.50, 1.22) * (0.50 + 0.50 * u);
        for (let l = 0; l < tufts; l++) {
          const f = (l + random()) / tufts, along = f * length, u1 = u + along * 0.68 / (0.35 + span);
          const side = wing * along, dy = along * (vert + f * 0.30);
          const [x, y, z] = branch(u1, side, dy);
          const points = 2 + (random() < 0.45 ? 1 : 0);
          for (let m = 0; m < points; m++) {
            const e = random(), sg = (m === 0 ? -1 : 1) * R(0.3, 1);
            const w = (0.052 + 0.044 * h) * (1 - 0.42 * f) * e;
            const dx = w * (S + sg * C), dz = w * (C - sg * S), dy1 = w * R(-0.70, 1.48);
            let col = mix(baseCol, tipCol, f * f * (0.5 + 0.5 * e));
            const spark = random();
            let extraSize = 0;
            if (spark > 0.955) {
              // 4.5% diamond dispersion micro-sparks (white, champagne-gold, rose-pink, aurora violet)
              const sp = random();
              const prism = sp < 0.36 ? frostWhite : sp < 0.68 ? champagne : sp < 0.86 ? roseCrystal : violet;
              col = mix(col, prism, R(0.60, 0.96));
              extraSize = 1.25;
            }
            pt(1, x + dx + 0.019 * G(), y + dy1 + 0.019 * G(), z + dz + 0.019 * G(),
              R(1.78, 3.68) + extraSize, mul(col, brightness * R(0.42, 1.22)), u, f);
          }
          if (random() < 0.0092 && u > 0.34) lampSpots.push([x, y + 0.026, z]);
        }
      }
      if (j % 2 === k % 2 && k < 14) {
        const q = R(0.75, 0.98);
        const [x, y, z] = branch(q);
        ornamentSpots.push([x, y, z, theta, k]);
      } else if (k < 12 && j % 3 === 0) {
        const [ix, iy, iz] = branch(R(0.84, 0.99));
        icicleSpots.push([ix, iy, iz, theta]);
      }
    }
  }
  // Frosted crystal spire apex
  for (let i = 0; i < 4800; i++) {
    const h = random(), a = R(0, TAU), r = 0.31 * pow(h, 0.92) * random();
    pt(1, r * sin(a), 3.38 - h * 0.96 + 0.11 * G(), r * cos(a),
      R(1.15, 3.0), mul(mix(iceCyan, frostWhite, random() ** 2.5), R(0.24, 0.92)), 0.85, random());
  }

  // =========================================================================
  // 8. DUAL COUNTER-WINDING AURORA STARLIGHT RIBBONS (kind 2, 62,000)
  // =========================================================================
  // Strand 0-3 (d < 4): clockwise ice-blue & diamond-white primary aurora ribbon
  for (let i = 0; i < 36000; i++) {
    const u = random(), w = random(), b = R(0, TAU);
    const strand = Math.floor(R(0, 4)), band = w < 0.52;
    const v = band ? (strand - 1.5) * 0.026 + 0.0055 * G() : G() * (w < 0.82 ? 0.075 : 0.25);
    const spread = band ? 0.0085 * G() : G() * (w < 0.82 ? 0.115 : 0.34);
    const col = mul(mix(iceCyan, frostWhite, random() ** 1.3), band ? R(0.32, 0.74) : R(0.28, 0.96));
    pt(2, u, v, spread, band ? R(1.55, 2.68) : 1.25 + random() ** 3 * 3.0, col, b, strand);
  }
  // Strand 4-7 (d >= 4): counter-clockwise champagne-rose-gold & violet silk ribbon
  for (let i = 0; i < 26000; i++) {
    const u = random(), w = random(), b = R(0, TAU);
    const strand = 4 + Math.floor(R(0, 4)), band = w < 0.50;
    const v = band ? (strand - 5.5) * 0.024 + 0.0055 * G() : G() * (w < 0.82 ? 0.07 : 0.22);
    const spread = band ? 0.0085 * G() : G() * (w < 0.82 ? 0.11 : 0.30);
    const colBase = mix(mix(violet, roseCrystal, u), champagne, random() ** 1.4);
    const col = mul(colBase, band ? R(0.30, 0.72) : R(0.26, 0.92));
    pt(2, u, v, spread, band ? R(1.50, 2.55) : 1.20 + random() ** 3 * 2.8, col, b, strand);
  }

  // =========================================================================
  // 9. SIX 3D LUMINOUS CRYSTAL GIFT BOXES + ICICLE TASSELS (kind 3) & BAUBLES (4)
  // =========================================================================
  const giftSpecs = [
    { ang: 0.32, dist: 1.62, w: 0.62, h: 0.54, d: 0.62, yaw: 0.40, boxCol: iceCyan,     ribCol: champagne },
    { ang: 1.35, dist: 1.98, w: 0.54, h: 0.66, d: 0.50, yaw: 1.10, boxCol: violet,      ribCol: frostWhite },
    { ang: 2.38, dist: 1.56, w: 0.72, h: 0.46, d: 0.58, yaw: 0.15, boxCol: roseCrystal, ribCol: champagne },
    { ang: 3.46, dist: 2.04, w: 0.58, h: 0.58, d: 0.58, yaw: 0.78, boxCol: auroraMint,  ribCol: frostWhite },
    { ang: 4.52, dist: 1.68, w: 0.66, h: 0.50, d: 0.54, yaw: 1.42, boxCol: champagne,   ribCol: iceCyan },
    { ang: 5.54, dist: 2.12, w: 0.52, h: 0.62, d: 0.52, yaw: 0.55, boxCol: [0.30, 0.64, 1.0], ribCol: roseCrystal }
  ];
  for (const gb of giftSpecs) {
    const cx = sin(gb.ang) * gb.dist, cz = cos(gb.ang) * gb.dist;
    const by = -3.72;
    const cy = cos(gb.yaw), sy = sin(gb.yaw);
    const toWorld = (lx, ly, lz) => [cx + lx * cy - lz * sy, by + ly, cz + lx * sy + lz * cy];
    const hw = gb.w * 0.5, hd = gb.d * 0.5;
    // Box faces + crisp glowing crystal edges (3,400 pts per box, randomized faces so decimation never drops a face)
    for (let i = 0; i < 3400; i++) {
      const face = Math.floor(random() * 6);
      const u = R(-1, 1), v = R(-1, 1);
      let lx = 0, ly = 0, lz = 0, isEdge = false;
      if (face === 0)      { lx = u * hw; ly = (v * 0.5 + 0.5) * gb.h; lz =  hd; isEdge = abs(u) > 0.88 || abs(v) > 0.88; }
      else if (face === 1) { lx = u * hw; ly = (v * 0.5 + 0.5) * gb.h; lz = -hd; isEdge = abs(u) > 0.88 || abs(v) > 0.88; }
      else if (face === 2) { lx =  hw; ly = (v * 0.5 + 0.5) * gb.h; lz = u * hd; isEdge = abs(u) > 0.88 || abs(v) > 0.88; }
      else if (face === 3) { lx = -hw; ly = (v * 0.5 + 0.5) * gb.h; lz = u * hd; isEdge = abs(u) > 0.88 || abs(v) > 0.88; }
      else if (face === 4) { lx = u * hw; ly = gb.h; lz = v * hd; isEdge = abs(u) > 0.88 || abs(v) > 0.88; }
      else                 { lx = u * hw; ly = 0.02; lz = v * hd; isEdge = abs(u) > 0.88 || abs(v) > 0.88; }
      const isRibbon = (abs(lx) < gb.w * 0.11) || (abs(lz) < gb.d * 0.11);
      const [wx, wy, wz] = toWorld(lx, ly, lz);
      const col = isRibbon ? gb.ribCol : isEdge ? mix(gb.boxCol, frostWhite, 0.58) : gb.boxCol;
      const energy = isRibbon ? R(0.62, 1.12) : isEdge ? R(0.55, 0.98) : R(0.20, 0.54);
      pt(3, wx + 0.0025 * G(), wy + 0.0025 * G(), wz + 0.0025 * G(),
        R(1.05, 2.05) + (isRibbon ? 0.30 : 0), mul(col, energy), gb.ang, 1.0);
    }
    // Luminous 3D ribbon bow on top of gift box (950 pts per box, randomized loops so decimation keeps all 4 loops)
    for (let i = 0; i < 950; i++) {
      const loop = Math.floor(random() * 4);
      const t = R(0, TAU);
      const bowAng = loop * PI * 0.5 + 0.25;
      const rLoop = 0.15 * sin(t * 0.5);
      const lx = cos(bowAng) * rLoop * 1.45;
      const lz = sin(bowAng) * rLoop * 1.45;
      const ly = gb.h + 0.14 * abs(sin(t)) + 0.02;
      const [wx, wy, wz] = toWorld(lx, ly, lz);
      pt(3, wx + 0.006 * G(), wy + 0.006 * G(), wz + 0.006 * G(),
        R(1.3, 2.4), mul(mix(gb.ribCol, frostWhite, 0.35), R(0.55, 1.15)), gb.ang, 1.0);
    }
  }

  // Hanging crystal icicle tassels along outer branches (~4,500 particles)
  const icicleChoice = icicleSpots.slice(0, 75);
  for (const [ix, iy, iz, a] of icicleChoice) {
    const len = R(0.18, 0.44);
    for (let i = 0; i < 60; i++) {
      const u = i / 60;
      const rad = 0.018 * (1 - u);
      const ca = R(0, TAU);
      const col = mix(frostWhite, iceCyan, u);
      pt(3, ix * 1.02 + rad * cos(ca), iy - u * len, iz * 1.02 + rad * sin(ca),
        R(1.1, 2.2) * (1.15 - 0.5 * u), mul(col, R(0.45, 1.05)), a, 0.0);
    }
  }

  // Chromatic Prism Crystal Baubles (kind 4) + silver clasps (kind 3)
  const baublePalette = [
    [0.24, 0.84, 1.00],  // glacial sapphire
    [0.98, 0.56, 0.74],  // rose crystal
    [0.72, 0.46, 1.00],  // amethyst prism
    [1.00, 0.82, 0.46],  // champagne crystal
    [0.86, 0.96, 1.00]   // pearl diamond
  ];
  const balls = [];
  for (const [x, y, z, a, k] of ornamentSpots) {
    const dia = R(0.125, 0.245) * (1 - 0.028 * k);
    const strLen = R(0.06, 0.18);
    const cy = y - dia * 0.47 - strLen, cx = x * 1.018, cz = z * 1.018;
    if (balls.some(p => Math.hypot(cx - p[0], cy - p[1], cz - p[2]) < 0.30)) continue;
    balls.push([cx, cy, cz]);
    const color = baublePalette[Math.floor(random() * baublePalette.length)];
    for (let i = 0; i < 16; i++) {
      pt(3, cx, cy + dia * 0.46 + i * strLen / 16, cz, i < 5 ? dia * 16 : 1.38, mul(frostWhite, R(0.55, 1.05)), a, 0.0);
    }
    pt(4, cx, cy, cz, dia * 116, color, a, random());
  }

  // Diamond micro-lamps & hanging snowflake glints (kind 5)
  for (const [x, y, z] of lampSpots) {
    const q = random();
    const color = q < 0.38 ? frostWhite : q < 0.68 ? iceCyan : q < 0.84 ? champagne : q < 0.94 ? roseCrystal : auroraMint;
    pt(5, x, y, z, R(2.3, 5.4), mul(color, R(0.70, 1.25)), random(), random());
  }
  // Dual ribbon chaser comet sparks (kind 6)
  for (let i = 0; i < 600; i++) {
    const second = i >= 320;
    const col = second ? mix(roseCrystal, champagne, random()) : mix(iceCyan, frostWhite, random());
    pt(6, random(), G() * 0.072, G() * 0.09, R(1.6, 4.1), col, R(0, TAU), (second ? 4 : 0) + random() * 4);
  }

  // =========================================================================
  // 10. DUAL COUNTER-ROTATING 6-POINTED DIAMOND CRYSTAL STAR TOPPER (kind 7,8,9)
  // =========================================================================
  const starY = 3.74;
  const hexVertex = (j, R0, R1) => {
    const a = TAU * j / 12, r = j % 2 === 0 ? R0 : R1;
    return [r * sin(a), r * cos(a)];
  };
  // Outer 6-pointed cut crystal star (9,500 particles, d < 0.5)
  for (let i = 0; i < 9500; i++) {
    const j = Math.floor(R(0, 12)), u = random(), v = random();
    const edge = v < 0.56, ray = v > 0.92;
    const a = hexVertex(j, 0.56, 0.21), b = hexVertex(j + 1, 0.56, 0.21);
    const q = ray ? random() : edge ? (random() < 0.74 ? 1 : 0.88) : sqrt(random()) * 0.88;
    const uUse = ray ? 0.006 * G() : u;
    const [x, y] = mul(mix(a, b, uUse), q);
    const col = mix(iceCyan, frostWhite, R(0.25, 0.96));
    const shade = edge || ray ? 0.84 : j % 2 ? 0.38 : 0.16;
    pt(7, x + 0.005 * G(), starY + y + 0.005 * G(), (1 - q) * 0.20, R(1.3, 2.7), mul(col, shade), q, 0.2);
  }
  // Inner counter-rotating champagne-gold 6-pointed core star + tilted mini orbital halo (4,500 particles, d >= 0.5)
  for (let i = 0; i < 3000; i++) {
    const j = Math.floor(R(0, 12)), u = random(), edge = random() < 0.65;
    const a = hexVertex(j, 0.30, 0.115), b = hexVertex(j + 1, 0.30, 0.115);
    const q = edge ? 1 : sqrt(random()) * 0.9;
    const [x, y] = mul(mix(a, b, u), q);
    const col = mix(champagne, frostWhite, R(0.2, 0.85));
    pt(7, x + 0.004 * G(), starY + y + 0.004 * G(), (1 - q) * 0.14, R(1.2, 2.4), mul(col, edge ? 0.9 : 0.38), q, 0.75);
  }
  for (let i = 0; i < 1500; i++) {
    const a = R(0, TAU), r = 0.62 + 0.03 * G();
    pt(7, r * cos(a), starY + r * 0.28 * sin(a), r * 0.42 * sin(a),
      R(1.1, 2.3), mul(mix(iceCyan, champagne, 0.4 + 0.4 * sin(a * 3)), R(0.32, 0.85)), a / TAU, 0.92);
  }
  // Radiating topper stardust (kind 8, 1,800 particles)
  for (let i = 0; i < 1800; i++) {
    const a = R(0, TAU), d = random();
    const col = random() < 0.65 ? iceCyan : champagne;
    pt(8, 0.08 + 0.78 * d, d * 0.32, a, R(1.0, 3.1), mul(col, 0.85 - 0.48 * d), d, random());
  }
  // Topper diffraction flares (kind 9, 13 points: center + 6 outer tips + 6 inner tips)
  pt(9, 0, starY, 0.20, 210, [0.85, 0.96, 1.0]);
  for (let j = 0; j < 6; j++) {
    const [ox, oy] = hexVertex(j * 2, 0.56, 0.21);
    pt(9, ox, starY + oy, 0.02, R(44, 72), mix(iceCyan, frostWhite, 0.65), 1, j);
    const [ix, iy] = hexVertex(j * 2 + 1, 0.30, 0.115);
    pt(9, ix, starY + iy, 0.05, R(24, 38), champagne, 1, j + 6);
  }

  // =========================================================================
  // 11. RISING AURORA FIREFLIES (10), BOKEH SNOW (11), 5 SHOOTING STARS (12)
  // =========================================================================
  for (let i = 0; i < 5000; i++) {
    const s = random(), q = random();
    const col = q < 0.48 ? auroraMint : q < 0.78 ? iceCyan : q < 0.92 ? champagne : roseCrystal;
    pt(10, random(), random(), R(0.08, 0.96), 1.05 + 2.4 * s * s, mul(col, R(0.24, 0.95)), random(), random());
  }
  for (let i = 0; i < 3600; i++) {
    const s = random(), q = random();
    const col = q < 0.14 ? champagne : q < 0.24 ? [0.76, 0.74, 1.0] : mix([0.62, 0.88, 1.0], [0.98, 1.0, 1.0], random());
    pt(11, random(), random(), s, s < 0.90 ? R(1.1, 3.2) + s * s * 2.8 : R(6.5, 23), mul(col, R(0.40, 0.92)), random(), random());
  }
  // 5 staggered dual-color shooting stars (300 pts each = 1,500)
  for (let i = 0; i < 1500; i++) {
    const meteor = Math.floor(i / 300);
    const col = meteor % 2 === 0 ? mix(iceCyan, frostWhite, random()) : mix(champagne, frostWhite, random());
    pt(12, (i % 300) / 300, meteor, G(), R(1.8, 3.6), col, meteor * 0.2, random());
  }

  // =========================================================================
  // 12. AURORA ICE PHOENIX, BUTTERFLIES, WAKE & SIGNATURE (kind 13..18)
  // =========================================================================
  auroraPhoenix(pt, random, mark);

  return { data: data.subarray(0, used), counts };
}
