// 主题令牌。整套结构照搬 klikband (ashafizullah/klikband, MIT) 的
// src/common/screen.js 里 CLOCK_THEME_ORDER / CLOCK_THEMES。
// 本应用把默认色改成静蓝 —— 第二页的刻度棒要和「今天」的纯白区分开，
// 素白(mono) 那套强调色是接近纯白的，当默认值会看不出今天。
//
// 设置页那六个点直接循环这套 ORDER，换色不需要重新编译。
//
// 本文件刻意不 import 任何 @system 模块：既能在 Node 里跑单测，
// 也让 storage 依赖只集中在 store.js 一处（aiot build 会扫全部 .js 收集 feature）。

export const ORDER = ['blue', 'mono', 'orange', 'gold', 'green']

export const THEMES = {
  blue: {
    name: '靛蓝',
    accent: '#2563eb', heroTrack: '#123a63', soft: '#93b4fb',
    ringTrack: 'rgba(37,99,235,0.18)'
  },
  mono: {
    name: '黑白',
    accent: '#f2f2f5', heroTrack: '#48484a', soft: '#9a9aa2',
    ringTrack: 'rgba(255,255,255,0.12)'
  },
  orange: {
    name: '橙',
    accent: '#f97316', heroTrack: '#5c2f0f', soft: '#fdba74',
    ringTrack: 'rgba(249,115,22,0.16)'
  },
  gold: {
    name: '黄',
    accent: '#f5b301', heroTrack: '#5c460f', soft: '#fbd66b',
    ringTrack: 'rgba(245,179,1,0.16)'
  },
  green: {
    name: '绿',
    accent: '#12a06b', heroTrack: '#0f4a37', soft: '#6ee7b7',
    ringTrack: 'rgba(18,160,107,0.16)'
  }
}

// 中性层：跟主题无关，换肤时不动
export const INK = {
  bg: '#000000',
  card: '#1c1c1e',
  chip: '#2c2c2e',
  text: '#ffffff',
  gray: '#8e8e93',
  dim: '#636366',
  // 第二页刻度棒专用的两级底色：休息 / 还没到
  tickRest: '#4a4a50',
  tickIdle: '#212125'
}

// 缺卡警报色。Apple 那套 systemRed，深灰底上够跳又不刺眼
export const ALERT = '#ff453a'

// 状态色。第一页那圈环和那两颗按钮**只认这三个色，不跟主题走**：
//   idle 纯白 = 今天还没定
//   done 暖橙 = 已打卡
//   rest 蓝紫 = 休息
//   lock 中灰 = 已经定了以后，被锁掉的那一半按钮
// 2.0 统一色：打卡橙 #ff6a1f、休息紫 #6f87fd，和庆祝页/月历球/箭头一个语言。
export const STATE = {
  idle: '#ffffff',
  done: '#ff6a1f',
  rest: '#6f87fd',
  lock: '#636366',
  // 环的底轨。还没定时用中性深灰，定了以后用状态色的淡版（页面里用 tint 现算）
  track: '#1c1c1e'
}

// code: track.js 里的 NONE / DONE / REST（0/1/2）
export function stateColor(code) {
  return code === 1 ? STATE.done : (code === 2 ? STATE.rest : STATE.idle)
}

export const DEFAULT_THEME = 'blue'

export function themeOf(name) {
  return THEMES[name] || THEMES[DEFAULT_THEME]
}

export function nextTheme(name) {
  const i = ORDER.indexOf(name)
  return ORDER[(i < 0 ? 0 : i + 1) % ORDER.length]
}

// #rrggbb -> rgba(r,g,b,alpha)。按钮那层淡底用，避免为每个主题再存一套底色
export function tint(hex, alpha) {
  const h = String(hex || '').replace('#', '')
  if (h.length !== 6) return hex
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')'
}
