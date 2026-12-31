// 存储层。整个应用只有一个 JSON blob（key = 'p1'），一次读、一次写。
// @system.storage 全异步，首帧之后才回，所以页面必须先用默认值渲染，回调到了再刷。
//
// 字段（短名，写 flash 省字节）：
//   theme  主题名，见 palette.js
//   aod    AOD 画面：'off' 关 / 'hollow' 空心数字 / 'ring' 纯环
//   dur    { f, s, l } 专注 / 短休 / 长休 分钟
//   every  每几轮一次长休
//   run    运行段（见 timer.js），null = 空闲
//   day    { date, done, sec } 今日计数

import storage from '@system.storage'
import { blank } from './timer.js'

const KEY = 'p1'

export { blank }

function num(v, d) {
  const n = Number(v)
  return isFinite(n) && n > 0 ? Math.round(n) : d
}

// 引擎不确定支持 Object.assign，这里手写字段合并 + 形状兜底，
// 绝不让页面拿到 undefined 或坏结构。
function fill(base, src) {
  if (typeof src.theme === 'string') base.theme = src.theme
  if (src.aod === 'off' || src.aod === 'hollow' || src.aod === 'ring') base.aod = src.aod
  if (src.dur && typeof src.dur === 'object') {
    base.dur = { f: num(src.dur.f, 25), s: num(src.dur.s, 5), l: num(src.dur.l, 15) }
  }
  base.every = num(src.every, 4)
  if (src.day && typeof src.day === 'object') {
    base.day = { date: num(src.day.date, 0), done: num(src.day.done, 0), sec: num(src.day.sec, 0) }
    if (base.day.date === 0) { base.day.done = 0; base.day.sec = 0 }
  }
  // run 只在形状对的时候才认，否则退回空闲（宁可不恢复，也别画崩）
  const r = src.run
  if (r && typeof r === 'object' && (r.seg === 'focus' || r.seg === 'short' || r.seg === 'long')) {
    base.run = {
      seg: r.seg,
      round: num(r.round, 1),
      paused: !!r.paused,
      started: num(r.started, 0),
      end: num(r.end, 0)
    }
  } else {
    base.run = null
  }
  return base
}

// done(st, err)：err 空串 = 正常；nokey / badjson / fail = 这份档其实是空的
export function load(done) {
  storage.get({
    key: KEY,
    success: (data) => {
      if (!data) {
        done(blank(), 'nokey')
        return
      }
      try {
        const v = typeof data === 'string' ? JSON.parse(data) : data
        if (!v || typeof v !== 'object') {
          console.warn('[tomato] storage not an object, reset')
          done(blank(), 'badjson')
          return
        }
        done(fill(blank(), v), '')
      } catch (e) {
        console.warn('[tomato] bad storage json, reset')
        done(blank(), 'badjson')
      }
    },
    fail: () => done(blank(), 'fail')
  })
}

export function save(st, done) {
  const cb = typeof done === 'function' ? done : function () {}
  let text = ''
  try {
    text = JSON.stringify(st)
  } catch (e) {
    cb(false)
    return
  }
  if (!text) {
    cb(false)
    return
  }
  storage.set({
    key: KEY,
    value: text,
    success: () => cb(true),
    fail: () => cb(false)
  })
}
