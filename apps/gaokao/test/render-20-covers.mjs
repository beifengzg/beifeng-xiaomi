// 2.0 封面三版。跑法：node test/render-20-covers.mjs
//
// 帧一律来自 render-20.mjs 的真帧 PNG，这里只排版。三版差别只在右侧那组屏的选法和疏密：
//   甲  首页当主角，太阳 + 像素开屏叠在右上/右下（信息最清楚）
//   乙  庆祝页当主角（2.0 新东西最多的一屏），首页和本月退到两侧
//   丙  四块屏沿右缘排一条弧，卖点写满一整列
// 每版都出 2400×1600 母版 + Lanczos 缩一份 1200×800（AstroBox 推荐尺寸）。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { made, OUT } from './render-20.mjs'

const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64')
const F = (i) => b64(made[i].png)

const W = 1200
const H = 800
const BLUE = '#2563eb'
const SOFT = '#93b4fb'
const ORANGE = '#ff6a1f'
const GOLD = '#fbbf24'
const PURPLE = '#6f87fd'

const BASE_BULLETS = [
  [ORANGE, '打卡有火焰 · 休息有月亮'],
  [GOLD, '高考当天，一颗太阳'],
  [BLUE, '设置挪进第三屏，左滑就到'],
  [SOFT, '像素牌匾开屏「金榜题名」'],
  [PURPLE, '到那天只弹一次，平时不打扰']
]

const VARIANTS = [
  {
    tag: '甲',
    cluster: [
      { i: 0, x: 572, y: 222, d: 380, z: 3 },
      { i: 7, x: 869, y: 95, d: 286, z: 2 },
      { i: 6, x: 899, y: 465, d: 262, z: 1 }
    ],
    bullets: BASE_BULLETS,
    glow: `radial-gradient(760px 560px at 79% 44%, rgba(37,99,235,0.20), rgba(8,8,10,0) 70%),
           radial-gradient(420px 340px at 86% 26%, rgba(255,106,31,0.13), rgba(8,8,10,0) 70%),
           radial-gradient(520px 420px at 90% 78%, rgba(251,191,36,0.09), rgba(8,8,10,0) 72%)`
  },
  {
    tag: '乙',
    cluster: [
      { i: 7, x: 660, y: 150, d: 430, z: 3 },
      { i: 0, x: 552, y: 402, d: 292, z: 2 },
      { i: 4, x: 902, y: 424, d: 276, z: 1 }
    ],
    bullets: BASE_BULLETS,
    glow: `radial-gradient(820px 600px at 74% 40%, rgba(255,106,31,0.16), rgba(8,8,10,0) 70%),
           radial-gradient(520px 420px at 92% 74%, rgba(37,99,235,0.18), rgba(8,8,10,0) 72%)`
  },
  {
    tag: '丙',
    cluster: [
      { i: 6, x: 606, y: 300, d: 214, z: 1 },
      { i: 0, x: 700, y: 176, d: 262, z: 2 },
      { i: 7, x: 852, y: 96, d: 292, z: 3 },
      { i: 8, x: 908, y: 402, d: 250, z: 2 }
    ],
    bullets: BASE_BULLETS.slice(0, 4).concat([[BLUE, '三屏一划就到 · 大数字换成 Teko 字库']]),
    glow: `radial-gradient(900px 620px at 80% 40%, rgba(37,99,235,0.18), rgba(8,8,10,0) 70%),
           radial-gradient(460px 380px at 92% 30%, rgba(255,106,31,0.12), rgba(8,8,10,0) 70%)`
  }
]

const build = (v) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC',sans-serif}
.cv{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#08080a}
.glow{position:absolute;left:0;top:0;width:${W}px;height:${H}px;background:${v.glow}}
.tag{position:absolute;left:76px;top:112px;height:40px;padding:0 18px;border-radius:20px;
  border:1px solid rgba(37,99,235,0.55);background:rgba(37,99,235,0.14);
  display:flex;align-items:center;font-size:20px;font-weight:700;letter-spacing:3px;color:${SOFT}}
h1{position:absolute;left:74px;top:166px;margin:0;font-size:80px;line-height:96px;font-weight:700;
  letter-spacing:2px;color:#fff}
.sub{position:absolute;left:78px;top:272px;font-size:27px;line-height:34px;color:#8e8e93;letter-spacing:1px}
.rule{position:absolute;left:78px;top:330px;width:120px;height:3px;border-radius:2px;background:${ORANGE}}
ul{position:absolute;left:78px;top:368px;width:470px;margin:0;padding:0;list-style:none}
li{display:flex;align-items:center;height:56px;font-size:24px;line-height:30px;color:#d6d6db;letter-spacing:0.5px}
.dot{width:9px;height:9px;border-radius:5px;margin-right:15px;flex:0 0 9px}
.foot{position:absolute;left:78px;top:706px;font-size:18px;line-height:24px;color:#636366;letter-spacing:0.5px}
img.sc{position:absolute;border-radius:50%;filter:drop-shadow(0 20px 44px rgba(0,0,0,0.80))}
</style></head><body>
<div class="cv">
  <div class="glow"></div>
  ${v.cluster.map((s) => `<img class="sc" src="${F(s.i)}" style="left:${s.x}px;top:${s.y}px;width:${s.d}px;height:${s.d}px;z-index:${s.z}">`).join('\n  ')}
  <div class="tag">2.0 更新</div>
  <h1>备考倒计时</h1>
  <div class="sub">抬腕就知道还剩几天</div>
  <div class="rule"></div>
  <ul>${v.bullets.map((b) => `<li><span class="dot" style="background:${b[0]}"></span>${b[1]}</li>`).join('')}</ul>
  <div class="foot">Xiaomi Watch S3 / S4 · 466×466 圆屏 · 本地存储不联网 · 无广告无内购</div>
</div>
</body></html>`

for (const v of VARIANTS) {
  const base = path.join(OUT, 'cover-' + v.tag)
  fs.writeFileSync(base + '.html', build(v))
  execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${W},${H}`, '--force-device-scale-factor=2', '--default-background-color=00000000',
    '--virtual-time-budget=6000', `--screenshot=${base}-2400.png`, 'file://' + base + '.html'
  ].join(' '), { stdio: 'pipe' })
  fs.unlinkSync(base + '.html')
  console.log('wrote', base + '-2400.png')
}

console.log('done', VARIANTS.map((v) => 'cover-' + v.tag + '-2400.png').join(' '))
