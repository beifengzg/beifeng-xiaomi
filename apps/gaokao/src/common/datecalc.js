// 纯日期数学。刻意不 import 任何 @system 模块 —— 这样可以在 Node 里直接跑单测
// （做法来自 F7YM/HydroLink 的 test-layout.mjs：布局/数学先脱离手表验证）。
//
// 高考锚点固定 6 月 7 日（第一天），全国通用，v0.2 起不提供改日期的入口。
// 目标年份由「年级」推算：学年按 9 月切分 —— 9 月 1 日之后算下一届。

export const DEFAULT_MONTH = 5 // 0 基：5 = 六月
export const DEFAULT_DAY = 7

// v0.3 起年级不再是常量，也不在这个文件里叫名字了：
// 目标类型和「高一 / 高二 / 高三」这套叫法全在 goal.js，这里只留换算数学。
// 年级 -> 距最近一届高考还要几年。高三当届，高二顺延一年，高一顺延两年
export function gradeDelay(grade) {
  const g = grade || 3
  return g < 1 || g > 3 ? 0 : 3 - g
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function weekdayName(date) {
  return WEEKDAYS[date.getDay()]
}

// 只保留到「天」的本地零点，避免时分秒影响整天数
export function dayStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// b - a 的整天数
export function daysBetween(a, b) {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((ub - ua) / 86400000)
}

export function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

export function examOn(year) {
  return new Date(year, DEFAULT_MONTH, DEFAULT_DAY)
}

// 当前学年对应的高考年份：9 月起算下一届
export function examYear(now, grade) {
  const base = now.getMonth() >= 8 ? now.getFullYear() + 1 : now.getFullYear()
  return base + gradeDelay(grade)
}

// 本年级该考的那一天
export function nextExam(now, grade) {
  return examOn(examYear(now, grade))
}

// 高考剩余天数。考完当天及以后一律钳在 0，页面据此换成祝福语
export function daysLeft(target, now) {
  const d = daysBetween(now, target)
  return d < 0 ? 0 : d
}

// 当月过了多少：0~100 整数。1.0.0 起首页第二页不再吃它（见下面 examPercent），
// 只剩两个历史出图脚本还引它，所以留着不删
export function monthPercent(now) {
  const total = daysInMonth(now.getFullYear(), now.getMonth())
  return Math.max(0, Math.min(100, Math.round(now.getDate() * 100 / total)))
}

// 高考总进度：从起点 b 到考试日 t，今天 n 走到了百分之几。
// 第二页那圈环吃这个数，不吃 monthPercent —— 之前环画的是「本月过了多少」，
// 可页面上没写，他一看环走了 3/4 就以为高考只剩 1/4，165 天根本对不上。见 §20.21。
// 只用本文件的 daysBetween，不引 track，免得绕成循环引用。
export function examPercent(b, t, n) {
  if (!b || !t || !n) return 0
  const total = daysBetween(b, t)
  if (total <= 0) return 100
  const used = daysBetween(b, n)
  if (used <= 0) return 0
  return Math.max(0, Math.min(100, Math.round(used * 100 / total)))
}

// 上一次高考的 6 月 7 日：第二页那圈环的起点。
// 他要的是「按上一次高考结束的时间算」—— 上一次考完到这一次考 = 正好 365 天，
// 而不是从开学 9/1 算的 279 天。见 §20.23。
export function lastExam(now) {
  const y = examOn(now.getFullYear())
  return daysBetween(now, y) > 0 ? examOn(now.getFullYear() - 1) : y
}

// 第二页那圈环真正吃的数：上一次高考 6/7 → 这次高考，今天走到了百分之几。
// 起点不存存档，按日期直接算：清空重装不会退成 0%，也不用再问建档日 —— 见 §20.22。
// 目标远（高一高二 2028 等）时起点仍是「上一次高考」，只是分母变长，不会一直是 0%。
export function examProgress(target, now) {
  const p = examPercent(lastExam(now), target, now)
  // 四舍五入会在考前一天顶成 100%，看着像已经考完了：没到那天最多 99
  return daysBetween(now, target) > 0 && p > 99 ? 99 : p
}

export function formatTarget(date) {
  return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日'
}
