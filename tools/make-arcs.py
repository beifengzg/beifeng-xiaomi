#!/usr/bin/env python3
# 背诵页 / 测试页底部那两颗「掰弯的胶囊」：贴着屏幕边缘的圆弧段，两端是半径 =
# 带厚一半 的半圆帽，所以看上去就是一根胶囊被弯成弧形。和顶部进度环同心，留 12px 缝。
#
# 这一版是为了给正文让位重新量过的：
#   环内缘 220，正文带要能放到 288 宽（字号表 tools/measure-font.mjs 就是按 288 量的），
#   所以弧带内半径必须比正文带半宽 144 大出一截余量 —— 取 158。
#   带厚 50（上一版 58）：正文带最宽一行落到 y=292 时角点半径 155.5，离弧还有 2.5px。
#   「上一个 / 下一个」这些字不写在弧带上（76×28 的横方块塞不进 50 厚的弯带，
#   四个角一定戳出去），而是写在弧内侧的空心里紧贴带子，读起来就是它的注记。
#
# 字是烘进 png 的：同一形状的弧在不同屏上叫「下一个」「看答案」「记住了」，
# 与其在 .ux 里叠 text（还要管层级和点击区），不如一种叫法一张图，点击区就是整张图。
#
# 跑法：python3 tools/make-arcs.py
# 输出 src/common/arc-*.png + /data/mock/arcs-preview.png，
# 定位几何打到 stdout，直接抄进 study.ux / test.ux 的 class。

from PIL import Image, ImageDraw, ImageFont
import math
import os

PAGE = 466          # 设计宽度（466 圆屏）
DS = 4              # 超采样
CX = CY = PAGE / 2
R_IN = 158          # 弧带内半径（正文带半宽 144 + 14 余量）
R_OUT = 208         # 弧带外半径（环内缘 220，留 12 缝）
TH = R_OUT - R_IN   # 带厚 50
MID = (R_IN + R_OUT) / 2
PAD = 5             # 透明留白（含 2px 描边）+ 下采样吃边

# 左：106°..172°（y 轴向下，90=正下、180=正左）；右：镜像 8°..74°。
# 内侧两端的角度差要 >= 24°，否则两颗的圆帽在正下方撞在一起
SPAN_L = (106, 172)
SPAN_R = (180 - SPAN_L[1], 180 - SPAN_L[0])
LAB_R = 120         # 文字半径：落在弧带内缘以内的空心里
LAB_FONT = 24
LAB_BOX = (76, 28)  # 文字框，写进 bbox 一起裁

CARD = (28, 28, 30, 255)
EDGE = (58, 58, 60, 255)
ACCENT = (10, 132, 255, 255)
OK = (52, 199, 89, 255)
DIM = (142, 142, 147, 255)
WHITE = (255, 255, 255, 255)

# (文件名, 侧, 文字, 底色, 描边, 文字色)
SPECS = [
    ("arc-prev.png", "L", "上一个", CARD, EDGE, DIM),
    ("arc-next.png", "R", "下一个", ACCENT, None, WHITE),
    ("arc-peek.png", "R", "看答案", ACCENT, None, WHITE),
    ("arc-backq.png", "L", "上一题", CARD, EDGE, DIM),
    ("arc-no.png", "L", "还没", CARD, EDGE, DIM),
    ("arc-got.png", "R", "记住了", OK, None, WHITE),
    ("arc-wrong.png", "L", "不会", CARD, EDGE, DIM),
    ("arc-right.png", "R", "答对", OK, None, WHITE),
]

FONT_PATH = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"


def pt(a, r):
    return (CX + r * math.cos(math.radians(a)), CY + r * math.sin(math.radians(a)))


def bbox(a0, a1, lab):
    xs, ys = [], []
    for i in range(0, 201):
        a = a0 + (a1 - a0) * i / 200
        for r in (R_IN, R_OUT):      # 弧带本身的两个半径
            x, y = pt(a, r)
            xs.append(x); ys.append(y)
    for a in (a0, a1):               # 两端半圆帽：圆心在 MID，半径 TH/2
        cx, cy = pt(a, MID)
        xs += [cx - TH / 2, cx + TH / 2]
        ys += [cy - TH / 2, cy + TH / 2]
    lx, ly = lab                      # 文字框也占位，不然裁掉
    xs += [lx - LAB_BOX[0] / 2, lx + LAB_BOX[0] / 2]
    ys += [ly - LAB_BOX[1] / 2, ly + LAB_BOX[1] / 2]
    return (min(xs) - PAD, min(ys) - PAD, max(xs) + PAD, max(ys) + PAD)


def shape(d, a0, a1, r_out, th, color, outline=None, ow=0):
    # PIL 的 arc 是从给定椭圆往内吃 width，所以描边 = 先画一个外扩 2px 的同形状
    if outline:
        d.arc([(CX - r_out - ow) * DS, (CY - r_out - ow) * DS, (CX + r_out + ow) * DS, (CY + r_out + ow) * DS],
              start=a0, end=a1, fill=outline, width=(th + 2 * ow) * DS)
        for a in (a0, a1):
            cx, cy = pt(a, MID)
            rr = th / 2 + ow
            d.ellipse([(cx - rr) * DS, (cy - rr) * DS, (cx + rr) * DS, (cy + rr) * DS], fill=outline)
    d.arc([(CX - r_out) * DS, (CY - r_out) * DS, (CX + r_out) * DS, (CY + r_out) * DS],
          start=a0, end=a1, fill=color, width=th * DS)
    for a in (a0, a1):
        cx, cy = pt(a, MID)
        rr = th / 2
        d.ellipse([(cx - rr) * DS, (cy - rr) * DS, (cx + rr) * DS, (cy + rr) * DS], fill=color)


font = ImageFont.truetype(FONT_PATH, LAB_FONT * DS)
made = []
for name, side, text, fill, edge, lab_color in SPECS:
    a0, a1 = SPAN_L if side == "L" else SPAN_R
    lx, ly = pt((a0 + a1) / 2, LAB_R)
    x0, y0, x1, y1 = [int(round(v)) for v in bbox(a0, a1, (lx, ly))]
    W, H = x1 - x0, y1 - y0

    img = Image.new("RGBA", (PAGE * DS, PAGE * DS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    shape(d, a0, a1, R_OUT, TH, fill, outline=edge, ow=2 if edge else 0)
    tb = d.textbbox((0, 0), text, font=font)
    d.text(((lx * DS) - (tb[0] + tb[2]) / 2, (ly * DS) - (tb[1] + tb[3]) / 2),
           text, font=font, fill=lab_color)

    img = img.crop((x0 * DS, y0 * DS, x1 * DS, y1 * DS)).resize((W, H), Image.LANCZOS)
    out = os.path.join("src/common", name)
    img.save(out)
    made.append((name, x0, y0, W, H))
    print("%-22s left:%d top:%d width:%d height:%d  %s" % (out, x0, y0, W, H, text))

# 角点复核：正文带 288 宽（x 89..377）落到哪一行开始撞弧带内缘
for y in (270, 280, 288, 292, 296):
    r = math.hypot(89 - CX, y - CY)
    print("  正文带底 y=%d 角点半径 %.1f（弧内缘 %d，需 <）" % (y, r, R_IN))

# 预览：圆盘 + 进度环 + 左右两颗 + 正文槽位框，用来目视撞车
prev = Image.new("RGBA", (PAGE, PAGE), (0, 0, 0, 255))
d = ImageDraw.Draw(prev)
d.ellipse([13, 13, PAGE - 13, PAGE - 13], outline=(74, 85, 104, 255), width=12)
for name, x0, y0, W, H in made[:2]:
    prev.alpha_composite(Image.open(os.path.join("src/common", name)).convert("RGBA"), (x0, y0))
d = ImageDraw.Draw(prev)
slots = [("kicker", 125, 48, 216, 24), ("sub", 113, 74, 240, 22),
         ("word", 89, 100, 288, 84), ("pos", 153, 186, 160, 24),
         ("rec", 89, 210, 288, 82)]
for n, l, t, w, h in slots:
    d.rectangle([l, t, l + w, t + h], outline=(255, 40, 40, 255), width=1)
    d.text((l + 2, t - 14), n, fill=(255, 120, 120, 255), font=ImageFont.truetype(FONT_PATH, 13))
os.makedirs("/data/mock", exist_ok=True)
prev.save("/data/mock/arcs-preview.png")
print("slots:", slots)
