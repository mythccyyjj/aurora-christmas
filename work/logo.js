// High-resolution text & uploaded Logo image contour point sampler.
async function traceLogo(text, file) {
  if (!file && text === '承序员阿杰') return null;
  const tile = document.createElement('canvas'), ctx = tile.getContext('2d', { willReadFrequently: true });
  const font = '224px "STXingkai","华文行楷","Kaiti SC","STKaiti","KaiTi","DFKai-SB","Noto Serif SC","Songti SC","Microsoft YaHei",serif';
  if (file) {
    let image;
    try { image = await createImageBitmap(file); }
    catch { throw Error('无法读取图片，请选择 PNG、JPG 或 WebP'); }
    try {
      const scale = Math.min(1400 / image.width, 1200 / image.height, 6);
      tile.width = Math.max(1, Math.round(image.width * scale));
      tile.height = Math.max(1, Math.round(image.height * scale));
      ctx.drawImage(image, 0, 0, tile.width, tile.height);
    } finally { image.close(); }
  } else {
    ctx.font = font;
    let lines = [text];
    if (ctx.measureText(text).width > 2110) {
      const chars = typeof Intl.Segmenter === 'function'
        ? [...new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }).segment(text)].map(v => v.segment)
        : Array.from(text);
      let half = Math.ceil(chars.length / 2), best = Infinity;
      for (let i = 1; i < chars.length; i++) {
        const score = Math.abs(ctx.measureText(chars.slice(0, i).join('')).width - ctx.measureText(chars.slice(i).join('')).width);
        if (score < best) { best = score; half = i; }
      }
      lines = [chars.slice(0, half).join('').trim(), chars.slice(half).join('').trim()];
    }
    tile.width = Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width))) + 120;
    tile.height = lines.length * 246 + 112;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'white'; ctx.strokeStyle = 'white'; ctx.lineWidth = 1.65; ctx.lineJoin = 'round';
    lines.forEach((line, i) => {
      const y = 179 + 246 * i;
      ctx.strokeText(line, tile.width * 0.5, y);
      ctx.fillText(line, tile.width * 0.5, y);
    });
  }
  const w = tile.width, h = tile.height, pixels = ctx.getImageData(0, 0, w, h).data;
  const bits = new Uint8Array(w * h);
  let useAlpha = !file;
  if (file) {
    let clear = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 130) clear++;
    useAlpha = clear > w * h * 0.012;
  }
  let bg = [0, 0, 0];
  if (!useAlpha) {
    const colors = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (y > 1 && y < h - 2 && x > 1 && x < w - 2) continue;
      const i = (y * w + x) * 4;
      const key = ((pixels[i] >> 4) << 8) + ((pixels[i + 1] >> 4) << 4) + (pixels[i + 2] >> 4);
      colors.set(key, (colors.get(key) || 0) + 1);
    }
    const main = [...colors].sort((a, b) => b[1] - a[1])[0][0];
    bg = [main >> 8, (main >> 4) & 15, main & 15].map(v => v * 16 + 7);
  }
  let left = w, right = -1, top = h, bottom = -1, count = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const hit = useAlpha
      ? pixels[i + 3] > 94
      : Math.abs(pixels[i] - bg[0]) + Math.abs(pixels[i + 1] - bg[1]) + Math.abs(pixels[i + 2] - bg[2]) > 95;
    if (!hit) continue;
    bits[y * w + x] = 1; count++;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  if (!count) throw Error(file ? '没找到清晰的轮廓，请换一张透明底或纯色底图片' : '请输入可见文字');
  const W = right - left + 1, H = bottom - top + 1;
  const scale = Math.min(4.98 / W, 1.04 / H, 0.12);
  const step = Math.max(0.0056, Math.sqrt(count * scale * scale / 72000));
  const coords = [];
  for (let y = step * 0.5; y < H * scale; y += step) {
    const row = (top + Math.floor(y / scale)) * w;
    for (let x = step * 0.5; x < W * scale; x += step) {
      if (bits[row + left + Math.floor(x / scale)]) coords.push(x - W * scale * 0.5, H * scale * 0.5 - y);
    }
  }
  if (!coords.length) throw Error('轮廓过细，请更换 Logo');
  return { coords, halfWidth: W * scale * 0.5, weight: Math.min(1.38, step / 0.0056) };
}
