// 2.0 封面「大字版」——针对 AstroBox 准则 4.5 那条 NEEDFIX 重做。
// 跑法：node test/render-20-cover-big.mjs
//
// 审核员原话：头图要以较大的元素展示资源名称或内容；资源页头图本来就小，内容再小就完全看不清。
// 所以这版把上一版（甲）的 5 行小字卖点全砍掉，只留：
//   超大标题 + 一行副标题 + 一行卖点 + 一块占画面 75% 高度的首页屏（163 看得清）
//   + 一颗高考当天的太阳（300px，仍是能读的尺寸），不再放第三块屏。
// 出 2400×1600 母版，再 Lanczos 缩 1200×800。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { made, OUT } from './render-20.mjs'

const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64')
const F = (i) => b64(made[i].png)

const W = 1200
const H = 800
const SOFT = '#93b4fb'
const ORANGE = '#ff6a1f'

const hero = { i: 0, x: 560, y: 100, d: 600, z: 3 }
const sun = { i: 7, x: 296, y: 466, d: 300, z: 1 }
const hx = hero.x + hero.d / 2
const hy = hero.y + hero.d / 2
const rings = [hero.d + 96, hero.d + 200]
  .map((d) => `<div class="ring" style="left:${hx - d / 2}px;top:${hy - d / 2}px;width:${d}px;height:${d}px"></div>`)
  .join('\n  ')

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC',sans-serif}
.cv{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#08080a}
.glow{position:absolute;left:0;top:0;width:${W}px;height:${H}px;
  background:
    radial-gradient(880px 680px at 72% 46%, rgba(37,99,235,0.24), rgba(8,8,10,0) 70%),
    radial-gradient(520px 440px at 30% 62%, rgba(255,106,31,0.13), rgba(8,8,10,0) 72%),
    radial-gradient(560px 460px at 88% 20%, rgba(251,191,36,0.10), rgba(8,8,10,0) 72%)}
.ring{position:absolute;border-radius:50%;border:1px solid rgba(147,180,251,0.10)}
.tag{position:absolute;left:76px;top:94px;height:44px;padding:0 20px;border-radius:22px;
  border:1px solid rgba(37,99,235,0.55);background:rgba(37,99,235,0.16);
  display:flex;align-items:center;font-size:23px;font-weight:700;letter-spacing:4px;color:${SOFT}}
h1{position:absolute;left:70px;top:150px;margin:0;font-size:100px;line-height:104px;font-weight:700;
  letter-spacing:3px;color:#fff}
.sub{position:absolute;left:76px;top:280px;font-size:34px;line-height:40px;color:#a1a1a6;letter-spacing:2px}
.rule{position:absolute;left:78px;top:344px;width:132px;height:4px;border-radius:2px;background:${ORANGE}}
.line{position:absolute;left:78px;top:376px;width:470px;font-size:31px;line-height:44px;color:#d6d6db;letter-spacing:1px}
img.sc{position:absolute;border-radius:50%}
</style></head><body>
<div class="cv">
  <div class="glow"></div>
  ${rings}
  <img class="sc" src="${F(sun.i)}" style="left:${sun.x}px;top:${sun.y}px;width:${sun.d}px;height:${sun.d}px;z-index:${sun.z};
    box-shadow:0 0 0 1px rgba(147,180,251,0.14), 0 22px 54px rgba(0,0,0,0.80)">
  <img class="sc" src="${F(hero.i)}" style="left:${hero.x}px;top:${hero.y}px;width:${hero.d}px;height:${hero.d}px;z-index:${hero.z};
    box-shadow:0 0 0 2px rgba(147,180,251,0.22), 0 34px 84px rgba(0,0,0,0.92)">
  <div class="tag">2.0 更新</div>
  <h1>备考倒计时</h1>
  <div class="sub">抬腕就知道还剩几天</div>
  <div class="rule"></div>
  <div class="line">打卡有火焰<br>高考当天，一颗太阳</div>
</div>
</body></html>`

const base = path.join(OUT, '封面-2.0-大字版')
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
