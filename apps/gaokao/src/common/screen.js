// 屏幕形状与尺寸探测。
// 思路来自 klikband (ashafizullah/klikband, MIT) 的 screen.js。
//
// 两个必须防的坑：
// 1. device.getInfo 是异步的，而且可能永不回调 -> 用超时兜底，不能阻塞首屏
// 2. screenShape 需要 APILevel 3，老固件不返回 -> 用「宽 == 高」兜底判圆屏

import device from '@system.device'

const FALLBACK = { width: 466, height: 466, round: true, ready: false }

let cached = null

export function normalize(info) {
  const width = info && info.screenWidth ? info.screenWidth : FALLBACK.width
  const height = info && info.screenHeight ? info.screenHeight : FALLBACK.height
  const round = info && info.screenShape
    ? info.screenShape === 'circle'
    : width === height
  return { width, height, round, ready: true }
}

export function loadScreen(done) {
  if (cached) {
    done(cached)
    return
  }
  let settled = false
  const finish = (s) => {
    if (settled) return
    settled = true
    cached = s
    done(s)
  }
  // getInfo 异常时不能永久阻塞布局，按圆屏 466 继续
  setTimeout(() => finish(FALLBACK), 800)
  try {
    device.getInfo({
      success: (info) => finish(normalize(info)),
      fail: () => finish(FALLBACK)
    })
  } catch (e) {
    finish(FALLBACK)
  }
}
