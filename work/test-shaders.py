import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

work = Path(__file__).parent
sys.path.insert(0, r'C:\Users\57188\ChristmasTree\work\renderer')
import moderngl as gl

# 1. Run prepare.js to export pixels.bin, shaders.json, rides.bin
prep = subprocess.run(['node', str(work / 'prepare.js'), '1080', '1920', '30'], cwd=work, capture_output=True, text=True)
assert prep.returncode == 0, f'prepare.js failed:\n{prep.stdout}\n{prep.stderr}'
pixels_path = work / 'pixels.bin'
assert pixels_path.exists() and pixels_path.stat().st_size > 36_000_000, f'pixels.bin missing or small: {pixels_path.stat().st_size if pixels_path.exists() else 0}'

# 2. Render 4 key shots via render.py (desktop phoenix, portrait phoenix, portrait settled, portrait snowflake morph)
# Check render.py compiles all 5 shaders and writes clean PNGs
import importlib.util
spec = importlib.util.spec_from_file_location('aurora_render', str(work / 'render.py'))
mod = importlib.util.module_from_spec(spec)

# Invoke render.py subprocess for desktop 1280x720 and portrait 1080x1920
def run_shot(w, h, args, names):
    cmd = [sys.executable, str(work / 'render.py'), str(w), str(h), *args]
    res = subprocess.run(cmd, cwd=work, capture_output=True, text=True)
    assert res.returncode == 0, f'render.py failed ({w}x{h}):\n{res.stdout}\n{res.stderr}'
    for i, target in enumerate(names):
        src = work / f'look{i}.png'
        assert src.exists(), f'missing {src}'
        dst = work / target
        if dst.exists():
            dst.unlink()
        src.rename(dst)

run_shot(1280, 720, ['6.2,0,1'], ['test-desktop-phoenix.png'])
run_shot(1080, 1920, ['6.2,0,1', '13.5,0,1', '20.0,0.48,0.94'], [
    'test-portrait-phoenix.png',
    'test-portrait-settled.png',
    'test-portrait-snowflake.png',
])

# 3. Quantitative image quality & anti-overexposure gates
for name in [
    'test-desktop-phoenix.png',
    'test-portrait-phoenix.png',
    'test-portrait-settled.png',
    'test-portrait-snowflake.png',
]:
    img = np.asarray(Image.open(work / name).convert('RGB'), dtype=np.float32) / 255.0
    lum = 0.2126 * img[..., 0] + 0.7152 * img[..., 1] + 0.0722 * img[..., 2]
    mean_l = float(lum.mean())
    p99 = float(np.percentile(lum, 99.0))
    white_pct = float(((img[..., 0] > 0.988) & (img[..., 1] > 0.988) & (img[..., 2] > 0.988)).mean() * 100.0)
    chroma = float(np.abs(img[..., 2] - img[..., 0]).mean())
    print(f'{name}: mean_lum={mean_l:.4f} p99={p99:.4f} white_pct={white_pct:.3f}% chroma={chroma:.4f}')
    assert 0.04 < mean_l < 0.45, f'{name} mean luminance {mean_l:.4f} out of (0.04, 0.45)'
    assert p99 < 0.995, f'{name} p99 luminance {p99:.4f} overexposed'
    assert white_pct < 1.5, f'{name} pure white clipped pixels {white_pct:.3f}% >= 1.5%'
    assert chroma > 0.02, f'{name} lacks polar color contrast (chroma={chroma:.4f})'

# 4. 9:16 portrait signature visibility check on settled frame
settled = np.asarray(Image.open(work / 'test-portrait-settled.png').convert('RGB'), dtype=np.float32)
H, W, _ = settled.shape
sig_roi = settled[int(H * 0.78):int(H * 0.94), int(W * 0.12):int(W * 0.88)]
sig_lum = 0.2126 * sig_roi[..., 0] + 0.7152 * sig_roi[..., 1] + 0.0722 * sig_roi[..., 2]
sig_max, sig_p95 = float(sig_lum.max()), float(np.percentile(sig_lum, 95.0))
print(f'signature ROI: max={sig_max:.1f} p95={sig_p95:.1f}')
assert sig_max > 180.0 and sig_p95 > 40.0, f'signature not clearly visible in 9:16 ROI: max={sig_max}, p95={sig_p95}'

print('PASS test-shaders: all 4 ModernGL renders & exposure/framing gates passed')
