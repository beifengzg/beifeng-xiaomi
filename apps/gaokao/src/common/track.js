// 打卡模型。同样保持纯函数，方便在 Node 里单测。
//
// 一天只有三种状态：
//   0 = 没动过（这天压根没进统计）
//   1 = 打卡
//   2 = 休息
//
// v0.3 起改成**两颗按钮各自一下定死**：大胶囊=打卡，小圆=休息。
// 谁按下去都是终态，另一颗立刻灰掉，再点什么都不发生。
// 老规矩是一颗按钮走 没动 -> 打卡 -> 休息 三态，结果"手贱第二下"会把已经打好的卡
// 改成休息，而休息撤不回。惩罚最重的操作偏偏最容易误触，所以拆成两颗。
// 没有撤销入口：这么大一颗按钮按错了，就当他真想休息一天。
//
// 连续(streak)：只要头一天有动作（打卡或休息都算）就 +1，断一天归 1。
// 变红(red)：距最后一次动作满 6 天 -> 红；红之后连续 3 天有动作 -> 复位。
// 应用切后台就停，所以「变红」只在打开应用的瞬间结算一次。

export const NONE = 0
export const DONE = 1
export const REST = 2

export const RED_AFTER = 6   // 缺卡多少天变红
export const BACK_AFTER = 3  // 红几天有动作后恢复

// 一个都没设置过的初始状态。放这里（纯函数文件）而不是 store.js，
// 是因为 store.js 要 import @system.storage，单测在 Node 里跑不动。
export function blank() {
  return {
    theme: 'blue',
    off: {},
    mk: '',
    ds: 0,
    st: 0,
    la: 0,
    gr: 0,
    red: false,
    // 目标。d = 0 表示还没设过，首页看到 0 就弹一次选择页
    g: 'g3',
    d: 0,
    // gk：上一次「自动弹开屏祝福」是哪一天（UTC 纪元日编号）。
    // 节日、里程碑都只在特定某一天弹，所以按天去重就等于按事件去重：
    // 到那天第一次打开弹一次，关掉以后当天再进应用就安静了。
    gk: 0
  }
}

// 统一的「第几天」标尺：UTC 纪元日编号，跨月跨年都不会错
export function dayNo(date) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
}

function monthKey(date) {
  return date.getFullYear() * 100 + date.getMonth()
}

function blankCells(date) {
  const total = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  let s = ''
  for (let i = 0; i < total; i += 1) s += '0'
  return s
}

// 换月了就重开一张格子表，连续数 / 变红状态跨月保留
export function ensureMonth(st, now) {
  const key = monthKey(now)
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  let cells = typeof st.mk === 'string' ? st.mk : ''
  if (st.ds !== key || cells.length !== total) {
    cells = blankCells(now)
    st.ds = key
    st.mk = cells
  }
  return cells
}

// 今天做了个决定：kind 传 DONE 或 REST。
// 返回 true = 这次真的写进去了；返回 false = 今天已经定过了，什么都没改。
// 一旦定了就是终态，打卡和休息之间不能来回，也不给撤销。
export function decide(st, now, kind) {
  const cells = ensureMonth(st, now)
  const i = now.getDate() - 1
  if (cells.charAt(i) !== '0') return false
  const arr = cells.split('')
  arr[i] = kind === REST ? '2' : '1'
  st.mk = arr.join('')

  const d = dayNo(now)
  if (st.la !== d) {
    // 今天第一次留下动作：连续数按「头一天有没有动作」决定接不接
    st.st = st.la && d - st.la === 1 ? (st.st || 0) + 1 : 1
    if (st.red) st.gr = st.la && d - st.la === 1 ? (st.gr || 0) + 1 : 1
    st.la = d
  }
  if (st.red && st.gr >= BACK_AFTER) {
    st.red = false
    st.gr = 0
  }
  return true
}

// 打开页面时结算一次「是不是该变红了」
export function syncRed(st, now) {
  ensureMonth(st, now)
  if (!st.la) return st
  const gap = dayNo(now) - st.la
  if (!st.red && gap >= RED_AFTER) {
    st.red = true
    st.gr = 0
  } else if (st.red && gap === 0 && st.gr >= BACK_AFTER) {
    st.red = false
    st.gr = 0
  }
  return st
}

// 已经缺卡几天（没打过卡时返回 0，界面就不显示这一行）
export function missedDays(st, now) {
  if (!st.la) return 0
  const g = dayNo(now) - st.la
  return g > 0 ? g : 0
}

// 第二页要的整月视图
export function monthView(st, now) {
  const cells = ensureMonth(st, now)
  const total = cells.length
  const today = now.getDate()
  const list = []
  let done = 0
  let rest = 0
  for (let i = 0; i < total; i += 1) {
    const code = cells.charAt(i) === '2' ? REST : (cells.charAt(i) === '1' ? DONE : NONE)
    if (code === DONE) done += 1
    if (code === REST) rest += 1
    list.push({ day: i + 1, code, today: (i + 1) === today })
  }
  return { list, total, done, rest, today, streak: st.st || 0, red: !!st.red }
}

// 今天的状态码
export function todayCode(st, now) {
  const cells = typeof st.mk === 'string' ? st.mk : ''
  const c = cells.charAt(now.getDate() - 1)
  return c === '1' ? DONE : (c === '2' ? REST : NONE)
}

// 只给 test/render-preview.mjs 画对照图用：往 st 里灌一份本月假数据 ——
// 到今天为止打卡约 20 天、休息 2 天、中间断 2 次，剩下的是空格。只改内存对象，不碰 storage。
// 页面里没有任何地方调它（v0.2.7 就删掉了 MOCK 开关），留着是因为换月/断档这些形状
// 只有假数据才能一次摆全，真机上格子里永远是用户自己的记录。
export function mockMonth(st, now) {
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const t = Math.min(now.getDate(), total)
  const cells = []
  for (let i = 1; i <= total; i += 1) cells.push(i <= t ? '1' : '0')
  // 月初头几天就别演了，断点会撞到今天那颗球上
  if (t >= 6) {
    // 断两次：这个月过了三成半、过了七成二的地方。上限压在 t-1，今天不能是空的
    const pick = (f) => Math.max(1, Math.min(t - 1, Math.round(t * f)))
    for (const g of [pick(0.35), pick(0.72)]) cells[g - 1] = '0'
    // 两个休息日
    for (const r of [pick(0.18), pick(0.55)]) {
      if (cells[r - 1] === '1') cells[r - 1] = '2'
    }
  }
  st.mk = cells.join('')
  st.ds = now.getFullYear() * 100 + now.getMonth()
  st.red = false
  st.gr = 0
  // 最后一次动作就在今天，免得顺手把「6 天没打卡」那套红色状态也触发出来
  st.la = dayNo(now)
  // 连续数：从今天往回数，撞到第一个空就停
  let s = 0
  for (let i = t - 1; i >= 0; i -= 1) {
    if (cells[i] === '0') break
    s += 1
  }
  st.st = s
  return st
}

// 大胶囊的文案。休息态下这颗是灰的，写「今天打卡」表示"你今天没选它"
export function mainLabel(st, now) {
  const gap = missedDays(st, now)
  if (st.red && gap > 0) return gap + ' 天没打卡'
  return todayCode(st, now) === DONE ? '今天已打卡' : '今天打卡'
}

// 小圆永远是那个「休」字，状态只靠颜色和描边说
