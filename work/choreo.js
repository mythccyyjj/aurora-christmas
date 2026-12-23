// Aurora Ice Phoenix flight path & 48-bone articulated wing/tail/butterfly rig.
const PHOENIX = { scale: 0.62, duration: 8.4, tailSegs: 4 };

function skyPath(x, hw) {
  const n = x / hw;
  return -1.48 + 1.62 * n - 0.36 * Math.cos(Math.PI * n);
}

function skySlope(x, hw) {
  const n = x / hw;
  return (1.62 + 0.36 * Math.PI * Math.sin(Math.PI * n)) / hw;
}

// Bones:
// 0: torso | 1: neck | 2: head+crest
// 3-6: near wing primary chain | 7-10: near wing secondary feather fans
// 11-14: far wing primary chain | 15-18: far wing secondary feather fans
// 19-38: 5 aurora tail ribbons (4 chained segments each)
// 39-41: companion crystal butterfly A (body, upper wing, lower wing)
// 42-44: companion crystal butterfly B (body, upper wing, lower wing)
// 45: unused | 46: [px, py, teamScale, phoenixX] | 47: [wingCenterX, wingCenterY, tailMidX, tailMidY]
function phoenixFlight(visit, hw) {
  const { sin, cos, atan, min, max, PI } = Math;
  const tau = PI * 2;
  const out = new Float32Array(48 * 4);
  const m = min(1.45, max(1.0, hw / 4.2));
  const S = PHOENIX.scale * m;

  // Sweep from off-screen left to well past off-screen right so trailing ribbons clear cleanly.
  const px = -hw - 1.35 * m + (2 * hw + 7.2 * m) * (visit / PHOENIX.duration);
  const bob = 0.14 * m * sin(visit * 3.1 - 0.5);
  const py = skyPath(px, hw) + bob;
  const slopeAng = atan(skySlope(px, hw));
  const pitch = slopeAng + 0.08 * sin(visit * 3.1 + 0.25);

  function setBone(idx, x, y, ang, scale = S) {
    out.set([x, y, cos(ang) * scale, sin(ang) * scale], idx * 4);
  }
  function at(idx, lx, ly) {
    const j = idx * 4;
    return [out[j] + lx * out[j + 2] - ly * out[j + 3], out[j + 1] + lx * out[j + 3] + ly * out[j + 2]];
  }

  // 0: Torso
  setBone(0, px, py, pitch, S);

  // 1-2: Graceful S-curved neck & noble head/crest
  const neckAng = pitch + 0.22 + 0.08 * sin(visit * 3.1 - 0.4);
  const [nx, ny] = at(0, 0.56, 0.18);
  setBone(1, nx, ny, neckAng, S);
  const [hx, hy] = at(1, 0.48, 0.34);
  const headAng = pitch - 0.05 + 0.06 * sin(visit * 3.1 - 1.0);
  setBone(2, hx, hy, headAng, S);

  // Expressive Disney-timing wingbeat cycle (~1.12 Hz: powerful downstroke, graceful gliding upstroke)
  const flapPhase = visit * 1.12 * tau;
  const stroke = ph => sin(ph) - 0.18 * sin(2 * ph);

  // 3-6: Near wing (sweeps dramatically from high crest down past belly with smooth tip follow-through)
  const nearBase = at(0, 0.14, 0.22);
  const nw0 = pitch + 1.52 + 0.60 * stroke(flapPhase);
  const nw1 = nw0 - 0.26 + 0.38 * stroke(flapPhase - 0.52);
  const nw2 = nw1 - 0.30 + 0.36 * stroke(flapPhase - 1.10);
  const nw3 = nw2 - 0.22 + 0.30 * stroke(flapPhase - 1.68);
  setBone(3, nearBase[0], nearBase[1], nw0, S);
  const n1 = at(3, 0.86, 0);
  setBone(4, n1[0], n1[1], nw1, S);
  const n2 = at(4, 0.88, 0);
  setBone(5, n2[0], n2[1], nw2, S);
  const n3 = at(5, 0.84, 0);
  setBone(6, n3[0], n3[1], nw3, S);

  // 7-10: Near wing secondary feather curtains anchored along wing segments
  setBone(7, nearBase[0], nearBase[1], nw0 - 0.42, S);
  setBone(8, n1[0], n1[1], nw1 - 0.38, S);
  setBone(9, n2[0], n2[1], nw2 - 0.34, S);
  setBone(10, n3[0], n3[1], nw3 - 0.28, S);

  // 11-14: Far wing (raised heroic 3/4 silhouette above and slightly ahead of torso)
  const farBase = at(0, 0.34, 0.32);
  const fw0 = pitch + 1.18 + 0.45 * stroke(flapPhase + 0.38);
  const fw1 = fw0 - 0.16 + 0.33 * stroke(flapPhase - 0.20);
  const fw2 = fw1 - 0.22 + 0.29 * stroke(flapPhase - 0.78);
  const fw3 = fw2 - 0.18 + 0.25 * stroke(flapPhase - 1.36);
  setBone(11, farBase[0], farBase[1], fw0, S * 0.92);
  const f1 = at(11, 0.82, 0);
  setBone(12, f1[0], f1[1], fw1, S * 0.92);
  const f2 = at(12, 0.84, 0);
  setBone(13, f2[0], f2[1], fw2, S * 0.92);
  const f3 = at(13, 0.80, 0);
  setBone(14, f3[0], f3[1], fw3, S * 0.92);

  // 15-18: Far wing secondary feathers
  setBone(15, farBase[0], farBase[1], fw0 - 0.36, S * 0.92);
  setBone(16, f1[0], f1[1], fw1 - 0.32, S * 0.92);
  setBone(17, f2[0], f2[1], fw2 - 0.28, S * 0.92);
  setBone(18, f3[0], f3[1], fw3 - 0.24, S * 0.92);

  // 19-38: 5 long flowing aurora tail ribbons (4 chained segments each, extending along -x)
  const ribbonSpecs = [
    { offY:  0.14, spread:  0.34, len: 0.86, amp: 0.26, phase: 0.0 },
    { offY:  0.07, spread:  0.17, len: 0.98, amp: 0.24, phase: 0.75 },
    { offY:  0.00, spread:  0.00, len: 1.12, amp: 0.22, phase: 1.45 },
    { offY: -0.07, spread: -0.17, len: 0.96, amp: 0.25, phase: 2.15 },
    { offY: -0.14, spread: -0.33, len: 0.82, amp: 0.28, phase: 2.90 }
  ];
  let tailMidX = px - 1.5 * S, tailMidY = py;
  for (let r = 0; r < 5; r++) {
    const sp = ribbonSpecs[r];
    let [tx, ty] = at(0, -0.92, sp.offY);
    for (let seg = 0; seg < 4; seg++) {
      const slot = 19 + r * 4 + seg;
      const wave = sp.amp * (0.65 + 0.35 * seg) * sin(visit * 4.4 - seg * 0.95 - sp.phase);
      const ang = pitch + sp.spread * (1 - seg * 0.14) + wave;
      setBone(slot, tx, ty, ang, S);
      // Advance backward along local -x direction
      const step = sp.len * (1 - seg * 0.08);
      tx -= cos(ang) * S * step;
      ty -= sin(ang) * S * step;
      if (r === 2 && seg === 1) { tailMidX = tx; tailMidY = ty; }
    }
  }

  // 39-44: Two companion swallowtail crystal butterflies dancing near upper wing & tail wake
  const bSpecs = [
    { base: 39, dx: -1.45, dy:  1.35, freq: 5.4, ph: 0.0, sc: 0.62 },
    { base: 42, dx: -2.25, dy: -0.68, freq: 6.0, ph: 2.1, sc: 0.54 }
  ];
  for (const bs of bSpecs) {
    const bx = px + (bs.dx + 0.28 * sin(visit * 2.1 + bs.ph)) * m;
    const by = skyPath(bx, hw) + (bs.dy + 0.22 * cos(visit * 2.6 + bs.ph)) * m;
    const bang = atan(skySlope(bx, hw)) + 0.16 * sin(visit * 2.8 + bs.ph);
    const flutter = 0.42 * sin(visit * bs.freq * PI + bs.ph);
    setBone(bs.base, bx, by, bang, S * bs.sc);
    setBone(bs.base + 1, bx, by, bang + 0.22 + flutter, S * bs.sc);
    setBone(bs.base + 2, bx, by, bang - 0.22 - flutter, S * bs.sc);
  }

  // Meta slots for masking & signature reveal
  const wingCenter = at(4, 0.35, 0.1);
  out.set([px, py + 0.18 * m, m, px], 46 * 4);
  out.set([wingCenter[0], wingCenter[1], tailMidX, tailMidY], 47 * 4);
  return out;
}
