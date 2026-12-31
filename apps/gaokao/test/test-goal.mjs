// 目标模型单测。跑法：node test/test-goal.mjs
// 这一页是 v0.3.0 新增的，而且它写进存储的是"整个应用的地基"——
// 目标日期错了，首页数字、里程碑祝福、设置页那一行全跟着错，所以单独一份。
import assert from 'node:assert/strict'
import {
  GOALS, DEFAULT_GOAL, stepMonth, stepDay,
  goalOf, examName, goalLabel, canPick, monthsOf,
  packDate, unpackDate, defaultYear, pickDate, defaultDate, kickerText
} from '../src/common/goal.js'
import { nextExam, daysInMonth } from '../src/common/datecalc.js'

let n = 0
const ok = (label) => { n += 1; console.log('  \u2713 ' + label) }
const D = (y, m, d) => new Date(y, m - 1, d)
const KEY = (x) => packDate(x)

const NOW = D(2026, 12, 24)

console.log('--- 1. 类型表：顺序、字段、默认值 ---')
{
  assert.deepEqual(GOALS.map((g) => g.key), ['zk', 'g1', 'g2', 'g3', 'dz'], '选择页那一列的顺序被改了')
  assert.equal(DEFAULT_GOAL, 'g3', '默认必须是高三：本机主人是高三，开局要一步都不用点')
  assert.equal(GOALS.filter((g) => g.pick).length, 2, '只有中考 / 单招 需要自己挑日子')
  assert.deepEqual(monthsOf('zk'), [5, 6], '中考框架 = 6、7 月')
  assert.deepEqual(monthsOf('dz'), [1, 2, 3], '单招框架 = 2、3、4 月')
  assert.deepEqual(monthsOf('g3'), [5], '高考固定 6 月')
  assert.equal(canPick('g1'), false)
  assert.equal(canPick('zk'), true)
  assert.equal(goalOf('nope').key, DEFAULT_GOAL, '认不出的 key 要退回默认，不能让页面拿到 undefined')
  assert.equal(examName('g1'), '高考', '高一也考高考')
  assert.equal(examName('dz'), '单招')
  assert.equal(goalLabel('zk'), '中考')
  ok('5 个目标、2 个要挑日子、认不出的 key 退默认')
}

console.log('--- 2. 打包 / 解包日期：往返一致，脏值一律 null ---')
{
  const samples = [D(2027, 6, 7), D(2027, 1, 1), D(2027, 12, 31), D(2028, 2, 29), D(2027, 2, 28), D(2029, 6, 7)]
  for (const d of samples) {
    const v = packDate(d)
    assert.equal(typeof v, 'number', '存的要是不是整数，JSON 里就成字符串了：' + v)
    const back = unpackDate(v)
    assert.ok(back, '解包失败：' + v)
    assert.equal(KEY(back), v, '往返不一致：' + v)
    assert.equal(back.getHours(), 0, '必须落在本地零点，否则减天数会差一天')
  }
  assert.equal(packDate(D(2027, 6, 7)), 20270607)
  // 空档 / 脏值 / 不存在的日子，全部 null，不许返回一个跳出来的 Date
  for (const bad of [0, null, undefined, '', 'abc', NaN, 20270230, 20271301, 20270600, 19990101, 21010101, 12]) {
    assert.equal(unpackDate(bad), null, '脏值没被拦住：' + bad)
  }
  assert.equal(packDate(unpackDate('20270607')), 20270607, '老存档里存成字符串也要能读回来')
  ok('6 个日期往返一致（含 2028-02-29），12 种脏值全部拒收')
}

console.log('--- 3. 年级类不看月日，直接落在该届高考那天 ---')
{
  assert.equal(packDate(pickDate('g3', NOW, 0, 1)), 20270607, '高三 = 2027-06-07')
  assert.equal(packDate(pickDate('g2', NOW, 0, 1)), 20280607, '高二 顺延一年')
  assert.equal(packDate(pickDate('g1', NOW, 11, 30)), 20290607, '高一 顺延两年，传的月日要被忽略')
  assert.equal(packDate(defaultDate('g1', NOW)), 20290607)
  assert.deepEqual([packDate(pickDate('g3', NOW)), packDate(defaultDate('g3', NOW))], [20270607, 20270607])
  // 和 datecalc.nextExam 必须完全一致，两处算法不能各说各话
  for (const g of [1, 2, 3]) {
    assert.equal(packDate(pickDate('g' + g, NOW)), packDate(nextExam(NOW, g)))
  }
  // 9 月以后算下一届
  assert.equal(packDate(pickDate('g3', D(2027, 9, 2))), 20280607, '过了 9 月还没考，就该是下一届')
  ok('高一/高二/高三 = 2029/2028/2027 年 6 月 7 日，且与 nextExam 一致')
}

console.log('--- 4. 自选类：默认落在下一个窗口里，过期自动顺延一年 ---')
{
  assert.equal(packDate(defaultDate('zk', NOW)), 20270615, '12 月设中考 -> 明年 6 月 15')
  assert.equal(packDate(defaultDate('dz', NOW)), 20270315, '12 月设单招 -> 今年过完 3 月了 -> 2027 年 3 月 15')
  assert.equal(defaultYear(NOW, 5, 15), 2027, '2026 年的 6 月已经过了')
  assert.equal(defaultYear(NOW, 11, 28), 2026, '12 月 28 号还没到，就落在今年')
  assert.equal(defaultYear(NOW, 11, 15), 2027, '12 月 15 号已经过了，顺延一年')
  assert.equal(defaultYear(D(2027, 7, 1), 5, 15), 2028, '7 月设中考 -> 后年')
  assert.equal(defaultYear(D(2027, 5, 20), 5, 15), 2027, '5 月 20 号设中考 -> 就在今年 6 月')
  // 2 月没有 30 号，要钳到月末而不是跳成 3 月
  const feb = pickDate('dz', NOW, 1, 30)
  assert.equal(packDate(feb), 20270228, '2 月 30 日必须钳成 2 月 28 日：' + packDate(feb))
  const apr = pickDate('dz', NOW, 3, 30)
  assert.equal(packDate(apr), 20270430, '4 月 30 日存在，不许被钳短')
  // 非法月退回默认月
  assert.equal(packDate(pickDate('zk', NOW, null, null)), 20270615)
  ok('默认日 6/15 与 3/15、跨年顺延、2 月钳到 28 号、缺参数退默认')
}

console.log('--- 5. 加减号：月份转圈、日子钳在当月最后一天 ---')
{
  assert.equal(stepMonth(5, 1), 6)
  assert.equal(stepMonth(5, -1), 4)
  assert.equal(stepMonth(0, -1), 11, '1 月再减回到 12 月')
  assert.equal(stepMonth(11, 1), 0, '12 月再加回到 1 月')
  assert.equal(stepMonth(undefined, 1), 1, '脏值当 1 月处理，不许出 NaN')
  assert.equal(stepMonth('3', 1), 4, '老存档里存成字符串也要能按')
  for (let m = 0; m < 12; m += 1) {
    assert.equal(stepMonth(stepMonth(m, 1), -1), m, '来回各按一下要回到原位：' + m)
    assert.equal(stepMonth(stepMonth(m, -1), 1), m, '反向也要回位：' + m)
  }
  // 日子不跨月，两头钳死
  assert.equal(stepDay(2027, 1, 28, 1), 28, '2027 年 2 月只有 28 天，按不动')
  assert.equal(stepDay(2028, 1, 29, 1), 29, '2028 是闰年，2 月有 29 号')
  assert.equal(stepDay(2027, 1, 28, -1), 27)
  assert.equal(stepDay(2027, 1, 1, -1), 1, '1 号按 - 不动')
  assert.equal(stepDay(2027, 2, 31, 1), 31, '3 月有 31 号')
  assert.equal(stepDay(2027, 7, 31, 1), 31, '8 月也有 31 号')
  assert.equal(stepDay(2027, 3, 31, 1), 30, '4 月只到 30 号，脏的 31 号要被拉回来')
  assert.equal(stepDay(2027, 0, 31, 1), 31, '1 月有 31 号')
  assert.equal(stepDay(2027, 3, undefined, 1), 2, '脏日子当 1 号算，再往前一格')
  // 连按 60 下不许跑出 1~31，也不许跨月
  for (const m of [0, 1, 2, 3, 6, 8, 11]) {
    let d = 1
    for (let i = 0; i < 60; i += 1) d = stepDay(2027, m, d, 1)
    assert.equal(d, daysInMonth(2027, m), m + ' 月连按 + 要停在当月最后一天')
    let e = 28
    for (let i = 0; i < 60; i += 1) e = stepDay(2027, m, e, -1)
    assert.equal(e, 1, m + ' 月连按 - 要停在 1 号')
  }
  // 按出来的日子喂回 pickDate，月份不能被改走（年份由 defaultYear 顺延）
  assert.equal(packDate(pickDate('dz', NOW, 1, stepDay(2027, 1, 28, 1))), 20270228)
  ok('月份 12 格转圈、日子两头钳死、连按 60 下不跨月')
}

console.log('--- 6. 首页小标题 ---')
{
  assert.equal(kickerText('g3', D(2027, 6, 7)), '距离 2027 高考')
  assert.equal(kickerText('zk', D(2027, 6, 15)), '距离 2027 中考')
  assert.equal(kickerText('dz', D(2027, 3, 15)), '距离 2027 单招')
  assert.equal(kickerText('nope', D(2027, 6, 7)), '距离 2027 高考', '脏 key 也要说得出人话')
  ok('四种叫法都对，选了中考不会弹高考那套')
}

console.log('\n全部通过：' + n + ' 组')
