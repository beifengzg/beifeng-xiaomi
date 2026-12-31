// 按钮切分 + 状态色环的预览图。纯预览，不参与构建。
// 跑法：node test/render-btn.mjs  ->  /data/mock/按钮切分与状态环.html
//
// 上半：三种切法（等分 / 7:3 / 大胶囊+小圆），都是"未定"状态
// 下半：选定切法以后的四个状态 + 第二页那个主题色环
//
// 画法仍然只用真机验证过的三样：绝对定位的 text、绝对定位带圆角的 div、progress type="arc"。
// 没有 transform，没有 text-shadow。

import fs from 'node:fs'
import { blank, syncRed, mockMonth, monthView, todayCode, DONE, REST } from '../src/common/track.js'
import { nextExam, daysBetween, monthPercent, weekdayName } from '../src/common/datecalc.js'
import { nextHoliday } from '../src/common/holidays.js'
import { dialStyles, dotStyleAt, DOT, DOT_TODAY } from '../src/common/arc.js'
import { themeOf, INK, tint } from '../src/common/palette.js'

const NUM_B64 = fs.readFileSync('/data/vela-gaokao/src/common/fonts/num.ttf').toString('base64')
const NUMF = 'font-family:num;'

// 状态色。三个值全部来自 palette.js 已有的颜色，不新增
const S_IDLE = INK.text // 纯白
const S_DONE = '#0a84ff' // 静蓝
const S_REST = '#34d399' // 原绿
const S_LOCK = INK.dim // 被锁掉的那一半

const now = new Date(2026, 11, 24)
const st = blank()
st.theme = 'blue'
mockMonth(st, now)
syncRed(st, now)
const c = themeOf(st.theme)
const target = nextExam(now)
const days = daysBetween(now, target)
const h = nextHoliday(now, st.off, daysBetween)
const code = todayCode(st, now)

const START = new Date(target.getFullYear() - 1, 8, 1)
const TOTAL = daysBetween(START, target)
const FRAC = Math.max(0, Math.min(1, daysBetween(START, now) / TOTAL))

const CX = 233
const CY = 233
const RING_R = 226

function polar(radius, frac) {
  const rad = (360 * frac - 90) * Math.PI / 180
  return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) }
}

function arcSvg(frac, color, track) {
  const p = polar(RING_R, frac)
  const large = 360 * frac > 180 ? 1 : 0
  return `<svg width="466" height="466" style="position:absolute;left:0;top:0">
    <circle cx="233" cy="233" r="226" fill="none" stroke="${track}" stroke-width="14"/>
    <path d="M 233 7 A 226 226 0 ${large} 1 ${p.x.toFixed(1)} ${p.y.toFixed(1)}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round"/>
  </svg>`
}

const line = (top, txt, css, left) =>
  `<div style="position:absolute;left:${left || 0}px;top:${top}px;width:466px;text-align:center;${css}">${txt}</div>`

function stateColor(cd) {
  return cd === DONE ? S_DONE : (cd === REST ? S_REST : S_IDLE)
}

function pill(x, y, w, hgt, color, filled, icon, txt, dim) {
  const fg = dim ? S_LOCK : INK.text
  const ic = dim ? S_LOCK : color
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${hgt}px;border-radius:${hgt / 2}px;` +
    `border:2px solid ${dim ? '#2c2c2e' : color};background:${filled ? color : (dim ? '#141416' : tint(color, 0.14))};` +
    `display:flex;align-items:center;justify-content:center">` +
    `<span style="font-size:${Math.round(hgt * 0.40)}px;color:${ic};margin-right:9px">${icon}</span>` +
    `<span style="font-size:${Math.round(hgt * 0.38)}px;font-weight:700;color:${fg}">${txt}</span></div>`
}

// 三种切法。都画在 y=340 这一条带上
function schemeEven(cd) {
  const lock = cd !== 'none'
  const done = cd === DONE
  const rest = cd === REST
  let s = `<div style="position:absolute;left:109px;top:340px;width:248px;height:62px;border-radius:31px;background:#101012"></div>`
  s += pill(109, 340, 124, 62, S_DONE, done, done ? '✓' : '○', done ? '已打卡' : '今天打卡', lock && !done)
  s += pill(233, 340, 124, 62, S_REST, rest, rest ? '—' : '休', rest ? '已休息' : '休息', lock && !rest)
  return s
}

function scheme73(cd) {
  const lock = cd !== 'none'
  const done = cd === DONE
  const rest = cd === REST
  let s = ''
  s += pill(75, 340, 173, 62, S_DONE, done, done ? '✓' : '○', done ? '已打卡' : '今天打卡', lock && !done)
  s += pill(256, 340, 135, 62, S_REST, rest, rest ? '—' : '休', rest ? '已休息' : '休息', lock && !rest)
  return s
}

function schemeBig(cd) {
  const lock = cd !== 'none'
  const done = cd === DONE
  const rest = cd === REST
  let s = ''
  s += pill(84, 340, 220, 62, S_DONE, done, done ? '✓' : '○', done ? '今天已打卡' : '今天打卡', lock && !done)
  // 休息做成一颗小圆：面积小 = 手贱按不到，但它仍然是"一次点下去就定死"
  s += `<div style="position:absolute;left:316px;top:343px;width:56px;height:56px;border-radius:28px;` +
    `border:2px solid ${lock && !rest ? '#2c2c2e' : S_REST};background:${rest ? S_REST : (lock ? '#141416' : tint(S_REST, 0.14))};` +
    `display:flex;align-items:center;justify-content:center">` +
    `<span style="font-size:22px;font-weight:700;color:${lock && !rest ? S_LOCK : (rest ? '#04150d' : S_REST)}">休</span></div>`
  return s
}

const SCHEMES = [
  ['甲 等分 124 / 124', '两边一样大 = 两种错误一样容易犯。而且中间那条缝，手指在圆屏上不好判断边界'],
  ['乙 7 : 3 = 173 / 135', '打卡占大头，误触更可能落在打卡上。休息那颗 135px 宽，字要缩'],
  ['丙 大胶囊 + 小圆（我拍的）', '本质还是 7:3，但拆成两个独立控件：一眼看出是"两件事"，不是一颗按钮被切开']
]

// ---------- 状态页（用丙） ----------
function home(cd, ringLabel) {
  const col = stateColor(cd)
  let s = arcSvg(FRAC, col, cd === 'none' ? '#1c1c1e' : tint(col, 0.16))
  s += line(42, '距离 ' + target.getFullYear() + ' 高考', `font-size:26px;color:${INK.gray}`)
  const top = 200 - 240 * 0.636 / 2 - 240 * 0.106
  s += line(top + 7, String(days), `font-size:240px;line-height:252px;color:#19191d;${NUMF}`, 6)
  s += line(top, String(days), `font-size:240px;line-height:252px;color:${INK.text};${NUMF}`)
  s += `<div style="position:absolute;left:135px;top:292px;width:196px;height:40px;border-radius:20px;background:${INK.card};` +
    `display:flex;align-items:center;justify-content:center">` +
    `<span style="font-size:27px;color:${c.soft}">距${h.name}</span>` +
    `<span style="font-size:30px;font-weight:700;color:${c.accent};margin:0 9px">${h.gap}</span>` +
    `<span style="font-size:27px;color:${c.soft}">天</span></div>`
  s += schemeBig(cd)
  s += line(414, (target.getMonth() + 1) + '月' + target.getDate() + '日 · ' + weekdayName(target),
    `font-size:17px;color:${INK.dim}`)
  return s
}

// ---------- 第二页：主题色环 + 状态色小球 ----------
function month() {
  const mv = monthView(st, now)
  let s = arcSvg(monthPercent(now) / 100, c.accent, c.ringTrack)
  const colors = []
  for (let i = 0; i < mv.total; i += 1) {
    const cd = mv.list[i].code
    colors.push(cd === DONE ? S_DONE : (cd === REST ? S_REST : '#212125'))
  }
  const ds = dialStyles(mv.total, colors)
  for (let i = 0; i < ds.length; i += 1) {
    if (i === mv.today - 1) continue
    s += `<div style="position:absolute;${ds[i]};width:${DOT}px;height:${DOT}px;border-radius:${DOT / 2}px"></div>`
  }
  s += `<div style="position:absolute;${dotStyleAt(mv.today - 1, mv.total, S_IDLE, DOT_TODAY)};width:${DOT_TODAY}px;height:${DOT_TODAY}px;border-radius:${DOT_TODAY / 2}px"></div>`
  s += line(96, (now.getMonth() + 1) + '月·第' + now.getDate() + '天', `font-size:27px;color:${INK.gray}`)
  s += line(148, '轻点返回 · 上滑设置', `font-size:20px;color:${INK.dim}`)
  s += line(180, String(mv.done), `font-size:116px;line-height:120px;color:${INK.text};${NUMF}`)
  s += line(304, '本月打卡', `font-size:24px;color:${INK.gray}`)
  s += `<div style="position:absolute;left:0;top:340px;width:466px;display:flex;align-items:center;justify-content:center">` +
    `<span style="font-size:24px;color:${INK.gray};margin:0 6px">连续</span>` +
    `<span style="font-size:24px;font-weight:700;color:${INK.text};margin:0 6px">${mv.streak}</span>` +
    `<span style="font-size:24px;color:${INK.gray};margin:0 6px">·</span>` +
    `<span style="font-size:24px;color:${INK.gray};margin:0 6px">休息</span>` +
    `<span style="font-size:24px;font-weight:700;color:${INK.text};margin:0 6px">${mv.rest}</span></div>`
  return s
}

const rows = []
// 前三个面板只画按钮那一条带（y 310~460），所以把内容整体往上挪 310px
SCHEMES.forEach(([t, sub], i) => {
  const body = i === 2 ? schemeBig('none') : (i === 0 ? schemeEven('none') : scheme73('none'))
  rows.push([t, sub, `<div style="position:absolute;left:0;top:-310px;width:466px;height:466px">${body}</div>`, true])
})
rows.push(['状态 · 还没定', '环是白的，实心蓝的打卡键占大头，绿色小圆是休息', home('none'), false])
rows.push(['状态 · 已打卡', '环变蓝，主键实心蓝写「今天已打卡」，休息那颗灰掉但环不再动', home(DONE), false])
rows.push(['状态 · 休息', '环变绿，主键灰掉，小圆实心绿。这就是终态，点哪儿都不改了', home(REST), false])
rows.push(['第二页 · 环跟主题色', '环是主题色的本月进度，小球是状态色（蓝=打卡 绿=休息 白=今天 暗=没到）', month(), false])

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:num;src:url(data:font/ttf;base64,${NUM_B64});}
html,body{margin:0;background:#0b0b0d;color:#e5e5ea;font-family:-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif}
.wrap{padding:34px 34px 26px}
h1{font-size:26px;margin:0 0 6px;font-weight:700}
.meta{font-size:17px;color:#8e8e93;margin-bottom:26px}
.row{display:flex;gap:34px;flex-wrap:wrap;max-width:966px}
.cell{width:466px;flex:0 0 466px}
.cap{font-size:18px;font-weight:700;margin:0 0 4px;color:#f5f5f7}
.sub{font-size:15px;color:#8e8e93;margin:0 0 12px;height:40px;line-height:20px}
.screen{position:relative;width:466px;height:466px;background:#000;overflow:hidden}
.band{position:relative;width:466px;height:150px;background:#000;overflow:hidden;border:1px solid #1c1c1e}
.edge{position:absolute;left:0;top:0;width:466px;height:466px;border-radius:50%;border:1px solid #26262a;pointer-events:none}
</style></head><body><div class="wrap">
<h1>按钮切成两块 + 状态色环（466×466 实际尺寸）</h1>
<div class="meta">状态色：白 = 还没定 · 蓝 = 已打卡 · 绿 = 休息 · 灰 = 被锁掉的那一半。三个色全是 palette.js 里现成的</div>
<div class="row">${rows.map(([t, sub, body, band]) => `<div class="cell">
<div class="cap">${t}</div><div class="sub">${sub}</div>
<div class="${band ? 'band' : 'screen'}">${body}${band ? '' : '<div class="edge"></div>'}</div></div>`).join('')}</div>
</div></body></html>`

fs.writeFileSync('/data/mock/按钮切分与状态环.html', html)
console.log('ok', html.length, 'days', days, 'frac', FRAC.toFixed(3), 'code', code, 'mv', JSON.stringify(monthView(st, now).done))
