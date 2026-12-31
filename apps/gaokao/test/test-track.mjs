// 打卡模型 + 刻度盘排布 + 节日表 的纯 Node 单测。
// 跑法：node test/test-track.mjs
import assert from 'node:assert/strict'
import {
  blank, dayNo, ensureMonth, decide, syncRed, missedDays, monthView, mainLabel, todayCode,
  DONE, REST, NONE, RED_AFTER, BACK_AFTER, mockMonth
} from '../src/common/track.js'
import { dialStyles, dotStyle, dotStyleAt, CX, CY, DOT, DOT_TODAY, DOT_R } from '../src/common/arc.js'
import { HOLIDAYS, DISPLAY, nextHoliday, holidayList } from '../src/common/holidays.js'
import { daysBetween } from '../src/common/datecalc.js'

let n = 0
const ok = (label) => { n += 1; console.log('  \u2713 ' + label) }
const D = (y, m, d) => new Date(y, m - 1, d)
const S = () => blank()
const at = (mk, i) => mk.charAt(i)

// dialStyles 产出的行内串格式。宽高/圆角在 class 里，行内只有三段。
// 正则本身就把不允许的写法挡在门外：多一个分号、多一条 transform 都会解析失败。
const RE_DOT = /^left:(-?\d+)px;top:(-?\d+)px;background-color:(#[0-9a-f]{6})$/
function parseDot(st) {
  const m = RE_DOT.exec(st)
  assert.ok(m, '不是预期的行内串（小球不该带 transform / 宽高）：' + st)
  return { left: +m[1], top: +m[2], color: m[3] }
}

console.log('--- 1. 换月重开格子，连续数保留 ---')
{
  const st = S()
  st.mk = '111'; st.ds = 2026 * 100 + 11
  ensureMonth(st, D(2026, 12, 24))
  assert.equal(st.mk.length, 31, '12 月该有 31 格')
  assert.equal(st.mk, '0000000000000000000000000000000')
  assert.equal(st.ds, 2026 * 100 + 11)
  st.mk = '11'; st.ds = 2027 * 100 + 1
  ensureMonth(st, D(2027, 2, 10))
  assert.equal(st.mk.length, 28, '2027 年 2 月该有 28 格')
  st.mk = '11'; st.ds = 2028 * 100 + 1
  ensureMonth(st, D(2028, 2, 10))
  assert.equal(st.mk.length, 29, '2028 闰年 2 月该有 29 格')
  st.mk = '11'; st.ds = 2027 * 100 + 3
  ensureMonth(st, D(2027, 4, 10))
  assert.equal(st.mk.length, 30, '4 月该有 30 格')
  ok('28/29/30/31 自适应，旧数据跨月清零')
}

console.log('--- 2. 两颗按钮互斥：一下定死，第二下什么都不改 ---')
{
  const st = S()
  const d = D(2026, 12, 24)
  assert.equal(decide(st, d, DONE), true, '第一下：没动 -> 打卡')
  assert.equal(at(st.mk, 23), '1')
  assert.equal(todayCode(st, d), DONE)
  assert.equal(mainLabel(st, d), '今天已打卡')

  // 已经打了卡，再按小圆「休」必须被拒绝 —— 老版本就是在这一步把卡改成休息的
  assert.equal(decide(st, d, REST), false, '打完卡再按休息，必须返回 false')
  assert.equal(decide(st, d, DONE), false, '同一天再按打卡也一样返回 false')
  assert.equal(at(st.mk, 23), '1', '打卡是终态，不会被休息顶掉')

  const before = st.mk + '|' + st.st + '|' + st.la
  assert.equal(decide(st, d, DONE), false)
  assert.equal(decide(st, d, REST), false)
  assert.equal(st.mk + '|' + st.st + '|' + st.la, before, '锁死之后不许再改任何东西')
  assert.equal(st.st, 1, '同一天反复点只算一天')

  // 另一条路：先按休息
  const s2 = S()
  assert.equal(decide(s2, d, REST), true, '空的一下能定成休息')
  assert.equal(at(s2.mk, 23), '2')
  assert.equal(todayCode(s2, d), REST)
  assert.equal(decide(s2, d, DONE), false, '定了休息就不能再打卡')
  // 休息态大胶囊仍写「今天打卡」（它是灰的，表示"你今天没选它"）
  assert.equal(mainLabel(s2, d), '今天打卡')
  assert.equal(s2.st, 1, '休息也算动作，连续数 1')

  // 锁死不影响第二天
  const e = D(2026, 12, 25)
  assert.equal(decide(st, e, DONE), true, '第二天照常能点')
  assert.equal(at(st.mk, 24), '1')
  assert.equal(st.st, 2, '接上了要 +1')
  ok('一天只有一下能生效，两颗按钮互斥；页面靠返回 false 决定不写盘、不震动')
}

console.log('--- 3. 连续天数：断一天归 1，休息也算动作 ---')
{
  const st = S()
  decide(st, D(2026, 12, 20), DONE)
  assert.equal(st.st, 1)
  decide(st, D(2026, 12, 21), DONE)
  assert.equal(st.st, 2)
  st.mk = ''; st.ds = 0
  decide(st, D(2027, 1, 1), DONE)   // 跨月：12/21 -> 1/1，中间断了 9 天
  assert.equal(st.st, 1, '跨月断档必须归 1')

  const s2 = S()
  decide(s2, D(2026, 12, 26), REST) // 26 号直接定成休息
  assert.equal(at(s2.mk, 25), '2')
  assert.equal(s2.st, 1)
  s2.mk = ''; s2.ds = 0
  decide(s2, D(2026, 12, 27), DONE) // 27 号打卡 -> 休息日不打断连续
  assert.equal(s2.st, 2, '休息日也算动作')
  s2.mk = ''; s2.ds = 0
  decide(s2, D(2026, 12, 29), DONE) // 28 号谁都没点 -> 断
  assert.equal(s2.st, 1, '断一天必须归 1')
  s2.mk = ''; s2.ds = 0
  decide(s2, D(2026, 12, 30), DONE)
  assert.equal(s2.st, 2, '同月接续：12/29 -> 12/30')
  s2.mk = ''; s2.ds = 0
  decide(s2, D(2027, 1, 1), DONE)   // 12/31 空着 -> 断
  assert.equal(s2.st, 1, '跨年断档')
  ok('连续数只在头一天有动作时才 +1')
}

console.log('--- 4. 变红与恢复 ---')
{
  const st = S()
  const start = D(2026, 12, 10)
  decide(st, start, DONE)
  assert.equal(st.red, false)
  // 缺 5 天不红
  assert.equal(syncRed(st, D(2026, 12, 15)).red, false)
  assert.equal(missedDays(st, D(2026, 12, 15)), 5)
  // 第 6 天红
  assert.equal(syncRed(st, D(2026, 12, 16)).red, true)
  assert.equal(st.red, true)
  assert.equal(mainLabel(st, D(2026, 12, 16)), '6 天没打卡')
  // 红之后连 2 天动作还不恢复
  decide(st, D(2026, 12, 17), DONE)
  assert.equal(st.red, true)
  assert.equal(st.gr, 1)
  decide(st, D(2026, 12, 18), REST)
  assert.equal(st.gr, 2)
  assert.equal(st.red, true)
  // 第 3 天恢复
  decide(st, D(2026, 12, 19), DONE)
  assert.equal(st.red, false, '连续 3 天有动作应复位')
  assert.equal(st.gr, 0)
  assert.equal(st.st, 3, '连续数从 12/17 起重开：17/18/19 = 3')
  // 再断 6 天又要红
  st.mk = ''; st.ds = 0
  assert.equal(syncRed(st, D(2026, 12, 25)).red, true)
  assert.equal(RED_AFTER, 6)
  assert.equal(BACK_AFTER, 3)
  ok('6 天缺卡变红、3 天动作复位、可反复')
}

console.log('--- 5. 从没打过卡：不红、连续 0、不显示缺卡 ---')
{
  const st = S()
  syncRed(st, D(2026, 12, 24))
  assert.equal(st.red, false)
  assert.equal(missedDays(st, D(2026, 12, 24)), 0)
  assert.equal(mainLabel(st, D(2026, 12, 24)), '今天打卡')
  assert.equal(todayCode(st, D(2026, 12, 24)), NONE)
  const mv = monthView(st, D(2026, 12, 24))
  assert.equal(mv.total, 31)
  assert.equal(mv.done, 0)
  assert.equal(mv.rest, 0)
  assert.equal(mv.streak, 0)
  assert.equal(mv.list[0].code, NONE)
  assert.equal(mv.list[23].today, true)
  assert.equal(mv.list[24].today, false)
  ok('空状态一切归零')
}

console.log('--- 6. 月视图计数 ---')
{
  const st = S()
  st.ds = 2026 * 100 + 11
  st.mk = '1'.repeat(24) + '0'.repeat(7)
  const mv = monthView(st, D(2026, 12, 24))
  assert.equal(mv.done, 24)
  assert.equal(mv.rest, 0)
  assert.equal(mv.list.length, 31)
  assert.equal(mv.list[30].code, NONE, '未来的日子不能算进打卡数')
  st.mk = '1'.repeat(20) + '2'.repeat(4) + '0'.repeat(7)
  const mv2 = monthView(st, D(2026, 12, 24))
  assert.equal(mv2.done, 20)
  assert.equal(mv2.rest, 4)
  // 长度对不上的脏数据一律重开，不能画出一排错位格子
  st.mk = '111'
  const mv3 = monthView(st, D(2026, 12, 24))
  assert.equal(mv3.done, 0, '残缺格子串应被丢弃')
  ok('本月打卡/休息分别统计，脏数据重开')
}

console.log('--- 7. 纪元日编号跨月跨年单调 ---')
{
  assert.equal(dayNo(D(2027, 1, 1)) - dayNo(D(2026, 12, 31)), 1)
  assert.equal(dayNo(D(2028, 3, 1)) - dayNo(D(2028, 2, 28)), 2)
  assert.equal(dayNo(D(2026, 12, 24)), dayNo(D(2026, 12, 24)))
  assert.ok(dayNo(D(2026, 12, 24)) > 20000)
  ok('dayNo 可当"第几天"直接相减')
}

console.log('--- 8. 刻度小球：均分 360 度，行内只有 left/top/颜色 ---')
{
  // 真机否决记录见 §20.11、§20.12：0.2.2 用 transform-origin:5px 204px（4 根棒重启），
  // 0.2.3 改成绕自身中心旋转（4 根棒还是重启）。两版唯一的共同点就是行内串里有
  // transform:rotate()。所以现在整个第二页一个 transform 都不写，parseDot 的正则
  // 就是这道闸门 —— 谁再把 transform 塞进行内串，这里当场断言失败。
  for (const count of [28, 29, 30, 31]) {
    const colors = []
    for (let i = 0; i < count; i += 1) colors.push(i === 0 ? '#ffffff' : '#0a84ff')
    const s = dialStyles(count, colors)
    assert.equal(s.length, count)

    const first = parseDot(s[0])
    assert.equal(first.color, '#ffffff', 'colors[i] 必须原样透传')
    // 0 号在 12 点：水平居中，球心距圆心 DOT_R
    assert.equal(first.left + DOT / 2, CX)
    assert.equal(CY - (first.top + DOT / 2), DOT_R)

    const pts = []
    for (let i = 0; i < count; i += 1) {
      const d = parseDot(s[i])
      assert.equal(d.color, colors[i], '第 ' + i + ' 颗颜色串了')
      const cx = d.left + DOT / 2; const cy = d.top + DOT / 2
      pts.push([cx, cy])
      const r = Math.sqrt((cx - CX) * (cx - CX) + (cy - CY) * (cy - CY))
      assert.ok(Math.abs(r - DOT_R) < 1.5, '第 ' + i + ' 颗不在半径 ' + DOT_R + ' 上：' + r.toFixed(2))
      // 整颗球留在屏内
      assert.ok(d.left >= 0 && d.left + DOT <= 466, '第 ' + i + ' 颗出屏：left=' + d.left)
      assert.ok(d.top >= 0 && d.top + DOT <= 466, '第 ' + i + ' 颗出屏：top=' + d.top)
    }
    // 相邻两颗的弦长必须大于球直径，否则一圈糊成一坨
    let minChord = Infinity
    for (let i = 0; i < count; i += 1) {
      const a = pts[i]; const b = pts[(i + 1) % count]
      minChord = Math.min(minChord, Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2))
    }
    assert.ok(minChord > DOT + 10, '最密的 31 天都挤在一起了：弦长 ' + minChord.toFixed(1))
    // 角度单调递增，最后一颗已经绕回 12 点的左边（还差一格回到起点）
    assert.ok(pts[count - 1][0] < CX && pts[count - 1][1] < CY,
      '最后一颗没绕回 12 点左侧：' + pts[count - 1])
    assert.ok(pts[1][0] > CX && pts[1][1] < CY, '第 1 颗应在 12 点右侧：' + pts[1])
  }
  ok('28/29/30/31 颗均分一圈：无 transform、球心在 ' + DOT_R + ' 半径上、最小弦长 > ' + (DOT + 10))
}

console.log('--- 9. 四个正方向：12 / 3 / 6 / 9 点落位正确 ---')
{
  const at = (deg) => {
    const d = parseDot(dotStyle(deg, '#0a84ff'))
    return [d.left + DOT / 2, d.top + DOT / 2]
  }
  const [x12, y12] = at(0)
  const [x3, y3] = at(90)
  const [x6, y6] = at(180)
  const [x9, y9] = at(270)
  assert.ok(Math.abs(x12 - CX) < 1 && Math.abs(y12 - (CY - DOT_R)) < 1, '12 点不对：' + [x12, y12])
  assert.ok(Math.abs(x3 - (CX + DOT_R)) < 1 && Math.abs(y3 - CY) < 1, '3 点不对：' + [x3, y3])
  assert.ok(Math.abs(x6 - CX) < 1 && Math.abs(y6 - (CY + DOT_R)) < 1, '6 点不对：' + [x6, y6])
  assert.ok(Math.abs(x9 - (CX - DOT_R)) < 1 && Math.abs(y9 - CY) < 1, '9 点不对：' + [x9, y9])
  // 球的外缘不能压到贴边环（环内缘 = 226 - 14/2 = 219），也不能挤到中心大数字
  assert.ok(DOT_R + DOT / 2 < 219 - 8, '外缘离环太近：' + (DOT_R + DOT / 2))
  assert.ok(DOT_R - DOT / 2 > 120, '内缘压到中心数字了：' + (DOT_R - DOT / 2))
  ok('四个正方向落位准确，球覆盖 r=' + (DOT_R - DOT / 2) + '~' + (DOT_R + DOT / 2) + '，环和中心数字都不碰')
}

console.log('--- 10. 节日表：2027 按国办通知，取下一个未关闭的 ---')
{
  const now = D(2026, 12, 24)
  const h = nextHoliday(now, {}, daysBetween)
  assert.equal(h.name, '元旦')
  assert.equal(h.gap, 8, '12/24 -> 1/1 应是 8 天')
  assert.equal(DISPLAY[h.key], '元旦')
  // 关掉元旦 -> 跳到春节（2027-02-05 除夕）
  const h2 = nextHoliday(now, { yuandan: true }, daysBetween)
  assert.equal(h2.name, '春节')
  assert.equal(h2.gap, daysBetween(now, D(2027, 2, 5)))
  // 全关掉 -> null，那一行整行消失
  const allOff = {}
  for (const x of HOLIDAYS) allOff[x.key] = true
  assert.equal(nextHoliday(now, allOff, daysBetween), null)
  assert.equal(nextHoliday(D(2028, 1, 2), allOff, daysBetween), null)
  // 已经过去的节日不能被选中
  const h3 = nextHoliday(D(2027, 6, 30), {}, daysBetween)
  assert.equal(h3.name, '中秋')
  assert.equal(holidayList(2027).length, 7)
  assert.equal(holidayList(2028).length, 5)
  assert.equal(holidayList(2026).length, 0)
  ok('7 个 2027 节日 + 关闭表 + 过期跳过全部正确')
}

console.log('--- 11. 测试包假数据：打卡过半、断两次、不踩 storage 字段 ---')
{
  const now = D(2026, 12, 24)
  const st = mockMonth(blank(), now)
  assert.equal(st.mk.length, 31, '格子长度必须等于当月天数，否则 ensureMonth 会把它清掉')
  assert.equal(st.ds, 2026 * 100 + 11)
  const mv = monthView(st, now)
  assert.equal(mv.done, 20, '要"打卡 20 多天"：实得 ' + mv.done)
  assert.equal(mv.rest, 2)
  assert.ok(mv.done > mv.total / 2, '小球得过半')
  // 过去的时间里正好断两次
  let gaps = 0
  for (let i = 0; i < now.getDate(); i += 1) if (mv.list[i].code === NONE) gaps += 1
  assert.equal(gaps, 2, '中间要断两次：实得 ' + gaps)
  // 未来全是空格
  for (let i = now.getDate(); i < mv.total; i += 1) assert.equal(mv.list[i].code, NONE)
  assert.notEqual(mv.list[23].code, NONE, '今天那颗不能是空的')
  assert.equal(mv.streak, 7, '17 号断，18~24 连续：实得 ' + mv.streak)
  assert.equal(mv.red, false, '假数据不能顺手把变红状态也触发出来')
  assert.equal(missedDays(st, now), 0)
  assert.equal(mainLabel(st, now), '今天已打卡')
  // 换个短月份别炸：2 月 15 号，格子还是 28 格
  const feb = mockMonth(blank(), D(2027, 2, 15))
  assert.equal(feb.mk.length, 28)
  assert.equal(monthView(feb, D(2027, 2, 15)).total, 28)
  // 月初只有 1 天：断点不许落在今天，格子长度照样对得上
  const one = mockMonth(blank(), D(2027, 1, 1))
  assert.equal(one.mk.length, 31)
  assert.notEqual(one.mk.charAt(0), '0', '1 号那天不能是空的')
  assert.equal(one.st, 1)
  // 6 号刚够开演：断点最远只能到 5 号
  const six = mockMonth(blank(), D(2027, 1, 6))
  assert.equal(six.mk.length, 31)
  assert.notEqual(six.mk.charAt(5), '0', '今天不能是断档')
  const sixmv = monthView(six, D(2027, 1, 6))
  assert.equal(sixmv.done + sixmv.rest + 2, 6, '6 号前该是 2 断 + 2 休 + 其余打卡')
  assert.equal(six.st, 2, '5、6 连着，4 号断')
  ok('20 打卡 / 2 休息 / 2 断档，月初和短月份都不越界')
}

console.log('--- 12. 今天那颗放大：球心不偏、不出屏、不压邻座 ---')
{
  // 今天单独一个 class（.dot-today，26px），位置由 dotStyleAt 给。
  // 这里锁两件事：放大以后圆心还落在原来那一格上，而且大球不会捅出屏幕或糊到邻座。
  for (const count of [28, 29, 30, 31]) {
    const colors = []
    for (let i = 0; i < count; i += 1) colors.push('#0a84ff')
    const small = dialStyles(count, colors)
    for (let i = 0; i < count; i += 1) {
      const a = parseDot(small[i])
      const b = parseDot(dotStyleAt(i, count, '#ffffff', DOT_TODAY))
      assert.equal(b.color, '#ffffff', 'colors 没透传')
      const ax = a.left + DOT / 2; const ay = a.top + DOT / 2
      const bx = b.left + DOT_TODAY / 2; const by = b.top + DOT_TODAY / 2
      assert.ok(Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1,
        count + ' 天第 ' + i + ' 颗放大后球心偏了：' + [ax, ay] + ' -> ' + [bx, by])
      assert.ok(b.left >= 0 && b.left + DOT_TODAY <= 466, '放大后左右出屏：left=' + b.left)
      assert.ok(b.top >= 0 && b.top + DOT_TODAY <= 466, '放大后上下出屏：top=' + b.top)
    }
  }
  // 最密的 31 天：今天那颗和邻座的半径之和必须小于相邻弦长
  const s31 = dialStyles(31, new Array(31).fill('#0a84ff'))
  const q0 = parseDot(s31[0]); const q1 = parseDot(s31[1])
  const chord = Math.sqrt((q0.left - q1.left) ** 2 + (q0.top - q1.top) ** 2)
  assert.ok(chord > (DOT + DOT_TODAY) / 2, '今天那颗会压到邻座：弦长 ' + chord.toFixed(1))
  ok('26px 的今天球心不偏、不出屏，31 天时弦长 ' + chord.toFixed(0) + ' > 半径和 ' + (DOT + DOT_TODAY) / 2)
}

console.log('\n全部通过：' + n + ' 组')
