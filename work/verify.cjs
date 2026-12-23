const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const work = __dirname;
const htmlPath = path.resolve(work, '../Aurora-Christmas.html');

// Minimal pure-Node PNG writer (no external deps) for logo upload E2E tests
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 4, 'ascii');
  const body = Buffer.concat([head.subarray(4), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([head, data, crc]);
}
function writeTestPng(file, w, h, pixelFn) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixelFn(x, y, w, h);
      const off = y * (w * 4 + 1) + 1 + x * 4;
      raw[off] = r; raw[off + 1] = g; raw[off + 2] = b; raw[off + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const out = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
  fs.writeFileSync(file, out);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function launchChrome() {
  const chromeExe = path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe');
  assert(fs.existsSync(chromeExe), `Chrome not found at ${chromeExe}`);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-cdp-'));
  const proc = spawn(chromeExe, [
    '--headless=new', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist',
    '--remote-debugging-port=0', `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--window-size=1344,816', 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const port = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome CDP timeout:\n' + stderr)), 35000);
    proc.stderr.on('data', chunk => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { clearTimeout(timer); resolve(Number(m[1])); }
    });
    proc.once('exit', code => { clearTimeout(timer); reject(new Error(`Chrome exited ${code}:\n${stderr}`)); });
  });

  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 1;
  const pending = new Map();
  const errors = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const ex = msg.params.exceptionDetails;
      errors.push(`PageException: ${ex.text} ${ex.exception?.description || ''}`);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(`ConsoleError: ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = seq++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJS = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('evalJS error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result?.value;
  };
  const waitFor = async (expr, timeout = 15000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await evalJS(`Boolean(${expr})`)) return;
      await sleep(120);
    }
    throw new Error(`waitFor timeout: ${expr}`);
  };
  const shot = async name => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(work, name), Buffer.from(data, 'base64'));
  };
  const close = async () => {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await sleep(300);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');
  return { send, evalJS, waitFor, shot, errors, close };
}

(async () => {
  assert(fs.existsSync(htmlPath), `Missing built bundle: ${htmlPath}`);
  const validLogo = path.join(work, 'test-logo-valid.png');
  const blankLogo = path.join(work, 'test-logo-blank.png');
  writeTestPng(validLogo, 128, 128, (x, y, w, h) => {
    const dx = Math.abs(x - w / 2), dy = Math.abs(y - h / 2);
    return (dx + dy < 44 && dx + dy > 18) ? [18, 42, 92, 255] : [255, 255, 255, 255];
  });
  writeTestPng(blankLogo, 64, 64, () => [255, 255, 255, 255]);

  const url = pathToFileURL(htmlPath).href;

  // --- Session 1: Desktop 16:9 + Edge Inputs + Logo Upload + Mobile 9:16 ---
  const cdp = await launchChrome();
  try {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1344, height: 816, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url });
    await cdp.waitFor(`document.querySelector('.welcome') && !document.querySelector('.welcome').hidden`);
    await sleep(450);
    await cdp.shot('e2e-gate-desktop.png');

    // Review Focus #1: whitespace-only validation
    await cdp.evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = '   '; el.dispatchEvent(new Event('input')); document.querySelector('.ignite').click(); })()`);
    await sleep(150);
    const blankWarn = await cdp.evalJS(`document.querySelector('#wish-warning').textContent.trim()`);
    assert(blankWarn.length > 0, 'Expected validation alert on blank input');
    assert.strictEqual(await cdp.evalJS(`document.querySelector('.welcome').hidden`), false, 'Gate must remain visible on blank input');

    // Review Focus #1: 20-char mixed CJK + Latin + Emoji wrap test
    await cdp.evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = 'CcYyJj·极光星海2026✨'; el.dispatchEvent(new Event('input')); document.querySelector('.ignite').click(); })()`);
    await cdp.waitFor(`document.querySelector('#aurora-wish.awake.playing')`, 25000);
    await sleep(600);

    // Return to edit & test Review Focus #2: blank PNG error + valid solid-bg PNG logo
    await cdp.evalJS(`document.querySelector('[data-edit]').click()`);
    await cdp.waitFor(`!document.querySelector('.welcome').hidden`);
    const setFile = async filePath => {
      const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-image]' });
      await cdp.send('DOM.setFileInputFiles', { nodeId, files: [filePath] });
    };
    await setFile(blankLogo);
    await sleep(120);
    await cdp.evalJS(`document.querySelector('.ignite').click()`);
    await cdp.waitFor(`document.querySelector('#wish-warning').textContent.trim().length > 0`);
    const blankImgWarn = await cdp.evalJS(`document.querySelector('#wish-warning').textContent.trim()`);
    assert(blankImgWarn.length > 0, 'Blank logo PNG must show error warning');
    assert.strictEqual(await cdp.evalJS(`document.querySelector('.ignite').disabled`), false, 'Ignite button must re-enable after logo error');

    // Clear blank logo and upload valid solid-white-background PNG logo
    await cdp.evalJS(`document.querySelector('.attach').click()`);
    await setFile(validLogo);
    await sleep(120);
    await cdp.evalJS(`document.querySelector('.ignite').click()`);
    await cdp.waitFor(`document.querySelector('#aurora-wish.awake.playing')`, 25000);
    await sleep(600);

    // Return to edit, restore default "圣诞快乐", capture desktop phoenix, settled, snowflake morph & live FPS
    await cdp.evalJS(`document.querySelector('[data-edit]').click()`);
    await cdp.waitFor(`!document.querySelector('.welcome').hidden`);
    await cdp.evalJS(`(() => { document.querySelector('.attach').click(); const el = document.querySelector('#wish-text'); el.value = '圣诞快乐'; document.querySelector('.ignite').click(); })()`);
    await cdp.waitFor(`document.querySelector('#aurora-wish.awake.playing')`, 25000);
    await sleep(1600);
    const fpsStats = await cdp.evalJS(`new Promise(res => {
      const times = []; let n = 0;
      const step = now => { times.push(now); if (++n < 90) requestAnimationFrame(step); else {
        const dt = (times[times.length - 1] - times[0]) / (times.length - 1);
        const c = document.querySelector('.sky canvas');
        res({ fps: +(1000 / dt).toFixed(1), ms: +dt.toFixed(1), cw: c.width, ch: c.height });
      }};
      requestAnimationFrame(step);
    })`);
    console.log('Desktop live WebGL2 telemetry:', fpsStats);
    await sleep(3400);
    await cdp.shot('e2e-desktop-phoenix.png');
    await sleep(3400);
    await cdp.shot('e2e-desktop-settled.png');
    await cdp.evalJS(`document.querySelector('[data-cast]').click()`);
    await sleep(2500);
    await cdp.shot('e2e-desktop-snowflake.png');

    // Review Focus #5: Mobile 9:16 portrait (390x844 @2x)
    await cdp.evalJS(`document.querySelector('[data-edit]').click()`);
    await cdp.waitFor(`!document.querySelector('.welcome').hidden`);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(400);
    await cdp.shot('e2e-gate-mobile.png');
    await cdp.evalJS(`document.querySelector('.ignite').click()`);
    await cdp.waitFor(`document.querySelector('#aurora-wish.awake.playing')`, 25000);
    await sleep(5400);
    await cdp.shot('e2e-mobile-phoenix.png');
    await sleep(3400);
    await cdp.shot('e2e-mobile-settled.png');

    assert.strictEqual(cdp.errors.length, 0, 'WebGL2 session errors: ' + cdp.errors.join(' | '));
    console.log('PASS WebGL2 desktop + mobile + edge inputs + logo upload (0 errors)');
  } finally {
    await cdp.close();
  }

  // --- Session 2: Review Focus #4 — Canvas 2D Fallback (WebGL2 disabled) + prefers-reduced-motion ---
  const softCdp = await launchChrome();
  try {
    await softCdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await softCdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `const __origGet = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          return type === 'webgl2' ? null : __origGet.call(this, type, ...args);
        };`
    });
    await softCdp.send('Page.navigate', { url });
    await softCdp.waitFor(`document.querySelector('.welcome') && !document.querySelector('.welcome').hidden`);
    await softCdp.evalJS(`document.querySelector('.ignite').click()`);
    await softCdp.waitFor(`document.querySelector('#aurora-wish.awake.playing')`, 20000);
    await sleep(5800);
    await softCdp.shot('e2e-soft-fallback.png');

    // Reduced motion check
    await softCdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await softCdp.send('Page.navigate', { url });
    await softCdp.waitFor(`document.querySelector('.welcome') && !document.querySelector('.welcome').hidden`);
    await softCdp.evalJS(`document.querySelector('.ignite').click()`);
    await softCdp.waitFor(`document.querySelector('#aurora-wish.awake.playing')`, 20000);
    const pausedAttr = await softCdp.evalJS(`document.querySelector('[data-run]').getAttribute('aria-pressed')`);
    assert.strictEqual(pausedAttr, 'true', 'prefers-reduced-motion should start in paused/calm state');

    assert.strictEqual(softCdp.errors.length, 0, 'Canvas2D/reduced-motion errors: ' + softCdp.errors.join(' | '));
    console.log('PASS Canvas 2D fallback + prefers-reduced-motion (0 errors)');
  } finally {
    await softCdp.close();
  }

  console.log('PASS verify.cjs: ALL E2E checks passed cleanly');
})().catch(err => {
  console.error('FAIL verify.cjs:', err);
  process.exit(1);
});
