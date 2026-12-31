// 7 天一周期：前 6 天学新词，第 7 天不排新词、只复习这一周欠下的。
//
// 词表自带的是 80 天平铺（List 1..80），没有周期概念。周期是后加的，
// 所以「哪天背哪些词」不能再用生成时烘死的 no2day，改成按总天数现算：
// 词序不动（还是 1..2380），把 2380 个词顺序切成 perDay 一份，
// 只往非复习日上放。总天数只能取 7 的倍数，否则最后一个周期是残缺的。
//
// 纯函数，不碰 storage，Node 里直接单测。

export const CYCLE = 7
export const REVIEW_IN_CYCLE = 6   // 每周期第 7 天（下标 6）是复习日

// ---- List 模型（新）----
// 词表自带 80 个 List（源表 day 列）。改成「按 List 顺序学」：每学完 6 个 List，
// 第 7 个日历日自动是复习日（不学新 List，只还前 6 个 List 到期的词）。
// 于是 List k 落在日历第 d 天，d = k + ⌊(k-1)/6⌋。反过来，日历第 d 天该学到第几个
// List = learnOrdinal(d)（就是「到 d 为止过了几个学习日」）。总长约 93 个日历日。
export const LIST_COUNT = 80

export function dayOfList(k) {
  return k + Math.floor((k - 1) / (CYCLE - 1))
}

export function currentList(planDay) {
  return learnOrdinal(planDay)
}

// 最后一个 List 落在第几天 = 整个计划的日历长度
export const PLAN_DAYS = dayOfList(LIST_COUNT)

// 可选的总天数。28 天 = 每天 100 个新词，84 天 = 每天 34 个
export const PICKS = [28, 35, 42, 49, 56, 63, 70, 77, 84]
export const DEFAULT_TOTAL = 84
export const WORDS_TOTAL = 2380

export function planOf(total) {
  const t = PICKS.indexOf(total) >= 0 ? total : DEFAULT_TOTAL
  const cycles = Math.floor(t / CYCLE)
  const learnDays = t - cycles
  return { total: t, cycles, learnDays, perDay: Math.ceil(WORDS_TOTAL / learnDays) }
}

// 周期里的第几天：7、14、21… 是复习日
export function isReviewDay(d) {
  return d > 0 && d % CYCLE === 0
}

// 到第 d 天为止（含）累计排了几个「学习日」
export function learnOrdinal(d) {
  return d - Math.floor(d / CYCLE)
}

// 第 d 天该学的新词编号。复习日返回空；d<=0（还没开始）也返回空，
// 否则会算出负数编号
export function dayNos(d, total) {
  if (d <= 0 || isReviewDay(d)) return []
  const p = planOf(total)
  const lo = learnOrdinal(d)
  const from = (lo - 1) * p.perDay + 1
  const to = Math.min(lo * p.perDay, WORDS_TOTAL)
  const out = []
  for (let no = from; no <= to; no += 1) out.push(no)
  return out
}

// 某个编号最早该在第几天出现。排队列时逐个词问一次
export function dayOfNo(no, total) {
  const p = planOf(total)
  const lo = Math.floor((no - 1) / p.perDay) + 1
  // 第 lo 个学习日落在日历第几天：每个周期只有 6 个学习日
  const cycles = Math.floor((lo - 1) / 6)
  return cycles * CYCLE + ((lo - 1) % 6) + 1
}
