// 存储层。整个应用只有一个 JSON blob（key = 'v2'），一次读、一次写。
// @system.storage 全异步，首帧之后才回，所以页面必须先用默认值渲染，回调到了再刷。
//
// 字段（都是短名，写在 flash 里省字节）：
//   theme  主题名，见 palette.js
//   off    { 节日key: true } 关掉不看的节日
//   mk     当月格子串，一位一天，'0' 没动 / '1' 打卡 / '2' 休息
//   ds     月份戳 year*100+month，跟当前月不一致就重开格子
//   st     连续天数（打卡或休息都算动作）
//   la     最后一次动作的纪元日编号（见 track.dayNo）
//   gr     变红之后连续有动作的天数，满 3 天复位
//   red    是否处于缺卡变红状态
//   g      目标类型，见 goal.js（zk / g1 / g2 / g3 / dz）
//   d      目标日期，打包成 20270607 这样的 8 位整数；0 = 还没设过目标
//   gk     自动弹开屏祝福的那一天（纪元日编号），用来做到那天只弹一次

import storage from '@system.storage'
import { blank } from './track.js'

const KEY = 'v2'

export { blank }

// 引擎不确定支持 Object.assign，这里手写字段合并
function fill(base, src) {
  const keys = ['theme', 'off', 'mk', 'ds', 'st', 'la', 'gr', 'red', 'g', 'd', 'gk']
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i]
    if (src[k] !== undefined && src[k] !== null) base[k] = src[k]
  }
  return base
}

// 读不到、读坏了一律给默认值，绝不让页面拿到 undefined。
// done(st, err)：err 空串 = 一切正常；nokey / badjson / fail 说明这份档其实是空的，
// 页面可以据此提示，免得「每次打开都跳设置页」这种事只能靠猜。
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
          console.warn('[gaokao] storage not an object, reset')
          done(blank(), 'badjson')
          return
        }
        done(fill(blank(), v), '')
      } catch (e) {
        console.warn('[gaokao] bad storage json, reset')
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
