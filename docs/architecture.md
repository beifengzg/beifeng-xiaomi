# 架构：一个快应用怎么拆

示例应用「背单词」的分层。核心思想：**逻辑与平台解耦**——所有算法都是**纯函数**、放 `common/`、能在 Node 里直接单测；只有页面 `.ux` 和 `store.js` 碰 `@system`。

```
pages/*.ux          界面 + 事件（点击 / 滑动 / 长按），把用户动作翻译成 common 调用
  ├── home          主菜单：三档入口 + 今日概况；进度环显示总完成度
  ├── study         背诵（核心）：mode = learn / ask / answer / gate / done
  ├── test          自测（按天），结构同 study，判定口径不同
  ├── setting       设置：背诵天数、"今天是第几天"、周期、生词本、清空
  └── browse        翻阅：按天/全部/生词本，左右滑切词

common/             纯逻辑，不 import @system
  ├── srs.js        间隔复习：GAP、stage 转移、进度串编解码
  ├── plan.js       排期：7 天一周期，第 7 天复习日，perDay 由总天数现算
  ├── queue.js      今日队列：从 stages/lasts/stars/no2day 挑新词+到期，含封顶
  ├── words.js      词库访问：字段表 F、懒加载分片、wordByNo
  ├── layout.js     字号分档查表（wordPx/recPx）
  └── store.js      存储层：唯一碰 @system.storage 的模块，切片读写 + 串行队列 + 合并写

data/               生成物（gen-data.mjs 产出，别手改）
  ├── d01..d80.js   每天一个模块，只 export 一个 JSON 字符串
  ├── meta.js       TOTAL、80 天起始编号与词量
  ├── bounds.js     每天起始编号（二分定位某编号属于哪天）
  ├── stars.js      2380 字符的 ★ 位图（排队列时判重点，不 parse 全库）
  └── no2day.js     编号→天 直查表
```

## 状态模型（`store.js` 的 `st`）

一次内存里只存这些：

```js
{
  ep,          // 纪元日编号（= 第一次打开那天）；今天 = dayNo() - ep
  st,          // 连续天数（streak）
  la,          // 上次有动作那天（算 streak）
  bk, br,      // 翻阅书签：定位编号 + 范围档位
  dd, dn, dr,  // 今天已背：日期 + 今日新词数 + 今日复习数
  td,          // 计划总天数（28..84，7 的倍数），默认 84
  stages[],    // 每词第几轮（0 未碰 … 7 ★ 多轮一档）
  lasts[],     // 每词上次动它的日编号（相对 ep）
  marks[]      // 每词是否进生词本
}
```

**到期日不落盘**：`due = lasts[i] + GAP[stage]` 现算。所以每词进度只花 **3 字符**（stage 1 位 + lastDay base36 两位），2380 词 ≈ 7140 字符，切 4 片存。

## 页面 ↔ 模块的调用

```
study.onSwipe / onclick
   → queue.build(st, today, st.td)   取今日队列
   → srs.nextStage / wrongStage       改 stage
   → store.commitWord(no, stage, td)  只重写受影响那片
   → store.saveSoon({st,la,dd,dn,dr}) 合并落元数据
```

## 关键取舍

- **为什么 plan 现算而不是烘进数据**：词表自带的是 80 天平铺（无周期概念），7 天周期是后加的，所以"哪天背哪些词"按总天数 `planOf(total)` 现算，改总天数不用重新生成数据。
- **为什么进度用字符串编码而不是 JSON**：flash 写代价高、单 value 上限保守；定长 3 字符/词便于切片和只写受影响那片。
- **为什么数据模块导出字符串而非数组**：见 [gotchas.md 第 5 条](gotchas.md)——避免启动建上万个对象。
