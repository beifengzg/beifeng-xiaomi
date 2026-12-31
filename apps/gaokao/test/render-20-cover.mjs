// 2.0 封面 + 预览图合成。跑法：node test/render-20-cover.mjs
//
// 帧一律用 render-20.mjs 刚出的真帧 PNG（948×948，自带 4px 表壳），这里只排版不重画。
// 封面按 3:2 出两版尺寸：2400×1600（高清母版）和 1200×800（AstroBox 推荐尺寸，
// 由母版 Lanczos 缩下来，比直接按 1200 渲染更锐）。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { frames, made, OUT } from './render-20.mjs'

const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64')
const F = (i) => b64(made[i].png)

const W = 1200
const H = 800
const BLUE = '#2563eb'
const SOFT = '#93b4fb'
const ORANGE = '#ff6a1f'
const GOLD = '#fbbf24'
const PURPLE = '#6f87fd'

// 三块屏：首页（主角）+ 高考当天那颗太阳 + 像素牌匾开屏
const cluster = [
  { i: 0, x: 572, y: 222, d: 380, z: 3 },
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

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC',sans-serif}
.cv{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#08080a}
.glow{position:absolute;left:0;top:0;width:${W}px;height:${H}px;
  background:
    radial-gradient(760px 560px at 79% 44%, rgba(37,99,235,0.20), rgba(8,8,10,0) 70%),
    radial-gradient(420px 340px at 86% 26%, rgba(255,106,31,0.13), rgba(8,8,10,0) 70%),
    radial-gradient(520px 420px at 90% 78%, rgba(251,191,36,0.09), rgba(8,8,10,0) 72%)}
.hair{position:absolute;left:0;top:${H - 1}px;width:${W}px;height:1px;background:#141418}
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
<div class="cv" id="cv">
  <div class="glow"></div>
  ${cluster.map((s) => `<img class="sc" src="${F(s.i)}" style="left:${s.x}px;top:${s.y}px;width:${s.d}px;height:${s.d}px;z-index:${s.z}">`).join('\n  ')}
  <div class="tag">2.0 更新</div>
  <h1>备考倒计时</h1>
  <div class="sub">抬腕就知道还剩几天</div>
  <div class="rule"></div>
  <ul>${bullets.map((b) => `<li><span class="dot" style="background:${b[0]}"></span>${b[1]}</li>`).join('')}</ul>
  <div class="foot">Xiaomi Watch S3 / S4 · 466×466 圆屏 · 本地存储不联网 · 无广告无内购</div>
  <div class="hair"></div>
</div>
</body></html>`

const base = path.join(OUT, 'cover')
fs.writeFileSync(base + '.html', html)
execSync([
  'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--window-size=${W},${H}`, '--force-device-scale-factor=2', '--default-background-color=00000000',
  '--virtual-time-budget=6000', `--screenshot=${base}-2400.png`, 'file://' + base + '.html'
].join(' '), { stdio: 'pipe' })
console.log('wrote', base + '-2400.png')

// ---- 预览图（948×948，按 2.0 的卖点排序）----
const PICKS = [
  [0, '预览图1.png', '第一页 · 大数字是 Teko 位图字库，环跟状态变色（橙=已打卡）'],
  [7, '预览图2.png', '庆祝页 · 高考当天：一颗太阳 + 当天换一句的祝福'],
  [8, '预览图3.png', '庆祝页 · 打卡完成（橙 + 火焰）'],
  [9, '预览图4.png', '庆祝页 · 今天休息（紫 + 月亮）'],
  [4, '预览图5.png', '第二页 · 环 = 高考已走完的百分比，一圈小球才是本月每一天'],
  [5, '预览图6.png', '第三页 · 设置：2.0 起左滑就到，主题色 + 节日提醒开关'],
  [6, '预览图7.png', '开机页 · 像素牌匾「金榜题名」'],
  [11, '预览图8.png', '庆祝页 · 里程碑 100 天'],
  [10, '预览图9.png', '庆祝页 · 节日当天（端午）'],
  [12, '预览图10.png', '目标页 第一步 · 第一次打开先选目标'],
  [13, '预览图11.png', '目标页 第二步 · 挑考试那天，一天一格']
]
for (const [i, nm, cap] of PICKS) {
  fs.copyFileSync(made[i].png, path.join(OUT, nm))
  console.log(nm, '<-', cap)
}
fs.writeFileSync(path.join(OUT, '预览图清单.txt'), PICKS.map((p) => `${p[1]}  ←  ${p[2]}`).join('\n') + '\n')
