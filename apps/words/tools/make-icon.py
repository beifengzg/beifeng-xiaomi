#!/usr/bin/env python3
# 生成 src/common/icon.png —— 扁平元素化风格，对齐「备考倒计时」图标：
#   纯蓝实心圆底 + 白色圆角「单词卡」，卡里两行蓝线（词 / 释义）+ 一个小圆点。
#   不用汉字、不用开口环，纯几何，缩到 192 也干净。
# 4 倍超采样画完再缩到 192，边缘才不发锯齿。
# 跑法：python3 tools/make-icon.py

from PIL import Image, ImageDraw

S = 768                       # 画布（超采样）
OUT = "src/common/icon.png"
BLUE = (10, 132, 255, 255)    # 和界面主色 ACCENT 一致
WHITE = (255, 255, 255, 255)

img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# 实心蓝圆底（表上是圆屏，图标也做成满圆）
d.ellipse([0, 0, S - 1, S - 1], fill=BLUE)

# 白色圆角卡片，居中略偏上
cw, ch = 452, 372
cx, cy = S / 2, S / 2
card = [cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2]
d.rounded_rectangle(card, radius=76, fill=WHITE)

# 卡里两条「文字线」：上面粗一点（单词），下面细一点（释义）。蓝色，圆头
line_x0 = card[0] + 74
line_x1 = card[0] + cw - 74
d.rounded_rectangle([line_x0, card[1] + 96,  line_x0 + 250, card[1] + 96 + 56], radius=28, fill=BLUE)   # 词
d.rounded_rectangle([line_x0, card[1] + 210, line_x0 + 150, card[1] + 210 + 46], radius=23, fill=BLUE)  # 释义

# 右下角一个小圆点，暗示「重点 / 记忆点」，也让卡片不至于太呆
dot_r = 40
dcx = card[2] - 108
dcy = card[3] - 108
d.ellipse([dcx - dot_r, dcy - dot_r, dcx + dot_r, dcy + dot_r], fill=BLUE)

img = img.resize((192, 192), Image.LANCZOS)
img.save(OUT)
print(OUT, img.size, img.mode)
