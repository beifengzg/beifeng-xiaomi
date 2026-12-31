// v0.3.1 全览图。跑法：node test/render-preview.mjs  ->  /data/mock/v1.0.0-impl.html
//
// 规矩和以前一样：坐标、字号、颜色一律从 index.ux / goal.ux / setting.ux 里那批
// 运行时算出来的字符串取，不是手绘示意图。页面改了数值，这里不改就是自欺欺人。
// 圆屏用 600px 的圆容器裁，466 的内容放大 1.2875 倍填满。
import fs from 'node:fs'
import { blank, syncRed, monthView, mainLabel, todayCode, mockMonth, dayNo, DONE, REST, NONE } from '../src/common/track.js'
import { daysBetween, examProgress, weekdayName, formatTarget } from '../src/common/datecalc.js'
import { nextHoliday, holidayList, DISPLAY } from '../src/common/holidays.js'
import { dialStyles, dotStyleAt, DOT, DOT_TODAY } from '../src/common/arc.js'
import { themeOf, INK, ALERT, tint, STATE, stateColor, ORDER, THEMES } from '../src/common/palette.js'
import { GOALS, goalLabel, kickerText, pickDate, packDate, examName } from '../src/common/goal.js'
import { wishOf, holidayWish, milestone } from '../src/common/greet.js'

const now = new Date(2026, 11, 24)
const THEME = 'blue'
const c = themeOf(THEME)

// ---- 首页几何（抄 index.ux） ----
const RING_STROKE = 10
const STROKE = 14
const RING_R = Math.floor((466 - RING_STROKE) / 2)
const MONTH_R = Math.floor((466 - STROKE) / 2)
const INK_CENTER = 200
const INK_OFFSET = 0.5615
// 字号以表上的为准（index.ux 的 NUM_BIG / NUM_FAT），预览图按 NUM_CSS 折算：
// Vela 的 font-size 是行框、Chrome 的是 em 框，同一字号表上墨迹只有这里 0.76 高。
// 283 × 0.76 = 215 → 这里墨迹 178px，表上也是 178px（真机照按环径 1:1 量的，见 §20.23）
const NUM_BIG = 283
const NUM_FAT = 221
const NUM_CSS = 0.76

// 数字字体跟 src/common/fonts/num.ttf 同一个文件（Oswald 子集，只含 0-9）
const NUM_B64 = fs.readFileSync('/data/vela-gaokao/src/common/fonts/num.ttf').toString('base64')
const NUMFACE = `@font-face{font-family:"num";src:url(data:font/ttf;base64,${NUM_B64});}`
const NUMF = 'font-family:num;'

const P = (l, t, w, h, css, txt) =>
  `<div style="position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;${css}">${txt || ''}</div>`
const C = (t, txt, css) => P(0, t, 466, 0, `text-align:center;${css}`, txt)

// 四份存档状态：没定 / 已打卡 / 休息 / 缺卡 6 天。第二页用「已打卡」那一份
function state(code, opts) {
  const st = blank()
  st.theme = THEME
  mockMonth(st, now)
  if (code === DONE) {
    st.mk = st.mk.substring(0, 23) + '1' + st.mk.substring(24)
    st.la = dayNo(now)
    st.st = 7
  } else if (code === REST) {
    st.mk = st.mk.substring(0, 23) + '2' + st.mk.substring(24)
    st.la = dayNo(now)
    st.st = 7
  } else {
    // 没定：今天这颗抹平，最后一次动作挪到 6 天前
    st.mk = st.mk.substring(0, 23) + '0' + st.mk.substring(24)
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

function home(st, target, ringMode) {
  const days = daysBetween(now, target)
  const done = days <= 0
  const code = todayCode(st, now)
  const sc = stateColor(code)
  const h = nextHoliday(now, st.off, daysBetween)
  // 环的颜色：state = 默认跟状态变色（白/蓝/绿，真机要的就是这个）；
  // theme = 固定主题色，只用来出第二轮那张对比图
  const rm = ringMode || 'state'
  const ringCol = rm === 'state' ? sc : c.accent
  const ringTrack = rm === 'state' ? (code === NONE ? INK.card : tint(sc, 0.18)) : c.ringTrack
  let o = ''

  // 状态环：整圈闭合，只有颜色，不表示任何进度
  o += `<svg width="466" height="466" style="position:absolute;left:0;top:0">
    <circle cx="233" cy="233" r="${RING_R}" fill="none" stroke="${ringTrack}" stroke-width="${RING_STROKE}"/>
    <circle cx="233" cy="233" r="${RING_R}" fill="none" stroke="${ringCol}" stroke-width="${RING_STROKE}"/></svg>`

  o += C(42, done ? '就是今天 · ' + weekdayName(target) : kickerText(st.g, target),
    `font-size:26px;color:${INK.gray};line-height:30px`)

  const fat = days >= 1000
  const size = Math.round((fat ? NUM_FAT : NUM_BIG) * NUM_CSS)
  const top = Math.round(INK_CENTER - size * INK_OFFSET)
  const lh = Math.round(size * 1.05)
  if (done) {
    // 祝福语是中文，num.ttf 里没有汉字，必须走系统字体
    o += C(150, wishOf(20811), 'font-size:92px;font-weight:700;line-height:100px;color:#fff')
  } else {
    o += P(6, top + 7, 466, lh, `text-align:center;font-size:${size}px;line-height:${lh}px;color:#19191d;${NUMF}`, String(days))
    o += P(0, top, 466, lh, `text-align:center;font-size:${size}px;line-height:${lh}px;color:${st.red ? ALERT : INK.text};${NUMF}`, String(days))
  }

  // 两颗按钮：大胶囊打卡，小圆休息，一下定死
  const dimBorder = '#2c2c2e'
  let mainBg; let mainBd; let ic; let restBg; let restBd; let restT
  if (code === DONE) {
    mainBg = STATE.done; mainBd = STATE.done; ic = INK.bg
    restBg = '#141416'; restBd = dimBorder; restT = STATE.lock
  } else if (code === REST) {
    mainBg = '#141416'; mainBd = dimBorder; ic = STATE.lock
    restBg = STATE.rest; restBd = STATE.rest; restT = '#04150d'
  } else {
    const ac = st.red ? ALERT : c.accent
    mainBg = tint(ac, 0.14); mainBd = ac; ic = ac
    restBg = tint(STATE.rest, 0.14); restBd = STATE.rest; restT = STATE.rest
  }
  o += P(78, 312, 232, 58, `border-radius:29px;border:2px solid ${mainBd};background:${mainBg};display:flex;align-items:center;justify-content:center`)
    + `<div style="position:absolute;left:78px;top:312px;width:232px;height:58px;display:flex;align-items:center;justify-content:center">
      <span style="font-size:24px;margin-right:8px;color:${ic}">${code === DONE ? '✓' : '○'}</span>
      <span style="font-size:22px;font-weight:700;color:${code === REST ? STATE.lock : INK.text}">${mainLabel(st, now)}</span></div>`
  o += P(324, 313, 56, 56, `border-radius:28px;border:2px solid ${restBd};background:${restBg};display:flex;align-items:center;justify-content:center`)
    + `<div style="position:absolute;left:324px;top:313px;width:56px;height:56px;display:flex;align-items:center;justify-content:center">
      <span style="font-size:22px;font-weight:700;color:${restT}">休</span></div>`

  // 最底下一行：日期 + 节日挤在一排（节日那颗 196×40 的胶囊已经删掉了）
  let dl = `<div style="position:absolute;left:0;top:388px;width:466px;display:flex;align-items:center;justify-content:center">`
    + `<span style="font-size:17px;color:${INK.dim}">${formatTarget(target).replace(/^\d+年/, '')} · ${weekdayName(target)}</span>`
  if (h) {
    const pre = h.gap === 0 ? '今天是' : '距' + h.name
    const post = h.gap === 0 ? '' : '天'
    const mid = h.gap === 0 ? h.name : String(h.gap)
    dl += `<span style="font-size:17px;color:#3a3a3c;margin:0 9px">·</span>`
      + `<span style="font-size:16px;color:${c.soft}">${pre}</span>`
      + `<span style="font-size:19px;font-weight:700;color:${c.accent};margin:0 3px">${mid}</span>`
      + (post ? `<span style="font-size:16px;color:${c.soft}">${post}</span>` : '')
  }
  dl += '</div>'
  o += dl
  return o
}

// 第二页：环 = 高考总进度（建档日 → 考试日），小球跟状态走
// ringMode: 'exam' = 1.0.0 起的真进度；'month' = 老的本月进度，只用来出改前改后对比图
function month(st, ringMode) {
  const mv = monthView(st, now)
  const target = pickDate(st.g, now)
  const old = ringMode === 'month'
  const pct = old ? Math.round(now.getDate() * 100 / mv.total) : examProgress(target, now)
  let o = `<svg width="466" height="466" style="position:absolute;left:0;top:0">
    <circle cx="233" cy="233" r="${MONTH_R}" fill="none" stroke="${c.ringTrack}" stroke-width="${STROKE}"/>
    <circle cx="233" cy="233" r="${MONTH_R}" fill="none" stroke="${c.accent}" stroke-width="${STROKE}" stroke-linecap="round"
      stroke-dasharray="${(2 * Math.PI * MONTH_R * pct / 100).toFixed(1)} ${(2 * Math.PI * MONTH_R).toFixed(1)}"
      transform="rotate(-90 233 233)"/></svg>`
  const code = todayCode(st, now)
  const colors = []
  for (let i = 0; i < mv.total; i += 1) {
    colors.push(mv.list[i].code === DONE ? STATE.done : (mv.list[i].code === REST ? STATE.rest : '#212125'))
  }
  const RE_DOT = /^left:(-?\d+)px;top:(-?\d+)px;background-color:(#[0-9a-f]{6})$/
  const dotDiv = (s, d) => {
    const m = RE_DOT.exec(s)
    if (!m) throw new Error('小球行内串格式变了（不该有 transform 或宽高）：' + s)
    return P(m[1], m[2], d, d, `border-radius:${d / 2}px;background:${m[3]}`)
  }
  const ti = mv.today - 1
  dialStyles(mv.total, colors).forEach((s, i) => { if (i !== ti) o += dotDiv(s, DOT) })
  o += dotDiv(dotStyleAt(ti, mv.total, stateColor(code), DOT_TODAY), DOT_TODAY)

  o += C(96, old ? (now.getMonth() + 1) + '月·第' + now.getDate() + '天' : examName(st.g) + '已走完 ' + pct + '%',
    `font-size:27px;line-height:32px;color:${old ? INK.gray : c.accent}`)
    + C(148, '轻点返回 · 上滑设置', `font-size:20px;color:${INK.dim}`)
    + C(180, String(mv.done), `font-size:116px;line-height:120px;color:${INK.text};${NUMF}`)
    + C(304, old ? '本月打卡' : (now.getMonth() + 1) + '月打卡', `font-size:24px;color:${INK.gray}`)
  o += `<div style="position:absolute;left:0;top:340px;width:466px;display:flex;align-items:center;justify-content:center;font-size:24px">
      <span style="color:${INK.gray};margin:0 6px">连续</span>
      <span style="color:${INK.text};font-weight:700">${mv.streak}</span>
      <span style="color:${INK.gray};margin:0 6px">·</span>
      <span style="color:${INK.gray};margin:0 6px">休息</span>
      <span style="color:${INK.text};font-weight:700">${mv.rest}</span></div>`
  return o
}

// ---- 目标页（抄 goal.ux 的常量） ----
const ROW_W = 236
const ROW_PITCH = 52
const ROW_TOP = 116
const PAIR_LEFT = 95
const PAIR_W = 276
const M_ROW_TOP = 152
const D_ROW_TOP = 236
const OK_TOP = 330

function goalStep1(cur) {
  let o = C(58, '选一个目标', 'font-size:24px;font-weight:700;line-height:30px;color:#fff')
    + C(92, '之后在设置页还能改', `font-size:16px;line-height:20px;color:${INK.dim}`)
  for (let i = 0; i < GOALS.length; i += 1) {
    const g = GOALS[i]
    const d = pickDate(g.key, now, g.defMonth, g.defDay)
    const on = g.key === cur
    const bd = on ? c.accent : '#2c2c2e'
    const bg = on ? tint(c.accent, 0.16) : INK.card
    o += P(Math.round((466 - ROW_W) / 2), ROW_TOP + i * ROW_PITCH, ROW_W, 48,
      `border-radius:24px;border:2px solid ${bd};background:${bg};display:flex;align-items:center;justify-content:space-between`)
    o += `<div style="position:absolute;left:${Math.round((466 - ROW_W) / 2)}px;top:${ROW_TOP + i * ROW_PITCH}px;width:${ROW_W}px;height:48px;display:flex;align-items:center;justify-content:space-between">
      <span style="font-size:24px;font-weight:700;margin-left:18px;color:${on ? c.accent : INK.text}">${g.label}</span>
      <span style="font-size:15px;margin-right:16px;color:${g.pick ? INK.dim : INK.gray}">${g.pick ? g.note : formatTarget(d)}</span></div>`
  }
  return o
}

// 一行 = 56 圆 + 12 + 140 框 + 12 + 56 圆，坐标与 goal.ux 的 .prow-m / .prow-d 一致
function stepper(top, text) {
  const pm = (ch) => `<div style="width:56px;height:56px;border-radius:28px;border:2px solid #2c2c2e;background:${INK.card};display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;line-height:40px;color:${c.soft}">${ch}</div>`
  return `<div style="position:absolute;left:${PAIR_LEFT}px;top:${top}px;width:${PAIR_W}px;height:64px;display:flex;align-items:center;justify-content:center">
    ${pm('−')}
    <div style="width:140px;height:64px;margin:0 12px;border-radius:18px;border:2px solid ${c.accent};background:${INK.card};display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;color:#fff">${text}</div>
    ${pm('+')}</div>`
}

// selMonth 现在是真正的月份下标（0~11），不再是框架里的第几档
function goalStep2(key, selMonth, selDay) {
  const g = GOALS.filter((x) => x.key === key)[0]
  const d = pickDate(key, now, selMonth, selDay)
  const left = daysBetween(now, d)
  let o = C(74, g.label + ' · 选考试那天', 'font-size:22px;font-weight:700;line-height:28px;color:#fff')
    + C(112, formatTarget(d) + ' · ' + (left <= 0 ? '就在今天' : '还有 ' + left + ' 天'), `font-size:20px;line-height:26px;color:${INK.text}`)
  o += stepper(M_ROW_TOP, (d.getMonth() + 1) + '月')
    + stepper(D_ROW_TOP, d.getDate() + '日')
  o += P(133, OK_TOP, 200, 56, `border-radius:28px;border:2px solid ${c.accent};background:${tint(c.accent, 0.14)};display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#fff`, '就定这天')
  return o
}

// ---- 设置页（抄 setting.ux 的静态坐标） ----
function setting(st, offKey) {
  const target = pickDate(st.g, now, undefined, undefined)
  const left = daysBetween(now, target)
  let o = C(30, '设置', 'font-size:32px;font-weight:700;line-height:44px;color:#fff')
    + C(82, '目标 · 轻点修改', `font-size:22px;line-height:28px;color:${INK.gray}`)
    + C(112, goalLabel(st.g), 'font-size:36px;font-weight:700;line-height:46px;color:#fff')
    + C(168, formatTarget(target) + ' · 还有 ' + left + ' 天', `font-size:21px;line-height:26px;color:${c.soft}`)
    + C(210, '主题色', `font-size:22px;line-height:28px;color:${INK.gray}`)
  for (let i = 0; i < ORDER.length; i += 1) {
    o += P(48 + i * 66, 244, 40, 40,
      `border-radius:20px;border:3px solid ${ORDER[i] === st.theme ? INK.text : INK.card};background:${THEMES[ORDER[i]].accent}`)
  }
  o += C(292, '节日提醒', `font-size:22px;line-height:28px;color:${INK.gray}`)
  const hl = holidayList(target.getFullYear())
  for (let i = 0; i < hl.length; i += 1) {
    const off = hl[i].key === offKey
    o += P(54 + i * 52, 324, 46, 40,
      `border-radius:12px;border:2px solid ${off ? '#2c2c2e' : c.accent};background:${off ? INK.card : tint(c.accent, 0.18)};display:flex;align-items:center;justify-content:center;font-size:19px;color:${off ? INK.dim : INK.text}`,
      DISPLAY[hl[i].key])
  }
  o += P(158, 376, 150, 44, `border-radius:22px;background:${INK.chip};display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#fff`, '完成')
  return o
}

// ---- 开屏祝福层 ----
const greet = (head, big, hint) =>
  C(150, head, `font-size:24px;line-height:30px;color:${c.soft}`)
  + C(194, big, `font-size:68px;font-weight:700;line-height:84px;color:${c.accent}`)
  + C(306, hint, `font-size:22px;line-height:26px;color:${INK.dim}`)

const t3 = pickDate('g3', now)
const tzk = pickDate('zk', now, 5, 15)
const frames = [
  ['第一页 · 今天还没定（环是白的 = 还没定，只是边框不表进度）', home(stNone, t3)],
  ['第一页 · 已打卡（大胶囊转蓝实心，小圆锁死）', home(stDone, t3)],
  ['第一页 · 今天休息（小圆转绿实心，大胶囊锁死）', home(stRest, t3)],
  ['第一页 · 缺卡 6 天（只有数字和胶囊描边变红，环不变红）', home(stRed, t3)],
  ['第二页 · 环 = 高考已走完 ' + examProgress(t3, now) + '%（上一次高考 6/7 → 这次高考 6/7），小球才是本月打卡', month(stDone)],
  ['目标页 第一步 · 开局第一次进来就落在这', goalStep1('g3')],
  ['目标页 第二步 · 中考：中间一个框，左右加减号，一天一格', goalStep2('zk', 5, 15)],
  ['目标页 第二步 · 中考：1 月 23 号也按得出来（年份自己顺延）', goalStep2('zk', 0, 23)],
  ['目标页 第二步 · 单招：2 月按到 30 号只会停在 28 号', goalStep2('dz', 1, 30)],
  ['设置页 · 上滑进入（清明被关掉的样子）', setting(stDone, 'qingming')],
  ['开屏祝福 · 中考当天，日期用他自己的目标日', greet('就是今天 · ' + (tzk.getMonth() + 1) + '月' + tzk.getDate() + '日', wishOf(20811), '轻点进入')],
  ['开屏祝福 · 高考里程碑 100 天', greet('距离高考还有 100 天', milestone(100, '高考'), '轻点看下一个')],
  ['开屏祝福 · 节日当天', greet('端午 · 6月9日', holidayWish('端午'), '轻点看下一个')]
]

const wrap = (cap, body) =>
  `<div style="width:600px;flex:0 0 600px;margin-bottom:26px"><p style="font-size:16px;font-weight:600;color:#fff;margin:0 0 9px">${cap}</p>
   <div style="width:600px;height:600px;border-radius:50%;overflow:hidden;background:#000;border:1px solid #33333a;position:relative">
     <div style="width:466px;height:466px;position:absolute;left:0;top:0;transform:scale(1.2875);transform-origin:0 0;background:#000;color:#fff;font-family:'Noto Sans CJK SC',sans-serif">${body}</div></div></div>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${NUMFACE}
body{margin:0;background:#0b0b0d;color:#e8e8ea;font-family:"Noto Sans CJK SC",sans-serif;padding:26px 26px 30px;width:2530px}
h1{font-size:22px;margin:0 0 6px;color:#fff}
.sub{font-size:13px;color:#82828a;margin:0 0 22px;line-height:20px}
.row{display:flex;gap:26px;flex-wrap:wrap}
</style></head><body>
<h1>备考倒计时 v1.0.0 · 按真实代码输出渲染</h1>
<p class="sub">基准日期 2026-12-24，高三目标 2027-06-07，还剩 165 天。这一版按第三轮真机反馈改三处：① 第二页那圈环以前画的是「本月过了多少」，12 月 24 号就是 77%，页面上又没写环代表什么，他一看环走了 3/4 就以为高考只剩 1/4 —— 和首页 165 天根本对不上。现在环吃高考总进度（建档日 b → 考试日 d），并在环顶上写死「高考已走完 X%」，本月身份交给 12月打卡 + 31 颗小球。② 首页那颗「距元旦 8 天」的 196×40 胶囊删了，节日并进最底一行（日期 · 距元旦 8 天），字号 17/16/19，不再压大数字。③ 两颗按钮整排再上抬 10px：大胶囊 top 312、小圆 top 313，最外点距圆心 195.0 / 188.7，环内沿 223，留白 28.0 / 34.3px。大数字按预览图放大到 283（表上墨迹 178px，和预览图一样），第二页环起点改为上一次高考 6/7（365 天）。首页环跟着状态变色：白 = 还没定 / 蓝 = 已打卡 / 绿 = 休息（第二轮误删成固定主题色，这版恢复了）。冷启动第一秒那下跳色是 storage 异步回调，Vela 没有同步读档 API，去不掉。第二页小球仍是假数据示意（20 打卡 + 2 休息 + 断 2 次），真机上是你自己的记录。</p><div class="row">${frames.map((f) => wrap(f[0], f[1])).join('')}</div>
</body></html>`

fs.writeFileSync('/data/mock/v1.0.0-impl.html', html)
console.log('wrote /data/mock/v1.0.0-impl.html')
console.log('高三目标', packDate(t3), '中考目标', packDate(tzk), '剩余', daysBetween(now, t3))

// 上架素材（test/render-store.mjs）和环色对比图（test/render-ring.mjs）
// 直接复用这里算出来的帧，不再画第二套示意图
export { frames, month, NUMFACE, home, c, INK, STATE, tint, RING_R, RING_STROKE, MONTH_R, STROKE,
  stNone, stDone, stRest, stRed, t3 }
