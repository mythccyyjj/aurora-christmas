import subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

work = Path(__file__).parent

def prepare(w, h, fps=30):
    prep = subprocess.run(['node', str(work / 'prepare.js'), str(w), str(h), str(fps)], cwd=work, capture_output=True, text=True)
    assert prep.returncode == 0, f'prepare.js ({w}x{h}) failed:\n{prep.stdout}\n{prep.stderr}'
    pixels_path = work / 'pixels.bin'
    assert pixels_path.exists() and pixels_path.stat().st_size > 36_000_000, 'pixels.bin missing or too small'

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

# 1. Desktop 16:9 shot with matching desktop hw rides.bin (16-bit HDR f2)
prepare(1280, 720, 30)
run_shot(1280, 720, ['6.2,0,1'], ['test-desktop-phoenix.png'])

# 2. Portrait 2K 1440x2560 HDR shots with matching portrait hw rides.bin
prepare(1440, 2560, 30)
run_shot(1440, 2560, ['6.2,0,1', '13.5,0,1', '20.0,0.48,0.94'], [
    'test-portrait-phoenix.png',
    'test-portrait-settled.png',
    'test-portrait-snowflake.png',
])

# 3. Quantitative image quality & anti-overexposure gates (HDR f2)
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

# 4. 9:16 portrait signature visibility + warm castle window framing check on settled frame
settled = np.asarray(Image.open(work / 'test-portrait-settled.png').convert('RGB'), dtype=np.float32)
H, W, _ = settled.shape
sig_roi = settled[int(H * 0.78):int(H * 0.94), int(W * 0.12):int(W * 0.88)]
sig_lum = 0.2126 * sig_roi[..., 0] + 0.7152 * sig_roi[..., 1] + 0.0722 * sig_roi[..., 2]
sig_max, sig_p95 = float(sig_lum.max()), float(np.percentile(sig_lum, 95.0))
print(f'signature ROI: max={sig_max:.1f} p95={sig_p95:.1f}')
assert sig_max > 180.0 and sig_p95 > 40.0, f'signature not clearly visible in 9:16 ROI: max={sig_max}, p95={sig_p95}'

# Castle warm-gold arched windows stay cleanly framed inside left margin (x in 5%..28% W, y in 36%..60% H)
castle_roi = settled[int(H * 0.36):int(H * 0.60), int(W * 0.04):int(W * 0.30)]
warm_px = int(((castle_roi[..., 0] > 120) & (castle_roi[..., 0] > castle_roi[..., 2] + 25)).sum())
print(f'castle warm window pixels inside 9:16 frame at t=13.5: {warm_px}')
assert warm_px >= 25, f'castle drifted out of 9:16 frame (warm_px={warm_px})'

print('PASS test-shaders: all 4 HDR f2 ModernGL renders, exposure, castle framing & signature gates passed')
