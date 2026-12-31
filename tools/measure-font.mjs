// 量字号。背诵屏要「换词时字不跳」，字号就不能按 p90 拍 —— 得按每一档里
// 实际最长的那条量，保证同一档内怎么换词都不会顶破槽宽。
//
// 量法：全部 2380 条按同一个参考字号（100px）排成一屏 nowrap 的块，
// headless Chrome 里读实际宽度；宽度与字号成正比，于是
//   某档最大安全字号 = 槽宽 / (该档最宽条在 100px 下的宽度 / 100)
// 字体是 Noto（表上是另一套），结果统一再留 8% 余量。
//
// 跑法：node tools/measure-font.mjs
// 输出：src/data/size.js —— 背诵屏固定槽位用的字号表

import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { F, WORDS, wordByNo } from '../src/common/words.js'

const ROOT = path.resolve(import.meta.dirname, '..')
const TMP = '/tmp/measure-font.html'
const REF = 100            // 参考字号
const SAFE = 0.92          // 余量：100px 下按 92% 算，等价于放大 8% 的保守
const MAXW = 288           // 正文槽宽

// 词长四档 / 中文五档的边界，与页面分档一致
const WT = [6, 8, 11, 99]
const RT = [4, 6, 8, 11, 99]

function widths(texts) {
  const rows = texts.map((t, i) =>
    `<div class="m" style="position:absolute;left:0;top:${i * 30}px;font-size:${REF}px;` +
    `font-weight:bold;white-space:nowrap">${
      String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</div>`).join('')
  fs.writeFileSync(TMP, '<html><head><meta charset="utf-8"></head>' +
    '<body style="margin:0;font-family:\'Noto Sans CJK SC\',sans-serif">' +
    `<div style="width:4000px">${rows}</div>` +
    '<script>var n=document.querySelectorAll(".m"),o=[];' +
    'for(var i=0;i<n.length;i++)o.push(Math.round(n[i].getBoundingClientRect().width));' +
    'document.title="W["+o.join(",")+"]";</script></body></html>')
  const dom = execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--window-size=4000,4000', '--virtual-time-budget=4000', '--dump-dom',
    'file://' + TMP
  ].join(' '), { encoding: 'utf8', maxBuffer: 1 << 28 })
  const m = dom.match(/W\[([\d,]+)\]/)
  if (!m) throw new Error('没抓到宽度')
  const w = m[1].split(',').map(Number)
  if (w.length !== texts.length) throw new Error('抓到 ' + w.length + ' 条，应为 ' + texts.length)
  return w
}

const ws = []
const rs = []
for (let no = 1; no <= WORDS; no += 1) {
  const r = wordByNo(no).r
  ws.push({ no, t: r[F.W], len: r[F.W].length })
  rs.push({ no, t: r[F.REC], len: r[F.REC].length })
}

const ww = widths(ws.map((x) => x.t))
const rw = widths(rs.map((x) => x.t))

// 分档：第 k 档 = (上一档上限, 本档上限]。用「该档最宽条」反推最大安全字号，
// 向下取到 2 的倍数
function tierPx(items, caps) {
  const out = []
  for (let k = 0; k < caps.length; k += 1) {
    const lo = k === 0 ? -1 : caps[k - 1]
    let worst = 0
    let n = 0
    items.forEach((x) => {
      if (x.len > lo && (caps[k] === 99 ? true : x.len <= caps[k])) { n += 1; worst = Math.max(worst, x.w) }
    })
    let px = worst ? Math.floor((MAXW / (worst / REF)) * SAFE / 2) * 2 : 0
    // 逐档只许变小。字多的那档反而给更大字号是没道理的（个别长中文里
    // 夹着半角括号会让「最宽条」落在上一档）
    if (k > 0 && out[k - 1] && px > out[k - 1]) px = out[k - 1]
    out.push(px)
    console.log('  档', k + 1, '<=' + caps[k], '·', n, '条 · 100px 下最宽', worst, '-> 取', px, 'px')
  }
  return out
}

ws.forEach((x, i) => { x.w = ww[i] })
rs.forEach((x, i) => { x.w = rw[i] })

console.log('单词：')
const wt = tierPx(ws, WT)
console.log('「背这个意思」：')
const rt = tierPx(rs, RT)

console.log('词长档 <=' , WT.join(' / '), '字母 -> 字号', wt.join(' / '), 'px')
console.log('中文字数档 <=', RT.join(' / '), '字 -> 字号', rt.join(' / '), 'px')

fs.writeFileSync(path.join(ROOT, 'src', 'data', 'size.js'),
  '// 自动生成，不要手改。生成器：tools/measure-font.mjs\n' +
  '// 背诵屏固定槽位的字号表：同一档内换任何词都不会顶破 288 的槽宽，\n' +
  '// 所以字的位置不会随词变化（换词时行宽可能变，但行高和槽位不动）。\n' +
  `export const WORD_PX = ${JSON.stringify(wt)}   // 按单词字母数分档（<=${WT.join('/') }）\n` +
  `export const REC_PX = ${JSON.stringify(rt)}    // 按「背这个意思」字数分档（<=${RT.join('/')}）\n` +
  `export const WORD_CAP = ${JSON.stringify(WT)}\n` +
  `export const REC_CAP = ${JSON.stringify(RT)}\n`, 'utf8')
console.log('-> src/data/size.js')
