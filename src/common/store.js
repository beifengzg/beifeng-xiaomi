// 存储层。
//
// @system.storage 的三条约束决定了这里全部设计。上限官方没写文档，按最保守的
// 单 value 2 KB 来切分片，宁可多几个 key 也不赌：
//   1. 全异步，而且可能永不回调 -> 页面必须先用默认值渲染，回调到了再刷
//   2. 单个 value 大小不明 -> 进度串按 600 词一片切成 4 个 key，每片 1800 字符
//   3. 写 flash 有代价 -> 一次动作只重写受影响的那一片，不整库回写
//
// key 布局。前缀 w2 —— 上一版是 v1，换前缀等于自动清盘，不会读到旧编码的进度。
// （包名也换了，本来就不共享存储，这里只是双保险）
//   w2m        元数据 JSON（epoch、连续天数、书签、翻阅档位、总天数）
//   w2p0..w2p3 进度串，每片 600 词 × 3 字符 = 1800 字符
//   w2n0..w2n3 生词本，每片 600 字符
//
// 进度串编码在 srs.js：每词 3 字符 = stage + lastDay(base36 两位)。
// 到期日不落盘，由 lastDay + GAP[stage] 推出来。

import storage from '@system.storage'
// 词数从 data/meta.js 取，不走 words.js —— 后者静态引了 80 个分片，
// 谁 import 它谁的包里就多 480KB。store 每页都要用，更不能背这份
import { TOTAL as WORDS } from '../data/meta.js'
import { DEFAULT_TOTAL } from './plan.js'
import { encodeProgress, decodeProgress } from './srs.js'

const CHUNK = 600
const NCHUNK = Math.ceil(WORDS / CHUNK)
const K_META = 'w2m'

// 纪元：第一次打开那天。lastDay 都相对它，免得把 4 位年份写进 flash
const EPOCH0 = Date.UTC(2020, 0, 1)

export function dayNo(ts) {
  return Math.floor(((ts || Date.now()) - EPOCH0) / 86400000)
}

function blank() {
  const s = new Array(WORDS)
  const l = new Array(WORDS)
  const m = new Array(WORDS)
  for (let i = 0; i < WORDS; i += 1) { s[i] = 0; l[i] = 0; m[i] = 0 }
  return {
    ep: dayNo(), st: 0, la: -1, bk: 1, br: 0,
    dd: -1, dn: 0, dr: 0, td: DEFAULT_TOTAL,
    stages: s, lasts: l, marks: m, ready: false
  }
}

let S = blank()

export function state() { return S }

// 相对 epoch 的今天。跨天不重开应用也算得对
export function today() { return dayNo() - S.ep }

function chunkSize(i) { return Math.min(CHUNK, WORDS - i * CHUNK) }

// 读。1 + 2*NCHUNK 个 key 全部回（成功或失败）才算完成
export function load(done) {
  const st = blank()
  let pending = 1 + NCHUNK * 2
  const finish = () => {
    pending -= 1
    if (pending > 0) return
    st.ready = true
    S = st
    done(st)
  }

  storage.get({
    key: K_META,
    success: (data) => {
      if (data) {
        try {
          const v = typeof data === 'string' ? JSON.parse(data) : data
          if (v && typeof v === 'object') {
            const keys = ['ep', 'st', 'la', 'bk', 'br', 'dd', 'dn', 'dr', 'td']
            for (let k = 0; k < keys.length; k += 1) {
              if (typeof v[keys[k]] === 'number') st[keys[k]] = v[keys[k]]
            }
          }
        } catch (e) {
          console.warn('[words] bad meta json, keep defaults')
        }
      }
      finish()
    },
    fail: finish
  })

  for (let i = 0; i < NCHUNK; i += 1) {
    const base = i * CHUNK
    const size = chunkSize(i)
    storage.get({
      key: 'w2p' + i,
      success: (data) => {
        if (typeof data === 'string' && data.length >= size * 3) {
          const a = new Array(size)
          const b = new Array(size)
          for (let k = 0; k < size; k += 1) { a[k] = 0; b[k] = 0 }
          decodeProgress(data.substr(base * 3, size * 3), a, b)
          for (let k = 0; k < size; k += 1) {
            st.stages[base + k] = a[k]
            st.lasts[base + k] = b[k]
          }
        }
        finish()
      },
      fail: finish
    })
    storage.get({
      key: 'w2n' + i,
      success: (data) => {
        if (typeof data === 'string' && data.length >= size) {
          for (let k = 0; k < size; k += 1) st.marks[base + k] = data[k] === '1' ? 1 : 0
        }
        finish()
      },
      fail: finish
    })
  }
}

// 串行写队列。并发 set 在部分固件上会互相吞，排成一条队最稳
let queue = []
let running = false

function pump() {
  if (running || queue.length === 0) return
  running = true
  const job = queue.shift()
  job()
}

function push(job) {
  queue.push(() => {
    job(() => { running = false; pump() })
  })
  pump()
}

function setKey(key, value, next) {
  try {
    storage.set({
      key,
      value,
      success: next,
      fail: () => { console.warn('[words] set fail ' + key); next() }
    })
  } catch (e) {
    console.warn('[words] set throw ' + key)
    next()
  }
}

function writeProgressChunk(i, next) {
  const base = i * CHUNK
  const size = chunkSize(i)
  const a = new Array(size)
  const b = new Array(size)
  for (let k = 0; k < size; k += 1) { a[k] = S.stages[base + k]; b[k] = S.lasts[base + k] }
  setKey('w2p' + i, encodeProgress(a, b), next)
}

function writeMarksChunk(i, next) {
  const base = i * CHUNK
  const size = chunkSize(i)
  let s = ''
  for (let k = 0; k < size; k += 1) s += S.marks[base + k] ? '1' : '0'
  setKey('w2n' + i, s, next)
}

function writeMeta(next) {
  setKey(K_META, JSON.stringify({
    ep: S.ep, st: S.st, la: S.la, bk: S.bk, br: S.br,
    dd: S.dd, dn: S.dn, dr: S.dr, td: S.td
  }), next)
}

// 改一个词：只重写它所在那一片
export function commitWord(no, stage, lastDay, done) {
  const i = no - 1
  S.stages[i] = stage
  S.lasts[i] = lastDay
  const c = Math.floor(i / CHUNK)
  push((next) => writeProgressChunk(c, () => { next(); if (done) done() }))
}

export function commitMark(no, on, done) {
  S.marks[no - 1] = on ? 1 : 0
  const c = Math.floor((no - 1) / CHUNK)
  push((next) => writeMarksChunk(c, () => { next(); if (done) done() }))
}

// 落盘元数据。字段直接传要改的那几个，不传不动
export function saveMeta(patch, done) {
  const keys = ['st', 'la', 'bk', 'br', 'dd', 'dn', 'dr', 'td']
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i]
    if (typeof patch[k] === 'number') S[k] = patch[k]
  }
  push((next) => writeMeta(() => { next(); if (done) done() }))
}

// 合并写。翻词这种高频动作不该每一下都擦 flash，攒一下再落
let timer = null
let pendingPatch = null
export function saveSoon(patch) {
  if (!pendingPatch) pendingPatch = {}
  const keys = ['st', 'la', 'bk', 'br', 'dd', 'dn', 'dr', 'td']
  for (let i = 0; i < keys.length; i += 1) {
    const k = keys[i]
    if (typeof patch[k] === 'number') pendingPatch[k] = patch[k]
  }
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    const p = pendingPatch
    timer = null
    pendingPatch = null
    saveMeta(p)
  }, 1200)
}

// 把「今天」挪成计划里的第 n 天。改的是 epoch，一个词的进度都不动。
//
// lasts 存的是相对 ep 的两位 base36，能表示 0..1295，超出会在 encodeProgress
// 里绕回去。lasts 恒小于「今天」，所以把 n 夹在 1..1296 就永远不会绕：
//   往回挪（n 变小）ep 变大 -> lasts 相对变小，负数在编码时夹成 0，等于「今天刚学」；
//   往前挪（n 变大）ep 变小 -> lasts 相对变大，到期的更早到期，只是当天多复习几个。
export function setPlanDay(n, done) {
  const v = Math.max(1, Math.min(1296, Math.round(n) || 1))
  S.ep = dayNo() - (v - 1)
  push((next) => writeMeta(() => { next(); if (done) done() }))
}

// 页面退出时把攒下的立刻写掉
export function flush() {
  if (timer) { clearTimeout(timer); timer = null }
  if (pendingPatch) { const p = pendingPatch; pendingPatch = null; saveMeta(p) }
}

// 清空重来
export function wipe(done) {
  S = blank()
  const keys = [K_META]
  for (let i = 0; i < NCHUNK; i += 1) { keys.push('w2p' + i); keys.push('w2n' + i) }
  let left = keys.length
  const f = () => { left -= 1; if (left === 0 && done) done() }
  for (let i = 0; i < keys.length; i += 1) setKey(keys[i], '', f)
}
