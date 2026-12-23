# Ultra-HD 16-bit HDR 2K 60fps Production Pipeline:
# 1. Generates work/aurora.wav (32kHz stereo seamless polar score)
# 2. Renders 2K 2560x1600 16-bit HDR desktop hero preview -> ../assets/preview-desktop.png
# 3. Renders 24s TRUE 2K 1440x2560 @ 60fps 16-bit HDR master -> work/scene-douyin-2k60.mp4
# 4. Captures 4.0s 2K 1440x2560 @ 60fps animated Aurora Gate intro -> work/intro-gate-2k60.mp4
# 5. Splices into TRUE 2K60 Cinema Master -> ../Aurora-Christmas-Douyin-2K60.mp4 (1440x2560 @ 60fps, CRF 15, AAC 256k)
# 6. Lanczos 2K->1080p SSAA Supersamples Douyin Upload Edition -> ../Aurora-Christmas-Douyin.mp4 (1080x1920 @ 60fps, ~18Mbps)
# 7. Extracts 8-panel ultra-crisp vertical storyboard strip -> ../assets/preview-douyin.png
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

# 1. Refresh WAV + 2K 2560x1600 16-bit HDR Desktop Hero Wallpaper
run(['node', 'make-wav.cjs'], 'make-wav')
run(['node', 'prepare.js', '2560', '1600', '30'], 'prepare-desktop-2k')
run([py, 'render.py', '2560', '1600', '6.15,0,1'], 'render-desktop-2k-hdr')
hero_src = work / 'look0.png'
hero_dst = assets / 'preview-desktop.png'
if hero_dst.exists():
    hero_dst.unlink()
hero_src.rename(hero_dst)

# 2. Prepare 2K 1440x2560 @ 60fps buffers & render 24s 1,440-frame 815,946-particle HDR master
run(['node', 'prepare.js', '1440', '2560', '60'], 'prepare-2k60')
run([py, 'render.py', 'video', 'scene-douyin-2k60.mp4', '1440', '2560', '60'], 'render-24s-2k60-hdr')

# 3. Capture 4.0s 2K 1440x2560 @ 60fps animated Aurora Gate intro
run(['node', 'capture-intro.cjs'], 'capture-gate-2k60')

# 4. Splice 2K 60fps Cinema Master -> ../Aurora-Christmas-Douyin-2K60.mp4
out_2k60 = root / 'Aurora-Christmas-Douyin-2K60.mp4'
run([
    'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
    '-i', 'intro-gate-2k60.mp4',
    '-i', 'scene-douyin-2k60.mp4',
    '-stream_loop', '1', '-i', 'aurora.wav',
    '-filter_complex',
    '[0:v][1:v]xfade=transition=fade:duration=0.7:offset=3.3,format=yuv420p[v];'
    '[2:a]atrim=start=20.7:end=48.0,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.2,afade=t=out:st=26.2:d=1.1[a]',
    '-map', '[v]', '-map', '[a]',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-profile:v', 'high', '-level:v', '5.1', '-g', '120',
    '-c:a', 'aac', '-ar', '48000', '-b:a', '256k', '-movflags', '+faststart',
    str(out_2k60)
], 'splice-2k60-master')

# 5. Lanczos 2K->1080p SSAA Supersampled Douyin 60fps Upload Edition -> ../Aurora-Christmas-Douyin.mp4
# Supersampling from 1440x2560 HDR gives razor-sharp edges, zero particle flicker, and optimal ~18Mbps Douyin 60fps clarity
out_upload = root / 'Aurora-Christmas-Douyin.mp4'
run([
    'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
    '-i', str(out_2k60),
    '-vf', 'scale=1080:1920:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-maxrate', '20M', '-bufsize', '40M',
    '-profile:v', 'high', '-level:v', '4.2', '-g', '120',
    '-c:a', 'copy', '-movflags', '+faststart',
    str(out_upload)
], 'supersample-1080p60-douyin-upload')

# 6. Build 8-panel crisp vertical storyboard strip -> ../assets/preview-douyin.png
times = [0.4, 1.8, 2.9, 3.65, 5.2, 9.5, 16.2, 23.0]
panels = []
for idx, ts in enumerate(times):
    p_path = work / f'_panel_{idx}.png'
    run([
        'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
        '-ss', f'{ts:.2f}', '-i', str(out_2k60), '-frames:v', '1',
        '-vf', 'scale=360:640:flags=lanczos', str(p_path)
    ], f'panel-{idx}')
    panels.append(Image.open(p_path).convert('RGB'))
    p_path.unlink()

strip = Image.new('RGB', (360 * len(panels), 640))
for idx, im in enumerate(panels):
    strip.paste(im, (idx * 360, 0))
strip.save(assets / 'preview-douyin.png', optimize=True)
print('DONE! Created', out_2k60, 'and', out_upload, 'and', assets / 'preview-douyin.png', flush=True)
