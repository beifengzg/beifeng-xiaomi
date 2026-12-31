// 1.0 封面「大字版」——针对 AstroBox 准则 4.5 那条 NEEDFIX，内容全部只用 1.0 包里真有的东西。
// 跑法：node test/render-10-cover-big.mjs
//
// 素材直接取 /data/mock/store/ 里那批 1.0 预览图（test/render-store.mjs 出的真帧，948×948 透明底）：
//   预览图1 = 首页（蓝环 + 165 + 今天已打卡）  预览图2 = 第二页（高考进度环 + 本月小球）
// 审核员说头图在资源页里本来就小，"内容再小一点就会完全看不清"，要"以较大的元素展示资源的名称或内容"。
// 所以这版：超大标题 + 一行副标题 + 两行卖点，首页屏放大到 600px（占画面 75% 高度），
// 第二块屏 300px 只放本月页，不放第三块屏，也不写任何 2.0 才有的东西（太阳 / 火焰 / 月亮 / 牌匾 / 左滑设置）。
// 出 2400×1600 母版，再 Lanczos 缩 1200×800，另外缩一张 360×240 做缩略自查。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'

const SRC = '/data/mock/store'
const OUT = '/data/mock/store10'
const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64')

const W = 1200
const H = 800
const BLUE = '#2563eb'
const SOFT = '#93b4fb'

const hero = { f: '预览图1.png', x: 560, y: 100, d: 600, z: 3 }
const sub2 = { f: '预览图2.png', x: 306, y: 474, d: 288, z: 1 }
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
    radial-gradient(880px 680px at 72% 46%, rgba(37,99,235,0.26), rgba(8,8,10,0) 70%),
    radial-gradient(520px 440px at 30% 62%, rgba(37,99,235,0.14), rgba(8,8,10,0) 72%),
    radial-gradient(520px 420px at 12% 22%, rgba(10,208,120,0.08), rgba(8,8,10,0) 72%)}
.ring{position:absolute;border-radius:50%;border:1px solid rgba(147,180,251,0.10)}
.tag{position:absolute;left:76px;top:94px;height:44px;padding:0 20px;border-radius:22px;
  border:1px solid rgba(37,99,235,0.55);background:rgba(37,99,235,0.16);
  display:flex;align-items:center;font-size:23px;font-weight:700;letter-spacing:4px;color:${SOFT}}
h1{position:absolute;left:70px;top:150px;margin:0;font-size:100px;line-height:104px;font-weight:700;
  letter-spacing:3px;color:#fff}
.sub{position:absolute;left:76px;top:280px;font-size:34px;line-height:40px;color:#a1a1a6;letter-spacing:2px}
.rule{position:absolute;left:78px;top:344px;width:132px;height:4px;border-radius:2px;background:${BLUE}}
.line{position:absolute;left:78px;top:376px;width:486px;font-size:30px;line-height:46px;color:#d6d6db;letter-spacing:1px}
img.sc{position:absolute}
</style></head><body>
<div class="cv">
  <div class="glow"></div>
  ${rings}
  <img class="sc" src="${b64(path.join(SRC, sub2.f))}" style="left:${sub2.x}px;top:${sub2.y}px;width:${sub2.d}px;height:${sub2.d}px;z-index:${sub2.z}">
  <img class="sc" src="${b64(path.join(SRC, hero.f))}" style="left:${hero.x}px;top:${hero.y}px;width:${hero.d}px;height:${hero.d}px;z-index:${hero.z}">
  <div class="tag">免费 · 无广告</div>
  <h1>备考倒计时</h1>
  <div class="sub">抬腕就知道还剩几天</div>
  <div class="rule"></div>
  <div class="line">高考 · 中考 · 单招，日期自己挑<br>每天点一下，一个月一眼看清</div>
</div>
</body></html>`

const base = path.join(OUT, '封面-1.0-大字版')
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
  `im.resize((360, 240), Image.LANCZOS).save("${base}-缩略检查360.png")`,
  'print("resized", im.size)'
].join('\n')
execSync("python3 -c '" + py + "'", { stdio: 'inherit' })
console.log('wrote', base + '-1200x800.png')
