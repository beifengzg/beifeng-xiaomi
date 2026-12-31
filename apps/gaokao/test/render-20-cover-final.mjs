// 2.0 封面定稿渲染。跑法：node test/render-20-cover-final.mjs
//
// 构图沿用甲版（首页当主角，太阳 + 像素牌匾开屏叠在右缘），这版只做三处提精度：
//   1. 每块屏加一圈极淡的冷色描边 + 更深的投影，圆屏不再和纯黑背景糊在一起
//   2. 主角屏后面加两道同心细环，给右侧一组屏一点纵深
//   3. 左上角放商店图标本体做品牌标记，"2.0 更新"胶囊挪到它右边
// 先出 2400×1600 母版，再用 PIL Lanczos 缩一份 1200×800。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { made, OUT } from './render-20.mjs'

const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64')
const F = (i) => b64(made[i].png)
const ICON = b64('/data/mock/store/图标-官方风格-清单对勾-192.png')

const W = 1200
const H = 800
const BLUE = '#2563eb'
const SOFT = '#93b4fb'
const ORANGE = '#ff6a1f'
const GOLD = '#fbbf24'
const PURPLE = '#6f87fd'

const cluster = [
  { i: 0, x: 572, y: 222, d: 380, z: 3, hero: true },
  { i: 7, x: 869, y: 95, d: 286, z: 2 },
  { i: 6, x: 899, y: 465, d: 262, z: 1 }
]

const bullets = [
  [ORANGE, '打卡有火焰 · 休息有月亮'],
  [GOLD, '高考当天，一颗太阳'],
  [BLUE, '设置挪进第三屏，左滑就到'],
  [SOFT, '像素牌匾开屏「金榜题名」'],
  [PURPLE, '到那天只弹一次，平时不打扰']
]

const hero = cluster[0]
const cx = hero.x + hero.d / 2
const cy = hero.y + hero.d / 2
const rings = [hero.d + 74, hero.d + 150]
  .map((d) => `<div class="ring" style="left:${cx - d / 2}px;top:${cy - d / 2}px;width:${d}px;height:${d}px"></div>`)
  .join('\n  ')

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC',sans-serif}
.cv{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#08080a}
.glow{position:absolute;left:0;top:0;width:${W}px;height:${H}px;
  background:
    radial-gradient(820px 620px at 78% 46%, rgba(37,99,235,0.22), rgba(8,8,10,0) 70%),
    radial-gradient(460px 380px at 87% 24%, rgba(255,106,31,0.15), rgba(8,8,10,0) 70%),
    radial-gradient(560px 460px at 91% 79%, rgba(251,191,36,0.10), rgba(8,8,10,0) 72%)}
.ring{position:absolute;border-radius:50%;border:1px solid rgba(147,180,251,0.10)}
.icon{position:absolute;left:78px;top:96px;width:54px;height:54px;border-radius:50%;
  box-shadow:0 10px 26px rgba(0,0,0,0.70), 0 0 0 1px rgba(255,255,255,0.10)}
.tag{position:absolute;left:148px;top:106px;height:38px;padding:0 17px;border-radius:19px;
  border:1px solid rgba(37,99,235,0.55);background:rgba(37,99,235,0.16);
  display:flex;align-items:center;font-size:19px;font-weight:700;letter-spacing:3px;color:${SOFT}}
h1{position:absolute;left:74px;top:172px;margin:0;font-size:82px;line-height:98px;font-weight:700;
  letter-spacing:2px;color:#fff}
.sub{position:absolute;left:78px;top:282px;font-size:27px;line-height:34px;color:#8e8e93;letter-spacing:1px}
.rule{position:absolute;left:78px;top:340px;width:124px;height:3px;border-radius:2px;background:${ORANGE}}
ul{position:absolute;left:78px;top:376px;width:470px;margin:0;padding:0;list-style:none}
li{display:flex;align-items:center;height:56px;font-size:24px;line-height:30px;color:#d6d6db;letter-spacing:0.5px}
.dot{width:9px;height:9px;border-radius:5px;margin-right:15px;flex:0 0 9px}
.foot{position:absolute;left:78px;top:708px;font-size:18px;line-height:24px;color:#636366;letter-spacing:0.5px}
img.sc{position:absolute;border-radius:50%}
</style></head><body>
<div class="cv">
  <div class="glow"></div>
  ${rings}
  ${cluster
    .map(
      (s) =>
        `<img class="sc" src="${F(s.i)}" style="left:${s.x}px;top:${s.y}px;width:${s.d}px;height:${s.d}px;z-index:${s.z};` +
        `box-shadow:0 0 0 ${s.hero ? 2 : 1}px rgba(147,180,251,${s.hero ? 0.20 : 0.13}),` +
        `0 ${s.hero ? 30 : 22}px ${s.hero ? 70 : 52}px rgba(0,0,0,${s.hero ? 0.90 : 0.78})">`
    )
    .join('\n  ')}
  <img class="icon" src="${ICON}">
  <div class="tag">2.0 更新</div>
  <h1>备考倒计时</h1>
  <div class="sub">抬腕就知道还剩几天</div>
  <div class="rule"></div>
  <ul>${bullets.map((b) => `<li><span class="dot" style="background:${b[0]}"></span>${b[1]}</li>`).join('')}</ul>
  <div class="foot">Xiaomi Watch S3 / S4 · 466×466 圆屏 · 本地存储不联网 · 无广告无内购</div>
</div>
</body></html>`

const base = path.join(OUT, '封面-2.0')
fs.writeFileSync(base + '-2400.html', html)
execSync([
  'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--window-size=${W},${H}`, '--force-device-scale-factor=2', '--default-background-color=00000000',
  '--virtual-time-budget=6000', `--screenshot=${base}-2400.png`, 'file://' + base + '-2400.html'
].join(' '), { stdio: 'pipe' })
fs.unlinkSync(base + '-2400.html')
console.log('wrote', base + '-2400.png')

const py = [
  'from PIL import Image',
  `im = Image.open("${base}-2400.png").convert("RGB")`,
  `im.resize((1200, 800), Image.LANCZOS).save("${base}-1200x800.png")`,
  'print("resized", im.size)'
].join('\n')
execSync("python3 -c '" + py + "'", { stdio: 'inherit' })
console.log('wrote', base + '-1200x800.png')
