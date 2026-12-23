# Generates high-resolution brush calligraphy RLE bitmap for "圣诞快乐" -> signature.js
import base64
from pathlib import Path
import numpy as np
from PIL import Image, ImageFont, ImageDraw

work = Path(__file__).parent
chars = '圣诞快乐'
font = ImageFont.truetype('C:/Windows/Fonts/STXINGKA.TTF', 222)

# 4 characters × 240px tiles = 960×245 canvas (matches phoenix.js 4-strip decoder)
W, H = 960, 245
layout = Image.new('L', (W, H), 0)
spans = bytearray()

for i, ch in enumerate(chars):
    tile = Image.new('L', (320, 350), 0)
    ImageDraw.Draw(tile).text((30, 20), ch, fill=255, font=font)
    bbox = tile.getbbox()
    tile = tile.crop(bbox)
    tile.thumbnail((228, 220), Image.Resampling.LANCZOS)
    x = (240 - tile.width) // 2
    y = (H - tile.height) // 2
    layout.paste(tile, (i * 240 + x, y))
    arr = np.asarray(tile) > 116
    for row in range(tile.height):
        line = arr[row]
        switches = np.diff(np.concatenate(([0], line.astype(np.int8), [0])))
        lefts = np.where(switches == 1)[0]
        rights = np.where(switches == -1)[0]
        for l, r in zip(lefts, rights):
            spans.extend((i, y + row, x + int(l), x + int(r)))

layout.save(work / 'letter-proof.png')
code = base64.b64encode(spans).decode('ascii')
(work / 'signature.js').write_text(f"const goldInk='{code}';\n", encoding='utf-8')
print(f'Generated signature.js for {chars}: spans={len(spans)//4}, b64={len(code)}B')
