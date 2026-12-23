// Canvas 2D CPU fallback renderer when WebGL2 is unavailable or context is lost.
function canvasShow(canvas, data) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const surface = document.createElement('canvas'), paint = surface.getContext('2d', { alpha: false });
  const { sin, cos, sqrt, max, min, PI } = Math, tau = PI * 2, rgb = [];
  let size, w, h, f, pixels, sky;

  for (let i = 0; i < data.length; i += 12) {
    const k = Math.round(data[i + 7]);
    const stride = k === 1 ? 14 : k === -3 ? 12 : k === 2 || k === -2 || k === -4 || k === -5 ? 8
      : k === 13 || k === 15 ? 5 : k === 16 || k === 3 || k === -1 ? 4 : k === 0 ? 16 : k === 7 ? 5 : 1;
    if ((i / 12) % stride || k === 12) continue;
    const a = data[i + 8], b = data[i + 9], arm = Math.floor(a * 6), ang = arm * PI / 3 + PI * 0.5;
    const rArm = 0.25 + 2.6 * b;
    const side = (i % 24 === 0 ? 1 : -1), branch = ((i / 12) % 3 === 0);
    const fx = branch ? cos(ang) * 1.45 + cos(ang + side * PI / 3) * 0.95 * b : cos(ang) * rArm;
    const fy = (branch ? sin(ang) * 1.45 + sin(ang + side * PI / 3) * 0.95 * b : sin(ang) * rArm) + 0.22;
    rgb.push({
      x: data[i], y: data[i + 1], z: data[i + 2], size: data[i + 3], k,
      r: data[i + 4], g: data[i + 5], b: data[i + 6],
      a, beta: b, c: data[i + 10], d: data[i + 11], fx, fy, fz: (b - 0.5) * 0.4
    });
  }

  function resize(W, H) {
    w = surface.width = W; h = surface.height = H;
    f = min(h / 10.48, w / 7.15); size = f / 108;
    pixels = paint.createImageData(w, h);
    sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#040b24');
    sky.addColorStop(0.28, '#0b2b4a');
    sky.addColorStop(0.55, '#09223c');
    sky.addColorStop(1, '#020714');
  }

  function sprite(color, flare = false) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const p = c.getContext('2d'), g = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff'); g.addColorStop(0.10, color); g.addColorStop(0.28, color + '55'); g.addColorStop(1, color + '00');
    p.fillStyle = g; p.fillRect(0, 0, 128, 128);
    if (flare) {
      p.fillStyle = '#d6f7ffcc';
      p.translate(64, 64);
      for (let j = 0; j < 8; j++) {
        p.beginPath(); p.moveTo(-2, 0); p.lineTo(0, j % 2 ? 42 : 64); p.lineTo(2, 0); p.fill(); p.rotate(PI / 4);
      }
    }
    return c;
  }

  const cyan = sprite('#5ee7ff'), gold = sprite('#ffd48a'), violet = sprite('#a678ff'), star = sprite('#c9f6ff', true);
  function ease(a, b, q) { q = min(1, max(0, (q - a) / (b - a))); return q * q * (3 - 2 * q); }

  function frame(t, angle, tilt, wish, scale, visit, replay) {
    const hw = w / f * 0.5, pose = phoenixFlight(visit, hw), unveil = replay ? 1 : ease(0.10, 1.94, visit);
    const PX = pose[187], team = pose[186], flying = visit >= 0 && visit < 9.6;
    const v = pixels.data;
    v.fill(0);
    const ca = cos(angle), sa = sin(angle), ct = cos(tilt), st = sin(tilt), s = f * scale * (1 - 0.163 * unveil);

    // Polar night sky + soft northern lights veil
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const gx = w * (0.28 + i * 0.24 + 0.08 * sin(t + i * 1.9));
      const gy = h * (0.22 + i * 0.05 + 0.03 * cos(t * 1.3 + i));
      const ag = ctx.createRadialGradient(gx, gy, 10, gx, gy, max(w, h) * 0.42);
      ag.addColorStop(0, i === 0 ? 'rgba(25,220,180,0.22)' : i === 1 ? 'rgba(56,165,255,0.18)' : 'rgba(145,82,255,0.16)');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag; ctx.fillRect(0, 0, w, h * 0.65);
    }

    for (const p of rgb) {
      let { x, y, z, k, a, beta, d, r, g, b } = p;
      let lum = 0.48 + 0.52 * sin(t * (7 + ~~(a * 12)) + beta * 63) ** 2, q = 0;

      if (k >= 13) {
        if (k <= 15) {
          if (!flying) continue;
          const id = Math.round(z) * 4;
          const xx = k === 15 ? -0.18 : x, yy = k === 15 ? -0.04 : y;
          x = pose[id] + pose[id + 2] * xx - pose[id + 3] * yy;
          y = pose[id + 1] + pose[id + 3] * xx + pose[id + 2] * yy;
          if (k === 15) {
            const u = (p.x + visit * (0.72 + 0.42 * beta)) % 1;
            if (p.c < 0.5) { x -= u * (0.65 + a * 1.35); y += -0.26 * u + 0.25 * sin(PI * u); }
            else { x = PX - 0.65 * team - u * 7.6; y = skyPath(x, hw) - 0.24 * team + p.y * (0.07 + 0.42 * u); lum *= 1 - ease(8.6, 9.6, visit); }
            lum *= (1 - u) ** 2;
          }
        } else {
          const lag = replay && PX < x ? (x - PX) * 1.22 : PX - x;
          if (lag < 0.65 || visit < 0) continue;
          const closed = ease(0.7, 2.55, lag - 0.44 * a), fall = closed * closed * (3 - 2 * closed);
          const dx = x + 0.5 * (a - 0.5), dy = skyPath(x, hw) - 0.32 * team + 0.3 * (beta - 0.5);
          x = dx + (x - dx) * fall; y = dy + (y - 3.96 - dy) * fall;
          lum *= ease(0.65, 1.25, lag) * (0.35 + 0.65 * closed) * (k === 16 ? 1.7 : 0.6);
        }
        x = w * 0.5 + x * f; y = h * 0.5 - y * f;
      } else if (k === -5 || k === -4 || k === 11) {
        if (k === -5 && p.c > 0.5) {
          const aspect = w / max(1, h);
          x = w * (aspect < 0.85 ? 0.79 : 0.84) + x * h * 0.52;
          y = h * 0.13 - y * h * 0.52;
        } else if (k === -4) {
          x = w * (0.5 + x * 0.5);
          y = h * (0.42 - (0.14 + z * 0.08 + y * 0.26 + 0.05 * sin(x * 0.01 + t)));
          lum *= 0.45;
        } else {
          if (k === 11) { y = (y + t / tau * (1 + ~~(z * 2))) % 1; x += 0.03 * sin(t * 2 + a * 17); }
          x *= w; y *= h; lum *= k === 11 ? 0.65 : 0.5;
        }
      } else {
        if (k === -3) {
          const pAng = 0.10 * sin(angle), pc = cos(pAng), ps = sin(pAng);
          const qx = x * pc + z * ps; z = z * pc - x * ps; x = qx;
          lum *= 0.56;
        } else if (k === 1 || k === 3 || k === 4 || k === 5 || k === 0) {
          const qx = x * ca + z * sa; z = z * ca - x * sa; x = qx;
          lum *= 0.08 + 0.92 * ease(-0.22, 0.54, z / (Math.hypot(x, z) + 0.01));
          if (k === 1) lum *= 1.1;
        } else if (k === 2 || k === 6) {
          const sec = d >= 4;
          const ang = (sec ? -3.25 : 3.92) * tau * x + (sec ? 2.45 : 0.37) + (sec ? -angle : angle);
          const rad = 0.22 + 2.98 * (1 - x) + z;
          y += -3.28 + 6.62 * x; x = sin(ang) * rad; z = cos(ang) * rad;
          lum *= (0.08 + ease(-0.4, 0.22, cos(ang))) * 0.72;
        } else if (k === -1) {
          const dir = d < 0.5 ? 1 : -1.25;
          const m = x * cos(t * dir) - z * sin(t * dir); z = z * cos(t * dir) + x * sin(t * dir); x = m;
        } else if (k === -2) lum *= 0.26;
        else if (k === 8) {
          // Radiating topper stardust centered at star topper y = 3.74
          const ang = z + 2 * t, rad = (2 * t / tau + p.c) % 1;
          x = cos(ang) * rad * rad * 1.12; y = 3.74 + sin(ang) * rad * rad * 1.12 + 0.24 * rad; z = (a - 0.5) * rad;
          lum *= (1 - rad) * 0.65;
        } else if (k === 10) {
          // Volumetric rising dual-tone aurora fireflies matching crystal.js (no hollow cone outline artifact)
          const rad = Math.pow(Math.max(0, z), 1.55), ang = 11 * x + tau * a + t;
          const rise = (y + t / tau) % 1;
          const rr = 0.42 + 2.95 * (1 - rise) + 2.65 * rad;
          x = cos(ang) * rr + 0.18 * sin(rise * 22 + beta * 6);
          y = -3.68 + rise * 8.15;
          z = sin(ang) * rr;
          lum *= 0.40 * ease(0, 0.085, rise) * (1 - ease(0.72, 1, rise));
        }
        if (wish && k >= 0 && k <= 9) {
          q = ease(0.017 + 0.11 * a, 0.315 + 0.096 * beta, wish) * (1 - ease(0.59 + 0.106 * beta, 0.868 + 0.131 * a, wish));
          x += (p.fx - x) * q; y += (p.fy - y) * q; z += (p.fz - z) * q;
          r += (0.72 - r) * q; g += (0.94 - g) * q; b += (1.0 - b) * q;
        }
        const l = 17.8 * s / max(2.5, 17.8 - z * ct - y * st);
        x = w * 0.5 + x * l; y = h * 0.5 - (y * ct - z * st) * l - f * (0.245 + 0.78 * unveil);
      }

      if (x < 1 || y < 1 || x >= w - 2 || y >= h - 2) continue;
      if (k === 4 || k === 5 || k === 6 || k === 9 || k === 14 || k === 17 || (k === 11 && z > 0.88)) {
        const flare = k === 9 || k === 17 ? star : r > 0.85 && b < 0.7 ? gold : r > 0.6 && g < 0.55 ? violet : cyan;
        const radius = p.size * size * (k === 9 ? 0.52 * (1 - q) : k === 14 || k === 17 ? 0.48 : k === 4 ? 0.92 : k === 11 ? 0.65 : 2.6);
        ctx.globalAlpha = min(1, lum * (k === 11 ? 0.38 : 1.15));
        if (radius > 0.001) ctx.drawImage(flare, x - radius, y - radius, 2 * radius, 2 * radius);
        continue;
      }
      const ix = x | 0, iy = y | 0;
      const i0 = (ix + iy * w) * 4, dx = x - ix, dy = y - iy;
      const val = lum * (k === 1 ? 460 : k === -1 || k === 7 ? 320 : 240) * size * p.size * 0.5;
      for (let j = 0; j < 4; j++) {
        const wt = val * (j & 1 ? dx : 1 - dx) * (j > 1 ? dy : 1 - dy);
        const id = i0 + (j & 1) * 4 + (j > 1 ? w * 4 : 0);
        v[id] += r * wt; v[id + 1] += g * wt; v[id + 2] += b * wt; v[id + 3] = 255;
      }
    }
    paint.putImageData(pixels, 0, 0);
    ctx.globalAlpha = 1; ctx.drawImage(surface, 0, 0);
    ctx.globalAlpha = 0.72; ctx.filter = 'blur(4px)'; ctx.drawImage(surface, 0, 0);
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  }

  return { frame, resize, budget() {} };
}
