// 0.3.0 版式的越界复测 + 出图。帧结构照抄 src/pages/*/*.ux：
//   背诵 / 测试：钉死的槽位（kicker 125,48 / sub 113,74 / word 89,100 / pos 153,186 /
//   rec 89,210）+ 底部两颗弧形胶囊按钮；开场和完成屏用 264×314 的居中流。
//   首页 / 设置：264×306 的居中流。翻阅：288×290。
// 每帧量两件事：
//   1) 任何块的角点离圆心 <= 216（环内缘 220，留 4px）
//   2) 正文块不许落进弧钮那条带子（半径 158..208、角度 102..178 及其镜像）
// 跑法：node test/render-flow.mjs   出图 /data/mock/words4
// 字号表来自 tools/measure-font.mjs 生成的 src/data/size.js，和 .ux 用的是同一份。

import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { F, WORDS, wordByNo } from '../src/common/words.js'
import { build, learnedCount, markedCount, streakNow, nextGap } from '../src/common/queue.js'
import { wordPx, recPx } from '../src/common/layout.js'

const OUT = '/data/mock/words4'
const ARC = 'file:///data/vela-words/src/common'
fs.mkdirSync(OUT, { recursive: true })

const esc = (s) => String(s === undefined || s === null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const T = (css, txt) => { const [c, st] = css.split(';'); return `<t class="${c}"${st ? ` style="${st}"` : ''}>${esc(txt)}</t>` }
const D = (css, inner) => { const [c, st] = css.split(';'); return `<div class="${c}"${st ? ` style="${st}"` : ''}>${inner || ''}</div>` }

// ------------------------------------------------------------------ 假状态
function blank() {
  const s = new Array(WORDS), l = new Array(WORDS), m = new Array(WORDS)
  for (let i = 0; i < WORDS; i += 1) { s[i] = 0; l[i] = 0; m[i] = 0 }
  return { ep: 0, st: 0, la: -1, bk: 1, br: 0, dd: -1, dn: 0, dr: 0, td: 84, stages: s, lasts: l, marks: m }
}
function playTo(st, td) {
  for (let d = 0; d < td; d += 1) {
    const q = build(st, d, st.td)
    q.review.concat(q.learn).forEach((no, i) => {
      st.stages[no - 1] = i % 5 === 0 ? 1 : Math.min(6, 2 + (i % 4))
      st.lasts[no - 1] = d
      st.la = d
      st.st = streakNow(st, d) || (st.st + 1)
    })
    st.dd = d
  }
  return st
}
const TODAY = 12
const ST = playTo(blank(), TODAY)
;[1, 7, 24, 88, 300].forEach((n) => { ST.marks[n - 1] = 1 })
const LEARNED = learnedCount(ST)
const MARKS = markedCount(ST)
const STREAK = streakNow(ST, TODAY)
const Q = build(ST, TODAY, ST.td)
const ITEMS = Q.review.concat(Q.learn)
const PD = Q.pd
const CYC = '第 ' + Math.ceil(PD / 7) + ' 周期 · 第 ' + ((PD - 1) % 7 + 1) + ' 天'

function longest(field) {
  let best = [0, 1]
  for (let no = 1; no <= WORDS; no += 1) {
    const l = (wordByNo(no).r[field] || '').length
    if (l > best[0]) best = [l, no]
  }
  return best[1]
}
const NO_LONG_W = longest(F.W)
const rw = wordByNo(NO_LONG_W).r
const r366 = wordByNo(366).r
const r1 = wordByNo(ITEMS[0]).r
const r2 = wordByNo(ITEMS[3]).r

// ---------------------------------------------------------------------- 样式
const CSS = `
html,body{margin:0;padding:0;background:transparent}
*{box-sizing:border-box}
body{font-family:'Noto Sans CJK SC','Noto Sans',sans-serif}
.wrap{position:relative;width:466px;height:466px;background:#000;color:#fff;overflow:hidden;border-radius:50%}
/* 钉死的槽位 */
.kicker{position:absolute;left:125px;top:48px;width:216px;height:24px;font-size:18px;color:#8e8e93;text-align:center;white-space:nowrap}
.slot{position:absolute;display:flex;align-items:center;justify-content:center}
.s-sub{left:113px;top:74px;width:240px;height:22px}
.s-word{left:89px;top:100px;width:288px;height:84px}
.s-pos{left:153px;top:186px;width:160px;height:24px}
.s-rec{left:89px;top:210px;width:288px;height:82px}
.sub{width:240px;font-size:17px;line-height:22px;color:#636366;text-align:center;white-space:nowrap}
.word{width:288px;font-weight:bold;line-height:84px;color:#fff;text-align:center;white-space:nowrap}
.rec{width:288px;font-weight:bold;line-height:82px;color:#fff;text-align:center;white-space:nowrap}
.rec-dim{width:288px;line-height:82px;color:#8e8e93;text-align:center;white-space:nowrap}
.pos{width:160px;font-size:20px;line-height:24px;color:#8e8e93;text-align:center;white-space:nowrap}
.flash{width:160px;font-size:18px;line-height:24px;color:#34c759;text-align:center;white-space:nowrap}
.hint2{width:288px;font-size:21px;line-height:82px;color:#636366;text-align:center;white-space:nowrap}
/* 滑动提示（弧钮已删） */
.swipehint{position:absolute;left:113px;top:330px;width:240px;font-size:17px;color:#636366;text-align:center;white-space:nowrap}
/* 居中流 */
.stack{position:absolute;left:101px;top:76px;width:264px;height:314px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.stack3{position:absolute;left:101px;top:80px;width:264px;height:306px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.bstack{position:absolute;left:89px;top:88px;width:288px;height:290px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.body{display:flex;flex-direction:column;align-items:center;width:264px}
.bbody{display:flex;flex-direction:column;align-items:center;width:288px}
.top{font-size:18px;color:#0a84ff;white-space:nowrap}
.hint{font-size:26px;color:#fff;white-space:nowrap}
.hint2b{font-size:19px;color:#636366;margin-top:10px;white-space:nowrap}
.menu{display:flex;flex-direction:column;align-items:center;width:264px;margin-top:4px}
.mrow{width:264px;height:62px;border-radius:20px;background:#1c1c1e;border:2px solid #3a3a3c;display:flex;align-items:center;padding:0 18px;margin-top:10px}
.mrow-t{font-size:26px;font-weight:bold;color:#fff;white-space:nowrap}
.mrow-s{font-size:16px;color:#8e8e93;margin-left:auto;white-space:nowrap}
.srow{width:264px;height:46px;border-radius:16px;background:#1c1c1e;border:2px solid #3a3a3c;display:flex;align-items:center;padding:0 16px;margin-top:6px}
.srow-t{font-size:21px;color:#fff;white-space:nowrap}
.srow-v{font-size:19px;color:#0a84ff;margin-left:auto;white-space:nowrap}
.dlist{display:flex;flex-direction:column;align-items:center;width:264px;margin-top:4px}
.drow{width:264px;height:46px;border-radius:16px;display:flex;align-items:center;padding:0 16px;margin-top:6px;background:#141417;border:2px solid #26262b}
.drow-on{background:#0d2233;border-color:#0a84ff}
.dno{font-size:21px;font-weight:bold;color:#fff;white-space:nowrap}
.dmeta{font-size:16px;color:#8e8e93;margin-left:auto;white-space:nowrap}
.foot{font-size:17px;color:#636366;margin-top:10px;white-space:nowrap}
.done-title{font-size:30px;font-weight:bold;color:#fff;white-space:nowrap}
.done-big{font-size:84px;font-weight:bold;color:#fff;line-height:88px;white-space:nowrap}
.gate-big{font-size:84px;font-weight:bold;color:#ff9f0a;line-height:88px;white-space:nowrap}
.done-lab{font-size:22px;color:#8e8e93;margin-top:-4px;white-space:nowrap}
.gate-note{font-size:19px;color:#636366;margin-top:2px;white-space:nowrap}
.done-stat{font-size:21px;color:#fff;margin-top:4px;white-space:nowrap}
.btn-main{width:252px;height:58px;border-radius:29px;background:#0a84ff;display:flex;align-items:center;justify-content:center;margin-top:12px}
.btn-main-t{font-size:26px;font-weight:bold;color:#fff}
.btn-ghost{width:252px;height:46px;border-radius:23px;background:#1c1c1e;border:2px solid #3a3a3c;display:flex;align-items:center;justify-content:center;margin-top:8px}
.btn-ghost-t{font-size:22px;color:#8e8e93}
/* 翻阅页 */
.tapzone{display:flex;flex-direction:column;align-items:center;width:288px}
.bw{font-weight:bold;color:#fff;white-space:nowrap;margin-top:6px}
.fold{font-size:22px;color:#636366;margin-top:26px;height:88px;text-align:center}
.layer{display:flex;flex-direction:column;align-items:center;width:288px;margin-top:10px}
.cn{font-size:26px;font-weight:bold;color:#fff;width:288px;text-align:center}
.brec{font-size:19px;color:#8e8e93;width:288px;text-align:center;margin-top:6px}
.colloc{font-size:20px;color:#fff;width:288px;text-align:center}
.kao{font-size:19px;color:#ff9f0a;width:288px;text-align:center;margin-top:6px}
.forms{font-size:19px;color:#8e8e93;width:288px;text-align:center;margin-top:6px}
.exen{font-size:21px;color:#c7c7cc;width:288px;text-align:center}
.excn{font-size:19px;color:#8e8e93;width:288px;text-align:center;margin-top:4px}
`

function ring(frac, color) {
  const R = 226, L = 2 * Math.PI * R
  // 进度环从左边（9 点）起，顺时针生长 —— 和 .ux 里 .ring 的 rotate(-90deg) 对齐
  return `<svg style="position:absolute;left:0;top:0;width:466px;height:466px" viewBox="0 0 466 466">
    <circle cx="233" cy="233" r="${R}" fill="none" stroke="#141417" stroke-width="12"/>
    <circle cx="233" cy="233" r="${R}" fill="none" stroke="${color}" stroke-width="12"
      transform="rotate(-180 233 233)" stroke-linecap="round"
      stroke-dasharray="${(L * frac).toFixed(1)} ${L.toFixed(1)}"/>
  </svg>`
}
const ARCIMG = () => ''
const page = (inner) => `<div class="wrap">${inner}</div>`

// 背诵三屏的骨架：钉死的槽位 + 底部一行滑动提示（弧钮已删）
function card(kick, sub, word, pos, rec, hint) {
  return ring(Q.learn.length ? 0.27 : 0.12, '#0a84ff') +
    T('kicker', kick) +
    D('slot s-sub', T('sub', sub)) +
    D('slot s-word', word) +
    D('slot s-pos', pos) +
    D('slot s-rec', rec) +
    (hint ? T('swipehint', hint) : '')
}
const W = (r) => T('word;font-size:' + wordPx(r[F.W].length) + 'px', r[F.W])
const R = (txt, cls) => T((cls || 'rec') + ';font-size:' + recPx(txt.length) + 'px', txt)

const frames = []
// 两层嵌套的居中流帧：page(ring + stack(body(内容)))
const flow = (rg, inner, cls) => page(rg + D(cls || 'stack3', D('body', inner)))
// 弧钮已删，所有帧都不再查「正文有没有落进弧带」
const pushArc = (name, inner) => frames.push([name, page(inner), false])

// 01 打开就是三档
frames.push(['01-menu', flow(ring(LEARNED / WORDS, '#4a5568'),
  T('foot', `已背 ${LEARNED} / ${WORDS} · 连续 ${STREAK} 天`) +
  D('menu',
    D('mrow', T('mrow-t', '背诵') + T('mrow-s', `今天 ${ITEMS.length} 个`)) +
    D('mrow', T('mrow-t', '测试') + T('mrow-s', '按天自测')) +
    D('mrow', T('mrow-t', '设置') + T('mrow-s', '84 天'))) +
  T('foot', '第 2 周期 · 每天 34 个新词')
)])

// 02 设置列表（5 行）
frames.push(['02-settings', flow(ring(0, '#4a5568'),
  T('top', '设置') +
  D('menu',
    D('srow', T('srow-t', '背诵天数') + T('srow-v', '84 天')) +
    D('srow', T('srow-t', '今天是第几天') + T('srow-v', '第 ' + PD + ' 天')) +
    D('srow', T('srow-t', '周期') + T('srow-v', '7 天 · 末天复习')) +
    D('srow', T('srow-t', '平时背') + T('srow-v', '生词本 ' + MARKS + ' 词')) +
    D('srow', T('srow-t', '清空重来') + T('srow-v', '确认一下'))) +
  T('foot', '点一下改 · 下滑返回')
)])

// 03 选天数滚轮
function dayWheel(center) {
  const PICKS = [28, 35, 42, 49, 56, 63, 70, 77, 84]
  const at = PICKS.indexOf(center)
  let o = ''
  for (let i = -2; i <= 2; i += 1) {
    const k = at + i
    if (k < 0 || k >= PICKS.length) { o += D('drow'); continue }
    const d = PICKS[k]
    const per = Math.ceil(WORDS / (d - d / 7))
    o += D('drow' + (i === 0 ? ' drow-on' : ''),
      T('dno', d + ' 天') + T('dmeta', `每天 ${per} 个 · 复习 ${d / 7} 天`))
  }
  return o
}
frames.push(['03-pick-days', flow(ring(0.62, '#0a84ff'),
  T('top', '选背诵天数') + D('dlist', dayWheel(56)) +
  T('foot', '只能 7 的倍数 · 上下滑选')
)])

// 04 挪「今天是第几天」
frames.push(['04-pick-day', flow(ring(0, '#0a84ff'),
  T('top', '今天是第几天') +
  D('dlist',
    D('drow', T('dno', '往前 10 天')) +
    D('drow', T('dno', '往前 1 天')) +
    D('drow drow-on', T('dno', '第 10 天') + T('dmeta', '起始 12-20')) +
    D('drow', T('dno', '往后 1 天')) +
    D('drow', T('dno', '往后 10 天'))) +
  T('foot', '第 2 周期 · 第 3 天 · 背过的词不动')
)])

// 05 背诵·首学
pushArc('05-learn', page(card(CYC,
  '新词 0/' + Q.learn.length + ' · 长按屏幕收词',
  W(r1), T('pos', r1[F.POS]), R(r1[F.REC]),
  '左滑下一个 · 右滑上一个')))

// 06 背诵·首学最长中文（366 号「那里；（there be）有」14 字）
pushArc('06-learn-cn14', page(card(CYC,
  '新词 8/' + Q.learn.length + ' · 还剩 ' + (ITEMS.length - 8),
  W(r366), T('pos', r366[F.POS]), R(r366[F.REC]),
  '左滑下一个 · 右滑上一个')))

// 07 背诵·首学最长单词
pushArc('07-learn-longest', page(card(CYC,
  '新词 8/' + Q.learn.length + ' · 还剩 ' + (ITEMS.length - 8),
  W(rw), T('pos', rw[F.POS]), R(rw[F.REC]),
  '左滑下一个 · 右滑上一个')))

// 08 背诵·复习题面
pushArc('08-review-ask', page(card(CYC,
  '复习 · 第 3 天 · 还剩 ' + ITEMS.length,
  W(r2), T('pos', r2[F.POS]), T('hint2', '心里先想一下意思'),
  '左滑看答案 · 右滑上一个')))

// 09 背诵·答案
pushArc('09-review-answer', page(card(CYC,
  '记住 → ' + nextGap(ST, ITEMS[3]) + ' 天后再来 · 还剩 ' + ITEMS.length,
  W(r2), T('pos', r2[F.POS]), R(r2[F.REC], 'rec-dim'),
  '左滑记住了 · 右滑还没')))

// 10 复习日开场
frames.push(['10-review-day', flow(
  ring(0, '#ff9f0a') + T('kicker', '第 1 周期 · 第 7 天'),
  T('gate-big', '68') +
  T('done-lab', '个复习 · 今天不学新词') +
  T('gate-note', '欠账按前 6 天自动排') +
  D('btn-main;background:#ff9f0a', '<span style="font-size:26px;font-weight:bold;color:#3a2200">开始复习</span>') +
  D('btn-ghost', T('btn-ghost-t', '查看生词本')),
  'stack'
)])

// 11 完成屏
frames.push(['11-done', flow(ring(1, '#34c759'),
  T('done-title', '今天背完了') +
  T('done-big', '34') +
  T('done-lab', '个新词 · 复习 80 个') +
  T('done-stat', '已背 ' + LEARNED + ' · 连续 ' + STREAK + ' 天') +
  D('btn-main', T('btn-main-t', '查看今天背的')) +
  D('btn-ghost', T('btn-ghost-t', '返回')),
  'stack'
)])

// 12 测试·题面
pushArc('12-test-ask', page(card('测试 · 第 ' + Math.ceil(PD / 7) + ' 周期',
  '第 4/' + ITEMS.length + ' · 答错进生词本',
  T('hint2', '心里拼一遍'), '', R(r2[F.REC]),
  '左滑看答案 · 右滑上一题')))

// 13 测试·答案
pushArc('13-test-answer', page(card('测试 · 第 ' + Math.ceil(PD / 7) + ' 周期',
  '第 4/' + ITEMS.length + ' · 答错进生词本',
  W(r2), '', R(r2[F.REC], 'rec-dim'),
  '左滑答对 · 右滑不会')))

// 14 翻阅（无弧钮，正文带 288×290）
frames.push(['14-browse', flow(ring(0.42, '#4a5568'),
  T('top', '全部 · 366/2380 ★') +
  D('tapzone',
    T('bw;font-size:' + wordPx(r366[F.W].length) + 'px', r366[F.W]) +
    D('layer', T('cn', (wordByNo(366).r[F.CN] || '').slice(0, 28)) + T('brec', r366[F.REC]))),
  'bstack'
)])

// ------------------------------------------------------------------ 量与出图
const MEASURE = `
(function(){
  var w=document.querySelector('.wrap').getBoundingClientRect();
  var cx=w.left+233, cy=w.top+233, out=[], worst=-1e9, worstT='', arcs=window.HAS_ARC===1;
  function ang(dx,dy){var a=Math.atan2(dy,dx)*180/Math.PI; if(a<0)a+=360; return a;}
  // 弧钮那条带子：半径 158..208，角度 102..178（左）/ 2..78（右），外加两端圆帽
  function onArc(dx,dy){
    var r=Math.sqrt(dx*dx+dy*dy), a=ang(dx,dy);
    if(r>212) return false;
    return (r>=158&&((a>=102&&a<=178)||(a>=2&&a<=78)));
  }
  document.querySelectorAll('.wrap t, .wrap .slot, .wrap .mrow, .wrap .srow, .wrap .drow, .wrap .btn-main, .wrap .btn-ghost, .wrap .menu, .wrap .dlist, .wrap .layer, .wrap .tapzone, .wrap .fold').forEach(function(el){
    var b=el.getBoundingClientRect();
    if(!b.width||!b.height)return;
    var tag=(el.className||'')+' '+(el.textContent||'').slice(0,8);
    [[b.left,b.top],[b.right,b.top],[b.left,b.bottom],[b.right,b.bottom]].forEach(function(p){
      var dx=p[0]-cx, dy=p[1]-cy, r=Math.sqrt(dx*dx+dy*dy);
      var over=r-216;
      if(over>worst){worst=over;worstT=tag}
      if(over>0) out.push('撞环 '+over.toFixed(1)+'px  '+tag);
      if(arcs&&onArc(dx,dy)) out.push('撞弧钮  '+tag);
    });
  });
  var p=document.createElement('pre'); p.id='rep';
  p.textContent=(out.length?out.join('\\n'):('四角最贴的离环内缘还有 '+(-worst).toFixed(1)+'px  ['+worstT+']'));
  document.body.appendChild(p);
})();
`

const PAGE = 474
const html = (body, arc) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<script>window.HAS_ARC=${arc ? 1 : 0}</script>
<div style="width:${PAGE}px;height:${PAGE}px;border-radius:50%;background:#26262b;padding:4px">
<div style="width:466px;height:466px;border-radius:50%;overflow:hidden">${body}</div></div>
<script>${MEASURE}</script></body></html>`

const notes = [], made = []
for (const [name, body, arc] of frames) {
  const base = path.join(OUT, name), file = base + '.html'
  fs.writeFileSync(file, html(body, arc))
  const dom = execSync(['google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${PAGE},${PAGE}`, '--virtual-time-budget=4000', '--dump-dom', 'file://' + file].join(' '),
    { stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString()
  const m = dom.match(/<pre id="rep"[^>]*>([\s\S]*?)<\/pre>/)
  notes.push(name + '  ' + (m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\n/g, ' / ') : '无量到'))
  execSync(['google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${PAGE},${PAGE}`, '--force-device-scale-factor=2', '--default-background-color=00000000',
    '--virtual-time-budget=4000', `--screenshot=${base}.png`, 'file://' + file].join(' '), { stdio: 'pipe' })
  fs.unlinkSync(file)
  made.push(name)
}
console.log(notes.join('\n'))

const py = `
from PIL import Image
import os
d = "${OUT}"
ims = [Image.open(os.path.join(d, n + ".png")).convert("RGBA") for n in ${JSON.stringify(made)}]
w, h = ims[0].size
gap = 36
cols = 4
rows = (len(ims) + cols - 1) // cols
g = Image.new("RGBA", (cols * w + (cols + 1) * gap, rows * h + (rows + 1) * gap), (11, 11, 13, 255))
for i, im in enumerate(ims):
    g.paste(im, (gap + (i % cols) * (w + gap), gap + (i // cols) * (h + gap)), im)
g.convert("RGB").save(os.path.join(d, "flow-final.png"))
print("flow-final.png", g.size)
`
execSync("python3 -c '" + py + "'", { stdio: 'inherit' })
console.log('frames:', made.length, '->', OUT)
