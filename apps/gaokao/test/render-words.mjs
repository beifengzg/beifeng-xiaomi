// 单词页样张。跑法：node test/render-words.mjs
//
// 规矩和 render-20.mjs 一样：466×466 真实坐标，外面套 4px 表壳，dsf=2 出 948×948。
// 数字用包里同一套 Teko 位图字库（common/digits），不另找字体，免得样张和真机对不上。
//
// 四态：
//   0 新词首学   —— 第一次见的词，中文、例句一次全给，这是「背」不是「考」
//   1 复习·想一下 —— 只给英文和例句，先在心里过一遍
//   2 复习·答案   —— 点开后给中文，两颗键自评
//   3 今日背完    —— 完成页，环满
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { DIGITS, img, OUT as O20 } from './render-20.mjs'

const OUT = '/data/mock/words'
fs.mkdirSync(OUT, { recursive: true })

const ACCENT = '#0a84ff'
const OK = '#34c759'
const SOFT = '#8e8e93'
const DIM = '#636366'
const CARD = '#1c1c1e'
const LINE = '#3a3a3c'

const P = (x, y, w, h, css, inner = '') =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}">${inner}</div>`
const C = (top, txt, css, h = 34) =>
  P(0, top, 466, h, `display:flex;align-items:center;justify-content:center;${css}`, txt)

// 今日进度环：SVG 描边，r=226，和表壳留 7px
const ring = (frac, color) => {
  const R = 226
  const L = 2 * Math.PI * R
  return `<svg style="position:absolute;left:0;top:0;width:466px;height:466px;transform:rotate(-90deg)">
    <circle cx="233" cy="233" r="${R}" fill="none" stroke="#141417" stroke-width="8"/>
    <circle cx="233" cy="233" r="${R}" fill="none" stroke="${color}" stroke-width="8"
      stroke-linecap="round" stroke-dasharray="${(L * frac).toFixed(1)} ${L.toFixed(1)}"/>
  </svg>`
}

// Teko 位图数字，和 2.0 首页同一个来源
const digitRow = (str, set, k = 1, css = '') => {
  const def = DIGITS[set]
  let out = ''
  for (const ch of String(str)) {
    const w = def.w[ch]
    if (!w) continue
    out += `<img src="${img('common/digits/' + set + '_' + ch + '.png')}" style="width:${Math.round(w * k)}px;height:${Math.round(def.h * k)}px;${css}">`
  }
  return out
}
const bigNum = (num, set, k, colorCss) =>
  P(0, 0, 466, 0, '') +
  `<div style="position:absolute;left:0;top:0;width:466px;display:flex;justify-content:center;align-items:flex-end;${colorCss}">${digitRow(num, set, k)}</div>`

// ---- 0 新词首学 ----
const learn = () => {
  let o = ring(0.09, ACCENT)
  o += C(30, '新词 3 / 31', `font-size:20px;line-height:26px;letter-spacing:2px;color:${SOFT}`, 26)
  o += C(96, 'curiosity', `font-family:'Nimbus Sans','Liberation Sans',sans-serif;font-size:58px;font-weight:700;line-height:66px;color:#fff`, 66)
  o += C(172, '/ˌkjʊəriˈɒsəti/', `font-family:'DejaVu Sans',sans-serif;font-size:22px;line-height:26px;color:${DIM}`, 26)
  o += C(214, '<span style="color:' + ACCENT + ';font-size:26px;margin-right:10px">n.</span><span style="font-size:32px;font-weight:700;color:#fff">好奇，好奇心</span>', 'letter-spacing:1px', 40)
  o += C(270, 'Her curiosity got the better of her.', `font-family:'Nimbus Sans',sans-serif;font-size:22px;line-height:28px;color:#c7c7cc`, 28)
  o += C(304, '她实在按捺不住好奇心。', `font-size:20px;line-height:26px;color:${DIM}`, 26)
  o += P(83, 352, 300, 58, `border-radius:29px;background:${ACCENT};display:flex;align-items:center;justify-content:center`,
    `<span style="font-size:24px;color:#fff;margin-right:10px">✓</span><span style="font-size:25px;font-weight:700;color:#fff;letter-spacing:2px">背过了</span>`)
  o += C(424, '还剩 28 个新词', `font-size:19px;line-height:24px;color:${DIM}`, 24)
  return o
}

// ---- 1 复习·想一下 ----
const recall = () => {
  let o = ring(0.42, ACCENT)
  o += C(30, '复习 · 第 4 天', `font-size:20px;line-height:26px;letter-spacing:2px;color:${SOFT}`, 26)
  o += C(112, 'adequate', `font-family:'Nimbus Sans','Liberation Sans',sans-serif;font-size:60px;font-weight:700;line-height:68px;color:#fff`, 68)
  o += C(206, 'The funding is adequate', `font-family:'Nimbus Sans',sans-serif;font-size:23px;line-height:30px;color:#c7c7cc`, 30)
  o += C(238, 'for one year.', `font-family:'Nimbus Sans',sans-serif;font-size:23px;line-height:30px;color:#c7c7cc`, 30)
  o += C(296, '心里先想一下意思', `font-size:21px;line-height:26px;color:${DIM}`, 26)
  o += P(98, 348, 270, 58, `border-radius:29px;border:2px solid ${LINE};background:${CARD};display:flex;align-items:center;justify-content:center`,
    `<span style="font-size:25px;font-weight:700;color:#e8e8ea;letter-spacing:2px">看答案</span>`)
  o += C(422, '今天还剩 18 个', `font-size:19px;line-height:24px;color:${DIM}`, 24)
  return o
}

// ---- 2 复习·答案 ----
const answer = () => {
  let o = ring(0.42, ACCENT)
  o += C(26, '复习 · 第 4 天', `font-size:19px;line-height:24px;letter-spacing:2px;color:${SOFT}`, 24)
  o += C(62, 'adequate', `font-family:'Nimbus Sans','Liberation Sans',sans-serif;font-size:38px;font-weight:700;line-height:44px;color:${SOFT}`, 44)
  o += C(112, '/ˈædɪkwət/', `font-family:'DejaVu Sans',sans-serif;font-size:20px;line-height:24px;color:${DIM}`, 24)
  o += C(148, '<span style="color:' + ACCENT + ';font-size:24px;margin-right:8px">adj.</span><span style="font-size:40px;font-weight:700;color:#fff">足够的，胜任的</span>', 'letter-spacing:1px', 48)
  o += C(210, 'The funding is adequate for one year.', `font-family:'Nimbus Sans',sans-serif;font-size:20px;line-height:26px;color:#c7c7cc`, 26)
  o += C(240, '这笔钱够撑一年。', `font-size:19px;line-height:24px;color:${DIM}`, 24)
  o += P(75, 288, 150, 58, `border-radius:29px;border:2px solid ${LINE};background:${CARD};display:flex;align-items:center;justify-content:center`,
    `<span style="font-size:24px;font-weight:700;color:#e8e8ea;letter-spacing:1px">还没</span>`)
  o += P(241, 288, 150, 58, `border-radius:29px;background:${OK};display:flex;align-items:center;justify-content:center`,
    `<span style="font-size:24px;font-weight:700;color:#04150a;letter-spacing:1px">记住了</span>`)
  o += C(366, '记住 → 下次 7 天后', `font-size:19px;line-height:24px;color:${DIM}`, 24)
  o += C(398, '还没 → 明天再来一遍', `font-size:19px;line-height:24px;color:${DIM}`, 24)
  return o
}

// ---- 3 今日背完 ----
const done = () => {
  let o = ring(1, OK)
  o += C(46, '今天背完了', `font-size:24px;font-weight:700;line-height:30px;letter-spacing:3px;color:#fff`, 30)
  o += P(0, 96, 466, 150, '', bigNum('31', 'd260', 0.62, ''))
  o += C(252, '个新词', `font-size:22px;line-height:26px;color:${SOFT}`, 26)
  o += P(0, 300, 466, 60, '',
    `<div style="width:466px;display:flex;justify-content:center;align-items:center">
       <span style="font-size:20px;color:${DIM};margin-right:8px">复习</span>
       ${digitRow('47', 'd116', 0.42)}
       <span style="font-size:20px;color:${DIM};margin-left:8px">个</span>
       <span style="font-size:20px;color:#3a3a3c;margin:0 14px">·</span>
       <span style="font-size:20px;color:${DIM};margin-right:8px">连续</span>
       ${digitRow('12', 'd116', 0.42)}
       <span style="font-size:20px;color:${DIM};margin-left:8px">天</span>
     </div>`)
  o += C(368, '2800 词已背 412 个', `font-size:20px;line-height:26px;color:${SOFT}`, 26)
  return o
}

const frames = [
  ['新词首学 · 中文和例句一次全给', learn()],
  ['复习 · 只给英文，先想一下', recall()],
  ['复习 · 答案，两颗键自评', answer()],
  ['今日背完 · 环满', done()]
]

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

const made = []
for (let i = 0; i < frames.length; i += 1) {
  const base = path.join(OUT, 'w' + i)
  fs.writeFileSync(base + '.html', roundPage(frames[i][1]))
  execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${PAGE},${PAGE}`, '--force-device-scale-factor=2', '--default-background-color=00000000',
    '--virtual-time-budget=6000', `--screenshot=${base}.png`, 'file://' + base + '.html'
  ].join(' '), { stdio: 'pipe' })
  fs.unlinkSync(base + '.html')
  made.push(base + '.png')
  console.log('frame', i, frames[i][0])
}

// 四张拼一张，方便一次看完
const py = [
  'from PIL import Image',
  'import os',
  `d = "${OUT}"`,
  'ims = [Image.open(os.path.join(d, "w%d.png" % i)).convert("RGBA") for i in range(4)]',
  'g = Image.new("RGBA", (ims[0].width * 2 + 60, ims[0].height * 2 + 60), (11, 11, 13, 255))',
  'g.paste(ims[0], (10, 10), ims[0]); g.paste(ims[1], (ims[0].width + 50, 10), ims[1])',
  'g.paste(ims[2], (10, ims[0].height + 50), ims[2]); g.paste(ims[3], (ims[0].width + 50, ims[0].height + 50), ims[3])',
  `g.convert("RGB").save(os.path.join(d, "单词页四态.png"))`,
  'print("grid", g.size)'
].join('\n')
execSync("python3 -c '" + py + "'", { stdio: 'inherit' })
console.log('wrote', path.join(OUT, '单词页四态.png'))
