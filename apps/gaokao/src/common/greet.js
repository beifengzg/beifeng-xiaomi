// 开屏祝福页的内容规则。纯函数，能在 Node 里跑。
//
// 规则只有一条：需要弹的日子才弹，一天最多一张，平时返回空数组，
// 页面那一层 if="{{showGreet}}" 直接不渲染，等于这个功能不存在。
//
// 大字号固定 68px：466 圆屏在 y=196~272 这条带上半宽 229，
// 4 个字 4×68=272 稳过，5 个字 340 也还在弦内，但留白就难看了，
// 所以词表全部限定 4 字。

// 高考/中考/单招当天通用的祝福。按"第几天"取模，不随机、不存状态：
// 同一天打开一百次都是同一句，第二天自动换下一条。
export const WISHES = ['金榜题名', '蟾宫折桂', '一举高中', '成功上岸', '旗开得胜', '鱼跃龙门']

export function wishOf(dayNo) {
  const n = WISHES.length
  const i = ((Math.floor(dayNo) || 0) % n + n) % n
  return WISHES[i]
}

// 节日祝福。按页面显示的短名索引（nextHoliday 已经把「劳动节」转成「五一」）。
// 清明、端午不说"快乐"：一个是祭祖的日子，一个是避疫的日子。
export const HOLIDAY_WISH = {
  元旦: '元旦快乐',
  春节: '新春大吉',
  清明: '清明安康',
  五一: '五一快乐',
  端午: '端午安康',
  中秋: '中秋团圆',
  国庆: '国庆快乐'
}

export function holidayWish(name) {
  return HOLIDAY_WISH[name] || (name + '快乐')
}

// 冲刺里程碑。只在整数关口弹，其余日子安静。
// 顺序不能乱：screens() 里靠 days 精确相等命中，重复的 days 值会撞车。
// 词一律 4 字，理由同 WISHES。
//
// 按考试分开列，是因为"百日誓师"这件事只有高考和中考有。
// 单招从报名到考试满打满算两三个月，弹一句「百日冲刺」就是笑话，所以它那一档直接不给。
export const MILESTONES = {
  高考: [[100, '百日冲刺'], [30, '决战一月'], [7, '最后一周'], [1, '明天开考']],
  中考: [[100, '百日冲刺'], [30, '决战一月'], [7, '最后一周'], [1, '明天开考']],
  单招: [[30, '决战一月'], [14, '两周冲刺'], [7, '最后一周'], [1, '明天开考']]
}

export function milestonesOf(exam) {
  return MILESTONES[exam] || MILESTONES['高考']
}

export function milestone(days, exam) {
  const list = milestonesOf(exam)
  for (let i = 0; i < list.length; i += 1) {
    if (list[i][0] === days) return list[i][1]
  }
  return ''
}

// 节日 → 图标文件 / 强调色（草样定稿的配色）。图标在 /common/celebrate/ 下同名 PNG。
export const HOLIDAY_ICON = {
  元旦: 'yuandan', 春节: 'chunjie', 清明: 'qingming', 五一: 'wuyi',
  端午: 'duanwu', 中秋: 'zhongqiu', 国庆: 'guoqing'
}
// [强调色, 浅色]：大字用强调色，小标题用浅色，刻度圈用强调色
export const HOLIDAY_COLOR = {
  元旦: ['#0a84ff', '#8fc2ff'], 春节: ['#ff453a', '#ff8f86'], 清明: ['#34d399', '#7ee7c0'],
  五一: ['#fbbf24', '#fcd34d'], 端午: ['#34d399', '#7ee7c0'], 中秋: ['#fbbf24', '#fcd34d'],
  国庆: ['#ff453a', '#ff8f86']
}

// 把「连续 12 天 · 距考试还有 158 天」这类副行拆成段，数字段走 num 字体、白色。
// 返回 [{ t, num }]，页面按段渲染。
export function subParts(pre, num, mid, num2, post) {
  const out = [{ t: pre, num: false }]
  if (num !== null && num !== undefined) out.push({ t: String(num), num: true })
  if (mid) out.push({ t: mid, num: false })
  if (num2 !== null && num2 !== undefined) out.push({ t: String(num2), num: true })
  if (post) out.push({ t: post, num: false })
  return out
}

// 决定今天弹哪一张。返回 [] 或 [{ kind, ... }]
// ctx = { examName, days, holiName, head, holiDate, dayNo, streak, rest }
//   days     距考试的剩余天数（0 = 考试当天，负数 = 已考完）
//   holiName 今天正好是某节日的短名，否则空串
//   head     考试日的「6月7日」
//   holiDate 节日自己的「6月9日」
//   streak/rest 连续天数、本月休息数（副行用）
export function screens(ctx) {
  const days = ctx.days
  const streak = ctx.streak || 0
  const rest = ctx.rest || 0
  if (days === 0) {
    // 考试当天：草样定稿那一颗「太阳」—— 纯圆球 + 柔光，和火焰/月亮同一档尺寸。
    // 颜色走打卡那支暖橙，不跟主题走（这一页是节日级的，不该被主题改色）。
    return [{ kind: 'icon', icon: 'sun', head: '就是今天 · ' + (ctx.head || ''), big: wishOf(ctx.dayNo),
      accent: '#ff6a1f', soft: '#ffcfae', phase: 0,
      sub: subParts('连续 ', streak, ' 天 · 金榜题名', null, null) }]
  }
  if (days > 0) {
    const ms = milestone(days, ctx.examName)
    // 同一天既撞里程碑又撞节日时，里程碑优先：一年就一次，节日年年有
    if (ms) {
      return [{ kind: 'number', head: '距离' + ctx.examName, num: String(days), unit: '天', phrase: ms }]
    }
    if (ctx.holiName) {
      const col = HOLIDAY_COLOR[ctx.holiName] || ['#0a84ff', '#8fc2ff']
      return [{ kind: 'icon', icon: HOLIDAY_ICON[ctx.holiName] || '', head: ctx.holiName + ' · ' + (ctx.holiDate || ''),
        big: holidayWish(ctx.holiName), accent: col[0], soft: col[1],
        sub: subParts('距考试还有 ', days, ' 天', null, null) }]
    }
  }
  return []
}

// 打卡 / 休息的庆祝页内容（按下按钮后弹，或调试版手动触发）。
// kind = 'done' | 'rest'
export function celebrate(kind, ctx) {
  const days = ctx && ctx.days > 0 ? ctx.days : 0
  const streak = (ctx && ctx.streak) || 0
  const rest = (ctx && ctx.rest) || 0
  if (kind === 'done') {
    return { kind: 'icon', icon: 'flame', head: '今日打卡完成', big: '又近一步',
      accent: '#ff6a1f', soft: '#ffcfae', phase: 0,
      sub: subParts('连续 ', streak, ' 天 · 距考试还有 ', days, ' 天') }
  }
  return { kind: 'icon', icon: 'moon', head: '今日休息', big: '劳逸结合',
    accent: '#6f87fd', soft: '#b7c2f7', phase: 0.5,
    sub: subParts('已休息 ', rest, ' 天 · 距考试还有 ', days, ' 天') }
}
