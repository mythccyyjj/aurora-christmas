const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'music.js'), 'utf8');
const createAuroraMusic = new Function(src + '\nreturn createAuroraMusic;')();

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
  createBufferSource() { return { connect() {}, disconnect() {}, start() {}, stop() {} }; },
  createGain() { return { gain: { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
};

createAuroraMusic(mockCtx).start(0);
const L = captured.getChannelData(0), R = captured.getChannelData(1);
const n = captured.length, rate = captured.sampleRate;
const dataBytes = n * 4;
const wav = Buffer.alloc(44 + dataBytes);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + dataBytes, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 4, 28);
wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(dataBytes, 40);

let off = 44;
for (let i = 0; i < n; i++) {
  const sL = Math.max(-1, Math.min(1, L[i]));
  const sR = Math.max(-1, Math.min(1, R[i]));
  wav.writeInt16LE(Math.round(sL * 32767), off);
  wav.writeInt16LE(Math.round(sR * 32767), off + 2);
  off += 4;
}
fs.writeFileSync(path.join(__dirname, 'aurora.wav'), wav);
console.log('aurora.wav', wav.length, 'bytes');
