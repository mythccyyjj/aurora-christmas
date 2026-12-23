// Animated Aurora Gate backdrop: flowing Northern Lights curtains, dual starlight waves & faceted 6-point crystal star.
function auroraSky(canvas) {
  const seal = canvas.closest('#aurora-wish').querySelector('.seal');
  const ctx = canvas.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const PI = Math.PI, TAU = 2 * PI, { sin, cos, min, max, abs, exp, sqrt } = Math;
  const clamp = x => max(0, min(1, x));
  let seed = 202612;
  function random() { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; }
  function bell() { return random() + random() + random() + random() - 2; }
  function layer(w, h = w) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

  function halo(colors, spikes = false) {
    const r = spikes ? 128 : 48, c = layer(r * 2), g = c.getContext('2d');
    g.translate(r, r);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [stop, color] of colors) grad.addColorStop(stop, color);
    g.fillStyle = grad; g.fillRect(-r, -r, 2 * r, 2 * r);
    if (spikes) {
      for (let i = 0; i < 6; i++) {
        const len = i % 2 ? 78 : 126;
        const p = g.createLinearGradient(0, 0, len, 0);
        p.addColorStop(0, '#ffffff'); p.addColorStop(0.28, '#a6ecffcf'); p.addColorStop(1, '#58c8ff00');
        g.fillStyle = p; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(6, -1.1, len, 0);
        g.quadraticCurveTo(6, 1.1, 0, 5); g.fill(); g.rotate(PI / 3);
      }
    }
    return c;
  }

  const cyan  = halo([[0, '#ffffff'], [0.12, '#9bf0ffee'], [0.30, '#38c8ff66'], [0.58, '#2890ff1a'], [1, '#1860ff00']]);
  const gold  = halo([[0, '#fffdf0'], [0.12, '#ffe0a3ec'], [0.30, '#ffbe685c'], [0.58, '#e8904816'], [1, '#d0703000']]);
  const flare = halo([[0, '#ffffff'], [0.05, '#d6f8ff'], [0.14, '#7be0ffa6'], [0.34, '#5a6dff33'], [1, '#4040ff00']], true);
  const snow  = halo([[0, '#fff'], [0.12, '#def6ffed'], [0.28, '#9bd8ff52'], [0.54, '#78baff14'], [1, '#7cb2ef00']]);
  const haze  = halo([[0, '#d8f4ffb0'], [0.36, '#a6d8ff80'], [0.62, '#9e88ff30'], [1, '#5760c000']]);
  const glow  = halo([[0, '#72f0ffee'], [0.15, '#42b8ff8e'], [0.42, '#6c52ff38'], [0.72, '#4030c014'], [1, '#3020a000']]);

  function stamp(c, img, x, y, r, a) { c.globalAlpha = clamp(a); c.drawImage(img, x - r, y - r, r * 2, r * 2); }
  let w = 0, h = 0, dpr = 1, base, star, cx, cy, radius = 0, stars = [], flakes = [], dust = [], motifs = [];
  let frame = 0, last = 0, start = 0, dead = false;
  const grid = Float32Array.from({ length: 16384 }, random);
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let a = x - ix, b = y - iy; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b);
    const i = (ix + 128 * iy) & 16383;
    return ((1 - a) * grid[i] + a * grid[(i + 1) & 16383]) * (1 - b) +
      ((1 - a) * grid[(i + 128) & 16383] + a * grid[(i + 129) & 16383]) * b;
  }

  function space(g) {
    const f = min(1, 480 / max(w, h)), small = layer(max(1, w * f), max(1, h * f));
    const s = small.getContext('2d'), field = s.createImageData(small.width, small.height);
    let k = 0;
    for (let j = 0; j < small.height; j++) for (let i = 0; i < small.width; i++) {
      const u = i / small.width, v = j / small.height, x = (u - 0.5) * w / max(0.72 * h, 0.52 * w);
      let a = x * 3.8 + 8, b = v * 4.8 + x * 1.2 + 16, n = 0;
      for (let q = 0; q < 5; q++) {
        n += noise(a, b) * (0.52 * 2 ** (-q));
        const z = a * 1.78 + b * 1.12; b = b * 1.78 - a * 1.12; a = z;
      }
      // Subtle top aurora veil in emerald-cyan -> ice-blue -> aurora-violet
      const aurY = 0.22 + 0.08 * sin(u * 6.2 + 0.6) + 0.05 * cos(u * 11.4);
      const aurRibbon = exp(-((v - aurY) ** 2) * 34) * (0.35 + n * 1.45);
      const aurUpper = exp(-((v - (aurY - 0.09)) ** 2) * 28) * (0.3 + n * 1.2);
      const edge = (abs(u - 0.5) * 2) ** 1.35;
      const veil = (0.08 + edge * 0.45 + 0.25 * (1 - v)) * (0.16 + n * n * 2.4);
      const horizon = exp(-((v - 0.96) ** 2) * 18);
      field.data[k++] = min(255, 3 + veil * 6 + aurRibbon * 8 + aurUpper * 26 + horizon * 3);
      field.data[k++] = min(255, 8 + veil * 20 + aurRibbon * 46 + aurUpper * 16 + horizon * 12);
      field.data[k++] = min(255, 22 + veil * 42 + aurRibbon * 44 + aurUpper * 48 + horizon * 24);
      field.data[k++] = 255;
    }
    s.putImageData(field, 0, 0);
    g.drawImage(small, 0, 0, w, h);
  }

  function outside(x, y) {
    const a = abs(x - w * 0.5) / min(265, w * 0.49), b = (y - h * 0.54) / min(h * 0.36, 310);
    return 0.09 + 0.91 * clamp((a * a + b * b - 0.39) * 0.98);
  }

  function wave(side, t, v) {
    const narrow = clamp((1.2 - w / h) * 1.2);
    const x = t * w * (0.62 - 0.085 * narrow);
    const slope = side ? 0.255 : 0.21;
    const curve = 1.02 - (1 - t) ** 1.75 * (slope - 0.062 * narrow + 0.068 * sin(6.5 * t + side * 1.6 - 0.45));
    const fold = (0.072 - 0.026 * narrow) * (1 - 0.62 * t) * sin(t * 7.2 + side * 0.7 + 0.8);
    return [side ? w - x : x, h * (curve + fold * v)];
  }

  function backdrop() {
    base = layer(canvas.width, canvas.height);
    const g = base.getContext('2d'); g.scale(dpr, dpr);
    space(g); g.globalCompositeOperation = 'lighter';
    const area = w * h, n = min(4800, area / 360 + 360);
    stars = []; flakes = []; dust = [];
    for (let i = 0; i < n; i++) {
      const x = random() * w, y = random() * h, a = (0.18 + random() * 0.66) * outside(x, y);
      const r = 0.38 + 1.28 * random() ** 3;
      if (random() < 0.092) stars.push([x, y, r * 2.05, a, TAU * random(), random() < 0.28]);
      else stamp(g, random() < 0.24 ? gold : random() < 0.65 ? cyan : snow, x, y, r, a);
    }
    const count = min(460, area / 3900 + 82);
    for (let i = 0; i < count; i++) {
      const depth = random() ** 3;
      flakes.push([random() * w, random() * (h + 60), depth, TAU * random(), 0.26 + random() * 0.62]);
    }
    for (let side = 0; side < 2; side++) {
      const total = min(9000, 1750 + w * 3.5);
      for (let i = 0; i < total; i++) {
        const t = random(), v = sin(random() * TAU) * (0.15 + 0.81 * random());
        const [x, y] = wave(side, t, v);
        const dy = bell() * (i % 6 ? 1.8 : 11) * (0.26 + 1 - t);
        const a = (1 - t) ** 0.58 * (0.14 + 0.66 * random());
        stamp(g, random() < 0.26 ? gold : random() < 0.80 ? cyan : snow, x, y + dy, 0.72 + random() ** 3 * 2.8, a);
        if (i % 11 === 0) stamp(g, glow, x, y + dy, 8 + 23 * random(), a * 0.085);
      }
      for (let j = 0; j < 5; j++) {
        const v = [-0.88, -0.51, -0.26, 0.41, 0.84][j];
        g.beginPath();
        for (let i = 0; i <= 100; i++) {
          const [x, y] = wave(side, i * 0.01, v);
          if (!i) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.strokeStyle = j % 2 ? '#ffe0a8' : '#7ae8ff';
        g.lineWidth = 0.56; g.globalAlpha = 0.18 + (j % 2) * 0.14; g.stroke();
        for (let i = 0; i < min(950, w * 0.66 + 172); i++) {
          const t = random(), [x, y] = wave(side, t, v);
          stamp(g, j % 2 ? gold : cyan, x, y + bell() * 0.92, 1.25 + random() * 1.5, (1 - t) * 0.52);
        }
      }
      for (let i = 0; i < 92; i++) dust.push([side, random(), bell() * 0.46, random() * TAU, random()]);
    }
  }

  function makeStar() {
    const r = radius;
    star = layer(6 * r * dpr);
    const g = star.getContext('2d');
    g.translate(star.width / 2, star.height / 2); g.scale(dpr, dpr); g.globalCompositeOperation = 'lighter';
    stamp(g, glow, 0, 0, 2.9 * r, 0.52);
    // 6-pointed diamond ice crystal star
    const tips = Array.from({ length: 12 }, (_, i) => {
      const k = (i % 2 ? 0.38 : 1) * r;
      return [k * sin(i * PI / 6), -k * cos(i * PI / 6)];
    });
    motifs = [];
    for (let k = 0; k < 12; k++) {
      const [x, y] = tips[k], [u, v] = tips[(k + 1) % 12];
      g.fillStyle = k % 2 ? '#80d8ff' : '#d8f6ff'; g.globalAlpha = k % 2 ? 0.08 : 0.20;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.lineTo(u, v); g.closePath(); g.fill();
      const size = clamp(r / 45) * 0.62 + 0.48;
      for (let i = 0; i < max(150, r * 4.5); i++) {
        const f = random(), d = i % 3 ? sqrt(random()) : 1;
        const X = (x + (u - x) * f) * d + bell() * 0.45, Y = (y + (v - y) * f) * d + bell() * 0.45;
        const a = i % 3 ? (k % 2 ? 0.28 : 0.54) : 0.95;
        stamp(g, i % 5 === 0 ? gold : cyan, X, Y, (1.02 + random() ** 2 * 1.55) * size, a * (0.42 + random() * 0.58));
        if (i % 7 === 0) stamp(g, glow, X, Y, size * 6.0, a * 0.26);
        if (i % 21 === 0) motifs.push([X, Y, random() * TAU, size]);
      }
      g.strokeStyle = '#e8fbff'; g.globalAlpha = 0.80; g.lineWidth = 0.85;
      g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
      if (!(k % 2)) {
        g.globalAlpha = 0.58; g.lineWidth = 0.65; g.beginPath(); g.moveTo(x, y); g.lineTo(0, 0); g.stroke();
      }
    }
    // Delicate diamond orbital halo around the 6-point crystal star
    g.strokeStyle = '#9beeff'; g.globalAlpha = 0.36; g.lineWidth = 0.9;
    g.beginPath(); g.ellipse(0, 0, r * 1.08, r * 0.36, -0.22, 0, TAU); g.stroke();
    for (let i = 0; i < 660; i++) {
      const d = r * (0.48 + random() ** 2 * 1.56), a = TAU * random();
      stamp(g, i % 4 === 0 ? gold : cyan, d * cos(a), d * sin(a), 0.8 + random() ** 3 * 1.7, random() * 0.44 * (1.12 - d / (2.1 * r)));
    }
  }

  function draw(t) {
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(base, 0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.globalCompositeOperation = 'lighter';
    // Living gently drifting aurora ribbons across upper sky
    for (let i = 0; i < 2; i++) {
      const ax = w * (0.28 + i * 0.44 + 0.09 * sin(t * 0.45 + i * 2.1));
      const ay = h * (0.16 + 0.04 * cos(t * 0.6 + i));
      const ag = ctx.createRadialGradient(ax, ay, 8, ax, ay, max(w, h) * 0.45);
      ag.addColorStop(0, i === 0 ? 'rgba(34,240,196,0.16)' : 'rgba(130,86,255,0.14)');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag; ctx.fillRect(0, 0, w, h * 0.58);
    }
    for (const [x, y, r, a, p, warm] of stars) {
      const tw = 0.55 + 0.44 * cos(p + t * (0.64 + r * 0.17));
      stamp(ctx, warm ? gold : cyan, x, y, r, a * tw);
      if (r > 2.2) stamp(ctx, flare, x, y, r * 3.2, a * tw ** 7);
    }
    for (const [side, s, v, p, z] of dust) {
      const t0 = (s + t * (0.024 + 0.02 * z)) % 1, [x, y] = wave(side, t0, v);
      const a = sin(t0 * PI) ** 0.36 * (0.52 + 0.46 * cos(p + 2 * t));
      stamp(ctx, z > 0.7 ? gold : cyan, x, y + sin(p + t) * 2, 1.7 + z * 2.7, a);
      if (z > 0.86) stamp(ctx, flare, x, y + sin(p + t) * 2, 14, a ** 4);
    }
    for (const [x0, y0, z, p, a] of flakes) {
      const x = x0 + (6 + z * 13) * sin(p + 0.6 * t) + 8 * sin(0.24 * t);
      const y = (y0 + t * (6 + 27 * z)) % (h + 60) - 30;
      stamp(ctx, z > 0.86 ? haze : snow, x, y, 1.2 + 3.2 * z + (z > 0.86 ? 10 * (z - 0.86) * 5 : 0),
        a * outside(x, y) * (0.72 + 0.27 * sin(t * 1.36 + p)) * (z > 0.86 ? 0.36 : 1));
    }
    if (radius < 1) return;
    const r = radius;
    ctx.save(); ctx.translate(cx, cy + min(r * 0.045, 2.25) * sin(1.36 * t));
    ctx.globalAlpha = 0.96; ctx.drawImage(star, -3 * r, -3 * r, 6 * r, 6 * r);
    for (const [x, y, p, s] of motifs) {
      const a = (0.5 + 0.5 * sin(t * 2.8 + p)) ** 5;
      stamp(ctx, cyan, x, y, s * 3.5, a * 0.92);
    }
    for (let i = 0; i < 6; i++) {
      const x = r * sin(i * TAU / 6), y = -r * cos(i * TAU / 6);
      const a = 0.5 + 0.5 * sin(2 * t + i * 2.09);
      stamp(ctx, flare, x, y, r * (0.45 + 0.20 * a), 0.60 + 0.36 * a);
    }
    stamp(ctx, glow, 0, 0, r * 0.78, 0.58 + 0.11 * cos(t * 2));
    stamp(ctx, flare, 0, 0, r * (1.02 + 0.13 * cos(t * 2)), 0.96);
    ctx.restore();
  }

  function update(now) {
    frame = 0;
    if (dead || document.hidden || !base || calm.matches) return;
    if (!last || now - last >= 32) { last = now; draw((now - start) * 0.001); }
    frame = requestAnimationFrame(update);
  }

  function resize() {
    cancelAnimationFrame(frame); frame = 0;
    if (dead || document.hidden) return;
    const b = canvas.getBoundingClientRect(), s = seal.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) return;
    const ratio = min(2.5, max(1.25, devicePixelRatio), sqrt(3100000 / (b.width * b.height)));
    const changed = !base || b.width !== w || b.height !== h || ratio !== dpr;
    if (changed) {
      w = b.width; h = b.height; dpr = ratio;
      canvas.width = Math.ceil(w * dpr); canvas.height = Math.ceil(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 62026; backdrop();
    }
    cx = s.left + s.width / 2 - b.left; cy = s.top + s.height / 2 - b.top;
    const r = min(s.width, s.height) * 0.5;
    if (changed || r !== radius) { radius = r; seed = 255; makeStar(); }
    if (!start) start = performance.now();
    draw(calm.matches ? 0 : (performance.now() - start) * 0.001);
    if (!calm.matches) frame = requestAnimationFrame(update);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas); ro.observe(seal); ro.observe(seal.parentElement);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', resize);
  calm.addEventListener('change', resize);
  resize();
  return () => {
    dead = true; cancelAnimationFrame(frame); ro.disconnect();
    document.removeEventListener('visibilitychange', resize);
    window.removeEventListener('resize', resize);
    calm.removeEventListener('change', resize);
    base = star = null; stars = flakes = dust = motifs = [];
  };
}
