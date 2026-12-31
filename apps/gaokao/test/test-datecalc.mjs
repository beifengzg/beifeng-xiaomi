// 纯 Node 单测，不需要手表也不需要模拟器。
// 跑法：node test/test-datecalc.mjs
import assert from 'node:assert/strict'
import { ORDER as TORDER, THEMES, themeOf, nextTheme, INK, ALERT, tint, DEFAULT_THEME } from '../src/common/palette.js'
import {
  daysBetween, nextExam, examYear, examOn, daysLeft, monthPercent, examPercent,
  lastExam, examProgress,
  daysInMonth, formatTarget, weekdayName, gradeDelay, DEFAULT_MONTH, DEFAULT_DAY
} from '../src/common/datecalc.js'

let n = 0
const ok = (label) => { n += 1; console.log('  \u2713 ' + label) }
const D = (y, m, d) => new Date(y, m - 1, d)

console.log('--- 1. 整天数不受时分秒影响 ---')
{
  assert.equal(daysBetween(D(2027, 6, 1), D(2027, 6, 7)), 6)
  assert.equal(daysBetween(D(2027, 6, 7), D(2027, 6, 7)), 0)
  assert.equal(daysBetween(D(2027, 6, 8), D(2027, 6, 7)), -1)
  assert.equal(daysBetween(D(2028, 2, 28), D(2028, 3, 1)), 2)   // 跨闰年 2 月
  assert.equal(daysBetween(D(2027, 2, 28), D(2027, 3, 1)), 1)
  ok('含闰年的天数差全部正确')
}

console.log('--- 2. 高考锚点固定 6 月 7 日 ---')
{
  assert.equal(DEFAULT_MONTH, 5)
  assert.equal(DEFAULT_DAY, 7)
  const e = examOn(2027)
  assert.equal(e.getFullYear(), 2027)
  assert.equal(e.getMonth(), 5)
  assert.equal(e.getDate(), 7)
  assert.equal(weekdayName(e), '周一')
  ok('examOn(2027) -> 2027-06-07 周一')
}

console.log('--- 3. 年级推算：学年 9 月切分 ---')
{
  assert.equal(gradeDelay(3), 0)
  assert.equal(gradeDelay(2), 1)
  assert.equal(gradeDelay(1), 2)
  // 年级的中文名搬去 goal.js 了（那边连着考试名一起测），这里只留数学
  // 2026-12-24 高三 -> 2027 届
  assert.equal(examYear(D(2026, 12, 24), 3), 2027)
  assert.equal(examYear(D(2026, 12, 24), 2), 2028)
  assert.equal(examYear(D(2026, 12, 24), 1), 2029)
  // 8 月还在上一学年，9 月 1 日起算下一届
  assert.equal(examYear(D(2027, 8, 31), 3), 2027)
  assert.equal(examYear(D(2027, 9, 1), 3), 2028)   // 2027 年秋季升高三 -> 2028 届
  assert.equal(examYear(D(2027, 6, 8), 3), 2027)  // 刚考完，学年没切 -> 仍是本届
  // 高三在 7~8 月是个空档（人已经考完了），这时天数 <= 0，界面走祝福语分支
  assert.equal(daysLeft(nextExam(D(2027, 8, 1), 3), D(2027, 8, 1)), 0)
  ok('高一/高二/高三 与 9 月切分点正确')
}

console.log('--- 4. 剩余天数：高三当届 165 天（2026-12-24 基准） ---')
{
  const now = D(2026, 12, 24)
  const t = nextExam(now, 3)
  assert.equal(formatTarget(t), '2027年6月7日')
  assert.equal(daysBetween(now, t), 165)
  assert.equal(daysLeft(t, now), 165)
  assert.equal(daysLeft(t, D(2027, 6, 7)), 0)
  assert.equal(daysLeft(t, D(2027, 12, 31)), 0)   // 考完以后钳在 0，不出负数
  assert.equal(daysLeft(nextExam(now, 1), now), 896)
  ok('165 / 896 天与 0 钳位正确')
}

console.log('--- 5. 当月进度 monthPercent() ---')
{
  assert.equal(monthPercent(D(2026, 12, 1)), 3)      // 1/31
  assert.equal(monthPercent(D(2026, 12, 24)), 77)    // 24/31 = 77.4
  assert.equal(monthPercent(D(2026, 12, 31)), 100)
  assert.equal(monthPercent(D(2027, 2, 14)), 50)     // 14/28
  assert.equal(monthPercent(D(2027, 2, 28)), 100)
  ok('1/31、24/31、28 号封顶正确')
}

console.log('--- 5b. 高考总进度（第二页那圈环吃的数，见 §20.21） ---')
{
  const b = D(2026, 9, 1)      // 建档日
  const t = D(2027, 6, 7)      // 高考日，共 279 天
  assert.equal(daysBetween(b, t), 279)
  assert.equal(examPercent(b, t, D(2026, 12, 24)), 41)   // 114/279
  assert.equal(examPercent(b, t, D(2027, 1, 2)), 44)
  assert.equal(examPercent(b, t, D(2027, 3, 6)), 67)     // 跨年照样算
  assert.equal(examPercent(b, t, D(2027, 6, 7)), 100)    // 考试当天封顶
  assert.equal(examPercent(b, t, D(2027, 6, 8)), 100)    // 考完也不超 100
  assert.equal(examPercent(b, t, D(2026, 8, 20)), 0)     // 建档日之前钳到 0
  assert.equal(examPercent(0, t, D(2026, 12, 24)), 0, '没有建档日就空着，不瞎猜')
  assert.equal(examPercent(b, 0, D(2026, 12, 24)), 0)
  assert.equal(examPercent(b, t, null), 0)
  assert.equal(examPercent(t, b, D(2026, 12, 24)), 100, '分母算出负数应视为已走完')
  // 这条就是本轮那个 bug 的回归锁：同一天本月进度 77、高考进度 41，环不能吃错
  assert.equal(monthPercent(D(2026, 12, 24)), 77)
  assert.notEqual(examPercent(b, t, D(2026, 12, 24)), monthPercent(D(2026, 12, 24)))
  ok('41/44/67/100/0 与缺字段回落全部正确')
}

console.log('--- 5c. 环的起点 = 上一次高考 6/7（整 365 天） ---')
{
  const now = D(2026, 12, 24)
  // 上次高考的 6/7：今年考过了就取今年，没到就取去年
  assert.equal(lastExam(D(2026, 12, 24)).getTime(), D(2026, 6, 7).getTime())
  assert.equal(lastExam(D(2027, 6, 6)).getTime(), D(2026, 6, 7).getTime())
  assert.equal(lastExam(D(2027, 6, 7)).getTime(), D(2027, 6, 7).getTime())
  // 高三 2027-06-07：2026-06-07 → 2027-06-07 正好 365 天，走了 200 天 = 55%
  assert.equal(daysBetween(lastExam(now), D(2027, 6, 7)), 365)
  assert.equal(examProgress(D(2027, 6, 7), now), 55)
  assert.equal(examProgress(D(2027, 6, 15), now), 54)   // 中考
  assert.equal(examProgress(D(2027, 2, 15), now), 79)   // 单招
  // 目标还很远（高二 2028）→ 起点仍是上一次高考，分母 731 天 = 27%，不是 0%
  assert.equal(examProgress(D(2028, 6, 7), now), 27)
  assert.equal(examProgress(D(2026, 6, 7), now), 100)   // 已经考完的封顶
  assert.equal(examProgress(D(2027, 6, 7), D(2027, 6, 6)), 99) // 考前一天不顶成 100
  assert.equal(examProgress(D(2027, 6, 7), D(2027, 6, 7)), 100)
  // 关键：同样的输入永远同样的结果，存档里没有 b 也照样算得出来
  assert.equal(examProgress(D(2027, 6, 7), now), examProgress(D(2027, 6, 7), now))
  ok('上次高考起点、365 天、远近目标、清空重装不退成 0%')
}

console.log('--- 6. 当月天数（month 是 0 基） ---')
{
  assert.equal(daysInMonth(2027, 0), 31)
  assert.equal(daysInMonth(2027, 1), 28)
  assert.equal(daysInMonth(2028, 1), 29)
  assert.equal(daysInMonth(2027, 3), 30)
  assert.equal(daysInMonth(2027, 5), 30)
  ok('含闰年 2 月正确')
}

console.log('--- 7. 主题令牌 ---')
{
  assert.equal(DEFAULT_THEME, 'blue')
  assert.equal(TORDER[0], 'blue')
  for (const k of TORDER) {
    const c = THEMES[k]
    assert.ok(c, '缺主题 ' + k)
    for (const f of ['accent', 'heroTrack', 'soft', 'ringTrack', 'name']) {
      assert.ok(c[f], k + ' 缺字段 ' + f)
    }
    assert.ok(/^#[0-9a-f]{6}$/i.test(c.accent), k + '.accent 不是合法 hex: ' + c.accent)
  }
  assert.equal(themeOf('nope').accent, THEMES.blue.accent)
  assert.equal(themeOf(undefined).name, THEMES.blue.name)
  let cur = TORDER[0]
  for (let i = 1; i <= TORDER.length; i += 1) cur = nextTheme(cur)
  assert.equal(cur, TORDER[0], 'nextTheme 没有闭环，停在 ' + cur)
  assert.equal(nextTheme('unknown'), TORDER[0])
  assert.equal(new Set(TORDER.map(k => THEMES[k].accent)).size, TORDER.length)
  assert.equal(ALERT, '#ff453a')
  assert.equal(INK.tickRest, '#4a4a50')
  assert.equal(INK.tickIdle, '#212125')
  ok('6 套主题字段齐全、回落安全、循环闭合')
}

console.log('--- 8. tint() 把 hex 变成 rgba ---')
{
  assert.equal(tint('#0a84ff', 0.16), 'rgba(10,132,255,0.16)')
  assert.equal(tint('#FFFFFF', 1), 'rgba(255,255,255,1)')
  assert.equal(tint('rgb(1,2,3)', 0.5), 'rgb(1,2,3)')  // 不是 hex 就原样返回
  assert.equal(tint(null, 0.5), null)
  ok('大小写、非法输入都不炸')
}

console.log('\n全部通过：' + n + ' 组')
