// 目标模型。纯函数文件，不 import 任何 @system 模块，能在 Node 里跑单测。
//
// 五种目标，分两类：
//   年级类（高一 / 高二 / 高三）—— 考试就是高考，全国统一定在 6 月 7 日，
//     选了年级就等于定了日子，不用再挑，一步走完。
//   自选类（中考 / 单招）—— 我们只给一个大致时间框架（中考 6~7 月，单招 2~4 月），
//     具体哪天由他自己用加减号调。手表上没有键盘，所以没有"输入日期"这回事。
//
// 存储里只放两个字段：
//   g  目标类型的 key
//   d  目标日期，打包成 8 位整数 year*10000 + (month+1)*100 + day，例如 20270607。
//      存整数而不是字符串：不依赖 Date 解析，也不吃时区，跨月跨年都不会错。
//   d = 0 表示"还没设过目标"，首页据此决定要不要弹一次选择页。

import { nextExam, daysInMonth } from './datecalc.js'

export const GOALS = [
  { key: 'zk', label: '中考', exam: '中考', pick: true, months: [5, 6], defMonth: 5, defDay: 15, note: '6~7月 · 自己挑' },
  { key: 'g1', label: '高一', exam: '高考', grade: 1, pick: false, note: '' },
  { key: 'g2', label: '高二', exam: '高考', grade: 2, pick: false, note: '' },
  { key: 'g3', label: '高三', exam: '高考', grade: 3, pick: false, note: '' },
  { key: 'dz', label: '单招', exam: '单招', pick: true, months: [1, 2, 3], defMonth: 2, defDay: 15, note: '2~4月 · 自己挑' }
]

export const DEFAULT_GOAL = 'g3'

// 日子/月份的加减。手表上没有键盘，逐日 ±1 是唯一既精确又按得准的办法：
// 上一版给 6 颗大胶囊（5/10/15/20/25/30 日），真机反馈是「只能填个整的，太离谱」。
// 所以改成中间一个框、左右加减号。月份在 1~12 里随便转，年份由 defaultYear 顺延；
// 日子不跨月，钳在 1 ~ 当月最后一天。
export function stepMonth(m, dir) {
  const v = Number(m)
  const base = isNaN(v) ? 0 : v
  return ((base + dir) % 12 + 12) % 12
}

export function stepDay(year, month, day, dir) {
  const lim = daysInMonth(year, month)
  const v = Number(day)
  let d = (isNaN(v) ? 1 : v) + dir
  if (d < 1) d = 1
  if (d > lim) d = lim
  return d
}

const BY_KEY = {}
for (let i = 0; i < GOALS.length; i += 1) BY_KEY[GOALS[i].key] = GOALS[i]

export function goalOf(key) {
  return BY_KEY[key] || BY_KEY[DEFAULT_GOAL]
}

// 页面上说的那个考试名。高一高二高三都考高考，所以三个都返回「高考」
export function examName(key) {
  return goalOf(key).exam
}

// 学段名，设置页那一行用
export function goalLabel(key) {
  return goalOf(key).label
}

export function canPick(key) {
  return !!goalOf(key).pick
}

export function monthsOf(key) {
  const g = goalOf(key)
  return g.pick ? g.months : [5]
}

// 20270607 -> Date（本地零点）
export function unpackDate(v) {
  const n = Number(v) || 0
  if (n < 10000101) return null
  const y = Math.floor(n / 10000)
  const m = Math.floor(n / 100) % 100
  const d = n % 100
  if (y < 2000 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) return null
  if (daysInMonth(y, m - 1) < d) return null
  return new Date(y, m - 1, d)
}

export function packDate(date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

// 自选类默认落在哪一年：先试今年，已经过去了就顺延一年。
// 12 月设单招 -> 今年 3 月早过了 -> 2027 年 3 月。7 月设中考 -> 今年 6 月过了 -> 明年。
export function defaultYear(now, month, day) {
  const y = now.getFullYear()
  const thisYear = new Date(y, month, day)
  return daysBetween0(now, thisYear) < 0 ? y + 1 : y
}

function daysBetween0(a, b) {
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000)
}

// 目标页实时算预览用：给定类型 + 月 + 日，落哪一年由"今年过了没"决定。
// 年级类不看月日，直接返回该届高考那天。
export function pickDate(key, now, month, day) {
  const g = goalOf(key)
  if (!g.pick) return nextExam(now, g.grade)
  const m = month === undefined || month === null ? g.defMonth : month
  const d = day || g.defDay
  const y = defaultYear(now, m, 1)
  const lim = daysInMonth(y, m)
  return new Date(y, m, d > lim ? lim : d)
}

// 刚选完类型、还没挑日子时的默认目标日期
export function defaultDate(key, now) {
  const g = goalOf(key)
  if (!g.pick) return nextExam(now, g.grade)
  return pickDate(key, now, g.defMonth, g.defDay)
}

// 首页那行小标题。考完当天及以后换成「就是今天」，由页面自己判
export function kickerText(key, target) {
  return '距离 ' + target.getFullYear() + ' ' + examName(key)
}
