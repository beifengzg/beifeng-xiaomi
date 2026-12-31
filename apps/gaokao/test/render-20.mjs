// 2.0 上架素材出图。跑法：node test/render-20.mjs
//
// 和 render-preview.mjs 同一套规矩：坐标、字号、颜色一律从 src/pages/index/index.ux
// 里那批运行时算出来的字符串取，帧内容不重画、不画假界面。
// 1.0 那份脚本按 num.ttf 画数字，2.0 真机上字体已经换成 /common/digits 的 PNG 字库，
// 所以这里也改成嵌同一批 PNG —— 图上看到的字距和表上是一个来源。
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { blank, syncRed, monthView, mainLabel, todayCode, mockMonth, dayNo, decide, DONE, REST, NONE } from '../src/common/track.js'
import { daysBetween, examProgress, weekdayName, formatTarget } from '../src/common/datecalc.js'
import { nextHoliday, holidayList, DISPLAY } from '../src/common/holidays.js'
import { dialStyles, dotStyleAt, DOT, DOT_TODAY, ringDotStyles } from '../src/common/arc.js'
import { themeOf, INK, ALERT, tint, STATE, stateColor, ORDER, THEMES } from '../src/common/palette.js'
import { GOALS, goalLabel, kickerText, pickDate, examName } from '../src/common/goal.js'
import { screens, celebrate } from '../src/common/greet.js'

const SRC = '/data/vela-gaokao/src'
const OUT = '/data/mock/store20'
fs.mkdirSync(OUT, { recursive: true })

const now = new Date(2026, 11, 26)
const THEME = 'blue'
const c = themeOf(THEME)

// ---- 几何（抄 index.ux）----
const STROKE = 14
const RING_STROKE = 10
const RING_R = Math.floor((466 - RING_STROKE) / 2)
const MONTH_R = Math.floor((466 - STROKE) / 2)
const NUM_W = 360
const NUM_H = 220
const NUM_MIN = 92
const DIGITS = {
  d320: { h: 220, w: { '0': 147, '1': 93, '2': 133, '3': 138, '4': 145, '5': 142, '6': 145, '7': 119, '8': 146, '9': 144 } },
  d260: { h: 220, w: { '0': 119, '1': 75, '2': 108, '3': 112, '4': 118, '5': 116, '6': 118, '7': 97, '8': 119, '9': 117 } },
  d116: { h: 120, w: { '0': 53, '1': 34, '2': 48, '3': 50, '4': 53, '5': 52, '6': 52, '7': 43, '8': 53, '9': 52 } },
  d40: { h: 40, w: { '0': 18, '1': 12, '2': 17, '3': 17, '4': 18, '5': 18, '6': 18, '7': 15, '8': 18, '9': 18 } },
  d175: { h: 158, w: { '0': 80, '1': 51, '2': 73, '3': 75, '4': 79, '5': 78, '6': 79, '7': 65, '8': 80, '9': 79 } },
  d150: { h: 135, w: { '0': 69, '1': 44, '2': 62, '3': 65, '4': 68, '5': 67, '6': 68, '7': 56, '8': 69, '9': 68 } },
  d120: { h: 108, w: { '0': 55, '1': 35, '2': 50, '3': 52, '4': 54, '5': 53, '6': 54, '7': 45, '8': 55, '9': 54 } },
  d26: { h: 26, w: { '0': 12, '1': 8, '2': 11, '3': 11, '4': 12, '5': 12, '6': 12, '7': 10, '8': 12, '9': 12 } }
}

const b64 = {}
const img = (rel) => {
  if (!b64[rel]) b64[rel] = fs.readFileSync(path.join(SRC, rel)).toString('base64')
  return 'data:image/png;base64,' + b64[rel]
}
// 和页面里 digitItems() 一模一样：宽度按真字宽 × 缩放，高度按行盒
function digitRow(str, set, scale, extraCss) {
  const def = DIGITS[set]
  let out = ''
  const k = scale || 1
  for (const ch of String(str)) {
    const w = def.w[ch]
    if (!w) continue
    out += `<img src="${img('common/digits/' + set + '_' + ch + '.png')}" style="width:${Math.round(w * k)}px;height:${Math.round(def.h * k)}px;${extraCss || ''}">`
  }
  return out
}
function digitWidth(str, set) {
  let t = 0
  for (const ch of String(str)) t += (DIGITS[set].w[ch] || 0)
  return t
}

const P = (l, t, w, h, css, txt) =>
  `<div style="position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;${css}">${txt || ''}</div>`
const C = (t, txt, css) => P(0, t, 466, 0, `text-align:center;${css}`, txt)
const ROW = (t, w, css, inner) =>
  `<div style="position:absolute;left:${Math.round((466 - w) / 2)}px;top:${t}px;width:${w}px;display:flex;align-items:center;justify-content:center;${css}">${inner}</div>`

// ---- 存档状态（第二页小球是示意数据，真机上是用户自己的记录）----
function state(code, opts) {
  const st = blank()
  st.theme = THEME
  mockMonth(st, now)
  // mockMonth 把今天也灌成了「已打卡」，先抹平再按要演的那一档重定，
  // 否则 decide() 会因为"今天已经定过"直接返回 false，休息那一帧画出来和打卡一模一样
  const ti = now.getDate() - 1
  st.mk = st.mk.substring(0, ti) + '0' + st.mk.substring(ti + 1)
  if (code === DONE || code === REST) {
    decide(st, now, code)
  } else {
    st.la = dayNo(now) - ((opts && opts.gap) || 1)
    st.st = (opts && opts.gap) || 1
  }
  syncRed(st, now)
  return st
}
const stNone = state(NONE)
const stDone = state(DONE)
const stRest = state(REST)
const stRed = state(NONE, { gap: 6 })

const t3 = pickDate('g3', now)

// ---- 视图一：今天 ----
function home(st, target) {
  const days = daysBetween(now, target)
  const done = days <= 0
  const code = todayCode(st, now)
  const sc = stateColor(code)
  const h = nextHoliday(now, st.off, daysBetween)
  let o = `<svg width="466" height="466" style="position:absolute;left:0;top:0">
    <circle cx="233" cy="233" r="${RING_R}" fill="none" stroke="${code === NONE ? INK.card : tint(sc, 0.18)}" stroke-width="${RING_STROKE}"/>
    <circle cx="233" cy="233" r="${RING_R}" fill="none" stroke="${sc}" stroke-width="${RING_STROKE}"/></svg>`

  // 竖排流：kicker / 数字块 / 按钮行 / 日期行，整体垂直居中（和 .stack 同一套）
  const col = 30 + 15 + NUM_H + 15 + 58 + 13 + 22
  const top0 = Math.round((466 - col) / 2)
  const tKicker = top0
  const tNum = tKicker + 30 + 15
  const tBtn = tNum + NUM_H + 15
  const tDate = tBtn + 58 + 13

  o += C(tKicker, done ? '就是今天 · ' + weekdayName(target) : kickerText(st.g, target),
    `font-size:26px;line-height:30px;color:${INK.gray}`)

  if (done) {
    o += P(0, tNum, 466, NUM_H, `display:flex;align-items:center;justify-content:center`,
      `<span style="font-size:${NUM_MIN}px;font-weight:700;color:${st.red ? ALERT : INK.text}">金榜题名</span>`)
  } else {
    const str = String(days)
    const tw = digitWidth(str, 'd320')
    const k = tw > NUM_W ? NUM_W / tw : 1
    o += P(0, tNum, 466, NUM_H, '',
      `<div style="position:absolute;left:6px;top:15px;width:466px;height:${NUM_H}px;display:flex;align-items:center;justify-content:center">${digitRow(str, 'd320', k, 'opacity:0.10')}</div>` +
      `<div style="position:absolute;left:0;top:8px;width:466px;height:${NUM_H}px;display:flex;align-items:center;justify-content:center">${digitRow(str, 'd320', k)}</div>`)
  }

  const dimBorder = '#2c2c2e'
  let mainBg, mainBd, ic, restBg, restBd, restT, mainTxtCol
  if (code === DONE) {
    mainBg = STATE.done; mainBd = STATE.done; ic = INK.bg
    restBg = '#141416'; restBd = dimBorder; restT = STATE.lock; mainTxtCol = INK.text
  } else if (code === REST) {
    mainBg = '#141416'; mainBd = dimBorder; ic = STATE.lock
    restBg = STATE.rest; restBd = STATE.rest; restT = '#04150d'; mainTxtCol = STATE.lock
  } else {
    const ac = st.red ? ALERT : c.accent
    mainBg = tint(ac, 0.14); mainBd = ac; ic = ac
    restBg = tint(STATE.rest, 0.14); restBd = STATE.rest; restT = STATE.rest; mainTxtCol = INK.text
  }
  o += ROW(tBtn, 300, '',
    `<div style="width:232px;height:58px;border-radius:29px;border:2px solid ${mainBd};background:${mainBg};display:flex;align-items:center;justify-content:center;margin-right:12px">
       <span style="font-size:24px;margin-right:8px;color:${ic}">${code === DONE ? '✓' : '○'}</span>
       <span style="font-size:22px;font-weight:700;color:${mainTxtCol}">${mainLabel(st, now)}</span></div>
     <div style="width:56px;height:56px;border-radius:28px;border:2px solid ${restBd};background:${restBg};display:flex;align-items:center;justify-content:center">
       <span style="font-size:22px;font-weight:700;color:${restT}">休</span></div>`)

  // 最底一行：2.0 收紧过 —— 日期里不再放中点、分隔留白 6、数字 18px 且留白 2
  let dl = `<span style="font-size:17px;color:${INK.dim};line-height:22px">${(target.getMonth() + 1) + '月' + target.getDate() + '日'} ${weekdayName(target)}</span>`
  if (h) {
    const pre = h.gap === 0 ? '今天是' : '距' + h.name
    const post = h.gap === 0 ? '' : '天'
    const mid = h.gap === 0 ? h.name : String(h.gap)
    dl += `<span style="font-size:17px;color:#3a3a3c;margin:0 6px;line-height:22px">·</span>` +
      `<span style="font-size:16px;color:${c.soft};line-height:22px">${pre}</span>` +
      `<span style="font-size:18px;font-weight:700;color:${c.accent};margin:0 2px;line-height:22px">${mid}</span>` +
      (post ? `<span style="font-size:16px;color:${c.soft};line-height:22px">${post}</span>` : '')
  }
  o += ROW(tDate, 466, '', dl)
  return o
}

// ---- 视图二：本月 ----
function monthPage(st) {
  const mv = monthView(st, now)
  const target = pickDate(st.g, now)
  const pct = examProgress(target, now)
  let o = `<svg width="466" height="466" style="position:absolute;left:0;top:0">
    <circle cx="233" cy="233" r="${MONTH_R}" fill="none" stroke="${c.ringTrack}" stroke-width="${STROKE}"/>
    <circle cx="233" cy="233" r="${MONTH_R}" fill="none" stroke="${c.accent}" stroke-width="${STROKE}" stroke-linecap="round"
      stroke-dasharray="${(2 * Math.PI * MONTH_R * pct / 100).toFixed(1)} ${(2 * Math.PI * MONTH_R).toFixed(1)}"
      transform="rotate(-90 233 233)"/></svg>`
  // 环末端小白点：progress 的 radius 是外缘、描边往里画，所以落在 monthR - STROKE/2
  const deg = (270 + Math.min(360, Math.max(0, pct * 3.6))) % 360
  const rad = (deg - 90) * Math.PI / 180
  const mr = MONTH_R - STROKE / 2
  o += P(Math.round(233 + mr * Math.cos(rad) - 10), Math.round(233 + mr * Math.sin(rad) - 10), 20, 20, 'border-radius:10px;background:#fff')

  const code = todayCode(st, now)
  const colors = []
  for (let i = 0; i < mv.total; i += 1) {
    colors.push(mv.list[i].code === DONE ? STATE.done : (mv.list[i].code === REST ? STATE.rest : '#212125'))
  }
  const RE_DOT = /^left:(-?\d+)px;top:(-?\d+)px;background-color:(#[0-9a-f]{6})$/
  const dotDiv = (s, d) => {
    const m = RE_DOT.exec(s)
    if (!m) throw new Error('小球行内串格式变了：' + s)
    return P(m[1], m[2], d, d, `border-radius:${d / 2}px;background:${m[3]}`)
  }
  const ti = mv.today - 1
  dialStyles(mv.total, colors).forEach((s, i) => { if (i !== ti) o += dotDiv(s, DOT) })
  o += dotDiv(dotStyleAt(ti, mv.total, stateColor(code), DOT_TODAY), DOT_TODAY)

  o += ROW(94, 466, '',
    `<span style="font-size:21px;line-height:24px;color:${INK.gray};margin-right:7px">${examName(st.g)}已走完</span>` +
    `<span style="display:flex;align-items:center">${digitRow(String(pct), 'd40', 0.8)}<span style="font-size:21px;margin-left:1px;color:${INK.gray}">%</span></span>`)
  o += C(148, '右滑回今天 · 左滑设置', `font-size:20px;line-height:24px;color:${INK.dim}`)
  o += P(0, 180, 466, 120, 'display:flex;align-items:center;justify-content:center', digitRow(String(mv.done), 'd116'))
  o += C(304, (now.getMonth() + 1) + '月打卡', `font-size:24px;line-height:28px;color:${INK.gray}`)
  o += ROW(344, 466, '',
    `<span style="display:flex;align-items:center"><img src="${img('common/celebrate/chev_done.png')}" style="width:30px;height:30px;margin-right:6px">${digitRow(String(mv.streak), 'd40')}</span>
     <span style="font-size:24px;color:#3a3a3c;margin:0 18px">·</span>
     <span style="display:flex;align-items:center"><img src="${img('common/celebrate/chev_rest.png')}" style="width:30px;height:30px;margin-right:6px">${digitRow(String(mv.rest), 'd40')}</span>`)
  return o
}

// ---- 视图三：设置（2.0 起是 swiper 第三屏，不再是独立页）----
function settingPage(st, offKey) {
  const target = pickDate(st.g, now)
  const left = daysBetween(now, target)
  let o = C(30, '设置', 'font-size:32px;font-weight:700;line-height:44px;color:#fff')
    + C(82, '目标 · 轻点修改', `font-size:22px;line-height:28px;color:${INK.gray}`)
    + C(112, goalLabel(st.g), 'font-size:36px;font-weight:700;line-height:46px;color:#fff')
    + C(168, formatTarget(target) + ' · 还有 ' + (left < 0 ? 0 : left) + ' 天', `font-size:21px;line-height:26px;color:${c.soft}`)
    + C(210, '主题色', `font-size:22px;line-height:28px;color:${INK.gray}`)
  // 6 颗点：left 48、宽 370、space-between
  for (let i = 0; i < ORDER.length; i += 1) {
    const x = Math.round(48 + i * ((370 - 40) / (ORDER.length - 1)))
    o += P(x, 244, 40, 40,
      `border-radius:20px;border:3px solid ${ORDER[i] === st.theme ? INK.text : INK.card};background:${THEMES[ORDER[i]].accent}`)
  }
  o += C(292, '节日提醒', `font-size:22px;line-height:28px;color:${INK.gray}`)
  const hl = holidayList(target.getFullYear())
  for (let i = 0; i < hl.length; i += 1) {
    const off = hl[i].key === offKey
    const x = Math.round(54 + i * ((358 - 46) / (hl.length - 1)))
    o += P(x, 324, 46, 40,
      `border-radius:12px;border:2px solid ${off ? '#2c2c2e' : c.accent};background:${off ? INK.card : tint(c.accent, 0.18)};display:flex;align-items:center;justify-content:center`,
      `<span style="font-size:19px;color:${off ? INK.dim : INK.text}">${DISPLAY[hl[i].key]}</span>`)
  }
  return o
}

// ---- 开机页：像素牌匾 ----
function splashPage() {
  return `<div style="position:absolute;left:0;top:0;width:466px;height:466px;background:#000">
    <img src="${img('common/splash/plaque.png')}" style="position:absolute;left:17px;top:156px;width:432px;height:124px">
    <img src="${img('common/splash/author.png')}" style="position:absolute;left:162px;top:346px;width:141px;height:33px"></div>`
}

// ---- 庆祝层：图标型 / 数字型（坐标抄 index.ux 的 .g-*）----
function greetPage(it) {
  const accent = it.accent || c.accent
  const soft = it.soft || c.soft
  let o = ''
  const dots = ringDotStyles(48, 224, 6, accent, it.phase || 0)
  const RE = /^left:(-?\d+)px;top:(-?\d+)px;background-color:(#[0-9a-f]{6})$/
  for (const s of dots) {
    const m = RE.exec(s)
    o += P(m[1], m[2], 6, 6, `border-radius:3px;background:${m[3]}`)
  }
  const hint = '轻点进入'
  if (it.kind === 'number') {
    const n = String(it.num)
    let set = 'd175', size = 175
    if (n.length >= 3) { set = 'd120'; size = 120 } else if (n.length === 2) { set = 'd150'; size = 150 }
    const h = DIGITS[set].h
    o += C(88, it.head, `font-size:24px;line-height:30px;letter-spacing:2px;color:${soft}`)
    o += `<div style="position:absolute;left:0;top:${Math.round(240 - h / 2)}px;width:466px;display:flex;align-items:flex-end;justify-content:center">
      ${digitRow(n, set)}<span style="font-size:${size >= 150 ? 34 : 30}px;color:#8e8e93;margin-left:4px;margin-bottom:${Math.round(0.132 * size)}px">天</span></div>`
    o += C(330, it.phrase, `font-size:30px;font-weight:700;line-height:40px;color:${accent}`)
  } else {
    o += P(173, 92, 120, 120, '', `<img src="${img('common/celebrate/' + it.icon + '.png')}" style="width:120px;height:120px">`)
    o += C(224, it.head, `font-size:22px;line-height:30px;letter-spacing:3px;color:${soft}`)
    o += C(256, it.big, `font-size:46px;font-weight:700;line-height:60px;letter-spacing:1px;color:${accent}`)
    const parts = it.sub || []
    let inner = ''
    let nums = []
    for (const p of parts) if (p.num) nums.push(String(p.t))
    let ni = 0
    for (const p of parts) {
      if (p.num) inner += `<span style="display:flex;align-items:center">${digitRow(nums[ni++], 'd26', 1, 'margin:0 3px')}</span>`
      else inner += `<span style="font-size:19px;color:#9a9aa2">${p.t}</span>`
    }
    o += ROW(322, 466, '', inner)
  }
  o += C(378, hint, `font-size:18px;line-height:26px;color:${INK.dim}`)
  return o
}

// ---- 目标页（goal.ux 的静态坐标，2.0 没改）----
const ROW_W = 236
const ROW_PITCH = 52
const ROW_TOP = 116
function goalStep1(cur) {
  let o = C(58, '选一个目标', 'font-size:24px;font-weight:700;line-height:30px;color:#fff')
    + C(92, '之后在设置页还能改', `font-size:16px;line-height:20px;color:${INK.dim}`)
  for (let i = 0; i < GOALS.length; i += 1) {
    const g = GOALS[i]
    const d = pickDate(g.key, now, g.defMonth, g.defDay)
    const on = g.key === cur
    const l = Math.round((466 - ROW_W) / 2)
    o += P(l, ROW_TOP + i * ROW_PITCH, ROW_W, 48,
      `border-radius:24px;border:2px solid ${on ? c.accent : '#2c2c2e'};background:${on ? tint(c.accent, 0.16) : INK.card};display:flex;align-items:center;justify-content:space-between`,
      `<span style="font-size:24px;font-weight:700;margin-left:18px;color:${on ? c.accent : INK.text}">${g.label}</span>
       <span style="font-size:15px;margin-right:16px;color:${g.pick ? INK.dim : INK.gray}">${g.pick ? g.note : formatTarget(d)}</span>`)
  }
  return o
}
function stepper(top, text) {
  const pm = (ch) => `<div style="width:56px;height:56px;border-radius:28px;border:2px solid #2c2c2e;background:${INK.card};display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;color:${c.soft}">${ch}</div>`
  return `<div style="position:absolute;left:95px;top:${top}px;width:276px;height:64px;display:flex;align-items:center;justify-content:center">
    ${pm('−')}
    <div style="width:140px;height:64px;margin:0 12px;border-radius:18px;border:2px solid ${c.accent};background:${INK.card};display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;color:#fff">${text}</div>
    ${pm('+')}</div>`
}
function goalStep2(key, selMonth, selDay) {
  const g = GOALS.filter((x) => x.key === key)[0]
  const d = pickDate(key, now, selMonth, selDay)
  const left = daysBetween(now, d)
  return C(74, g.label + ' · 选考试那天', 'font-size:22px;font-weight:700;line-height:28px;color:#fff')
    + C(112, formatTarget(d) + ' · ' + (left <= 0 ? '就在今天' : '还有 ' + left + ' 天'), 'font-size:20px;line-height:26px;color:#fff')
    + stepper(152, (d.getMonth() + 1) + '月')
    + stepper(236, d.getDate() + '日')
    + P(133, 330, 200, 56, `border-radius:28px;border:2px solid ${c.accent};background:${tint(c.accent, 0.14)};display:flex;align-items:center;justify-content:center`,
      '<span style="font-size:24px;font-weight:700;color:#fff">就定这天</span>')
}

// ---- 帧清单 ----
const gExam = screens({ examName: '高考', days: 0, holiName: '', head: '6月7日', holiDate: '6月7日', streak: stDone.st, rest: 2, dayNo: dayNo(now) })[0]
const gHoli = screens({ examName: '高考', days: 161, holiName: '端午', head: '6月7日', holiDate: '6月9日', streak: stDone.st, rest: 2, dayNo: dayNo(now) })[0]
const gMile = screens({ examName: '高考', days: 100, holiName: '', head: '6月7日', holiDate: '', streak: 12, rest: 2, dayNo: dayNo(now) })[0]
const gDone = celebrate('done', { days: daysBetween(now, t3), streak: stDone.st, rest: 2 })
const gRest = celebrate('rest', { days: daysBetween(now, t3), streak: stRest.st, rest: 3 })

const frames = [
  ['第一页 · 已打卡（橙）', home(stDone, t3)],
  ['第一页 · 今天还没定（环是白的）', home(stNone, t3)],
  ['第一页 · 今天休息（小圆转紫）', home(stRest, t3)],
  ['第一页 · 缺卡 6 天（数字和描边变红）', home(stRed, t3)],
  ['第二页 · 环 = 高考已走完 ' + examProgress(t3, now) + '%，小球才是本月', monthPage(stDone)],
  ['第三页 · 设置（2.0 起左滑就到，不再是独立页）', settingPage(stDone, 'qingming')],
  ['开机页 · 像素牌匾「金榜题名」', splashPage()],
  ['庆祝页 · 高考当天那颗太阳', greetPage(gExam)],
  ['庆祝页 · 打卡完成（橙 + 火焰）', greetPage(gDone)],
  ['庆祝页 · 今天休息（紫 + 月亮）', greetPage(gRest)],
  ['庆祝页 · 节日当天（端午）', greetPage(gHoli)],
  ['庆祝页 · 里程碑 100 天', greetPage(gMile)],
  ['目标页 第一步 · 第一次进来落在这', goalStep1('g3')],
  ['目标页 第二步 · 挑考试那天，一天一格', goalStep2('zk', 5, 15)]
]

// ---- 出图 ----
const PAGE = 466 + 8
const roundPage = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:transparent}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC',sans-serif}
</style></head><body>
<div style="width:${PAGE}px;height:${PAGE}px;border-radius:50%;background:#26262b;padding:4px">
 <div style="width:466px;height:466px;border-radius:50%;overflow:hidden;background:#000;position:relative">
  <div style="width:466px;height:466px;position:absolute;left:0;top:0;background:#000;color:#fff">${body}</div>
 </div>
</div>
</body></html>`

const shot = (htmlFile, png, w, h, dsf) => {
  execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox',
    '--hide-scrollbars', `--window-size=${w},${h}`,
    `--force-device-scale-factor=${dsf}`, '--default-background-color=00000000',
    '--virtual-time-budget=6000', `--screenshot=${png}`, 'file://' + htmlFile
  ].join(' '), { stdio: 'pipe' })
}

const made = []
for (let i = 0; i < frames.length; i += 1) {
  const base = path.join(OUT, 'f' + i)
  fs.writeFileSync(base + '.html', roundPage(frames[i][1]))
  shot(base + '.html', base + '.png', PAGE, PAGE, 2)
  fs.unlinkSync(base + '.html')
  made.push({ i, cap: frames[i][0], png: base + '.png' })
  console.log('frame', i, frames[i][0])
}

// 全览图，先自己看一遍用
const wrap = (cap, body) =>
  `<div style="width:600px;flex:0 0 600px;margin-bottom:26px"><p style="font-size:16px;font-weight:600;color:#fff;margin:0 0 9px">${cap}</p>
   <div style="width:600px;height:600px;border-radius:50%;overflow:hidden;background:#000;border:1px solid #33333a;position:relative">
     <div style="width:466px;height:466px;position:absolute;left:0;top:0;transform:scale(1.2875);transform-origin:0 0;background:#000;color:#fff">${body}</div></div></div>`
fs.writeFileSync(path.join(OUT, '2.0-frames.html'), `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#0b0b0d;color:#e8e8ea;font-family:'Noto Sans CJK SC',sans-serif;padding:26px;width:2530px}
h1{font-size:22px;margin:0 0 6px;color:#fff}
.row{display:flex;gap:26px;flex-wrap:wrap}
</style></head><body><h1>备考倒计时 2.0 · 按真实代码输出渲染</h1>
<div class="row">${frames.map((f) => wrap(f[0], f[1])).join('')}</div></body></html>`)
console.log('wrote', path.join(OUT, '2.0-frames.html'))

export { frames, made, goalStep1, goalStep2, shot, OUT, now, t3, c, INK, STATE, THEMES, ORDER, DIGITS, digitRow, img, P, C, ROW, greetPage, home, monthPage, settingPage, splashPage, stDone, stNone, stRest, stRed, PAGE }
