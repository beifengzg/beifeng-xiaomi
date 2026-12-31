// 版式容量测算：把 2380 个词全部按同一套字号排一遍，量每张卡的实际高度。
//
// 为什么要这个：466 圆屏可用的方形区只有约 330×330（半径 226 的环往里）。
// 现在 today.ux / browse.ux 里那套字号是按「最长字段」拍的，拍完了没验，
// 结果最坏内容比屏幕高一截。这个脚本就是用来把「一屏放得下几块内容」
// 变成可查的数，而不是靠猜。
//
// 跑法：
//   node test/fit.mjs                      默认那套字号
//   node test/fit.mjs '{"word":44,"cn":26}'   改字号再测
//   每套字号都会打印 p50 / p90 / p99 / max 和高出预算的词数
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { F, WORDS, wordByNo } from '../src/common/words.js'

// 预算：内容列总高上限。330 是「每行都不宽于 300」时圆盘里放得下的最大值，
// 放宽到 300 宽的行会更小；这里用 330 做判定，超出的词需要砍块或缩字号。
const BUDGET = Number(process.env.BUDGET || 330)
const W = Number(process.env.W || 400)

// 词长四档对应的字号。默认沿用 today.ux 里那套 62/56/50/44
const TIERS = (process.env.TIERS || '62,56,50,44').split(',').map(Number)
const BTNW = Number(process.env.BTNW || 240)

const SZ = Object.assign({
  kicker: 22, word: 62, ph: 24, cn: 30, colloc: 20, exen: 22, excn: 20,
  rec: 22, kao: 20, forms: 20, gap: 8, btn: 76
}, JSON.parse(process.argv[2] || '{}'))

const pickWordSize = (len, base) => base || (len <= 6 ? TIERS[0] : len <= 8 ? TIERS[1] : len <= 10 ? TIERS[2] : TIERS[3])

const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')

// 要排哪些块。默认按现在 .ux 的写法：全排（含顶部计数和底部剩余）
const SHOW = (process.env.SHOW || 'kicker,word,ph,cn,colloc,forms,exen,excn,btn,foot').split(',')

// 卡片 = 首学屏的全部候选块；块高由浏览器排版决定（折几行算几行）
function card(r, no) {
  const lh = 1.4
  const line = (txt, size, cap) =>
    `<s style="font-size:${size}px;line-height:${lh};max-width:${W}px;overflow:hidden;${cap ? '-webkit-line-clamp:' + cap + ';display:-webkit-box;-webkit-box-orient:vertical' : 'white-space:nowrap'}">${esc(txt)}</s>`
  let h = ''
  if (SHOW.indexOf('top') >= 0) h += line('全部 · 1234 / 2380', SZ.kicker)
  if (SHOW.indexOf('kicker') >= 0) h += line('新词 8 / 30', SZ.kicker)
  if (SHOW.indexOf('word') >= 0) h += line(r[F.W], pickWordSize(r[F.W].length, SZ.word))
  if (SHOW.indexOf('ph') >= 0) h += line('/' + r[F.PH] + '/', SZ.ph)
  if (SHOW.indexOf('cn') >= 0) h += line(r[F.CN], SZ.cn, 2)
  if (SHOW.indexOf('rec') >= 0 && r[F.CN_REC]) h += line('认：' + r[F.CN_REC], SZ.rec, 2)
  if (SHOW.indexOf('colloc') >= 0 && r[F.COLLOC]) h += line(r[F.COLLOC], SZ.colloc, 2)
  if (SHOW.indexOf('kao') >= 0 && r[F.KAO]) h += line(r[F.KAO], SZ.kao, 2)
  if (SHOW.indexOf('forms') >= 0 && r[F.FORMS]) h += line(r[F.FORMS], SZ.forms, 1)
  if (SHOW.indexOf('exen') >= 0) h += line(r[F.EX_EN], SZ.exen, 2)
  if (SHOW.indexOf('excn') >= 0) h += line(r[F.EX_CN], SZ.excn, 1)
  if (SHOW.indexOf('btn') >= 0) h += `<b style="display:block;width:${BTNW}px;height:${SZ.btn}px;margin-top:${SZ.gap}px"></b>`
  if (SHOW.indexOf('foot') >= 0) h += line('还剩 12 个', SZ.kicker)
  return `<c data-no="${no}" style="position:relative;display:flex;flex-direction:column;align-items:center;width:${W}px">${h}</c>`
}

const cards = []
for (let no = 1; no <= WORDS; no += 1) cards.push(card(wordByNo(no).r, no))

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:#000}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC','Noto Sans',sans-serif;color:#fff}
c{margin:0 0 6px 0}
c>*{margin-top:${SZ.gap}px}
s{display:block}
</style></head><body>${cards.join('')}
<script>
(function(){
  // 圆盘几何：卡片整体在 466 圆屏里垂直居中（圆心 233）。
  // 每一块取自身上下缘离圆心的最远距离 d 和半宽 w/2，四角离圆心的距离
  // = hypot(w/2, d)，必须 <= 220（环 r=226 描边 12 的内缘）。
  var R = 220, out = [];
  document.querySelectorAll('c').forEach(function(el){
    var H = el.offsetHeight, worst = -1e9, wide = 0, tall = 0;
    el.querySelectorAll('s,b').forEach(function(ch){
      var t = ch.offsetTop, bo = ch.offsetTop + ch.offsetHeight, w = ch.offsetWidth;
      var d = Math.max(Math.abs(t - H / 2), Math.abs(bo - H / 2));
      var dist = Math.sqrt(w * w / 4 + d * d) - R;
      if (dist > worst) { worst = dist; tall = ch.offsetHeight; wide = w }
    });
    out.push(el.getAttribute('data-no')+','+H+','+Math.round(worst*10)/10+','+wide);
  });
  var p=document.createElement('pre'); p.id='h'; p.textContent=out.join('\\n');
  document.body.appendChild(p);
})();
</script></body></html>`

const OUT = '/data/mock/words2'
fs.mkdirSync(OUT, { recursive: true })
const base = path.join(OUT, 'fit-' + Math.round(Math.random() * 1e6))
fs.writeFileSync(base + '.html', html)
const dom = execSync([
  'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--window-size=${W + 40},1200`, '--virtual-time-budget=30000', '--dump-dom',
  'file://' + base + '.html'
].join(' '), { stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString()
fs.unlinkSync(base + '.html')

const m = dom.match(/<pre id="h"[^>]*>([\s\S]*?)<\/pre>/)
if (!m) { console.error('没量到高度'); process.exit(1) }
const rows = m[1].split('\n').map((x) => x.split(',').map(Number))
const hs = rows.map((x) => x[1]).sort((a, b) => a - b)
const ms = rows.map((x) => x[2]).sort((a, b) => a - b)
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))]
// SAFETY：表上字体和 Noto 不完全一样，留点余量才算过
const SAFETY = Number(process.env.SAFETY || 10)
const bad = rows.filter((x) => x[2] > -SAFETY)
console.log('字号套:', JSON.stringify(SZ), '词档:', TIERS.join('/'), '块:', SHOW.join('+'))
console.log(`卡高 p50=${pct(hs, 0.5)} p90=${pct(hs, 0.9)} max=${hs[hs.length - 1]}`)
console.log(`离环内缘(220)最远的一块：p50=${pct(ms, 0.5)} p90=${pct(ms, 0.9)} max=${ms[ms.length - 1]}（负数=还有余量）`)
console.log(`判定：余量不足 ${SAFETY}px 的词 ${bad.length} / ${WORDS}（${(bad.length / WORDS * 100).toFixed(1)}%）`)
bad.sort((a, b) => b[2] - a[2]).slice(0, 6).forEach((x) => {
  const r = wordByNo(x[0]).r
  console.log(`   ${String(x[0]).padStart(4)} ${r[F.W].padEnd(12)} 高${x[1]} 越界${x[2]} 宽${x[3]}  ${r[F.CN]}`)
})
