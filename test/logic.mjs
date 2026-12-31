// 逻辑自检：词库定位、进度串编解码、7 天周期排期、全周期模拟、逾期堆积、封顶。
// 跑法：node test/logic.mjs
//
// 这里只碰纯逻辑模块（words / srs / queue / plan），store.js 引了 @system.storage
// 在 Node 里跑不动，所以把它依赖的编解码单独在 srs 上验。
import { F, WORDS, DAY_COUNT, dayWords, wordByNo, dayOf } from '../src/common/words.js'
import { GAP, STAGE_MAX, STAGE_STAR, encodeProgress, decodeProgress, isDue, nextStage } from '../src/common/srs.js'
import { build, planDay, learnedCount, isStar, nextGap, MAX_REVIEW, MAX_REVIEW_DAY } from '../src/common/queue.js'
import { PICKS, CYCLE, DEFAULT_TOTAL, planOf, isReviewDay, dayNos, dayOfNo, WORDS_TOTAL } from '../src/common/plan.js'

let fail = 0
const eq = (a, b, msg) => {
  if (a !== b) { console.error('FAIL', msg, '->', a, '!==', b); fail += 1 }
}

// ---- 1. 词库定位 ----
eq(WORDS, 2380, '总词数')
eq(WORDS_TOTAL, 2380, 'plan 里的总词数与词库一致')
eq(DAY_COUNT, 80, '词表自带 80 个 List（只是分片单位，不再当排期用）')
const d1 = dayWords(1)
eq(d1.length, 33, 'List 1 词数')
eq(d1[0].no, 1, 'List 1 首词编号')
eq(d1[0].r[F.W], 'look', '第 1 个词')
eq(wordByNo(2380).r[F.W], 'chew', '2380 号应是 chew')
eq(wordByNo(2381), null, '越界编号返回 null')
eq(dayOf(34), 2, 'dayOf(34)')
eq(dayOf(2380), 80, 'dayOf(2380)')

// 全库扫一遍：单词 / 必背中文 / 音标 / 例句 / 新的「背这个意思」和词性都要在
let bad = 0
let recMax = 0
let recMaxNo = 0
let posBad = 0
for (let no = 1; no <= WORDS; no += 1) {
  const it = wordByNo(no)
  if (!it || !it.r[F.W] || !it.r[F.CN] || !it.r[F.PH] || !it.r[F.EX_EN]) {
    bad += 1; if (bad < 5) console.error('  bad record', no, it && it.r)
  }
  if (!it.r[F.REC] || !it.r[F.POS]) posBad += 1
  const l = (it.r[F.REC] || '').length
  if (l > recMax) { recMax = l; recMaxNo = no }
  if (it.day !== dayOf(no)) bad += 1
}
eq(bad, 0, '全库字段完整性')
eq(posBad, 0, '每个词都有「背这个意思」和词性')
console.log('「背这个意思」最长', recMax, '字（', recMaxNo, '号', wordByNo(recMaxNo).r[F.REC], '）')
eq(isStar(1), true, '1 号 look 是 ★')
eq(isStar(5), false, '5 号 notice 不是 ★')
let starN = 0
for (let i = 1; i <= WORDS; i += 1) if (isStar(i)) starN += 1
eq(starN, 870, '★ 总数')

// ---- 2. 进度串编解码往返 ----
const n = 500
const st0 = new Array(n)
const la0 = new Array(n)
for (let i = 0; i < n; i += 1) { st0[i] = i % 8; la0[i] = (i * 7) % 1296 }
const enc = encodeProgress(st0, la0)
eq(enc.length, n * 3, '进度串长度')
const st1 = new Array(n)
const la1 = new Array(n)
decodeProgress(enc, st1, la1)
let diff = 0
for (let i = 0; i < n; i += 1) if (st1[i] !== st0[i] || la1[i] !== la0[i]) diff += 1
eq(diff, 0, '进度串往返一致')

// ---- 3. 记忆曲线档位 ----
for (let s = 1; s < STAGE_MAX; s += 1) {
  if (!(GAP[s + 1] > GAP[s])) { console.error('FAIL 间隔不递增', s); fail += 1 }
}
eq(nextStage(0, false), 1, '新词答对 -> 1')
eq(nextStage(1, false), 2, '1 -> 2')
eq(nextStage(6, false), 6, '普通词封顶 6')
eq(nextStage(6, true), 7, '★ 词可到 7')
eq(nextStage(7, true), 7, '★ 词封顶 7')
eq(GAP[nextStage(6, true)], 60, '★ 最后一档 60 天')

// ---- 4. 排期不变量：每个可选天数都要成立 ----
// 词不重不漏、复习日不排新词、dayOfNo 与 dayNos 互为逆、编号单调
for (const total of PICKS) {
  const p = planOf(total)
  eq(p.total, total, total + ' 天：planOf 回读')
  eq(p.cycles, Math.floor(total / CYCLE), total + ' 天：周期数')
  eq(p.learnDays, total - p.cycles, total + ' 天：学习日数')
  const seen = new Set()
  let dup = 0
  let last = 0
  let monotone = true
  for (let d = 1; d <= total; d += 1) {
    const list = dayNos(d, total)
    if (isReviewDay(d)) { if (list.length) { console.error('FAIL', total, '天第', d, '天是复习日却有新词'); fail += 1 } continue }
    if (list.length !== p.perDay && list.length !== Math.ceil(WORDS_TOTAL / p.learnDays)) {
      // 最后一天可能不满
      if (list.length > p.perDay) { console.error('FAIL', total, '天第', d, '天超出 perDay'); fail += 1 }
    }
    for (const no of list) {
      if (seen.has(no)) dup += 1
      seen.add(no)
      if (no <= last) monotone = false
      last = no
      if (dayOfNo(no, total) !== d) { console.error('FAIL 逆运算不符', total, no, d, dayOfNo(no, total)); fail += 1 }
    }
  }
  eq(dup, 0, total + ' 天：没有词被排两次')
  eq(seen.size, WORDS_TOTAL, total + ' 天：2380 词全覆盖')
  eq(monotone, true, total + ' 天：编号按天递增')
  console.log('  ', total, '天 =', p.cycles, '周期 ·', p.learnDays, '个学习日 · 每天', p.perDay, '个新词')
}
eq(planOf(80).total, DEFAULT_TOTAL, '非 7 倍数的天数退回默认值')
eq(planOf(30).total, DEFAULT_TOTAL, '不在档位里的天数同样退回默认值')
eq(planOf(undefined).total, DEFAULT_TOTAL, '没设过天数时用默认值')
eq(isReviewDay(0), false, '第 0 天不是复习日')
eq(isReviewDay(7), true, '第 7 天是复习日')
eq(dayNos(0, 84).length, 0, '第 0 天没有新词')

// ---- 5. 全周期模拟：按天清空队列，看到期会不会失控 ----
function simulate(total) {
  const stages = new Array(WORDS).fill(0)
  const lasts = new Array(WORDS).fill(0)
  const fake = { stages, lasts, marks: new Array(WORDS).fill(0) }
  const perDay = []
  let totalActions = 0
  let maxReviewDay = 0
  const seen = new Set()
  for (let td = 0; td < total; td += 1) {
    // 和页面一致：一天只 build 一次，按快照走完，没做完的顺延到明天
    const q = build(fake, td, total)
    const all = q.review.concat(q.learn)
    for (const no of all) {
      seen.add(no)
      const was = stages[no - 1]
      stages[no - 1] = was === 0 ? 1 : nextStage(was, isStar(no))
      lasts[no - 1] = td
      totalActions += 1
    }
    perDay.push([q.pd, q.learn.length, q.review.length, q.learn.length + q.review.length, q.reviewDay])
    if (q.reviewDay) maxReviewDay = Math.max(maxReviewDay, q.review.length)
  }
  const left = build(fake, total, total)
  return { perDay, totalActions, seen, learned: learnedCount(fake), maxReviewDay, left }
}

const sim = simulate(DEFAULT_TOTAL)
eq(sim.learned, WORDS, DEFAULT_TOTAL + ' 天后全部词都学过')
eq(sim.seen.size, WORDS, DEFAULT_TOTAL + ' 天内每个词都进过队列')
eq(sim.left.learn.length, 0, '计划走完不再欠新词')
const tot = sim.perDay.map((x) => x[3])
const sorted = tot.slice().sort((a, b) => a - b)
console.log('\n' + DEFAULT_TOTAL + ' 天计划（每天 新词 / 复习 / 合计）：')
for (const row of sim.perDay.slice(0, 8)) {
  console.log('  第', row[0], '天' + (row[4] ? ' [复习日]' : ''), row[1], '/', row[2], '/', row[3])
}
console.log('  复习日峰值：', sim.maxReviewDay)
console.log('  单日最少 / 中位 / 最多：', sorted[0], sorted[Math.floor(sorted.length / 2)], sorted[sorted.length - 1])
console.log('  总点击：', sim.totalActions, '（平均每天', Math.round(sim.totalActions / DEFAULT_TOTAL), '下）')
if (sorted[sorted.length - 1] > MAX_REVIEW_DAY + planOf(DEFAULT_TOTAL).perDay) {
  console.error('FAIL 单日点击超出封顶 + 新词')
  fail += 1
}

// ---- 6. 逾期堆积：连做 10 天后休息，看第 11 天 ----
const s2 = new Array(WORDS).fill(0)
const l2 = new Array(WORDS).fill(0)
const f2 = { stages: s2, lasts: l2, marks: new Array(WORDS).fill(0) }
for (let td = 0; td < 10; td += 1) {
  const qq = build(f2, td, DEFAULT_TOTAL)
  const all = qq.review.concat(qq.learn)
  for (const no of all) {
    const was = s2[no - 1]
    s2[no - 1] = was === 0 ? 1 : nextStage(was, isStar(no))
    l2[no - 1] = td
  }
}
const q11 = build(f2, 10, DEFAULT_TOTAL)
console.log('\n连做 10 天后第 11 天：新词', q11.learn.length, '到期', q11.dueAll, '封顶后', q11.review.length, q11.capped ? '(已封顶)' : '')
if (q11.dueAll > 500) { console.error('FAIL 到期数失控'); fail += 1 }

// ---- 7. 封顶：平时 80，复习日 200 ----
const s3 = new Array(WORDS).fill(0)
const l3 = new Array(WORDS).fill(0)
const f3 = { stages: s3, lasts: l3, marks: new Array(WORDS).fill(0) }
for (let i = 0; i < WORDS; i += 1) { s3[i] = 1; l3[i] = 0 }
// 第 6 天（pd=7）是复习日，第 5 天（pd=6）是平时
const qNormal = build(f3, 5, DEFAULT_TOTAL)
eq(qNormal.reviewDay, false, 'pd=6 不是复习日')
eq(qNormal.review.length, MAX_REVIEW, '平时复习封顶 ' + MAX_REVIEW)
const qRevDay = build(f3, 6, DEFAULT_TOTAL)
eq(qRevDay.reviewDay, true, 'pd=7 是复习日')
eq(qRevDay.learn.length, 0, '复习日不排新词')
eq(qRevDay.review.length, MAX_REVIEW_DAY, '复习日封顶 ' + MAX_REVIEW_DAY)
eq(qNormal.dueAll, qRevDay.dueAll, '同一批到期词，只是上限不同')

// 复习日没有新词，所以那天只有欠账；平时新词 + 封顶复习 = 上限
eq(planDay(0), 1, '第一次打开那天就是计划第 1 天')
eq(build(f3, 0, DEFAULT_TOTAL).learn.length, 0, '全库都学过后不再有新词')

console.log(fail === 0 ? '\n全部通过' : '\n失败 ' + fail + ' 项')
process.exit(fail === 0 ? 0 : 1)
