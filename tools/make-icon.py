#!/usr/bin/env python3
# 生成 src/common/icon.png：黑底圆角方块 + 一圈蓝色进度弧 + 一个白色「词」。
# 进度弧刻意不闭合，留个缺口，和表上三档页面的那圈环是同一个语言。
# 4 倍超采样画完再缩到 192，字形边缘才不发锯齿。
# 跑法：python3 tools/make-icon.py

from PIL import Image, ImageDraw, ImageFont
import math

S = 768                       # 画布
OUT = "src/common/icon.png"
BG = (11, 15, 20, 255)
RING = (10, 132, 255, 255)
FG = (255, 255, 255, 255)
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"

img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# 圆角方块底
d.rounded_rectangle([0, 0, S - 1, S - 1], radius=170, fill=BG)

# 进度弧：从 12 点顺时针扫 300 度，留 60 度缺口
cx = cy = S / 2
r = 292
w = 34
d.arc([cx - r, cy - r, cx + r, cy + r], start=-90, end=210, fill=RING, width=w)
# 弧的两端收圆
for a in (-90, 210):
    px = cx + r * math.cos(math.radians(a))
    py = cy + r * math.sin(math.radians(a))
    d.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=RING)

# 居中的「词」。按 glyph bbox 对齐视觉中心，不靠字号猜
font = ImageFont.truetype(FONT, 356)
ch = "词"
box = d.textbbox((0, 0), ch, font=font)
gw, gh = box[2] - box[0], box[3] - box[1]
d.text((cx - gw / 2 - box[0], cy - gh / 2 - box[1]), ch, font=font, fill=FG)

img = img.resize((192, 192), Image.LANCZOS)
img.save(OUT)
print(OUT, img.size, img.mode)
