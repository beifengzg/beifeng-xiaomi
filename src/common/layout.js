// 背诵 / 测试两页共用的排版表。
//
// 字号只按长度分档，档位表来自 tools/measure-font.mjs：拿 2380 条真实数据在
// headless Chrome 里逐条量 100px 参考字号下的实际宽度，再反推「这一档里最宽的
// 那条也不会顶破 288 槽宽」的最大字号。所以同一档内换任何词，行高都不变，
// 槽位可以钉死 —— 这就是「字不跳」的全部机制。
//
// 槽位几何（466 圆屏，环内缘 220，弧钮内缘 158）：
//   kicker  125,48  216x24   周期 / 第几天
//   sub     113,74  240x22   计数、剩余、长按提示
//   word     89,100 288x84   单词
//   pos     153,186 160x24   词性（被长按回执借用）
//   rec      89,210 288x82   「背这个意思」
//   弧钮     左 22,228 191x211 / 右 253,228 191x211（tools/make-arcs.py 打的）
// 最宽一行 288 的底边到 y=292，角点半径 155.6 < 弧带内缘 158，不撞。

import { WORD_PX, REC_PX } from '../data/size.js'

export function wordPx(len) {
  return len <= 6 ? WORD_PX[0] : len <= 8 ? WORD_PX[1] : len <= 11 ? WORD_PX[2] : WORD_PX[3]
}

export function recPx(len) {
  return len <= 4 ? REC_PX[0] : len <= 6 ? REC_PX[1] : len <= 8 ? REC_PX[2] : len <= 11 ? REC_PX[3] : REC_PX[4]
}
