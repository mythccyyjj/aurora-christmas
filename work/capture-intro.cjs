// Zero-dependency Chrome CDP intro sequence recorder (540x960 @2x = 1080x1920, 120 frames @ 30fps -> intro-gate.mp4)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const work = __dirname;
const htmlPath = path.resolve(work, '../Aurora-Christmas.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chromeExe = path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe');
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-intro-'));
  const proc = spawn(chromeExe, [
    '--headless=new', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist',
    '--remote-debugging-port=0', `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=540,960', 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const port = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome CDP timeout')), 15000);
    proc.stderr.on('data', chunk => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { clearTimeout(timer); resolve(Number(m[1])); }
    });
  });

  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket((targets.find(t => t.type === 'page') || targets[0]).webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 1;
  const pending = new Map();
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = seq++; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJS = expr => send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });

  const framesDir = path.join(work, '_intro_frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 2, mobile: true });
    await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
    await sleep(600);
    // Start with empty input so viewers watch "承序员阿杰" type in smoothly
    await evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = ''; el.focus(); })()`);

    const name = '承序员阿杰';
    const totalFrames = 120; // 4.0s @ 30fps
    for (let f = 0; f < totalFrames; f++) {
      if (f >= 24 && f < 74) {
        const chars = Math.min(name.length, Math.floor((f - 24) / 10) + 1);
        await evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = ${JSON.stringify(name.slice(0, chars))}; })()`);
      } else if (f === 74) {
        await evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = ${JSON.stringify(name)}; el.blur(); })()`);
      } else if (f === 92) {
        await evalJS(`(() => { const btn = document.querySelector('.ignite'); btn.style.transform = 'scale(0.985)'; btn.style.boxShadow = '0 0 46px #78ecff88'; btn.querySelector('span').textContent = '正在点亮…'; })()`);
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(framesDir, `f_${String(f).padStart(4, '0')}.png`), Buffer.from(data, 'base64'));
      await sleep(22); // Advance real-time aurora backdrop animation between frames
    }
    console.log('Captured', totalFrames, 'intro frames (1080x1920)');
  } finally {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await sleep(250);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }

  // Encode intro frames into work/intro-gate.mp4
  const ff = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-framerate', '30', '-i', path.join(framesDir, 'f_%04d.png'),
    '-vf', 'scale=1080:1920:flags=lanczos,scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-g', '60',
    path.join(work, 'intro-gate.mp4')
  ], { stdio: 'inherit' });
  await new Promise((res, rej) => ff.once('exit', c => c === 0 ? res() : rej(new Error('ffmpeg intro failed ' + c))));
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log('Encoded work/intro-gate.mp4');
})().catch(e => { console.error(e); process.exit(1); });
