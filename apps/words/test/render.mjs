// 真机尺寸样张。跑法：node test/render.mjs [帧名前缀]
//
// 版式按 1+A 定稿：首学屏只给 词+音标+中文+键，例句/搭配/变形全部进「平时背」，
// 翻阅屏不放屏上键，改手势 + 长按收词。字号不是拍的，是 test/fit.mjs 拿全库
// 2380 个词逐块量出来的（判据：每块四角离圆心 ≤ 220，环 r=226 描边 12 的内缘）。
//
// 这里做两件事：
//   1) 把两个 .ux 的 template/style 一对一翻成 HTML，套 466 圆盘 + 4px 表壳，
//      dsf=2 出 948×948 的图，数据走 src/common 真取；
//   2) 每张图顺带量一遍每个文本块的四角离圆心距离，越界的打出来。
// 数据行选的是「最挤的那几条」，不是挑好看的：见 frames() 里的注释。

import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { F, WORDS, wordByNo } from '../src/common/words.js'
import { build, planDay, learnedCount, isStar, nextGap, streakNow, markedCount } from '../src/common/queue.js'
import { nextStage, sinceLabel } from '../src/common/srs.js'

const OUT = '/data/mock/words2'
const ONLY = process.argv[2] && process.argv[2].indexOf('--') !== 0 ? process.argv[2] : ''
fs.mkdirSync(OUT, { recursive: true })

const esc = (s) => String(s === undefined || s === null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// ------------------------------------------------------------------ 状态预演
function blank() {
  const s = new Array(WORDS), l = new Array(WORDS), m = new Array(WORDS)
  for (let i = 0; i < WORDS; i += 1) { s[i] = 0; l[i] = 0; m[i] = 0 }
  return { ep: 0, st: 0, la: -1, bk: 1, br: 0, dd: -1, dn: 0, dr: 0, stages: s, lasts: l, marks: m }
}

// 每天全做完、每 5 个词错 1 个，推进到 td 那天
function playTo(st, td) {
  for (let d = 0; d < td; d += 1) {
    const q = build(st, d)
    const all = q.review.concat(q.learn)
    let dn = 0, dr = 0
    all.forEach((no, i) => {
      const bad = (i % 5) === 0
      st.stages[no - 1] = bad ? 1 : nextStage(st.stages[no - 1], isStar(no))
      st.lasts[no - 1] = d
      if (q.learn.indexOf(no) >= 0) dn += 1
      else dr += 1
      st.la = d
      st.st = streakNow(st, d) || (st.st + 1)
    })
    st.dd = d; st.dn = dn; st.dr = dr
  }
  return st
}

// ------------------------------------------------------------- today 数据装配
// 与 today.ux 的 show() 保持同一套分档函数，改一处要改两处
const wSize = (len, t) => (len <= 6 ? t[0] : len <= 8 ? t[1] : len <= 11 ? t[2] : t[3])
const cSize = (len, t) => (len <= 8 ? t[0] : len <= 14 ? t[1] : t[2])

function todayModel(st, td, pos, peek) {
  const q = build(st, td)
  const items = q.review.concat(q.learn)
  if (items.length === 0) return { mode: 'done' }
  const at = Math.min(pos, items.length - 1)
  const no = items[at]
  const r = wordByNo(no).r
  let left = 0
  for (let i = at; i < items.length; i += 1) if (st.stages[items[i] - 1] === 0) left += 1
  const stage = st.stages[no - 1]
  const learn = q.learn.length
  return {
    mode: stage === 0 ? 'learn' : (peek ? 'answer' : 'ask'),
    no, word: r[F.W], ph: r[F.PH] ? '/' + r[F.PH] + '/' : '', posCn: r[F.CN],
    remain: items.length - at,
    learnAll: learn, learnDone: learn - left,
    since: sinceLabel(st.lasts[no - 1], td),
    nextGap: nextGap(st, no),
    percent: Math.round((at / items.length) * 100),
    sWord: wSize(r[F.W].length, [54, 48, 42, 36]),
    sWordAsk: wSize(r[F.W].length, [60, 54, 48, 42]),
    sWordSm: wSize(r[F.W].length, [44, 42, 40, 38]),
    sCn: cSize(r[F.CN].length, [26, 23, 20]),
    sCnBig: cSize(r[F.CN].length, [28, 25, 22]),
    showFoot: !(r[F.CN].length > 14 && r[F.W].length > 8),
    todayNew: st.dn, todayReview: st.dr,
    streak: streakNow(st, td), learned: learnedCount(st), total: WORDS
  }
}

// 全库最挤的几条，用于样张（不是随便挑个短词好看）
function longest(field) {
  let best = [0, 1]
  for (let no = 1; no <= WORDS; no += 1) {
    const l = (wordByNo(no).r[field] || '').length
    if (l > best[0]) best = [l, no]
  }
  return best[1]
}
const NO_LONG_CN = longest(F.CN)      // 最长必背中文
const NO_LONG_W = longest(F.W)        // 最长单词
const NO_LONG_REC = longest(F.CN_REC) // 最长「只需认」
const NO_LONG_COL = longest(F.COLLOC) // 最长搭配
const NO_LONG_KAO = longest(F.KAO)
const NO_LONG_F = longest(F.FORMS)
const NO_LONG_EX = longest(F.EX_EN)

// ---------------------------------------------------------------------- 样式
const CSS = `
html,body{margin:0;padding:0;background:transparent}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC','Noto Sans',sans-serif}
.wrap{position:relative;width:466px;height:466px;background:#000;color:#fff;overflow:hidden;border-radius:50%}
.stack{position:absolute;left:65px;top:33px;width:336px;height:400px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.body{display:flex;flex-direction:column;align-items:center;width:336px}
.kicker{font-size:18px;color:#8e8e93;white-space:nowrap}
.hint{font-size:24px;color:#636366;margin-top:24px}
.hint2{font-size:20px;color:#636366;margin-top:18px;white-space:nowrap}
.word{font-weight:bold;color:#fff;margin-top:8px;white-space:nowrap}
.word-sm{font-weight:bold;color:#8e8e93;margin-top:4px;white-space:nowrap}
.ph{font-size:19px;color:#8e8e93;margin-top:4px;white-space:nowrap;font-family:"DejaVu Sans",sans-serif}
.ph-sm{font-size:19px;color:#636366;margin-top:2px;white-space:nowrap;font-family:"DejaVu Sans",sans-serif}
.cn{font-weight:bold;color:#fff;width:336px;text-align:center;margin-top:10px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.cn-big{font-weight:bold;color:#fff;width:336px;text-align:center;margin-top:8px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.btn{width:240px;height:58px;border-radius:29px;display:flex;align-items:center;justify-content:center;margin-top:14px}
.btn-t{font-size:26px;font-weight:bold;color:#fff}
.row{display:flex;justify-content:center;margin-top:14px}
.half{width:132px;height:58px;border-radius:29px;display:flex;align-items:center;justify-content:center;margin:0 6px}
.half-t{font-size:24px;font-weight:bold;color:#fff}
.foot{font-size:17px;color:#636366;margin-top:10px;white-space:nowrap}
.foot2{font-size:17px;color:#636366;margin-top:2px;white-space:nowrap}
.done-title{font-size:28px;font-weight:bold;color:#fff}
.done-big{font-size:96px;font-weight:bold;color:#fff;line-height:100px;white-space:nowrap}
.done-lab{font-size:22px;color:#8e8e93;margin-top:-6px}
.done-stat{font-size:21px;color:#fff;margin-top:12px;white-space:nowrap}
.done-prog{font-size:19px;color:#8e8e93;margin-top:4px;white-space:nowrap}
.corner{position:absolute;right:92px;top:74px;width:84px;height:46px;border-radius:23px;background:#1c1c1e;border:2px solid #3a3a3c;display:flex;align-items:center;justify-content:center}
.corner-t{font-size:20px;color:#8e8e93}
/* browse */
.top{font-size:18px;color:#0a84ff;white-space:nowrap}
.tz{display:flex;flex-direction:column;align-items:center;width:336px}
.fold{font-size:22px;color:#636366;margin-top:26px;height:88px;text-align:center;white-space:nowrap}
.layer{display:flex;flex-direction:column;align-items:center;width:336px;margin-top:10px}
.rec{font-size:19px;color:#8e8e93;width:336px;text-align:center;margin-top:6px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.colloc{font-size:20px;color:#fff;width:336px;text-align:center;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.kao{font-size:19px;color:#ff9f0a;width:336px;text-align:center;margin-top:6px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.forms{font-size:19px;color:#8e8e93;width:336px;text-align:center;margin-top:6px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden}
.none{font-size:20px;color:#636366;white-space:nowrap}
.exen{font-size:21px;color:#c7c7cc;width:336px;text-align:center;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-family:"Nimbus Sans","Liberation Sans",sans-serif}
.excn{font-size:19px;color:#8e8e93;width:336px;text-align:center;margin-top:4px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden}
.bfoot{font-size:17px;color:#636366;margin-top:16px;white-space:nowrap}
.flash{font-size:18px;color:#34c759;margin-top:16px;white-space:nowrap}
`
const HINT = ['点一下看意思 · 左右滑换词', '再点看搭配和变形', '再点看例句', '长按收进生词本 · 下滑返回']

// 约定：首段是 class 名，分号后是行内声明（真机上 .ux 也是这么写行内 style 的）
const split = (s) => { const i = String(s).indexOf(';'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)] }
const T = (css, txt) => { const [c, st] = split(css); return `<t class="${c}"${st ? ` style="${st}"` : ''}>${esc(txt)}</t>` }
const DV = (css, inner) => { const [c, st] = split(css); return `<div class="${c}"${st ? ` style="${st}"` : ''}>${inner || ''}</div>` }

function ring(frac, color) {
  const R = 226, L = 2 * Math.PI * R
  return `<svg style="position:absolute;left:0;top:0;width:466px;height:466px" viewBox="0 0 466 466">
    <circle cx="233" cy="233" r="${R}" fill="none" stroke="#141417" stroke-width="12"/>
    <circle cx="233" cy="233" r="${R}" fill="none" stroke="${color}" stroke-width="12"
      transform="rotate(-90 233 233)" stroke-linecap="round"
      stroke-dasharray="${(L * frac).toFixed(1)} ${L.toFixed(1)}"/>
  </svg>`
}

function shotToday(m) {
  const g = m.mode === 'done' ? '#34c759' : '#0a84ff'
  let o = ring((m.mode === 'done' ? 100 : m.percent) / 100, g)
  let b = ''
  if (m.mode === 'learn') {
    b += T('kicker', `新词 ${m.learnDone} / ${m.learnAll}`)
    b += T('word;color:#fff;font-size:' + m.sWord + 'px;font-weight:bold', m.word)
    b += T('ph', m.ph)
    b += T('cn;font-size:' + m.sCn + 'px', m.posCn)
    b += DV('btn;background:#0a84ff', T('btn-t', '✓ 背过了'))
    if (m.showFoot) b += T('foot', `还剩 ${m.remain} 个`)
  } else if (m.mode === 'ask') {
    b += T('kicker', '复习 · ' + m.since)
    b += T('word;font-size:' + m.sWordAsk + 'px;font-weight:bold', m.word)
    b += T('hint2', '心里先想一下意思')
    b += DV('btn;background:#1c1c1e;border:2px solid #3a3a3c;height:62px;border-radius:31px', T('btn-t', '看答案'))
    if (m.showFoot) b += T('foot', '今天还剩 ' + m.remain + ' 个')
  } else if (m.mode === 'answer') {
    b += T('kicker', '复习 · ' + m.since)
    b += T('word-sm;font-size:' + m.sWordSm + 'px;font-weight:bold;color:#8e8e93', m.word)
    b += T('ph-sm', m.ph)
    b += T('cn-big;font-size:' + m.sCnBig + 'px', m.posCn)
    b += DV('row', DV('half;background:#1c1c1e;border:2px solid #3a3a3c', T('half-t', '还没')) +
      DV('half;background:#34c759', `<span style="font-size:24px;font-weight:bold;color:#04240f">记住了</span>`))
    b += T('foot2', `记住 → 下次 ${m.nextGap} 天后`)
    b += T('foot2', '还没 → 明天再来一遍')
  } else if (m.mode === 'done') {
    b += T('done-title', '今天背完了')
    b += T('done-big', m.todayNew)
    b += T('done-lab', '个新词')
    b += T('done-stat', `复习 ${m.todayReview} 个 · 连续 ${m.streak} 天`)
    b += T('done-prog', `${m.total} 词已背 ${m.learned} 个`)
    b += DV('btn;background:#0a84ff', T('btn-t', '平时背'))
  } else {
    b += T('done-title', '今天没有要背的')
    b += T('done-prog', `${m.total} 词已背 ${m.learned} 个`)
    b += DV('btn;background:#0a84ff', T('btn-t', '平时背'))
  }
  const c = (m.mode !== 'done' && m.mode !== 'empty')
    ? DV('corner', T('corner-t', '翻阅')) : ''
  return `<div class="wrap">${o}${c}${DV('stack', DV('body', b))}</div>`
}

function shotBrowse(m) {
  let o = ring(m.percent / 100, '#4a5568')
  let layer = ''
  if (m.detail === 0) layer = T('fold', '点屏幕看意思')
  else if (m.detail === 1) {
    layer = DV('layer', T('cn;margin-top:0;font-size:' + m.sCn + 'px', m.posCn) +
      (m.cnRec ? T('rec;font-size:' + m.sRec + 'px', m.cnRec) : ''))
  } else if (m.detail === 2) {
    layer = DV('layer',
      (m.colloc ? T('colloc', m.colloc) : '') +
      (m.kao ? T('kao', m.kao) : '') +
      (m.forms ? T('forms', m.forms) : '') +
      (!m.colloc && !m.kao && !m.forms ? T('none', '这个词没有搭配和变形') : ''))
  } else {
    layer = DV('layer', T('exen', m.exEn) + (m.exCn ? T('excn', m.exCn) : ''))
  }
  let b = ''
  b += T('top', `${m.scopeName} · ${m.curNo}/${m.shown} ${m.starOn ? '★' : '☆'}`)
  b += DV('tz', T('word;font-size:' + m.sWord + 'px;font-weight:bold;margin-top:6px', m.word) +
    T('ph;margin-top:2px', m.ph) + layer)
  b += m.flash ? T('flash', m.flash) : T('bfoot', HINT[m.detail])
  return `<div class="wrap">${o}${DV('stack', DV('body', b))}</div>`
}

// ------------------------------------------------------------------ 帧清单
function frames() {
  const out = []
  const st0 = blank()
  out.push(['01-learn-day1', shotToday(todayModel(st0, 0, 0))])
  // 全库最长中文（23 字）：首学屏最挤的一条
  const stX = blank()
  const mx = todayModel(stX, 0, 0)
  const rc = wordByNo(NO_LONG_CN).r
  mx.no = NO_LONG_CN; mx.word = rc[F.W]; mx.ph = '/' + rc[F.PH] + '/'
  mx.posCn = rc[F.CN]; mx.remain = 12; mx.learnAll = 30; mx.learnDone = 8
  mx.sWord = wSize(rc[F.W].length, [54, 48, 42, 36])
  mx.sCn = cSize(rc[F.CN].length, [26, 23, 20])
  mx.showFoot = true; mx.percent = 27; mx.mode = 'learn'
  out.push(['02-learn-longest-cn', shotToday(mx)])
  const rw = wordByNo(NO_LONG_W).r
  const mw = Object.assign({}, mx, {
    word: rw[F.W], ph: '/' + rw[F.PH] + '/', posCn: rw[F.CN],
    sWord: wSize(rw[F.W].length, [54, 48, 42, 36]),
    sCn: cSize(rw[F.CN].length, [26, 23, 20])
  })
  out.push(['03-learn-longest-word', shotToday(mw)])
  const st8 = playTo(blank(), 8)
  out.push(['04-review-ask', shotToday(todayModel(st8, 8, 3))])
  out.push(['05-review-answer', shotToday(todayModel(st8, 8, 3, true))])
  const fin = playTo(blank(), 9)
  out.push(['06-done', shotToday({
    mode: 'done', percent: 100, todayNew: fin.dn, todayReview: fin.dr,
    streak: streakNow(fin, 8), learned: learnedCount(fin), total: WORDS
  })])
  // 翻阅四层：分别用最挤的数据
  const bs = playTo(blank(), 12)
  mark(bs, [1, 7, 24, 88])
  const bModel = (no, detail, scope, shown) => {
    const r = wordByNo(no).r
    return {
      scopeName: ['全部', '今天', '生词本'][scope], curNo: no, shown: shown || WORDS,
      word: r[F.W], ph: r[F.PH] ? '/' + r[F.PH] + '/' : '',
      posCn: r[F.CN], cnRec: r[F.CN_REC], colloc: r[F.COLLOC],
      kao: r[F.KAO], forms: r[F.FORMS], exEn: r[F.EX_EN], exCn: r[F.EX_CN],
      starOn: bs.marks[no - 1] === 1, percent: Math.round((no / WORDS) * 100),
      detail, sWord: wSize(r[F.W].length, [54, 48, 42, 36]),
      sCn: cSize(r[F.CN].length, [26, 23, 20]),
      sRec: r[F.CN].length > 14 ? 18 : 19, flash: ''
    }
  }
  out.push(['07-browse-fold', shotBrowse(bModel(24, 0, 0))])
  out.push(['08-browse-meaning', shotBrowse(bModel(NO_LONG_CN, 1, 0))])
  out.push(['09-browse-colloc', shotBrowse(bModel(NO_LONG_COL, 2, 0))])
  out.push(['10-browse-example', shotBrowse(bModel(NO_LONG_EX, 3, 0))])
  out.push(['11-browse-rec-longest', shotBrowse(bModel(NO_LONG_REC, 1, 0))])
  // 长按回执：挑一个搭配/变形都有内容的词，别拿空态演示
  out.push(['12-browse-flash', shotBrowse(Object.assign(bModel(227, 2, 0), { flash: '已收进生词本 · 共 4 词' }))])
  out.push(['13-browse-empty-marks', shotBrowse({
    scopeName: '生词本', curNo: 0, shown: 0, percent: 0, detail: 0, flash: '',
    word: '', ph: '', posCn: ''
  })])
  return out
}
function mark(st, nos) { nos.forEach((n) => { st.marks[n - 1] = 1 }) }

// 空态单独排一版（模板里 empty 分支字段不同）
const emptyFrame = '<div class="wrap">' + ring(0, '#4a5568') +
  DV('stack', DV('body',
    T('top', '生词本 · 空') + T('hint', '还没收进生词本') +
    T('bfoot', '点这行换范围 · 左右滑换词'))) + '</div>'

// ------------------------------------------------------------------ 量与出图
const MEASURE = `
<script>
(function(){
  var w=document.querySelector('.wrap').getBoundingClientRect();
  var cx=w.left+233, cy=w.top+233, R=220, out=[], worst=-1e9, worstT='';
  document.querySelectorAll('.wrap t, .wrap .btn, .wrap .half, .wrap .corner').forEach(function(el){
    var b=el.getBoundingClientRect();
    if(!b.width||!b.height)return;
    var d=Math.max(Math.abs(b.top-cy),Math.abs(b.bottom-cy));
    var dist=Math.sqrt(Math.pow(b.width/2,2)+d*d)-R;
    if(dist>worst){worst=dist;worstT=(el.className||'')+' '+(el.textContent||'').slice(0,8)}
    if(dist>0) out.push('越界 '+dist.toFixed(1)+'px  '+(el.textContent||'').slice(0,10));
  });
  var p=document.createElement('pre'); p.id='rep';
  p.textContent=(out.length?out.join('\\n'):('最远块离环内缘还有 '+(-worst).toFixed(1)+'px  ['+worstT+']'));
  document.body.appendChild(p);
})();
</script>`

const PAGE = 474
const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div style="width:${PAGE}px;height:${PAGE}px;border-radius:50%;background:#26262b;padding:4px">
<div style="width:466px;height:466px;border-radius:50%;overflow:hidden">${body}</div></div>
${MEASURE}</body></html>`

const list = frames().filter((x) => !ONLY || x[0].indexOf(ONLY) === 0)
const notes = []
const made = []
for (const [name, html] of list) {
  const base = path.join(OUT, name)
  const file = base + '.html'
  fs.writeFileSync(file, page(name === '13-browse-empty-marks' ? emptyFrame : html))
  const dom = execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${PAGE},${PAGE}`, '--virtual-time-budget=4000', '--dump-dom',
    'file://' + file
  ].join(' '), { stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString()
  const m = dom.match(/<pre id="rep"[^>]*>([\s\S]*?)<\/pre>/)
  notes.push(name + '  ' + (m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\n/g, ' / ') : '无量到'))
  execSync([
    'google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${PAGE},${PAGE}`, '--force-device-scale-factor=2',
    '--default-background-color=00000000', '--virtual-time-budget=4000',
    `--screenshot=${base}.png`, 'file://' + file
  ].join(' '), { stdio: 'pipe' })
  fs.unlinkSync(file)
  made.push(name)
}
console.log(notes.join('\n'))

const py = `
from PIL import Image
import os
d = "${OUT}"
def grid(names, out, cols):
    ims = [Image.open(os.path.join(d, n + ".png")).convert("RGBA") for n in names]
    w, h = ims[0].size
    gap = 40
    rows = (len(ims) + cols - 1) // cols
    g = Image.new("RGBA", (cols * w + (cols + 1) * gap, rows * h + (rows + 1) * gap), (11, 11, 13, 255))
    for i, im in enumerate(ims):
        g.paste(im, (gap + (i % cols) * (w + gap), gap + (i // cols) * (h + gap)), im)
    g.convert("RGB").save(os.path.join(d, out))
    print(out, g.size)
grid([n for n in ${JSON.stringify(made)} if n[:2] in ("01","02","03","04","05","06")], "today-final.png", 3)
grid([n for n in ${JSON.stringify(made)} if n[:2] in ("07","08","09","10","11","12","13")], "browse-final.png", 4)
`
execSync("python3 -c '" + py + "'", { stdio: 'inherit' })
console.log('frames:', made.length, '->', OUT)
