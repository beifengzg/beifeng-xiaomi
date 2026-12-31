// 刻度盘的排布数学。放一个文件里是为了能在 Node 里单测，
// 页面（index.ux）只负责把这里算出来的字符串塞给 style。
//
// 角度约定：a = 0 表示 12 点，顺时针增大。
// 坐标：x = cx + r·cos((a-90)·π/180)，y = cy + r·sin((a-90)·π/180)
//
// 这里**只用 left/top 摆位，一个 transform 都不写**。
// 两版真机实测：不管轴心在圆心（transform-origin:5px 204px）还是绕自身中心，
// 只要行内 style 串里出现 transform:rotate()，S3 滑到那一页就重启。见 §20.11、§20.12。
// 所以刻度从"放射短棒"改成"同尺寸小球 + 颜色表示状态"。

export const CX = 233
export const CY = 233

// 小球直径。所有球一模一样大，状态只靠颜色区分 —— 尺寸一致才能共用一个 class，
// 行内只剩 left/top/background-color 三段，是 LVGL 最不会出问题的组合。
export const DOT = 18
// 「今天」那颗的直径。31 天一圈时相邻球心距 38px，
// 26 和 18 半径相加才 22，大一档也不会跟邻座贴上
export const DOT_TODAY = 26
// 球心所在半径。真机实拍量出来的：progress 的 radius 是**外缘**，描边 14 往里画，
// 所以环（radius 226，描边 14）实际占 212~226，内缘是 212 不是 219。
// 18 的球覆盖 180~198（离环 14px），今天那颗 26 的球覆盖 176~202（离环 10px），
// 都不再贴着环（之前 202 时今天那颗外沿 215 直接压进环里，真机看就是糊成一坨）
export const DOT_R = 189

// 返回行内 style 串。宽高和圆角在 class 里，这里只给位置和颜色。
// size 默认 18；只有「今天」那颗传 26，用来在纯颜色之外再多一档区分。
// 位置按各自直径回退居中，所以不管多大，圆心始终落在 DOT_R 那个圈上。
export function dotStyle(deg, color, size) {
  const d = size || DOT
  const rad = (deg - 90) * Math.PI / 180
  const x = CX + DOT_R * Math.cos(rad)
  const y = CY + DOT_R * Math.sin(rad)
  return 'left:' + Math.round(x - d / 2) + 'px;top:' + Math.round(y - d / 2) +
    'px;background-color:' + color
}

// 今天那颗：角度算法跟 dialStyles 完全一致（含同样的三位小数取整），
// 保证放大以后球心不偏，还占着它那一天原本的位置
export function dotStyleAt(i, count, color, size) {
  return dotStyle(Math.round((360 / count) * i * 1000) / 1000, color, size)
}

// 一个月一圈：count 个球均分 360 度，colors[i] 是第 i 天的颜色。
export function dialStyles(count, colors) {
  const out = []
  const step = 360 / count
  for (let i = 0; i < count; i += 1) {
    out.push(dotStyle(Math.round(step * i * 1000) / 1000, colors[i]))
  }
  return out
}

// 庆祝页刻度圈：count 个小点均分一圈，半径 r、点径 size、颜色 color。
// phase 是起点相位（0~1 个步长），用来做"打卡/休息两页点空对调"。
// 同样只用 left/top，绝不写 transform —— 见 §20.11、§20.12。
export function ringDotStyles(count, r, size, color, phase) {
  const out = []
  const step = 360 / count
  const off = (phase || 0) * step
  for (let i = 0; i < count; i += 1) {
    const deg = Math.round((step * i + off) * 1000) / 1000
    const rad = (deg - 90) * Math.PI / 180
    const x = CX + r * Math.cos(rad)
    const y = CY + r * Math.sin(rad)
    out.push('left:' + Math.round(x - size / 2) + 'px;top:' + Math.round(y - size / 2) + 'px;background-color:' + color)
  }
  return out
}
