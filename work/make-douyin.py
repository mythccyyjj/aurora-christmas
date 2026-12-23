# Full Douyin 1080x1920 production pipeline:
# 1. Prepares 815k-particle GPU buffers + 24s aurora.wav
# 2. Renders 1600x1000 desktop hero preview -> ../assets/preview-desktop.png
# 3. Renders 24s 1080x1920 30fps ModernGL master -> scene-douyin.mp4
# 4. Captures 4.0s animated gate intro -> intro-gate.mp4
# 5. Cross-dissolves intro + 24s master with continuous aurora soundtrack -> ../Aurora-Christmas-Douyin.mp4
# 6. Builds 8-panel vertical storyboard strip -> ../assets/preview-douyin.png
import subprocess, sys, time
from pathlib import Path
from PIL import Image

work = Path(__file__).parent
root = work.parent
assets = root / 'assets'
assets.mkdir(exist_ok=True)
py = sys.executable

def run(cmd, label):
    t0 = time.perf_counter()
    print(f'>>> [{label}]', ' '.join(map(str, cmd)), flush=True)
    res = subprocess.run(cmd, cwd=work)
    assert res.returncode == 0, f'{label} failed with exit {res.returncode}'
    print(f'<<< [{label}] done in {time.perf_counter() - t0:.1f}s', flush=True)

# 1. Refresh WAV + GPU data for desktop preview first (1600x1000 hero shot)
run(['node', 'make-wav.cjs'], 'make-wav')
run(['node', 'prepare.js', '1600', '1000', '30'], 'prepare-desktop')
run([py, 'render.py', '1600', '1000', '6.15,0,1'], 'render-desktop-hero')
hero_src = work / 'look0.png'
hero_dst = assets / 'preview-desktop.png'
if hero_dst.exists():
    hero_dst.unlink()
hero_src.rename(hero_dst)

# 2. Prepare 1080x1920 30fps buffers & render 24s 815k-particle master video
run(['node', 'prepare.js', '1080', '1920', '30'], 'prepare-douyin')
run([py, 'render.py', 'video', 'scene-douyin.mp4', '1080', '1920', '30'], 'render-24s-master')

# 3. Capture 4.0s animated Aurora Gate vertical intro via Chrome CDP
run(['node', 'capture-intro.cjs'], 'capture-gate-intro')

# 4. Splice intro (4.0s) + 24s master with 0.7s smooth cross-dissolve (total ~27.3s)
# Audio: loop 4s prefix fade-in from aurora.wav (offset 20.7s..24s + 0s..24s -> 27.3s seamless polar score!)
out_mp4 = root / 'Aurora-Christmas-Douyin.mp4'
run([
    'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
    '-i', 'intro-gate.mp4',
    '-i', 'scene-douyin.mp4',
    '-stream_loop', '1', '-i', 'aurora.wav',
    '-filter_complex',
    '[0:v][1:v]xfade=transition=fade:duration=0.7:offset=3.3,format=yuv420p[v];'
    '[2:a]atrim=start=20.7:end=48.0,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.2,afade=t=out:st=26.2:d=1.1[a]',
    '-map', '[v]', '-map', '[a]',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-g', '60',
    '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-movflags', '+faststart',
    str(out_mp4)
], 'splice-final-douyin-mp4')

# 5. Build 8-panel storyboard strip ../assets/preview-douyin.png
times = [0.4, 1.8, 2.9, 3.65, 5.2, 9.5, 16.2, 23.0]
panels = []
for idx, ts in enumerate(times):
    p_path = work / f'_panel_{idx}.png'
    run([
        'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
        '-ss', f'{ts:.2f}', '-i', str(out_mp4), '-frames:v', '1',
        '-vf', 'scale=300:533:flags=lanczos', str(p_path)
    ], f'panel-{idx}')
    panels.append(Image.open(p_path).convert('RGB'))
    p_path.unlink()

strip = Image.new('RGB', (300 * len(panels), 533))
for idx, im in enumerate(panels):
    strip.paste(im, (idx * 300, 0))
strip.save(assets / 'preview-douyin.png', optimize=True)
print('DONE! Created', out_mp4, 'and', assets / 'preview-douyin.png', flush=True)
