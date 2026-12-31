// 首页（第一页）改版方案对比图。纯预览，不参与构建。
// 跑法：node test/render-home-v03.mjs  ->  /data/mock/首页方案ABCD.html
//
// 七个面板分两组：
//   A~D 回答「往哪儿加东西」——环 / 重影 / 里程碑 / 合体
//   E~G 回答「数字怎么变大变长」——同一版式换三款数字，外加一个四位数自动缩号的例子
//
// 所有画法都限制在真机验证过的三种能力里：
//   1) <text> 绝对定位 + text-align:center
//   2) <div> 绝对定位 + left/top + width/height + background-color + border-radius
//   3) <progress type="arc">（第二页在用：radius 226 / stroke 14 / start 270deg / total 360deg）
// 预览里的环用 SVG 画，只是为了让浏览器能看；实装是 progress。
// 一个 transform 都没有。没有 text-shadow（LVGL 不支持），"重影"是靠第二个节点偏移叠出来的。

import fs from 'node:fs'
import { blank, syncRed, mainLabel, todayCode, DONE, REST } from '../src/common/track.js'
import { nextExam, daysBetween, weekdayName, formatTarget } from '../src/common/datecalc.js'
import { nextHoliday } from '../src/common/holidays.js'
import { themeOf, INK, ALERT, tint } from '../src/common/palette.js'

const SUB = '/data/fonts-src/sub/'
const face = (name, file) =>
  '@font-face{font-family:' + name + ';src:url(data:font/ttf;base64,' +
  fs.readFileSync(SUB + file).toString('base64') + ');}'

// 三款候选的垂直度量（unitsPerEm 归一）。用来把"墨迹中心"对齐到同一个 y，
// 不然换了字体数字会上下跳。
const METRICS = {
  teko: { adv: 0.452, cap: 0.636, asc: 0.958, desc: 0.475 },
  oswald: { adv: 0.531, cap: 0.831, asc: 1.193, desc: 0.289 },
  bebas: { adv: 0.400, cap: 0.720, asc: 0.900, desc: 0.300 }
}
const LH = 1.05 // line-height，单位 em

const now = new Date(2026, 11, 24)
const st = blank()
st.theme = 'blue'
syncRed(st, now)
const c = themeOf(st.theme)
const target = nextExam(now)
const days = daysBetween(now, target)
const h = nextHoliday(now, st.off, daysBetween)

// 高三这一年的起止：9 月 1 日开学 -> 6 月 7 日开考。环表示这条路走掉了多少。
const START = new Date(target.getFullYear() - 1, 8, 1)
const TOTAL = daysBetween(START, target)
const SPENT = daysBetween(START, now)
const FRAC = Math.max(0, Math.min(1, SPENT / TOTAL))

// 环上的三个关口：还剩 100 / 30 / 7 天
const MARKS = [100, 30, 7].map((d) => ({
  left: d,
  frac: (TOTAL - d) / TOTAL,
  passed: days <= d
}))

const CX = 233
const CY = 233
const RING_R = 226

function polar(radius, frac) {
  const rad = (360 * frac - 90) * Math.PI / 180
  return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) }
}

// 环上的小标记：实装就是第二页 .dot 那种 div，行内只有 left/top
function mark(frac, color, size) {
  const p = polar(RING_R, frac)
  return `<div style="position:absolute;left:${(p.x - size / 2).toFixed(1)}px;top:${(p.y - size / 2).toFixed(1)}px;` +
    `width:${size}px;height:${size}px;border-radius:${size / 2}px;background:${color}"></div>`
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

function button(top, w, filled) {
  const code = todayCode(st, now)
  const ac = st.red ? ALERT : c.accent
  const icon = code === DONE ? '✓' : (code === REST ? '—' : '○')
  const bg = filled ? INK.card : tint(ac, 0.16)
  return `<div style="position:absolute;left:${(466 - w) / 2}px;top:${top}px;width:${w}px;height:62px;border-radius:31px;` +
    `border:2px solid ${ac};background:${bg};display:flex;align-items:center;justify-content:center">` +
    `<span style="font-size:25px;color:${ac};margin-right:12px">${icon}</span>` +
    `<span style="font-size:26px;font-weight:700;color:${INK.text}">${mainLabel(st, now)}</span></div>`
}

function chip(top, html, w) {
  return `<div style="position:absolute;left:${(466 - w) / 2}px;top:${top}px;width:${w}px;height:40px;border-radius:20px;` +
    `background:${INK.card};display:flex;align-items:center;justify-content:center">${html}</div>`
}

// 大数字。ghost=true 先铺一层暗灰副本（偏移 6/7px）再压白字。
// top 由"墨迹中心"反推：baseline 在行盒里的高度 = (LH-(asc+desc))/2+asc，墨迹顶 = baseline-cap
function bigNum(centerY, font, fam, txt, ghost) {
  const m = METRICS[fam]
  const baseline = (LH - (m.asc + m.desc)) / 2 + m.asc
  const top = centerY - font * (baseline - m.cap / 2)
  const css = `font-size:${font}px;line-height:${(font * LH).toFixed(1)}px;color:`
  let s = ''
  if (ghost) s += line(top + 7, txt, css + '#19191d;font-family:' + fam + ';', 6)
  s += line(top, txt, css + (st.red ? ALERT : INK.text) + ';font-family:' + fam + ';')
  return { html: s, ink: { top: centerY - font * m.cap / 2, h: font * m.cap, w: txt.length * m.adv * font } }
}

function nodes() {
  let s = ''
  for (const m of MARKS) s += mark(m.frac, m.passed ? c.accent : '#5c5c60', 12)
  return s + mark(FRAC, INK.text, 16)
}

const KICK = '距离 ' + target.getFullYear() + ' 高考'
const HOLI = `<span style="font-size:27px;color:${c.soft}">距${h.name}</span>` +
  `<span style="font-size:30px;font-weight:700;color:${c.accent};margin:0 9px">${h.gap}</span>` +
  `<span style="font-size:27px;color:${c.soft}">天</span>`
const DATE = (target.getMonth() + 1) + '月' + target.getDate() + '日 · ' + weekdayName(target)

// 版式骨架：kicker 42 / 数字墨迹中心 200 / 节日 292 / 按钮 340 / 目标日期 414
function page(opt) {
  const n = opt.font || 240
  const fam = opt.fam || 'teko'
  const txt = opt.txt || String(days)
  let s = arcSvg(FRAC, c.accent, '#122b45')
  if (opt.nodes) s += nodes()
  s += line(42, KICK, `font-size:26px;color:${INK.gray}`)
  const bn = bigNum(200, n, fam, txt, opt.ghost)
  s += bn.html
  s += opt.chip ? chip(292, HOLI, 196) : line(296, HOLI, 'display:block')
  s += button(340, 248, !!opt.filled)
  s += opt.date
    ? line(414, DATE, `font-size:17px;color:${INK.dim}`)
    : line(414, '左滑看本月', `font-size:18px;color:${INK.dim}`)
  return { html: s, ink: bn.ink }
}

const PANELS = []
function add(title, sub, opt) {
  const p = page(opt)
  PANELS.push([title, sub, p.html, p.ink])
}

add('A 基准：贴边环 + 240 数字（去掉「天」）', '环 = 高三这一年已走掉 ' + Math.round(FRAC * 100) + '%。上一轮说的那版', {})
add('B 加厚度：数字重影 + 节日做成深灰胶囊 + 按钮实心', '重影是第二个节点偏移 6/7px，不是 text-shadow（LVGL 没有）', { ghost: true, chip: true, filled: true })
add('C 加叙事：环上打三个里程碑点', '百日 / 30 / 7 天三个关口，走过的亮、没到的灰；弧头那颗白的是今天', { nodes: true })
add('D 合体（我拍的）', 'B + C，底部那行提示换成目标日期，「左滑看本月」删掉', { ghost: true, chip: true, filled: true, nodes: true, date: true })
add('E 同一版式换 Oswald 215', '墨迹高 179px（Teko 240 只有 153px）。当初按四位数淘汰它，年级锁死高三以后永远三位数，它能上了', { font: 215, fam: 'oswald', ghost: true, chip: true, filled: true, nodes: true, date: true })
add('F 同一版式换 Bebas 240', '墨迹高 173px，但最窄（三位数才 288px 宽），最"细长"', { font: 240, fam: 'bebas', ghost: true, chip: true, filled: true, nodes: true, date: true })
add('G Oswald 遇到四位数（高一 / 高二）', '1095 这种四位数必须自动缩号，否则顶穿环。缩到 168 以后墨迹只有 140px 高', { font: 168, fam: 'oswald', txt: '1095', ghost: true, chip: true, filled: true, nodes: true, date: true })

// 量一下每块墨迹离屏幕中心左右还有多少余量，直接印在图注里，免得肉眼猜
function clearance(ink) {
  const halfW = ink.w / 2
  const yBottom = ink.top + ink.h
  const dy = Math.max(Math.abs(ink.top - CY), Math.abs(yBottom - CY))
  const chord = 2 * Math.sqrt(Math.max(0, 219 * 219 - dy * dy))
  return Math.round(chord - ink.w)
}

const META = `今天 ${now.getMonth() + 1}月${now.getDate()}日 · 距 ${target.getFullYear()} 高考 ${days} 天 · ` +
  `高三这一年 ${formatTarget(START)} → ${formatTarget(target)} 共 ${TOTAL} 天，已走 ${SPENT} 天（${Math.round(FRAC * 100)}%）`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${face('teko', 'Teko-600-num.ttf')}${face('oswald', 'Oswald-600-num.ttf')}${face('bebas', 'BebasNeue-Regular-num.ttf')}
html,body{margin:0;background:#0b0b0d;color:#e5e5ea;font-family:-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif}
.wrap{padding:34px 34px 26px}
h1{font-size:26px;margin:0 0 6px;font-weight:700}
.meta{font-size:17px;color:#8e8e93;margin-bottom:26px}
.row{display:flex;gap:34px;flex-wrap:wrap;max-width:966px}
.cell{width:466px;flex:0 0 466px}
.cap{font-size:18px;font-weight:700;margin:0 0 4px;color:#f5f5f7}
.sub{font-size:15px;color:#8e8e93;margin:0 0 12px;height:40px;line-height:20px}
.screen{position:relative;width:466px;height:466px;background:#000;overflow:hidden}
.edge{position:absolute;left:0;top:0;width:466px;height:466px;border-radius:50%;border:1px solid #26262a;pointer-events:none}
.safe{position:absolute;left:14px;top:14px;width:438px;height:438px;border-radius:50%;border:1px dashed #1e1e22;pointer-events:none}
.gap{font-size:15px;color:#636366;margin:8px 0 0}
</style></head><body><div class="wrap">
<h1>高考倒计时 · 首页改版七方案（466×466 实际尺寸，数字用真字体）</h1>
<div class="meta">${META}　·　虚线圈是贴边环的内缘（r=219），内容不能压上去</div>
<div class="row">${PANELS.map(([t, s, body, ink]) => `<div class="cell">
<div class="cap">${t}</div><div class="sub">${s}</div>
<div class="screen">${body}<div class="safe"></div><div class="edge"></div></div>
<div class="gap">数字墨迹 ${Math.round(ink.w)}×${Math.round(ink.h)}px · 离环内缘余量 ${clearance(ink)}px</div></div>`).join('')}</div>
</div></body></html>`

fs.writeFileSync('/data/mock/首页方案ABCD.html', html)
console.log('ok', html.length, 'bytes')
console.log('days', days, 'total', TOTAL, 'spent', SPENT, 'frac', FRAC.toFixed(3))
for (const [t, s, b, ink] of PANELS) {
  console.log(t.slice(0, 1), 'ink', Math.round(ink.w) + 'x' + Math.round(ink.h), 'clearance', clearance(ink))
}
