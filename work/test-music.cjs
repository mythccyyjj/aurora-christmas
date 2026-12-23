const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const dir = __dirname;
const code = fs.readFileSync(path.join(dir, 'music.js'), 'utf8');
const createAuroraMusic = new Function(code + '\nreturn createAuroraMusic;')();

// Capture synthesized stereo buffer via lightweight mock AudioContext
let captured = null;
const mockCtx = {
  currentTime: 0,
  destination: {},
  createBuffer(channels, length, sampleRate) {
    const ch = Array.from({ length: channels }, () => new Float32Array(length));
    const buf = { numberOfChannels: channels, length, sampleRate, getChannelData: i => ch[i] };
    captured = buf;
    return buf;
  },
  createBufferSource() {
    return { buffer: null, loop: false, connect() {}, disconnect() {}, start() {}, stop() {} };
  },
  createGain() {
    return {
      gain: { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} },
      connect() {}, disconnect() {}
    };
  }
};

const synth = createAuroraMusic(mockCtx);
synth.start(0);
assert(captured, 'music.js did not synthesize an AudioBuffer');
assert.strictEqual(captured.numberOfChannels, 2, 'must be stereo');
assert.strictEqual(captured.sampleRate, 32000, 'sampleRate must be 32000');
assert.strictEqual(captured.length, 24 * 32000, 'must be exactly 24s');

const L = captured.getChannelData(0), R = captured.getChannelData(1);
let peak = 0, sumSq = 0, maxDiffLR = 0;
for (let i = 0; i < L.length; i++) {
  assert(Number.isFinite(L[i]) && Number.isFinite(R[i]), `non-finite audio at ${i}`);
  const aL = Math.abs(L[i]), aR = Math.abs(R[i]);
  if (aL > peak) peak = aL;
  if (aR > peak) peak = aR;
  sumSq += 0.5 * (L[i] * L[i] + R[i] * R[i]);
  const d = Math.abs(L[i] - R[i]);
  if (d > maxDiffLR) maxDiffLR = d;
}
const rms = Math.sqrt(sumSq / L.length);
const seamL = Math.abs(L[0] - L[L.length - 1]);
const seamR = Math.abs(R[0] - R[R.length - 1]);

assert(peak >= 0.25 && peak <= 0.98, `peak ${peak.toFixed(4)} out of [0.25, 0.98]`);
assert(rms >= 0.04 && rms <= 0.28, `rms ${rms.toFixed(4)} out of [0.04, 0.28]`);
assert(seamL < 0.02 && seamR < 0.02, `loop seam discontinuity L=${seamL.toFixed(4)} R=${seamR.toFixed(4)}`);
assert(maxDiffLR > 0.05, `stereo width too narrow: ${maxDiffLR.toFixed(4)}`);

// Also verify make-wav.cjs writes valid 3,072,044-byte stereo 16-bit WAV
execFileSync('node', [path.join(dir, 'make-wav.cjs')], { cwd: dir });
const wav = fs.readFileSync(path.join(dir, 'aurora.wav'));
assert.strictEqual(wav.length, 3072044, `aurora.wav size ${wav.length} !== 3072044`);
assert.strictEqual(wav.subarray(0, 4).toString('ascii'), 'RIFF');
assert.strictEqual(wav.subarray(8, 12).toString('ascii'), 'WAVE');

console.log(`PASS test-music: peak=${peak.toFixed(3)} rms=${rms.toFixed(3)} seam=(${seamL.toFixed(4)},${seamR.toFixed(4)}) stereo=${maxDiffLR.toFixed(3)} wav=${wav.length}B`);
