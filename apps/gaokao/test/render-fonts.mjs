// 字体对照图：把 7 套只含 0-9 的小 ttf 直接 base64 内嵌，
// 用 @font-face 注册（跟快应用里的写法同一条路），渲染第一页大数字 + 第二页打卡数。
// 跑法：node test/render-fonts.mjs  ->  /data/mock/fonts-compare.html
import fs from 'node:fs'
import { blank, syncRed, monthView, mockMonth, DONE, REST } from '../src/common/track.js'
import { nextExam, daysBetween, monthPercent } from '../src/common/datecalc.js'
import { dialStyles, DOT } from '../src/common/arc.js'
import { themeOf, INK, ALERT, tint } from '../src/common/palette.js'
import { nextHoliday } from '../src/common/holidays.js'

const SRC = '/data/fonts-src/sub'
const CAND = [
  { file: 'BebasNeue-Regular-num.ttf', name: 'Bebas', note: '超高窄体 · 等线大写风' },
  { file: 'Teko-600-num.ttf', name: 'Teko', note: '窄体 · 数字带尖角' },
  { file: 'Oswald-600-num.ttf', name: 'Oswald', note: '中等窄体 · 最稳的一档' },
  { file: 'Rajdhani-SemiBold-num.ttf', name: 'Rajdhani', note: '方切角 · 仪表味' },
  { file: 'ChakraPetch-SemiBold-num.ttf', name: 'Chakra', note: '斜切角 · 科技风' },
  { file: 'Orbitron-600-num.ttf', name: 'Orbitron', note: '宽圆角 · 太空表风格' },
  { file: 'ShareTechMono-Regular-num.ttf', name: 'TechMono', note: '等宽 · 终端味' }
]

const faces = CAND.map((f, i) => `@font-face{font-family:"D${i}";src:url(data:font/ttf;base64,`
  + fs.readFileSync(`${SRC}/${f.file}`).toString('base64') + `);}`).join('\n')

const st = blank()
st.theme = 'blue'
const now = new Date(2026, 11, 24)
mockMonth(st, now)
syncRed(st, now)
const c = themeOf(st.theme)
const target = nextExam(now)
const days = daysBetween(now, target)
const h = nextHoliday(now, st.off, daysBetween)
const mv = monthView(st, now)

const L = (top, txt, css) =>
  `<div style="position:absolute;left:0;top:${top}px;width:466px;text-align:center;${css}">${txt}</div>`

// 第一页：新字号（176 / 行高 182，hero 框 92..278）
const page1 = (fam) => L(60, '距离 ' + target.getFullYear() + ' 高考', 'font-size:28px;color:' + INK.gray)
  + `<div style="position:absolute;left:0;top:92px;width:466px;height:186px;display:flex;align-items:flex-end;justify-content:center">
      <span style="font-size:176px;font-weight:700;line-height:182px;color:${st.red ? ALERT : INK.text};${fam}">${days}</span>
      <span style="font-size:34px;color:${INK.gray};margin:0 0 26px 10px">天</span></div>`
  + `<div style="position:absolute;left:0;top:288px;width:466px;display:flex;align-items:center;justify-content:center">
      <span style="font-size:28px;color:${c.soft}">距${h.name}</span>
      <span style="font-size:31px;font-weight:700;color:${c.accent};margin:0 10px">${h.gap}</span>
      <span style="font-size:28px;color:${c.soft}">天</span></div>`
  + L(414, '左滑看本月', 'font-size:20px;color:' + INK.dim)
  + `<div style="position:absolute;left:103px;top:344px;width:260px;height:64px;border-radius:32px;border:2px solid ${c.accent};background:${tint(c.accent, 0.16)};display:flex;align-items:center;justify-content:center">
      <span style="font-size:26px;color:${c.accent};margin-right:12px">○</span>
      <span style="font-size:27px;font-weight:700;color:${INK.text}">今天还没打卡</span></div>`

// 第二页：环 + 小球 + 新字号（116 / 行高 120，top 180）
const colors = []
for (let i = 0; i < mv.total; i += 1) {
  colors.push(mv.list[i].code === DONE ? c.accent : (mv.list[i].code === REST ? INK.tickRest : INK.tickIdle))
}
colors[mv.today - 1] = INK.text
const RE_DOT = /^left:(-?\d+)px;top:(-?\d+)px;background-color:(#[0-9a-f]{6})$/
const dots = dialStyles(mv.total, colors).map((s) => {
  const m = RE_DOT.exec(s)
  if (!m) throw new Error('dotStyle 格式变了：' + s)
  return `<div style="position:absolute;left:${m[1]}px;top:${m[2]}px;width:${DOT}px;height:${DOT}px;border-radius:${DOT / 2}px;background:${m[3]}"></div>`
}).join('')

const page2 = (fam) => `<div style="position:absolute;left:0;top:0;width:466px;height:466px">
  <svg width="466" height="466" viewBox="0 0 466 466" style="position:absolute;left:0;top:0">
   <circle cx="233" cy="233" r="226" fill="none" stroke="${c.ringTrack}" stroke-width="14"/>
   <circle cx="233" cy="233" r="226" fill="none" stroke="${c.accent}" stroke-width="14" stroke-linecap="round"
     stroke-dasharray="${(2 * Math.PI * 226 * monthPercent(now) / 100).toFixed(1)} ${(2 * Math.PI * 226).toFixed(1)}"
     transform="rotate(-90 233 233)"/></svg></div>`
  + dots
  + `<div style="position:absolute;left:0;top:96px;width:466px;height:32px;line-height:32px;font-size:27px;text-align:center;color:${INK.gray}">${(now.getMonth() + 1) + '月·第' + now.getDate() + '天'}</div>`
  + L(148, '轻点返回 · 上滑设置', 'font-size:20px;color:' + INK.dim)
  + L(180, String(mv.done), `font-size:116px;font-weight:700;line-height:120px;color:${INK.text};${fam}`)
  + L(304, '本月打卡', 'font-size:24px;color:' + INK.gray)
  + `<div style="position:absolute;left:0;top:340px;width:466px;display:flex;align-items:center;justify-content:center;font-size:24px">
      <span style="color:${INK.gray};margin:0 6px">连续</span>
      <span style="color:${INK.text};font-weight:700">${mv.streak}</span>
      <span style="color:${INK.gray};margin:0 6px">·</span>
      <span style="color:${INK.gray};margin:0 6px">休息</span>
      <span style="color:${INK.text};font-weight:700">${mv.rest}</span></div>`

const CJK = "font-family:'Noto Sans CJK SC',sans-serif"
const dial = (body) => `<div style="width:466px;height:466px;border-radius:50%;overflow:hidden;background:#000;border:1px solid #33333a;position:relative">
  <div style="width:466px;height:466px;position:absolute;left:0;top:0;background:#000;color:#fff;${CJK}">${body}</div></div>`

const cell = (f, i) => `<div style="width:466px;margin:0 26px 30px 0">
  <p style="font-size:18px;font-weight:700;color:#fff;margin:0 0 4px">${i + 1}. ${f.name}
     <span style="font-weight:400;color:#82828a;font-size:14px">${f.note}</span></p>
  ${dial(page1(`font-family:D${i},sans-serif;`))}
  <p style="font-size:15px;color:#82828a;margin:12px 0 6px">第二页</p>
  ${dial(page2(`font-family:D${i},sans-serif;`))}</div>`

// 最坏情况：高一，还剩 1000 天以上，四位数。宽度不够的字体在这一栏就露馅
const worst = nextExam(new Date(2026, 8, 1), 1)
const worstDays = daysBetween(new Date(2026, 8, 1), worst)
const strip = (f, i) => `<div style="width:466px;margin:0 26px 20px 0">
  <p style="font-size:16px;font-weight:700;color:#fff;margin:0 0 4px">${i + 1}. ${f.name}</p>
  <div style="width:466px;height:210px;background:#000;border:1px solid #33333a;position:relative;overflow:hidden;${CJK}">
    <div style="position:absolute;left:0;top:20px;width:466px;height:190px;display:flex;align-items:flex-end;justify-content:center">
      <span style="font-size:176px;font-weight:700;line-height:182px;color:#fff;font-family:D${i},sans-serif">${worstDays}</span>
      <span style="font-size:34px;color:${INK.gray};margin:0 0 26px 10px">天</span></div>
    <div style="position:absolute;left:12px;top:0;width:442px;height:210px;border-left:1px dashed #6b2b2b;border-right:1px dashed #6b2b2b;box-sizing:border-box"></div>
  </div></div>`

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${faces}
body{margin:0;background:#0b0b0d;color:#e8e8ea;font-family:"Noto Sans CJK SC",sans-serif;padding:26px 0 30px;width:1510px}
h1{font-size:22px;margin:0 26px 6px;color:#fff}
.sub{font-size:13px;color:#82828a;margin:0 26px 22px}
.row{display:flex}
</style></head><body>
<h1>数字字体候选 · 7 套只含 0-9 的 ttf（每套 1.4~1.9 KB）</h1>
<p class="sub">大数字从 132px 提到 176px，第二页从 100px 提到 116px。「天 / 距 / 春节」这些中文还是系统字体，不受影响。全部 SIL OFL 授权，将来上架也不用买版权。红虚线是 466 圆屏在中间那一行还能用到的宽度边界。</p>
<h1 style="font-size:19px;margin:0 26px 12px">先看最坏情况：高一 · ${worstDays} 天（四位数）</h1>
<div class="row">${strip(CAND[0], 0)}${strip(CAND[1], 1)}${strip(CAND[2], 2)}</div>
<div class="row">${strip(CAND[3], 3)}${strip(CAND[4], 4)}${strip(CAND[5], 5)}</div>
<div class="row">${strip(CAND[6], 6)}</div>
<h1 style="font-size:19px;margin:18px 26px 12px">再看正常情况：高三 · ${days} 天</h1>
<div class="row">${cell(CAND[0], 0)}${cell(CAND[1], 1)}${cell(CAND[2], 2)}</div>
<div class="row">${cell(CAND[3], 3)}${cell(CAND[4], 4)}${cell(CAND[5], 5)}</div>
<div class="row">${cell(CAND[6], 6)}</div>
</body></html>`

fs.writeFileSync('/data/mock/fonts-compare.html', html)
console.log('wrote /data/mock/fonts-compare.html', fs.statSync('/data/mock/fonts-compare.html').size)
