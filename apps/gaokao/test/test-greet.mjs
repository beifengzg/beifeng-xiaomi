// 开屏祝福规则的单测。跑法：node test/test-greet.mjs
import assert from 'node:assert/strict'
import { WISHES, wishOf, HOLIDAY_WISH, holidayWish, MILESTONES, milestonesOf, milestone, screens } from '../src/common/greet.js'

let n = 0
const ok = (label) => { n += 1; console.log('  \u2713 ' + label) }

{
  // 祝福词全部 4 字：68px 字号下 4 字 = 272px，圆屏弦宽装得下，5 字就开始挤
  for (const w of WISHES) assert.equal(w.length, 4, w + ' 不是 4 字')
  assert.equal(WISHES.length, 6)
  // 取模要稳：同一天永远同一句，相邻两天一定不同
  assert.equal(wishOf(20811), wishOf(20811))
  assert.equal(wishOf(20811), wishOf(20811 + 6))
  assert.notEqual(wishOf(20811), wishOf(20812))
  // 负数、NaN、字符串都不能炸
  assert.ok(WISHES.indexOf(wishOf(-1)) >= 0)
  assert.ok(WISHES.indexOf(wishOf(NaN)) >= 0)
  assert.ok(WISHES.indexOf(wishOf('x')) >= 0)
  ok('祝福池 6 条全 4 字，取模稳定且脏输入不炸')
}

{
  // 里程碑命中精确，差一天都不弹。第二参是考试名，v0.3 起必须给
  assert.equal(milestone(100, '高考'), '百日冲刺')
  assert.equal(milestone(99, '高考'), '')
  assert.equal(milestone(101, '高考'), '')
  assert.equal(milestone(1, '高考'), '明天开考')
  assert.equal(milestone(0, '高考'), '')
  assert.equal(milestone(-3, '高考'), '')

  // 三套各自独立：单招从报名到考试满打满算两三个月，给它弹「百日冲刺」就是笑话
  assert.equal(milestone(100, '单招'), '', '单招不能有百日冲刺')
  assert.equal(milestone(14, '单招'), '两周冲刺')
  assert.equal(milestone(14, '高考'), '', '两周冲刺是单招专属')
  assert.equal(milestone(30, '单招'), '决战一月')
  assert.equal(milestone(100, '中考'), '百日冲刺', '中考和高考一样有百日誓师')
  // 认不出的考试名退回高考那一套，不能返回 undefined
  assert.equal(milestone(100, ''), '百日冲刺')
  assert.equal(milestone(100, 'nope'), '百日冲刺')
  assert.equal(milestonesOf('单招').length, 4)
  assert.equal(milestonesOf('nope'), MILESTONES['高考'])

  // 每套内部：天数不重复（screens 靠精确相等命中，撞车会漏弹），词全 4 字
  for (const exam in MILESTONES) {
    const seen = {}
    for (const m of MILESTONES[exam]) {
      assert.ok(!seen[m[0]], exam + ' 的里程碑天数重复：' + m[0])
      seen[m[0]] = true
      assert.equal(m[1].length, 4, m[1] + ' 不是 4 字')
    }
  }
  ok('里程碑只在整数关口命中；单招不给百日、高考不给两周冲刺；天数无重复、词全 4 字')
}

{
  assert.equal(holidayWish('端午'), '端午安康')
  assert.equal(holidayWish('清明'), '清明安康')
  assert.equal(holidayWish('中秋'), '中秋团圆')
  assert.equal(holidayWish('元旦'), '元旦快乐')
  assert.equal(holidayWish('元宵'), '元宵快乐')
  for (const k in HOLIDAY_WISH) assert.equal(HOLIDAY_WISH[k].length, 4, k + ' 的祝福不是 4 字')
  ok('节日祝福：清明/端午说安康，不说快乐')
}

{
  const base = { examName: '高考', head: '6月7日', holiDate: '6月9日', dayNo: 20811 }
  // 普通日子：不弹。注意 holiName 的约定是「今天正好是这个节」才给值，
  // 平时（包括"距端午 8 天"）一律传空串，所以这里必须是空。
  assert.deepEqual(screens({ ...base, days: 165, holiName: '' }), [])
  assert.deepEqual(screens({ ...base, days: 8, holiName: '' }), [])
  // 考试当天：弹一张，大词来自祝福池
  const g = screens({ ...base, days: 0, holiName: '' })
  assert.equal(g.length, 1)
  assert.equal(g[0].head, '就是今天 · 6月7日')
  assert.ok(WISHES.indexOf(g[0].big) >= 0)
  // 已考完（负数）：不再弹，主页面自己顶着祝福
  assert.deepEqual(screens({ ...base, days: -1, holiName: '' }), [])
  assert.deepEqual(screens({ ...base, days: -30, holiName: '元旦' }), [])
  // 里程碑
  const m = screens({ ...base, days: 100, holiName: '' })
  assert.equal(m.length, 1)
  assert.equal(m[0].head, '距离高考还有 100 天')
  assert.equal(m[0].big, '百日冲刺')
  // 里程碑 + 节日同一天：里程碑赢
  const both = screens({ ...base, days: 7, holiName: '端午' })
  assert.equal(both[0].big, '最后一周')
  // 只有节日
  const hh = screens({ ...base, days: 40, holiName: '端午' })
  assert.equal(hh.length, 1)
  assert.equal(hh[0].head, '端午 · 6月9日')
  assert.equal(hh[0].big, '端午安康')

  // 文案全部跟着考试名走：选中考的人不能看见"高考"，这是这轮改版的一条硬要求
  const zk = screens({ examName: '中考', head: '6月15日', holiDate: '6月9日', dayNo: 20811, days: 100, holiName: '' })
  assert.equal(zk[0].head, '距离中考还有 100 天', '里程碑那行的考试名没跟着换')
  // 单招没有百日那一档，同样天数它就该安静
  assert.deepEqual(screens({ examName: '单招', head: '3月15日', holiDate: '', dayNo: 20811, days: 100, holiName: '' }), [])
  assert.equal(screens({ examName: '单招', head: '3月15日', holiDate: '', dayNo: 20811, days: 14, holiName: '' })[0].big, '两周冲刺')
  const dz = screens({ examName: '单招', head: '3月15日', holiDate: '', dayNo: 20811, days: 0, holiName: '' })
  assert.equal(dz[0].head, '就是今天 · 3月15日', '当天那行的日期要用他自己的目标日')
  ok('screens()：普通日子不弹、当天/里程碑/节日各弹一张、撞车时里程碑优先、考试名跟目标走')
}

console.log('\n全部通过：' + n + ' 组')
