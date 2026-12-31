// 今日队列。把「该学的新词」和「该复习的旧词」从进度位图里挑出来。
//
// 全程只读三样东西：stages / lasts 两个数字数组、stars 一张位图、no2day 一张表。
// 一个词的内容要等到真正显示它那天才去 parse 所在的分片，扫 2380 个词不碰词库正文。
//
// 计划由 plan.js 按「总天数」现算：7 天一周期，第 7 天不排新词只复习。
// 总天数存在 store 的 meta.td 里，默认 84。
// 欠账的新词（那天没背完）会一直留在队列里，不会因为日期滑走就消失。

import STARS from '../data/stars.js'
// 同上：只要词数，不要词库
import { TOTAL as WORDS } from '../data/meta.js'
import { GAP, isDue, STAGE_MAX, STAGE_STAR } from './srs.js'
import { planOf, dayOfNo, isReviewDay, DEFAULT_TOTAL } from './plan.js'

// 平时一天最多复习这么多。到期数超过它时按逾期天数排前，剩下的顺延到之后几天，
// 免得某天抬腕看见「还剩 300 个」直接放弃。只一人用，这个数不合适就改这里。
export const MAX_REVIEW = 80
// 复习日（周期第 7 天）不排新词，欠账全压在这天，上限单独放宽
export const MAX_REVIEW_DAY = 200

// 计划里的第几天（1 基）。today 是相对纪元的日编号，0 = 第一次打开那天
export function planDay(td) {
  return td + 1
}

export function isStar(no) {
  return STARS[no - 1] === '1'
}

// 返回 { learn: [no], review: [no], dueAll, capped, pd, review0 }
export function build(st, td, total) {
  const learn = []
  const review = []
  const pd = planDay(td)
  const perDay = planOf(total || DEFAULT_TOTAL).perDay
  for (let i = 0; i < WORDS; i += 1) {
    const no = i + 1
    const stage = st.stages[i]
    if (stage === 0) {
      if (dayOfNo(no, total || DEFAULT_TOTAL) <= pd) learn.push(no)
    } else if (isDue(stage, st.lasts[i], td, STARS[i] === '1')) {
      review.push(no)
    }
  }
  // 逾期最久的先做
  review.sort((a, b) => overdue(st, b, td) - overdue(st, a, td) || a - b)
  const dueAll = review.length
  const cap = isReviewDay(pd) ? MAX_REVIEW_DAY : MAX_REVIEW
  const capped = dueAll > cap
  if (capped) review.length = cap
  // 复习日：新词一律压到下一个周期，队列只剩欠账
  const rev = isReviewDay(pd)
  return { learn: rev ? [] : learn, review, dueAll, capped, pd, reviewDay: rev, perDay }
}

function overdue(st, no, td) {
  const i = no - 1
  const stage = st.stages[i]
  const g = stage >= STAGE_MAX && STARS[i] === '1' ? GAP[STAGE_STAR] : GAP[stage]
  return td - (st.lasts[i] + g)
}

// 这个词现在处在第几档、下次隔几天
export function stageOf(st, no) { return st.stages[no - 1] }
export function lastOf(st, no) { return st.lasts[no - 1] }

// 答对以后界面上要说的「下次 N 天后」
export function nextGap(st, no) {
  const i = no - 1
  const star = STARS[i] === '1'
  const stage = st.stages[i]
  const up = stage >= STAGE_MAX ? (star ? STAGE_STAR : STAGE_MAX) : stage + 1
  return GAP[up] || GAP[STAGE_MAX]
}

// 总进度：已经背过（stage>0）的词数
export function learnedCount(st) {
  let n = 0
  for (let i = 0; i < WORDS; i += 1) if (st.stages[i] > 0) n += 1
  return n
}

// 生词本数量
export function markedCount(st) {
  let n = 0
  for (let i = 0; i < WORDS; i += 1) if (st.marks[i]) n += 1
  return n
}

// 连续天数：la 存的是上次有动作那天。今天没动而昨天动过， streak 还算挂着
export function streakNow(st, td) {
  if (st.la < 0) return 0
  if (st.la === td) return st.st
  if (st.la === td - 1) return st.st
  return 0
}

export function afterAction(st, td) {
  const prev = st.la
  if (prev === td) return st.st || 1
  if (prev === td - 1) return (st.st || 0) + 1
  return 1
}
