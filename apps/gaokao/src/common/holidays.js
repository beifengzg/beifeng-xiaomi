// 2027 年部分节假日安排 —— 国务院办公厅《关于2027年部分节假日安排的通知》
// （国办发明电〔2026〕10号，2026-11-05 发布）。
// 2028 年只埋了能确定的：端午 5/28（新华社报道）、元旦/清明/劳动节/国庆（公历固定或节气推算）。
// 2028 春节、中秋的调休安排要等 2027 年 11 月才发文，故意不写 —— 这个应用是给自己用的，
// 到时候人还在，表还在，改这一份文件就行。
//
// 寒假不在这张表上，因为国家没放这个假。
// 农历、生日、纪念日也不做。

// start 用 [年, 月(0基), 日]，避免字符串解析在 JS 引擎上的差异
export const HOLIDAYS = [
  { key: 'yuandan', name: '元旦', y: 2027, m: 0, d: 1 },
  { key: 'chunjie', name: '春节', y: 2027, m: 1, d: 5 },
  { key: 'qingming', name: '清明', y: 2027, m: 3, d: 3 },
  { key: 'wuyi', name: '劳动节', y: 2027, m: 4, d: 1 },
  { key: 'duanwu', name: '端午', y: 2027, m: 5, d: 9 },
  { key: 'zhongqiu', name: '中秋', y: 2027, m: 8, d: 15 },
  { key: 'guoqing', name: '国庆', y: 2027, m: 9, d: 1 },
  { key: 'yuandan28', name: '元旦', y: 2028, m: 0, d: 1 },
  { key: 'qingming28', name: '清明', y: 2028, m: 3, d: 4 },
  { key: 'wuyi28', name: '劳动节', y: 2028, m: 4, d: 1 },
  { key: 'duanwu28', name: '端午', y: 2028, m: 5, d: 28 },
  { key: 'guoqing28', name: '国庆', y: 2028, m: 9, d: 1 }
]

// 页面上显示用的短名（劳动节 -> 五一，表格里更好认）
export const DISPLAY = {
  yuandan: '元旦', chunjie: '春节', qingming: '清明', wuyi: '五一',
  duanwu: '端午', zhongqiu: '中秋', guoqing: '国庆',
  yuandan28: '元旦', qingming28: '清明', wuyi28: '五一', duanwu28: '端午', guoqing28: '国庆'
}

export function holidayDate(h) {
  return new Date(h.y, h.m, h.d)
}

// 找下一个还没到的、且没被关掉的节日。
// off 是 { key: true } 形式的关闭表 —— 只有开关，没有输入框。
// 找不到就返回 null（列表用完了，第一页那一行整行消失，不显示"无"）
export function nextHoliday(now, off, daysBetween) {
  let best = null
  let bestGap = -1
  for (let i = 0; i < HOLIDAYS.length; i += 1) {
    const h = HOLIDAYS[i]
    if (off && off[h.key]) continue
    const gap = daysBetween(now, holidayDate(h))
    if (gap < 0) continue
    if (bestGap < 0 || gap < bestGap) { best = h; bestGap = gap }
  }
  if (!best) return null
  return { key: best.key, name: DISPLAY[best.key] || best.name, gap: bestGap }
}

// 设置页那排开关要按年份分组显示，这里给出当前该看哪几个
export function holidayList(year) {
  const out = []
  for (let i = 0; i < HOLIDAYS.length; i += 1) {
    if (HOLIDAYS[i].y === year) out.push(HOLIDAYS[i])
  }
  return out
}
