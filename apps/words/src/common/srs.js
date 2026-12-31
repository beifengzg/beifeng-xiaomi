// 排期算法。纯函数，不碰 @system.storage，可以在 Node 里直接单测。
//
// 一个词只有两样状态要存：stage（第几轮）和 lastDay（上次动它的日子）。
// 下次哪天到期是推出来的：due = lastDay + GAP[stage]。
// 这样每词只花 3 个字符，2380 词共 7140 字符，不用另外存到期日。
//
// stage 语义：
//   0  从没碰过（新词）
//   1  刚学过 / 刚答错，明天再来
//   2..6  正常递增
//   7  只有 ★ 重点词会到这一档，30 天后再过一遍
//
// 答错一律回到 stage 1，间隔重新从 1 天开始。

export const GAP = [0, 1, 2, 4, 7, 15, 30, 60]
export const STAGE_MAX = 6
export const STAGE_STAR = 7

// 一个词下次该出现的日编号（相对 epoch）。stage 0 表示还没学，不参与排期
export function dueDay(stage, lastDay, star) {
  if (stage <= 0) return -1
  if (stage >= STAGE_MAX && star) return lastDay + GAP[STAGE_STAR]
  return lastDay + GAP[stage]
}

export function isDue(stage, lastDay, today, star) {
  const d = dueDay(stage, lastDay, star)
  return d >= 0 && d <= today
}

// 答对了：往上走一档，★ 词允许多走一档到 7
export function nextStage(stage, star) {
  if (stage <= 0) return 1
  if (stage >= STAGE_MAX) return star ? STAGE_STAR : STAGE_MAX
  if (stage === STAGE_STAR) return STAGE_STAR
  return stage + 1
}

// 答错了：回到 1，明天重来
export function wrongStage() {
  return 1
}

// 界面上要说的「下次几天后」
export function gapLabel(stage, star) {
  const s = stage >= STAGE_MAX && star ? STAGE_STAR : stage
  const g = GAP[s] || GAP[STAGE_MAX]
  return g
}

// 给「复习 · 第 N 天」那行小字用：这个词已经隔了几天
export function sinceLabel(lastDay, today) {
  const n = today - lastDay
  if (n <= 0) return '今天'
  if (n === 1) return '第 2 天'
  return '第 ' + (n + 1) + ' 天'
}

// 进度串编解码：每词 3 字符 = stage + lastDay(base36 两位)
const B36 = '0123456789abcdefghijklmnopqrstuvwxyz'

export function encodeProgress(stages, lasts) {
  let out = ''
  for (let i = 0; i < stages.length; i += 1) {
    const l = lasts[i] < 0 ? 0 : lasts[i]
    out += String(stages[i]) + B36[Math.floor(l / 36) % 36] + B36[l % 36]
  }
  return out
}

export function decodeProgress(str, stages, lasts) {
  for (let i = 0; i < stages.length; i += 1) {
    const off = i * 3
    if (off + 2 >= str.length) break
    stages[i] = str.charCodeAt(off) - 48
    lasts[i] = B36.indexOf(str[off + 1]) * 36 + B36.indexOf(str[off + 2])
  }
}

// 生词本：每词 1 字符
export function encodeMarks(bits) {
  let out = ''
  for (let i = 0; i < bits.length; i += 1) out += bits[i] ? '1' : '0'
  return out
}

export function decodeMarks(str, bits) {
  for (let i = 0; i < bits.length; i += 1) bits[i] = str[i] === '1' ? 1 : 0
}
