// Zero-dependency Chrome CDP intro sequence recorder (720x1280 @2x = 1440x2560 2K, 120 keyframes -> smooth 60fps intro-gate-2k60.mp4)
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
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-intro-2k-'));
  const proc = spawn(chromeExe, [
    '--headless=new', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist',
    '--remote-debugging-port=0', `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=720,1280', 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const port = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome CDP timeout:\n' + stderr)), 35000);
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
    // 540x960 layout with deviceScaleFactor=2.6667 -> native 1440x2560 2K crisp UI proportions matching 9:16 mobile!
    await send('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 2.6666667, mobile: true });
    await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
    await sleep(700);
    await evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = ''; el.focus(); })()`);

    const name = '承序员阿杰';
    const totalFrames = 120; // 4.0s captured at 30fps, smoothly frame-doubled/blended to 60fps for 2K60 splice
    for (let f = 0; f < totalFrames; f++) {
      if (f >= 24 && f < 74) {
        const chars = Math.min(name.length, Math.floor((f - 24) / 10) + 1);
        await evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = ${JSON.stringify(name.slice(0, chars))}; })()`);
      } else if (f === 74) {
        await evalJS(`(() => { const el = document.querySelector('#wish-text'); el.value = ${JSON.stringify(name)}; el.blur(); })()`);
      } else if (f === 92) {
        await evalJS(`(() => { const btn = document.querySelector('.ignite'); btn.style.transform = 'scale(0.985)'; btn.style.boxShadow = '0 0 54px #78ecff99'; btn.querySelector('span').textContent = '正在点亮…'; })()`);
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(framesDir, `f_${String(f).padStart(4, '0')}.png`), Buffer.from(data, 'base64'));
      await sleep(18);
    }
    console.log('Captured', totalFrames, '2K intro frames (1440x2560)');
  } finally {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await sleep(250);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }

  // Encode crisp 2K 1440x2560 @ 60fps intro-gate-2k60.mp4
  const ff = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-framerate', '30', '-i', path.join(framesDir, 'f_%04d.png'),
    '-vf', 'scale=1440:2560:flags=lanczos,fps=60,scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-profile:v', 'high', '-g', '120',
    path.join(work, 'intro-gate-2k60.mp4')
  ], { stdio: 'inherit' });
  await new Promise((res, rej) => ff.once('exit', c => c === 0 ? res() : rej(new Error('ffmpeg intro failed ' + c))));
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log('Encoded work/intro-gate-2k60.mp4');
})().catch(e => { console.error(e); process.exit(1); });
