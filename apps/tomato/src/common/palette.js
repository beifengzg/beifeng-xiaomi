// 主题令牌。番茄钟留 5 套：黑白(默认/日常) + 橙 / 靛蓝 / 黄 / 绿（配实物表圈）。
// 多彩（彩虹刻度）已砍。切主题 = 换下面一个 accent/soft 常量，零成本、不卡、不占地方。
//
// 本文件刻意不 import 任何 @system 模块：既能在 Node 里跑单测，
// 也让 storage 依赖只集中在 store.js 一处（aiot build 会扫全部 .js 收集 feature）。

export const ORDER = ['mono', 'orange', 'blue', 'gold', 'green']

export const THEMES = {
  mono: {
    name: '黑白', accent: '#f2f2f5', soft: '#9a9aa2',
    ringTrack: 'rgba(255,255,255,0.12)'
  },
  orange: {
    name: '橙', accent: '#f97316', soft: '#fdba74',
    ringTrack: 'rgba(249,115,22,0.16)'
  },
  blue: {
    name: '靛蓝', accent: '#2563eb', soft: '#93b4fb',
    ringTrack: 'rgba(37,99,235,0.18)'
  },
  gold: {
    name: '黄', accent: '#f5b301', soft: '#fbd66b',
    ringTrack: 'rgba(245,179,1,0.16)'
  },
  green: {
    name: '绿', accent: '#12a06b', soft: '#6ee7b7',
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
  track: '#141416'
}

// 段类型 -> 中文标签
export const SEG_LABEL = { focus: '专注', short: '短休', long: '长休' }

export const DEFAULT_THEME = 'mono'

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
