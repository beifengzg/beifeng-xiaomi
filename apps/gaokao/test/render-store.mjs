// 上架素材出图。跑法：node test/render-store.mjs
//
// 只做两件事：
//   1) 从 render-preview.mjs 复用真帧，逐帧出 466 圆屏 → 948×948 透明底圆形 PNG（预览图）
//   2) 用这些 PNG 合成 1200×800 封面三版（甲 左文右两屏 / 乙 三屏横排 / 丙 单屏居中大字）
// 帧内容一律来自 render-preview.mjs 的 frames，这里不重画，避免和真代码对不上。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { frames, NUMFACE } from './render-preview.mjs'

const OUT = '/data/mock/store'
fs.mkdirSync(OUT, { recursive: true })

const BG = '#0b0b0d'

// ---- 1. 单帧圆屏 ----
// 选帧理由：首页已打卡（主界面）/ 本月环（最好看的一屏）/ 选目标 / 挑日子加减号 /
// 设置页（主题色+节日）/ 100 天里程碑祝福。缺卡红那一屏和首页太像，不占名额。
const PICKS = [1, 4, 5, 6, 9, 11]

// 外圈 4px 深灰表壳：预览图 3/4/5/6 本身几乎全黑，没有这圈边，
// 在 AstroBox 的深色卡片上会糊成一团看不出是个圆屏。
const BEZ = 4
const PAGE = 466 + BEZ * 2

const roundPage = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>
${NUMFACE}
html,body{margin:0;padding:0;background:transparent}
*{box-sizing:border-box}
</style></head><body>
<div style="width:${PAGE}px;height:${PAGE}px;border-radius:50%;background:#26262b;padding:${BEZ}px">
 <div style="width:466px;height:466px;border-radius:50%;overflow:hidden;background:#000;position:relative">
  <div style="width:466px;height:466px;position:absolute;left:0;top:0;background:#000;color:#fff;font-family:'Noto Sans CJK SC',sans-serif">${body}</div>
 </div>
</div>
</body></html>`

const shot = (htmlFile, png, w, h, dsf) => {
  execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox',
    '--hide-scrollbars', `--window-size=${w},${h}`,
    `--force-device-scale-factor=${dsf}`, '--default-background-color=00000000',
    '--virtual-time-budget=4000', `--screenshot=${png}`, 'file://' + htmlFile
  ].join(' '), { stdio: 'pipe' })
}

const names = []
for (let i = 0; i < PICKS.length; i += 1) {
  const f = frames[PICKS[i]]
  const base = path.join(OUT, `frame${i}`)
  fs.writeFileSync(base + '.html', roundPage(f[1]))
  shot(base + '.html', base + '.png', PAGE, PAGE, 2)
  const nm = `预览图${i + 1}.png`
  fs.copyFileSync(base + '.png', path.join(OUT, nm))
  fs.unlinkSync(base + '.png')
  fs.unlinkSync(base + '.html')
  names.push({ nm, cap: f[0], idx: PICKS[i] })
  console.log(nm, '<-', f[0])
}

// ---- 2. 封面三版 ----
const img = (n, size) => `<img src="${n}" style="width:${size}px;height:${size}px;display:block">`

const coverCss = `
html,body{margin:0;padding:0}
*{box-sizing:border-box}
.bg{position:relative;width:1200px;height:800px;background:${BG};overflow:hidden;
  font-family:'Noto Sans CJK SC',sans-serif;color:#fff}
.glow{position:absolute;border-radius:50%;filter:blur(90px)}
`

// 甲：左文右两屏（推荐）。文字右边界 552，小圆最左 620，互不相压。
const jia = `<div class="bg">
  <div class="glow" style="left:520px;top:-160px;width:640px;height:640px;background:rgba(10,132,255,.30)"></div>
  <div class="glow" style="left:-140px;top:520px;width:420px;height:420px;background:rgba(10,132,255,.14)"></div>
  <div style="position:absolute;left:72px;top:138px;width:480px">
    <div style="display:inline-block;padding:9px 20px;border-radius:20px;border:2px solid rgba(10,132,255,.55);background:rgba(10,132,255,.12);font-size:23px;color:#8ab8ff">Xiaomi Watch S3 圆屏专用</div>
    <div style="margin-top:24px;font-size:80px;font-weight:700;line-height:94px;letter-spacing:2px">备考倒计时</div>
    <div style="margin-top:16px;font-size:31px;line-height:45px;color:#a9a9b2">高考 · 中考 · 单招，还剩几天<br>每天一下，把日子过成圈</div>
    <div style="margin-top:30px;font-size:25px;line-height:38px;color:#6f6f78">纯本地存档 · 不要网络<br>不要账号 · 完全免费</div>
  </div>
  <div style="position:absolute;left:682px;top:70px">${img(names[0].nm, 452)}</div>
  <div style="position:absolute;left:620px;top:496px">${img(names[1].nm, 292)}</div>
</div>`

// 乙：三屏横排 + 标题条
const yi = `<div class="bg">
  <div class="glow" style="left:300px;top:-220px;width:600px;height:600px;background:rgba(10,132,255,.22)"></div>
  <div style="position:absolute;left:0;top:78px;width:1200px;text-align:center">
    <div style="font-size:74px;font-weight:700;line-height:86px;letter-spacing:3px">备考倒计时</div>
    <div style="margin-top:14px;font-size:30px;color:#a9a9b2">高考 · 中考 · 单招 —— 在手表上每天点一下</div>
  </div>
  <div style="position:absolute;left:0;top:250px;width:1200px;display:flex;justify-content:center;align-items:flex-end;gap:46px">
    <div style="opacity:.9">${img(names[4].nm, 316)}</div>
    <div>${img(names[0].nm, 404)}</div>
    <div style="opacity:.9">${img(names[1].nm, 316)}</div>
  </div>
  <div style="position:absolute;left:0;top:700px;width:1200px;text-align:center;font-size:24px;color:#6f6f78">纯本地存档 · 不要网络 · 不要账号 · 完全免费</div>
</div>`

// 丙：单屏居中大字
const bing = `<div class="bg">
  <div class="glow" style="left:340px;top:40px;width:560px;height:560px;background:rgba(10,132,255,.26)"></div>
  <div style="position:absolute;left:340px;top:52px">${img(names[0].nm, 520)}</div>
  <div style="position:absolute;left:0;top:616px;width:1200px;text-align:center">
    <div style="font-size:70px;font-weight:700;line-height:82px;letter-spacing:2px">备考倒计时</div>
    <div style="margin-top:14px;font-size:30px;color:#a9a9b2">还剩几天，抬腕就知道 · 高考 / 中考 / 单招</div>
  </div>
</div>`

const covers = [['封面-甲-左文右两屏', jia], ['封面-乙-三屏横排', yi], ['封面-丙-单屏居中', bing]]
for (const [nm, body] of covers) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${coverCss}</style></head><body>${body}</body></html>`
  const hf = path.join(OUT, nm + '.html')
  fs.writeFileSync(hf, html)
  shot(hf, path.join(OUT, nm + '-raw.png'), 1200, 800, 2)
  execSync(`convert "${path.join(OUT, nm + '-raw.png')}" -resize 1200x800 "${path.join(OUT, nm + '.png')}" && rm "${path.join(OUT, nm + '-raw.png')}"`, { stdio: 'pipe' })
  console.log('cover ->', nm + '.png')
}

// ---- 3. 三版封面拼一张对比图 ----
const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:26px;background:#111114;color:#e8e8ea;font-family:'Noto Sans CJK SC',sans-serif;width:1260px}
h1{font-size:22px;margin:0 0 6px;color:#fff}
p.sub{font-size:14px;color:#82828a;margin:0 0 20px;line-height:22px}
.blk{margin-bottom:26px}
.blk>span{display:block;font-size:16px;font-weight:600;margin-bottom:8px}
img{display:block;width:1200px;height:800px;border-radius:14px;border:1px solid #33333a}
</style></head><body>
<h1>备考倒计时 · 上架封面三版（1200×800，3:2）</h1>
<p class="sub">三版都用真帧渲染出来的圆屏，没画假图。甲信息最全（能一眼看到界面长什么样 + 三句话卖点）；乙三屏并排最热闹，但标题占掉一块、单屏变小；丙最干净，可惜只露出一屏。我选甲。</p>
${covers.map(([nm]) => `<div class="blk"><span>${nm}</span><img src="${nm}.png"></div>`).join('')}
</body></html>`
fs.writeFileSync('/data/mock/store/封面三版.html', sheet)
shot('/data/mock/store/封面三版.html', '/data/mock/store/封面三版.png', 1260, 2700, 1)
console.log('对比图 -> /data/mock/store/封面三版.png')

// ---- 4. 六张预览图拼一张，方便一眼看完 ----
const psh = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:26px;background:#111114;color:#e8e8ea;font-family:'Noto Sans CJK SC',sans-serif;width:1320px}
h1{font-size:22px;margin:0 0 6px;color:#fff}
p.sub{font-size:14px;color:#82828a;margin:0 0 20px;line-height:22px}
.row{display:flex;gap:24px;flex-wrap:wrap}
.blk{width:410px}
.blk>span{display:block;font-size:15px;font-weight:600;margin-bottom:8px;line-height:21px}
img{display:block;width:410px;height:410px}
</style></head><body>
<h1>备考倒计时 · 上架预览图 6 张（948×948，透明底圆形）</h1>
<p class="sub">全部由 test/render-preview.mjs 里那份真帧渲染结果直接出图，跟手表上跑的是同一套坐标。基准日 2026-12-24，高三目标 2027-06-07。</p>
<div class="row">${names.map((n, i) => `<div class="blk"><span>${i + 1}. ${n.cap}</span><img src="${n.nm}"></div>`).join('')}</div>
</body></html>`
fs.writeFileSync('/data/mock/store/预览图六张.html', psh)
shot('/data/mock/store/预览图六张.html', '/data/mock/store/预览图六张.png', 1320, 1900, 1)
console.log('预览拼图 -> /data/mock/store/预览图六张.png')

fs.writeFileSync(path.join(OUT, '清单.txt'), names.map((n) => `${n.nm}  ←  ${n.cap}`).join('\n') + '\n')
console.log('done')
