import json, sys, time, math, subprocess
from pathlib import Path
sys.path.insert(0, r'C:\Users\57188\ChristmasTree\work\renderer')
import moderngl as gl
import numpy as np
from PIL import Image

TAU = math.tau
ctx = gl.create_standalone_context()
ctx.enable(gl.PROGRAM_POINT_SIZE)
ctx.blend_func = gl.ONE, gl.ONE_MINUS_SRC_ALPHA

def load_shader(s):
    return s.replace('#version 300 es', '#version 330 core').replace('precision highp float;', '')

src = {k: load_shader(v) for k, v in json.loads(Path('shaders.json').read_text(encoding='utf-8')).items()}
data = Path('pixels.bin').read_bytes()
rides = np.fromfile('rides.bin', dtype=np.float32).reshape(-1, 192)
FPS = int(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[1] == 'video' else 30

def prog(vert, frag):
    return ctx.program(vertex_shader=src[vert], fragment_shader=src[frag])

pp = prog('pvert', 'pfrag')
scene = ctx.vertex_array(pp, [(ctx.buffer(data), '4f 4f 4f', 'point', 'pigment', 'seed')])
blur = prog('qvert', 'blur')
down = ctx.vertex_array(blur, [])
comp = prog('qvert', 'finish')
final = ctx.vertex_array(comp, [])
for i, u in enumerate(('src', 'b1', 'b2', 'b3', 'b4', 'b5')):
    comp[u] = i

def resize(w, h):
    global viewport, textures, frames, result
    viewport = (w, h)
    textures = []; frames = []
    # True 16-bit half-float HDR bloom pyramid (dtype='f2') -> zero banding & optical HDR sparkle
    for i in range(6):
        tex = ctx.texture((max(1, w >> i), max(1, h >> i)), 4, dtype='f2')
        tex.filter = gl.LINEAR, gl.LINEAR
        tex.repeat_x = tex.repeat_y = False
        textures.append(tex)
        frames.append(ctx.framebuffer([tex]))
    result = ctx.simple_framebuffer((w, h), components=4)

def draw(t, evt=0, scale=1, angle=None, pitch=None, visit=None):
    a = TAU * t / 24
    if visit is None:
        visit = max(-1, min(12, t - 2.55))
    pp['skeleton'].write(rides[min(len(rides) - 1, max(0, round(t * FPS)))].astype('f4').tobytes())
    if angle is None:
        angle = a + 0.1
    if pitch is None:
        pitch = 0.089 + 0.015 * math.sin(a)
    for p in (pp, comp):
        p['viewport'] = viewport
        p['clockwork'] = (a, angle, pitch, evt)
        p['zoom'] = scale
        p['visit'] = visit
    frames[0].use()
    ctx.clear()
    ctx.enable(gl.BLEND)
    scene.render(gl.POINTS)
    ctx.disable(gl.BLEND)
    for i in range(1, 6):
        frames[i].use()
        textures[i - 1].use(0)
        down.render(vertices=3)
    result.use()
    for i, tex in enumerate(textures):
        tex.use(i)
    final.render(vertices=3)

def shot(name):
    im = Image.frombytes('RGB', viewport, result.read(components=3, alignment=1))
    im.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(name)

def animate(out, w, h, fps, top=None, tall=None):
    resize(w, h)
    vf = 'vflip'
    if top is not None:
        vf += f',crop={w}:{tall}:0:{top},fade=t=out:st=23.1:d=0.9'
    else:
        vf += ',fade=t=out:st=23.1:d=0.9'
    enc = subprocess.Popen([
        'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', f'{w}x{h}',
        '-framerate', str(fps), '-i', 'pipe:0',
        '-i', 'aurora.wav',
        '-vf', vf + ',scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p',
        '-af', 'afade=t=out:st=23.1:d=0.9',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-profile:v', 'high', '-g', str(fps * 2),
        '-c:a', 'aac', '-ar', '48000', '-b:a', '256k', '-movflags', '+faststart', out
    ], stdin=subprocess.PIPE)
    st = time.perf_counter()
    for i in range(24 * fps):
        t = i / fps
        a = TAU * t / 24
        event = max(0, min(1, (t - 17.0) / 5.8))
        if event == 1:
            event = 0
        draw(t, event, 1 + 0.024 * math.sin(a * 2) - 0.072 * math.sin(event * math.pi), pitch=0.088 + 0.027 * math.sin(a))
        enc.stdin.write(result.read(components=4, alignment=1))
        if i % 60 == 0:
            print(i, '/', 24 * fps, round(time.perf_counter() - st, 1), 's', flush=True)
    enc.stdin.close()
    assert enc.wait() == 0

if __name__ == '__main__':
    if sys.argv[1] == 'video':
        animate(sys.argv[2], *map(int, sys.argv[3:]))
    else:
        resize(*map(int, sys.argv[1:3]))
        for i, arg in enumerate(sys.argv[3:]):
            draw(*map(float, arg.split(',')))
            shot('look' + str(i) + '.png')
