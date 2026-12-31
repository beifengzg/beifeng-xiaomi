// 只给 test/render-flow.mjs 用的极简 CSV 读取：返回 { no: {word,pos,cn,star} }
import fs from 'node:fs'
export function parseCsv(file) {
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  const out = {}
  let row = [], field = '', q = false
  const push = () => { row.push(field); field = '' }
  const rows = []
  for (let i = 0; i < txt.length; i += 1) {
    const c = txt[i]
    if (q) {
      if (c === '"') { if (txt[i + 1] === '"') { field += '"'; i += 1 } else q = false }
      else field += c
      continue
    }
    if (c === '"') q = true
    else if (c === ',') push()
    else if (c === '\n') { push(); rows.push(row); row = [] }
    else if (c !== '\r') field += c
  }
  if (field || row.length) { push(); rows.push(row) }
  const head = rows.shift()
  const at = (k) => head.indexOf(k)
  const iw = at('word'), ip = at('词性'), ic = at('背这个意思'), is = at('star')
  for (const r of rows) {
    if (!r[0]) continue
    out[+r[0]] = { word: r[iw], pos: r[ip], cn: r[ic], star: !!r[is] }
  }
  return out
}
