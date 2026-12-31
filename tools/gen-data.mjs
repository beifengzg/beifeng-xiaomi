// 把 data/gaokao-2380.csv 转成 src/data/ 下的分天数据模块。
//
// 为什么切成 80 个「字符串」模块而不是一个对象数组：
// 快应用的页面 js 最终打成一个 bundle，静态 import 在启动时全部求值。
// 如果直接 export 一个 2380 条的数组，启动瞬间就要 parse + 建出上万个对象，
// 手表端内存只有十几 MB，这是唯一真正的卡顿风险（包体积 200 KB 反而无所谓）。
// 所以每个模块只导出一个 JSON 字符串 —— 启动时只是 80 个字符串常量，
// 用到哪天才 JSON.parse 哪天，常驻对象数不超过一天的词量（27~34 个）。
//
// 字段顺序（下标即字段，见 src/common/words.js 的 F.*）：
//   0 w  单词
//   1 p  音标（美）
//   2 u  音标（英）
//   3 b  必背中文释义
//   4 r  认读中文释义
//   5 c  短语搭配
//   6 k  考点 / 熟词生义
//   7 f  动词变形、比较级
//   8 l  词族名
//   9 e  例句（英）
//  10 x  例句（中）
//  11 t  例句类型 0=chunk 1=sent 2=pair
//  12 s  是否 ★ 重点
//  13 h  首字母提示
//  14 n  单词长度
//  15 m  背这个意思（推荐背诵的那一个义项，来自 data/rec-meaning.csv）
//  16 g  该义项对应的词性
//
// 跑法：node tools/gen-data.mjs
import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC = path.join(ROOT, 'data', 'gaokao-2380.csv')
// 第二份表：每个词只挑一个「背这个意思」。按 no 合并，词序和分天沿用原表
const SRC2 = path.join(ROOT, 'data', 'rec-meaning.csv')
const OUT = path.join(ROOT, 'src', 'data')

// 极简 CSV 读取：支持双引号包裹、"" 转义、字段内逗号和换行
function parseCSV(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 1 } else quoted = false
      } else field += c
      continue
    }
    if (c === '"') { quoted = true; continue }
    if (c === ',') { row.push(field); field = ''; continue }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue }
    if (c === '\r') continue
    field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows
}

const TYPE = { chunk: 0, sent: 1, pair: 2 }

function readCsv(file) {
  const rows = parseCSV(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  const head = rows.shift().map((x) => x.trim())
  const out = new Map()
  for (const r of rows) {
    if (!r[0] || !r[0].trim()) continue
    const o = {}
    head.forEach((h, i) => { o[h] = r[i] })
    out.set(Number(o.no), o)
  }
  return out
}

const raw = fs.readFileSync(SRC, 'utf8').replace(/^\uFEFF/, '')
const rows = parseCSV(raw).filter((r) => r.some((x) => x.trim() !== ''))
const head = rows[0].map((x) => x.trim())
const idx = {}
head.forEach((h, i) => { idx[h] = i })
for (const need of ['no', 'word', 'star', 'ph', 'ph_uk', 'cn_back', 'cn_rec', 'collocation',
  'kao', 'forms', 'cluster', 'ex_en', 'ex_cn', 'ex_type', 'day', 'hint_initial', 'hint_len']) {
  if (idx[need] === undefined) throw new Error('csv missing column: ' + need)
}
const body = rows.slice(1)
if (body.length !== 2380) throw new Error('expect 2380 rows, got ' + body.length)

const rec2 = readCsv(SRC2)
if (rec2.size !== 2380) throw new Error('expect 2380 rec rows, got ' + rec2.size)

const clean = (s) => (s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim()
const days = new Map()
const stars = new Array(2381).fill(0)
const F_STAR = 12
let prev = 0
for (const r of body) {
  const no = Number(clean(r[idx.no]))
  if (no !== prev + 1) throw new Error('编号不连续：期望 ' + (prev + 1) + ' 实得 ' + no)
  prev = no
  const day = Number(clean(r[idx.day])) || 1
  const rec = [
    clean(r[idx.word]),
    clean(r[idx.ph]),
    clean(r[idx.ph_uk]),
    clean(r[idx.cn_back]),
    clean(r[idx.cn_rec]),
    clean(r[idx.collocation]),
    clean(r[idx.kao]),
    clean(r[idx.forms]),
    clean(r[idx.cluster]),
    clean(r[idx.ex_en]),
    clean(r[idx.ex_cn]),
    TYPE[clean(r[idx.ex_type])] === undefined ? 0 : TYPE[clean(r[idx.ex_type])],
    clean(r[idx.star]) ? 1 : 0,
    clean(r[idx.hint_initial]),
    Number(clean(r[idx.hint_len])) || clean(r[idx.word]).length
  ]
  const x = rec2.get(no)
  if (!x) throw new Error('rec-meaning 缺编号 ' + no)
  if (clean(x.word) !== rec[0]) throw new Error('编号 ' + no + ' 单词对不上：' + rec[0] + ' / ' + clean(x.word))
  rec.push(clean(x['背这个意思']), clean(x['词性']))
  if (!rec[15]) throw new Error('编号 ' + no + ' 没有「背这个意思」')
  stars[no] = rec[F_STAR]
  if (!days.has(day)) days.set(day, [])
  days.get(day).push([no, ...rec])
}

const dayList = [...days.keys()].sort((a, b) => a - b)
if (dayList.length !== 80) throw new Error('expect 80 days, got ' + dayList.length)

fs.mkdirSync(OUT, { recursive: true })
const meta = []
let total = 0
for (const d of dayList) {
  const list = days.get(d)
  const start = list[0][0]
  meta.push({ d, start, n: list.length })
  total += list.length
  const json = JSON.stringify(list.map((x) => x.slice(1)))
  const file = path.join(OUT, 'd' + String(d).padStart(2, '0') + '.js')
  fs.writeFileSync(file,
    '// 自动生成，不要手改。源：data/gaokao-2380.csv，生成器：tools/gen-data.mjs\n' +
    '// 第 ' + d + ' 天 · 词 ' + start + '-' + (start + list.length - 1) + ' · ' + list.length + ' 条\n' +
    '// 导出字符串而不是数组：启动时不建对象，用到才 parse（见 tools/gen-data.mjs 顶部注释）\n' +
    'export default ' + JSON.stringify(json) + '\n', 'utf8')
}

fs.writeFileSync(path.join(OUT, 'meta.js'),
  '// 自动生成，不要手改。生成器：tools/gen-data.mjs\n' +
  '// 80 天的起始编号与词量。start = 该天第一个词的编号（1 基）\n' +
  'export const TOTAL = ' + total + '\n' +
  'export const DAYS = ' + JSON.stringify(meta.map((m) => [m.d, m.start, m.n])) + '\n' +
  '// 编号 -> 天。分片按天切，翻阅/复习定位词时要能由编号反查所在文件\n' +
  'export const FIRST_DAY = 1\n' +
  'export const LAST_DAY = ' + dayList[dayList.length - 1] + '\n', 'utf8')

// 编号 -> 天 的前缀和，供 words.js 做二分定位
const bounds = meta.map((m) => m.start)
fs.writeFileSync(path.join(OUT, 'bounds.js'),
  '// 自动生成，不要手改。生成器：tools/gen-data.mjs\n' +
  '// 每天起始编号，用于二分查「某个编号属于哪一天」\n' +
  'export default ' + JSON.stringify(bounds) + '\n', 'utf8')

// ★ 重点标记表。排队列时要按「是不是重点」决定多不多排一轮，
// 为此去 parse 全库词片太贵，这里直接落一张 2380 字符的位图
let starBits = ''
for (let no = 1; no <= total; no += 1) starBits += (stars[no] ? '1' : '0')
fs.writeFileSync(path.join(OUT, 'stars.js'),
  '// 自动生成，不要手改。生成器：tools/gen-data.mjs\n' +
  '// 下标即编号-1，\'1\' = 原表带 ★ 的重点词\n' +
  'export default ' + JSON.stringify(starBits) + '\n', 'utf8')

// 编号 -> 天 的直查表。排队列时要对 2380 个词逐个问「你是哪天的」，
// 二分要 7 步、直查 1 步；这张表本身只有 2380 个小整数，常驻不心疼
const no2day = new Array(total + 1).fill(0)
for (const m of meta) {
  for (let k = 0; k < m.n; k += 1) no2day[m.start + k] = m.d
}
fs.writeFileSync(path.join(OUT, 'no2day.js'),
  '// 自动生成，不要手改。生成器：tools/gen-data.mjs\n' +
  '// 下标即编号（1 基），值即天数。0 号位是占位\n' +
  'export default ' + JSON.stringify(no2day) + '\n', 'utf8')

const rl = []
for (const m of meta) for (const w of days.get(m.d)) rl.push(w[16].length)
rl.sort((a, b) => a - b)
console.log('背这个意思 长度 p50/p90/max:', rl[rl.length >> 1], rl[Math.floor(rl.length * 0.9)], rl[rl.length - 1])
console.log('days:', dayList.length, 'words:', total)
console.log('per-day min/max:', Math.min(...meta.map((m) => m.n)), Math.max(...meta.map((m) => m.n)))
const sizes = dayList.map((d) => fs.statSync(path.join(OUT, 'd' + String(d).padStart(2, '0') + '.js')).size)
console.log('chunk file bytes mean/max:', Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length), Math.max(...sizes))
console.log('src/data total bytes:', sizes.reduce((a, b) => a + b, 0))
