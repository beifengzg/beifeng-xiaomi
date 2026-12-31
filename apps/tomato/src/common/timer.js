// 番茄钟计时引擎 —— 全部纯函数，Node 里能单测，页面只负责把结果塞给 style / text。
//
// 设计核心（解决原版"一退出全丢"）：
//   不靠"一直在跑的 setInterval"计时。真正的"还剩多少"永远用  endTime - now  现算。
//   setInterval 只负责每秒刷新屏幕数字。app 被销毁，run 里的 endTime 还在 storage 里，
//   下次打开用 align() 对齐真实时间，就能还原出"你不在的时候这段已经走完了"。
//
// run 状态机：
//   run = null                         空闲（没在计时）
//   run = { seg, round, paused, end, started }
//     paused=false  正在倒计时，end = 该段结束的纪元毫秒
//     paused=true   停在某段边界，没走；end 无意义，显示该段完整时长
//
// 段链： 专注 →(满 every 轮)→ 长休 → 专注(第1轮)
//                 └→(未满)→ 短休 → 专注(下一轮)

export function blank() {
  return {
    theme: 'mono',
    aod: 'off',
    dur: { f: 25, s: 5, l: 15 },
    every: 4,
    run: null,
    day: { date: 0, done: 0, sec: 0 }
  }
}

export function dayKey(d) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}

function durOf(st, seg) {
  const m = seg === 'focus' ? st.dur.f : (seg === 'short' ? st.dur.s : st.dur.l)
  return Math.max(1, m) * 60000
}

// 跨天：清掉今天计数；隔夜的运行段视为作废（不该跨天续跑）
export function rollDay(st, now) {
  if (!st.day) st.day = { date: 0, done: 0, sec: 0 }
  const k = dayKey(now)
  if (st.day.date !== k) st.day = { date: k, done: 0, sec: 0 }
  if (st.run && st.run.started && dayKey(new Date(st.run.started)) !== k) st.run = null
  return st
}

// 下一段是什么（只算类型和轮次，不写时间）
function nextSeg(st) {
  const r = st.run
  if (r.seg === 'focus') {
    return r.round >= st.every ? { seg: 'long', round: r.round } : { seg: 'short', round: r.round }
  }
  if (r.seg === 'short') return { seg: 'focus', round: r.round + 1 }
  return { seg: 'focus', round: 1 } // long 之后回到第 1 轮
}

// 结算刚结束的段（只有专注记账）
function credit(st, seg) {
  if (seg === 'focus') {
    st.day.done += 1
    st.day.sec += Math.max(1, st.dur.f) * 60
  }
}

// 从空闲开始一整串（第一段 = 专注 · 第 1 轮）
export function beginRun(st, now) {
  const t = now.getTime()
  st.run = { seg: 'focus', round: 1, paused: false, started: t, end: t + durOf(st, 'focus') }
  return st
}

// 从暂停继续当前段（重新给这一段一整段时间）
export function resumeRun(st, now) {
  if (!st.run) return beginRun(st, now)
  st.run.paused = false
  st.run.end = now.getTime() + durOf(st, st.run.seg)
  return st
}

export function pauseRun(st) {
  if (st.run) st.run.paused = true
  return st
}

// 前台每秒调用：当前段到点 -> 结算 + 自动进入下一段（继续跑）
// 返回 { finished, next } 或 null
export function tick(st, now) {
  if (!st.run || st.run.paused) return null
  if (now.getTime() < st.run.end) return null
  const finished = st.run.seg
  credit(st, finished)
  const nx = nextSeg(st)
  st.run.seg = nx.seg
  st.run.round = nx.round
  st.run.end = now.getTime() + durOf(st, nx.seg)
  return { finished, next: nx.seg }
}

// 跳过当前段（不记账），进入下一段并继续跑
export function skipRun(st, now) {
  if (!st.run) return null
  const finished = st.run.seg
  const nx = nextSeg(st)
  st.run.seg = nx.seg
  st.run.round = nx.round
  st.run.paused = false
  st.run.end = now.getTime() + durOf(st, nx.seg)
  return { finished, next: nx.seg, skipped: true }
}

// 打开 / 回到前台时对齐真实时间。
// 返回 { state: 'idle' | 'paused' | 'running' | 'finished', finished?, next? }
//   finished：退出期间当前段已走完 —— 只补记这一段，然后停在下一段边界等用户点继续，
//             绝不连环补（避免"离开三小时回来发现刷完了一整天"）。
export function align(st, now) {
  if (!st.run) return { state: 'idle' }
  if (st.run.paused) return { state: 'paused' }
  if (now.getTime() < st.run.end) return { state: 'running' }
  const finished = st.run.seg
  credit(st, finished)
  const nx = nextSeg(st)
  st.run.seg = nx.seg
  st.run.round = nx.round
  st.run.end = now.getTime() + durOf(st, nx.seg)
  st.run.paused = true
  return { state: 'finished', finished, next: nx.seg }
}

// 剩余毫秒（暂停 / 空闲 = 该段完整时长）
export function remainingMs(st, now) {
  if (!st.run) return durOf(st, 'focus')
  if (st.run.paused) return durOf(st, st.run.seg)
  return Math.max(0, st.run.end - now.getTime())
}

// 环进度：当前段已走百分之多少（0~100）。暂停/空闲 = 0
export function segPercent(st, now) {
  if (!st.run || st.run.paused) return 0
  const total = durOf(st, st.run.seg)
  const left = Math.max(0, st.run.end - now.getTime())
  return Math.round((1 - left / total) * 100)
}

// mm:ss，向上取整到秒（剩 0.2s 也显示 00:01，到点才归零）
export function fmtClock(ms) {
  let s = Math.ceil(ms / 1000)
  if (s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = s % 60
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r
}
