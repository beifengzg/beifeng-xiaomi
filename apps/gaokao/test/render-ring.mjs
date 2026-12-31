// 第三轮真机反馈：第二页那圈环画错了东西。跑法：node test/render-ring.mjs
//   -> /data/mock/环色与间距对比.png
// 帧一律调 render-preview.mjs 里那两个真函数 home() / month()，只多传一个模式参数，
// 不另画第二套示意图。
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { NUMFACE, home, month, RING_R, RING_STROKE,
  stNone, stDone, t3 } from './render-preview.mjs'
import { examProgress } from '../src/common/datecalc.js'

const CX = 233
const INNER = RING_R - RING_STROKE / 2 // 首页环内沿 = 223

// 改前：left 78 top 336 232×64 r32 / 小圆 324,340 56 r28；节日是 196×40 独立胶囊
const OLD = { l: 78, t: 336, w: 232, h: 64, r: 32, rl: 324, rt: 340, rs: 56, rr: 28 }
// 改后：再上抬 10，节日并进 top 388 那一行
const NEW = { l: 78, t: 312, w: 232, h: 58, r: 29, rl: 324, rt: 313, rs: 56, rr: 28 }

// 圆角矩形离屏幕圆心最远的那个「漆」点：取四个圆角弧的 弧心距 + 半径
function maxReach(g) {
  const cs = [
    [g.l + g.r, g.t + g.r], [g.l + g.w - g.r, g.t + g.r],
    [g.l + g.r, g.t + g.h - g.r], [g.l + g.w - g.r, g.t + g.h - g.r]
  ]
  let m = 0
  for (const [x, y] of cs) m = Math.max(m, Math.hypot(x - CX, y - CX) + g.r)
  const rc = Math.hypot(g.rl + g.rr - CX, g.rt + g.rr - CX) + g.rr
  return { pill: m, rest: rc, all: Math.max(m, rc) }
}
const oldM = maxReach(OLD)
const newM = maxReach(NEW)
const nowD = new Date(2026, 11, 24)
const pctNew = examProgress(t3, nowD)
console.log('环内沿', INNER)
console.log('改前：胶囊最外', oldM.pill.toFixed(1), '小圆', oldM.rest.toFixed(1), '留白', (INNER - oldM.all).toFixed(1))
console.log('改后：胶囊最外', newM.pill.toFixed(1), '小圆', newM.rest.toFixed(1), '留白', (INNER - newM.all).toFixed(1))
console.log('第二页环：改前 77%（本月24/31）→ 改后 ' + pctNew + '%（上次高考6/7→这次高考）')

// ---- 几何标注帧：改前画红虚线，改后画绿虚线，环内沿白虚线 ----
// 说明文字全放标题里，帧内只画线 —— 压在 165 上根本读不了
function annotated() {
  const body = home(stNone, t3)
  const circ = (r, col, dash) =>
    `<circle cx="${CX}" cy="${CX}" r="${r}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="${dash}"/>`
  const box = (g, col) =>
    `<div style="position:absolute;left:${g.l}px;top:${g.t}px;width:${g.w}px;height:${g.h}px;
      border:2px dashed ${col};border-radius:${g.r}px"></div>
     <div style="position:absolute;left:${g.rl}px;top:${g.rt}px;width:${g.rs}px;height:${g.rs}px;
      border:2px dashed ${col};border-radius:${g.rr}px"></div>`
  return body
    + `<svg width="466" height="466" style="position:absolute;left:0;top:0">
      ${circ(INNER, '#ffffff', '6 6')}
      ${circ(oldM.pill, '#ff453a', '4 5')}
      ${circ(newM.pill, '#30d158', '4 5')}
    </svg>`
    + box(OLD, '#ff453a') + box(NEW, '#30d158')
}

const cells = [
  ['第二页 · 改前：环 77% 是「本月过了 24/31 天」，标题只写「12月·第24天」—— 他按高考去读，以为只剩 1/4', month(stDone, 'month')],
  ['第二页 · 改后：环 ' + pctNew + '% = 高考已走完（上一次高考 6/7 → 这次高考 6/7，整 365 天走了 200 天），标题写死在环顶上', month(stDone, 'exam')],
  ['第一页 · 改后：196×40 的节日胶囊删了，「6月7日 · 周一 · 距元旦 8 天」挤成最底一行；两颗按钮再上抬 10', home(stNone, t3)],
  ['间距标注：白虚线 = 环内沿 223；红 = 改前胶囊最外点 214.6（只剩 8.4）；绿 = 改后 ' + newM.pill.toFixed(1) + '（留 ' + (INNER - newM.all).toFixed(1) + '）', annotated()]
]

const wrap = (cap, body) =>
  `<div style="width:600px;flex:0 0 600px;margin-bottom:26px"><p style="font-size:16px;font-weight:600;color:#fff;margin:0 0 9px;min-height:44px">${cap}</p>
   <div style="width:600px;height:600px;border-radius:50%;overflow:hidden;background:#000;border:1px solid #33333a;position:relative">
     <div style="width:466px;height:466px;position:absolute;left:0;top:0;transform:scale(1.2875);transform-origin:0 0;background:#000;color:#fff;font-family:'Noto Sans CJK SC',sans-serif">${body}</div></div></div>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${NUMFACE}
body{margin:0;background:#0b0b0d;color:#e8e8ea;font-family:"Noto Sans CJK SC",sans-serif;padding:26px 26px 30px;width:1286px}
h1{font-size:22px;margin:0 0 6px;color:#fff}
.sub{font-size:13px;color:#82828a;margin:0 0 22px;line-height:21px}
.row{display:flex;gap:26px;flex-wrap:wrap}
</style></head><body>
<h1>备考倒计时 · 第三轮真机反馈：第二页那圈环原来画的是本月，不是高考</h1>
<p class="sub">左上就是你截图那张：环走了 3/4，页面又没写环代表什么，谁都会读成「高考只剩 1/4」，可首页明明是 165 天。这是我画错了东西，不是颜色问题。改后环吃高考总进度 —— 分母是上一次高考 6 月 7 日到这次考试日的天数（高三正好 365 天；不存存档，按日期算出来，清空重装也还在），分子是已经过去的天数，环顶上直接写死「高考已走完 X%」，不让它自己猜。本月那份数据没丢，交给 31 颗小球和底下「12月打卡」。起点不放进存档：以前存过一个「建档日」，一清空存档就退成 0%，看着像坏了 —— 现在按学年算，怎么清都在。第一页那颗节日胶囊按你说的缩进最底一行。大数字这次按你说的放大到和预览图一样大（表上墨迹 178px，字号 283），预览图乘 0.76 折算后和表上同一个尺寸。按钮排再上抬 10px 给底部腾地方。</p>
<div class="row">${cells.map((f) => wrap(f[0], f[1])).join('')}</div>
</body></html>`

fs.writeFileSync('/data/mock/ring-gap-impl.html', html)
execSync('google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars ' +
  '--window-size=1286,2600 --force-device-scale-factor=1 --virtual-time-budget=4000 ' +
  "--screenshot=/data/mock/_ring.png file:///data/mock/ring-gap-impl.html", { stdio: 'pipe' })
execSync("convert /data/mock/_ring.png -fuzz 2% -trim +repage -bordercolor '#0b0b0d' -border 24 " +
  "'/data/mock/环色与间距对比.png' && rm /data/mock/_ring.png", { stdio: 'pipe' })
console.log('-> /data/mock/环色与间距对比.png')
