// 词库分片加载 + 编号定位。
//
// 数据是 80 个「字符串」模块（tools/gen-data.mjs 生成）。这里刻意在用到时才
// JSON.parse，并把常驻缓存压到 3 天以内，保证手表上任何时刻内存里只有
// 一百来个对象，而不是 2380 条 × 15 字段的完整词库。
//
// 本文件不 import 任何 @system 模块，方便在 Node 里直接单测。

import { TOTAL, DAYS } from '../data/meta.js'
import BOUNDS from '../data/bounds.js'
import d01 from '../data/d01.js'
import d02 from '../data/d02.js'
import d03 from '../data/d03.js'
import d04 from '../data/d04.js'
import d05 from '../data/d05.js'
import d06 from '../data/d06.js'
import d07 from '../data/d07.js'
import d08 from '../data/d08.js'
import d09 from '../data/d09.js'
import d10 from '../data/d10.js'
import d11 from '../data/d11.js'
import d12 from '../data/d12.js'
import d13 from '../data/d13.js'
import d14 from '../data/d14.js'
import d15 from '../data/d15.js'
import d16 from '../data/d16.js'
import d17 from '../data/d17.js'
import d18 from '../data/d18.js'
import d19 from '../data/d19.js'
import d20 from '../data/d20.js'
import d21 from '../data/d21.js'
import d22 from '../data/d22.js'
import d23 from '../data/d23.js'
import d24 from '../data/d24.js'
import d25 from '../data/d25.js'
import d26 from '../data/d26.js'
import d27 from '../data/d27.js'
import d28 from '../data/d28.js'
import d29 from '../data/d29.js'
import d30 from '../data/d30.js'
import d31 from '../data/d31.js'
import d32 from '../data/d32.js'
import d33 from '../data/d33.js'
import d34 from '../data/d34.js'
import d35 from '../data/d35.js'
import d36 from '../data/d36.js'
import d37 from '../data/d37.js'
import d38 from '../data/d38.js'
import d39 from '../data/d39.js'
import d40 from '../data/d40.js'
import d41 from '../data/d41.js'
import d42 from '../data/d42.js'
import d43 from '../data/d43.js'
import d44 from '../data/d44.js'
import d45 from '../data/d45.js'
import d46 from '../data/d46.js'
import d47 from '../data/d47.js'
import d48 from '../data/d48.js'
import d49 from '../data/d49.js'
import d50 from '../data/d50.js'
import d51 from '../data/d51.js'
import d52 from '../data/d52.js'
import d53 from '../data/d53.js'
import d54 from '../data/d54.js'
import d55 from '../data/d55.js'
import d56 from '../data/d56.js'
import d57 from '../data/d57.js'
import d58 from '../data/d58.js'
import d59 from '../data/d59.js'
import d60 from '../data/d60.js'
import d61 from '../data/d61.js'
import d62 from '../data/d62.js'
import d63 from '../data/d63.js'
import d64 from '../data/d64.js'
import d65 from '../data/d65.js'
import d66 from '../data/d66.js'
import d67 from '../data/d67.js'
import d68 from '../data/d68.js'
import d69 from '../data/d69.js'
import d70 from '../data/d70.js'
import d71 from '../data/d71.js'
import d72 from '../data/d72.js'
import d73 from '../data/d73.js'
import d74 from '../data/d74.js'
import d75 from '../data/d75.js'
import d76 from '../data/d76.js'
import d77 from '../data/d77.js'
import d78 from '../data/d78.js'
import d79 from '../data/d79.js'
import d80 from '../data/d80.js'

// 下标即字段。与 tools/gen-data.mjs 顶部注释一一对应
export const F = {
  W: 0, PH: 1, PH_UK: 2, CN: 3, CN_REC: 4, COLLOC: 5,
  KAO: 6, FORMS: 7, CLUSTER: 8, EX_EN: 9, EX_CN: 10,
  EX_TYPE: 11, STAR: 12, INITIAL: 13, LEN: 14,
  // 15/16 来自 data/rec-meaning.csv：一个词只推荐背这一个意思。
  // 背诵页和测试页用它，1 基的 cn_back（3）只在翻阅页出现。
  // 音标（1/2）不再上屏 —— S3 的字体缺 ɪ ə ɜ 这类 IPA 字形，会画成方框。
  REC: 15, POS: 16
}

const RAW = [d01, d02, d03, d04, d05, d06, d07, d08, d09, d10,
  d11, d12, d13, d14, d15, d16, d17, d18, d19, d20,
  d21, d22, d23, d24, d25, d26, d27, d28, d29, d30,
  d31, d32, d33, d34, d35, d36, d37, d38, d39, d40,
  d41, d42, d43, d44, d45, d46, d47, d48, d49, d50,
  d51, d52, d53, d54, d55, d56, d57, d58, d59, d60,
  d61, d62, d63, d64, d65, d66, d67, d68, d69, d70,
  d71, d72, d73, d74, d75, d76, d77, d78, d79, d80]

export const WORDS = TOTAL
export const DAY_COUNT = DAYS.length

// 已解析的天 -> 记录数组。只留最近 KEEP 天，多出来的立刻丢掉
const cache = new Map()
const KEEP = 3

function keep(day) {
  if (cache.has(day)) {
    // 命中就挪到「最近」一端
    const hit = cache.get(day)
    cache.delete(day)
    cache.set(day, hit)
    return hit
  }
  const raw = RAW[day - 1]
  let list
  try {
    list = JSON.parse(raw)
  } catch (e) {
    console.error('[words] bad chunk for day ' + day)
    list = []
  }
  cache.set(day, list)
  while (cache.size > KEEP) cache.delete(cache.keys().next().value)
  return list
}

// 某一天的全部词，每条带 no（1 基编号）
export function dayWords(day) {
  const list = keep(day)
  const start = DAYS[day - 1][1]
  const out = []
  for (let i = 0; i < list.length; i += 1) {
    out.push({ no: start + i, day, i, r: list[i] })
  }
  return out
}

export function daySize(day) {
  return DAYS[day - 1][2]
}

export function dayStartNo(day) {
  return DAYS[day - 1][1]
}

// 编号 -> 天。BOUNDS 递增，二分
export function dayOf(no) {
  let lo = 0
  let hi = BOUNDS.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (BOUNDS[mid] <= no) lo = mid
    else hi = mid - 1
  }
  return lo + 1
}

// 单个词。跨天访问时只碰它自己那一天
export function wordByNo(no) {
  if (no < 1 || no > TOTAL) return null
  const day = dayOf(no)
  const i = no - DAYS[day - 1][1]
  const r = keep(day)[i]
  return r ? { no, day, i, r } : null
}

// 全局序号（0 基）：翻阅页显示「137 / 2380」用
export function globalIndex(no) {
  return no - 1
}

// 词族：同族词不一定相邻，靠 cluster 字段匹配，只在当天范围内找
export function sameCluster(day, name) {
  if (!name) return []
  return dayWords(day).filter((x) => x.r[F.CLUSTER] === name)
}

export function field(rec, k) {
  return rec[k] === undefined ? '' : rec[k]
}

// 拼写模式要用的：首字母 + 词长（CSV 里 hint_initial / hint_len 已经备好）
export function spellHint(rec) {
  return { initial: rec[F.INITIAL], len: rec[F.LEN] }
}
