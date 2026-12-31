// 计时引擎单测。跑法：node /data/vela-tomato/test/test-timer.mjs
import {
  blank, beginRun, resumeRun, pauseRun, tick, skipRun, align,
  remainingMs, segPercent, fmtClock, rollDay, dayKey
} from '../src/common/timer.js'

let pass = 0, fail = 0
function ok(name, cond) {
  if (cond) { pass++; }
  else { fail++; console.log('  ✗ ' + name) }
}
const MIN = 60000
const at = (ms) => new Date(ms)

// ---- 默认值 ----
const b = blank()
ok('blank theme mono', b.theme === 'mono')
ok('blank dur 25/5/15', b.dur.f === 25 && b.dur.s === 5 && b.dur.l === 15)
ok('blank every 4', b.every === 4)
ok('blank run null', b.run === null)

// ---- beginRun ----
let st = blank()
beginRun(st, at(0))
ok('begin seg focus', st.run.seg === 'focus')
ok('begin round 1', st.run.round === 1)
ok('begin not paused', st.run.paused === false)
ok('begin end = 25min', st.run.end === 25 * MIN)

// ---- tick 未到点 ----
ok('tick before end null', tick(st, at(24 * MIN)) === null)
ok('tick before end 不记账', st.day.done === 0)

// ---- tick 到点：专注 -> 短休，记账 ----
let ev = tick(st, at(25 * MIN))
ok('focus finished', ev && ev.finished === 'focus' && ev.next === 'short')
ok('focus credited', st.day.done === 1 && st.day.sec === 25 * 60)
ok('now short', st.run.seg === 'short' && st.run.round === 1)

// ---- 短休 -> 下一轮专注 ----
ev = tick(st, at(25 * MIN + 5 * MIN))
ok('short finished -> focus', ev.finished === 'short' && ev.next === 'focus')
ok('round advanced to 2', st.run.round === 2)
ok('short 不记账', st.day.done === 1)

// ---- 跑满 4 轮 -> 长休 ----
st = blank(); beginRun(st, at(0))
let t = 0
const chain = []
for (let i = 0; i < 8; i++) {
  t += (st.run.seg === 'focus' ? st.dur.f : st.run.seg === 'short' ? st.dur.s : st.dur.l) * MIN
  const e = tick(st, at(t))
  chain.push(e.finished + '>' + e.next)
}
// 期望：f>s, s>f, f>s, s>f, f>s, s>f, f>LONG, long>focus
ok('R1 f>s', chain[0] === 'focus>short')
ok('R1 s>f(r2)', chain[1] === 'short>focus')
ok('R2 f>s', chain[2] === 'focus>short')
ok('R3 f>s', chain[4] === 'focus>short')
ok('R4 f>long', chain[6] === 'focus>long')
ok('long>focus', chain[7] === 'long>focus')
ok('4 轮后回到 r1', st.run.round === 1)
ok('4 个专注记账', st.day.done === 4)

// ---- skip 不记账 ----
st = blank(); beginRun(st, at(0))
const before = st.day.done
const sk = skipRun(st, at(10 * MIN))
ok('skip focus->short', sk.finished === 'focus' && sk.next === 'short')
ok('skip 不记账', st.day.done === before)
ok('skip 继续跑(未暂停)', st.run.paused === false)

// ---- align：退出还能记录 ----
st = blank(); beginRun(st, at(0))
// 退出，10 分钟后回来（未到点）-> running
ok('align running', align(st, at(10 * MIN)).state === 'running')
// 退出，30 分钟后回来（专注段已过点）-> finished，补记一次并停在短休边界
st = blank(); beginRun(st, at(0))
const a = align(st, at(30 * MIN))
ok('align finished', a.state === 'finished' && a.finished === 'focus' && a.next === 'short')
ok('align 补记一次', st.day.done === 1)
ok('align 停在边界(暂停)', st.run.paused === true)
// 关键：不会连环补。再 align 一次（已暂停）不会又 +1
const a2 = align(st, at(200 * MIN))
ok('align 不连环补', a2.state === 'paused' && st.day.done === 1)
// 暂停态 resume 继续
resumeRun(st, at(200 * MIN))
ok('resume 后继续跑', st.run.paused === false && st.run.seg === 'short')

// ---- 剩余时间 / 进度 ----
st = blank(); beginRun(st, at(0))
ok('running remaining', remainingMs(st, at(5 * MIN)) === 20 * MIN)
ok('paused remaining = 整段', (pauseRun(st), remainingMs(st, at(5 * MIN)) === 25 * MIN))
ok('idle remaining = focus', ((st.run = null), remainingMs(st, at(0)) === 25 * MIN))
st = blank(); beginRun(st, at(0))
ok('segPercent 已走80%', segPercent(st, at(20 * MIN)) === 80)
ok('segPercent idle 0', ((st.run = null), segPercent(st, at(0)) === 0))

// ---- fmtClock ----
ok('fmt 25:00', fmtClock(25 * MIN) === '25:00')
ok('fmt 00:05', fmtClock(5000) === '00:05')
ok('fmt 00:00', fmtClock(0) === '00:00')
ok('fmt 向上取整', fmtClock(500) === '00:01')
ok('fmt 09:22', fmtClock((9 * 60 + 22) * 1000) === '09:22')

// ---- rollDay 跨天 ----
const d1 = new Date(2026, 11, 24, 10, 0, 0) // 12-24
const d2 = new Date(2026, 11, 25, 9, 0, 0)  // 12-25
st = blank(); st.day = { date: dayKey(d1), done: 3, sec: 75 * 60 }; beginRun(st, d1)
rollDay(st, d2)
ok('跨天清计数', st.day.done === 0 && st.day.sec === 0)
ok('跨天作废隔夜 run', st.run === null)
ok('跨天 date 更新', st.day.date === dayKey(d2))

console.log('\ntimer: ' + pass + ' passed, ' + fail + ' failed')
process.exit(fail ? 1 : 0)
