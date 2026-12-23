// Original 24-second seamless polar soundtrack: Celesta, Glass Harp, Cello Bass & Shimmer Chimes (Em <-> G major).
function createAuroraMusic(ctx) {
  const duration = 24, rate = 32000, size = duration * rate;
  let song, active;

  // Additive partial bank with independent modal decays and smooth envelope.
  function timbre(key, seconds, attack, partials) {
    const data = new Float32Array(Math.ceil(rate * seconds));
    const base = 2 * Math.PI * 440 * 2 ** ((key - 69) / 12) / rate;
    for (const [ratio, level, decay] of partials) {
      const fade = Math.exp(-1 / (rate * decay));
      const a = 2 * Math.cos(base * ratio) * fade;
      let prev = -level * Math.sin(base * ratio) / fade, cur = 0;
      for (let i = 0; i < data.length; i++) {
        data[i] += cur;
        const next = cur * a - prev * fade * fade;
        prev = cur;
        cur = next;
      }
    }
    for (let i = 0; i < data.length; i++) {
      const x = Math.min(1, i / (rate * attack), (data.length - i) / (rate * 0.18));
      data[i] *= x * x * (3 - 2 * x);
    }
    return { data, key };
  }

  function compose() {
    const buffer = ctx.createBuffer(2, size, rate);
    const L = buffer.getChannelData(0), R = buffer.getChannelData(1);

    // 1. Ice Celesta: crystal-clear bell lead with silvery upper shimmer
    const celesta = timbre(79, 2.8, 0.004, [
      [1, 0.90, 0.56], [1.0015, 0.16, 0.42], [2.001, 0.24, 0.24],
      [3.004, 0.09, 0.12], [4.01, 0.06, 0.08], [6.02, 0.04, 0.035]
    ]);
    // 2. Glass Harp / Crystal Bowl: slow-blooming ethereal sustained aurora harmonics
    const glass = timbre(67, 3.8, 0.36, [
      [0.999, 0.52, 2.1], [1.001, 0.50, 2.0], [2.002, 0.18, 1.35], [3.003, 0.07, 0.95]
    ]);
    // 3. Soft Harp Pluck: gentle sparkling inner arpeggio pulse
    const harp = timbre(64, 1.9, 0.008, [
      [1, 0.95, 0.38], [2.001, 0.30, 0.21], [3.005, 0.11, 0.13], [4.01, 0.05, 0.07]
    ]);
    // 4. Warm Bowed Cello Bass: deep Nordic horizon anchor
    const cello = timbre(40, 2.6, 0.065, [
      [1, 0.95, 0.95], [2, 0.42, 0.65], [3, 0.14, 0.42], [4, 0.05, 0.28]
    ]);
    // 5. High Ice Chime: tiny diamond sparkle accents
    const chime = timbre(88, 2.1, 0.003, [
      [1, 0.85, 0.44], [2.756, 0.22, 0.18], [5.404, 0.08, 0.06]
    ]);

    function play(voice, note, t, level, pan, length = 4) {
      const data = voice.data, step = 2 ** ((note - voice.key) / 12);
      const count = Math.min(Math.floor((data.length - 1) / step), Math.round(length * rate));
      const left = level * Math.sqrt(0.5 - pan * 0.5), right = level * Math.sqrt(0.5 + pan * 0.5);
      let k = Math.round(t * rate) % size;
      for (let j = 0; j < count; j++) {
        const pos = j * step, i = pos | 0;
        const val = (data[i] + (pos - i) * (data[i + 1] - data[i])) *
          Math.min(1, (count - j) / (rate * 0.32));
        L[k] += val * left;
        R[k] += val * right;
        if (++k === size) k = 0;
      }
    }

    // 16 bars × 1.5s = 24.0s exact seamless loop in E minor / G major (6 eighth-notes per bar, 6/8 lullaby).
    const score = [
      // Section A: Polar dawn over ice peaks (Em9 -> Cmaj7 -> Gmaj7 -> Dadd9)
      [[40, 55, 59, 64, 66], [79, 0, 78, 76, 0, 71]],
      [[36, 55, 60, 64, 67], [76, 0, 74, 71, 0, 0]],
      [[43, 55, 59, 62, 66], [74, 0, 76, 79, 0, 83]],
      [[38, 54, 57, 62, 64], [81, 0, 78, 74, 0, 0]],
      // Section A': Aurora rising (Em9 -> Cmaj7 -> Am9 -> B7sus4->B7)
      [[40, 55, 59, 64, 66], [79, 0, 83, 86, 0, 83]],
      [[36, 55, 60, 64, 67], [84, 0, 83, 79, 0, 76]],
      [[45, 55, 60, 64, 67], [79, 0, 76, 72, 0, 74]],
      [[35, 54, 59, 63, 66], [78, 0, 76, 75, 0, 0]],
      // Section B: Phoenix soaring in G major radiance (Cmaj7 -> D6 -> Bm7 -> Em9)
      [[36, 55, 60, 64, 67], [83, 0, 84, 86, 0, 83]],
      [[38, 57, 62, 66, 69], [86, 0, 83, 81, 0, 78]],
      [[35, 54, 59, 62, 66], [79, 0, 81, 83, 0, 79]],
      [[40, 55, 59, 64, 67], [76, 0, 79, 83, 0, 0]],
      // Section B': Snowflake shimmer & gentle homeward cadence (Am9 -> Cmaj7 -> Dsus4/D -> Em9)
      [[45, 57, 60, 64, 67], [84, 0, 83, 81, 0, 79]],
      [[36, 55, 60, 64, 67], [76, 0, 79, 81, 0, 79]],
      [[38, 54, 57, 62, 66], [78, 0, 76, 74, 0, 71]],
      [[40, 55, 59, 64, 66], [76, 0, 0, 71, 0, 0]]
    ];

    score.forEach(([chord, melody], bar) => {
      const t = 1.5 * bar;
      const swell = 0.88 + 0.16 * Math.sin(bar * 0.42 - 0.6);
      play(cello, chord[0], t, 0.24 * swell, -0.05, 1.9);
      for (let i = 1; i <= 3; i++) {
        play(glass, chord[i], t + 0.02 * i, 0.092 * swell, [-0.58, 0.56, -0.14][i - 1], 2.05);
      }
      melody.forEach((key, beat) => {
        const at = t + beat * 0.25 + [0, 0.011, 0.005, 0.009, 0.014, 0.008][beat];
        if (key) {
          play(celesta, key, at, [0.27, 0.18, 0.20, 0.25, 0.19, 0.18][beat] * swell,
            Math.max(-0.7, Math.min(0.7, 0.028 * (key - 78))));
          if (beat % 3 === 0) play(harp, key - 12, at + 0.012, 0.082, 0.24);
        }
        const idx = (bar % 2 ? [1, 3, 4, 2, 3, 4] : [1, 2, 3, 4, 3, 2])[beat];
        if (beat !== 3 && (beat !== 5 || bar % 2)) {
          play(harp, chord[idx], at + 0.009, [0.115, 0.108, 0.090, 0, 0.102, 0.072][beat] * swell,
            [-0.22, -0.48, 0.36, -0.34, 0.48][idx], 1.25);
        }
      });
      if (bar % 4 === 3) {
        const sparkles = [[86, 91, 95], [83, 88, 91], [86, 90, 95], [83, 86, 91]][bar >> 2];
        play(chime, sparkles[0], t + 0.72, 0.068, -0.62);
        play(chime, sparkles[1], t + 0.94, 0.060, 0.58);
        play(chime, sparkles[2], t + 1.16, 0.052, -0.25);
      }
    });

    // Damped 4-line Hadamard room reverb primed with final 2.5s for completely seamless wraparound.
    const a = new Float32Array(1361), b = new Float32Array(1723);
    const c = new Float32Array(2113), d = new Float32Array(2477);
    let A = 0, B = 0, C = 0, D = 0;
    const pre = Math.round(rate * 2.5);
    for (let i = -pre; i < size; i++) {
      const j = i < 0 ? size + i : i, n = i + pre;
      const x = n % a.length, y = n % b.length, z = n % c.length, w = n % d.length;
      A += 0.54 * (a[x] - A); B += 0.54 * (b[y] - B);
      C += 0.54 * (c[z] - C); D += 0.54 * (d[w] - D);
      a[x] = L[j] + 0.37 * (A + B + C + D);
      b[y] = R[j] + 0.37 * (A - B + C - D);
      c[z] = -L[j] + 0.37 * (A + B - C - D);
      d[w] = -R[j] + 0.37 * (A - B - C + D);
      if (i >= 0) {
        L[j] += 0.135 * (B - C);
        R[j] += 0.135 * (A - D);
      }
    }

    // Gentle peak normalization keeping generous headroom (<= 0.88)
    let peak = 0;
    for (let i = 0; i < size; i++) {
      const m = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      if (m > peak) peak = m;
    }
    if (peak > 0.86) {
      const gain = 0.86 / peak;
      for (let i = 0; i < size; i++) { L[i] *= gain; R[i] *= gain; }
    }
    return buffer;
  }

  function stop() {
    if (!active) return;
    const { source, amp, time } = active, now = ctx.currentTime;
    active = null;
    amp.gain.cancelScheduledValues(now);
    amp.gain.setValueAtTime(Math.min(1, Math.max(0, (now - time) / 0.015)), now);
    amp.gain.linearRampToValueAtTime(0, now + 0.1);
    source.stop(now + 0.11);
  }

  function start(when = ctx.currentTime, loops = Infinity) {
    stop();
    if (!(loops > 0)) return;
    if (!song) song = compose();
    const source = ctx.createBufferSource(), amp = ctx.createGain();
    const time = Math.max(when, ctx.currentTime);
    source.buffer = song;
    source.loop = true;
    source.connect(amp);
    amp.connect(ctx.destination);
    source.onended = () => {
      source.disconnect();
      amp.disconnect();
      if (active && active.source === source) active = null;
    };
    active = { source, amp, time };
    if (Number.isFinite(loops)) {
      source.start(time, 0, duration * loops);
    } else {
      amp.gain.setValueAtTime(0, time);
      amp.gain.linearRampToValueAtTime(1, time + 0.015);
      source.start(time);
    }
  }
  return { start, stop };
}
