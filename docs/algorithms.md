# 算法：间隔复习 + 排期 + 队列

三块纯函数，全在 `common/`，`test/logic.mjs` 直接跑。这些是"背单词"这个品类的核心，别的记忆类应用可复用。

## SRS（`common/srs.js`）

一个词只有两样状态：**stage（第几轮）** 和 **lastDay（上次动它的日子）**。到期日**推出来**不落盘。

```js
GAP = [0, 1, 2, 4, 7, 15, 30, 60]   // 下标=stage，值=隔多少天再来
STAGE_MAX = 6        // 正常到顶
STAGE_STAR = 7       // 只有 ★ 重点词能到这一档（30 天后再过一遍）
EPOCH0 = Date.UTC(2020,0,1)  // 纪元（在 store.js），lastDay 都相对它，省得写四位年份
```

- `dueDay = lastDay + GAP[stage]`；★ 词到 stage≥6 时用 `GAP[7]`（30 天）。
- **答对** → `nextStage`：+1 档，★ 词允许到 7。
- **答错** → 一律回 **stage 1**（明天重来），间隔重新从 1 天起。
- 界面话术：`gapLabel`（"下次 N 天后"）、`sinceLabel`（"第 N 天"）。

### 进度串编解码（每词 3 字符）

```js
encodeProgress(stages, lasts): out += stage(1) + base36高位 + base36低位
decodeProgress(str, stages, lasts)
// lastDay 用 base36 两位 → 可表示 0..1295
```
`lasts` 恒小于"今天"，只要把计划日夹在 **1..1296** 就永不绕回（见 `store.setPlanDay`）。生词本另存 `encodeMarks`（每词 1 字符）。

## 排期（`common/plan.js`）

```js
CYCLE = 7            // 7 天一周期
REVIEW_IN_CYCLE = 6  // 每周期第 7 天（下标 6）是复习日：不排新词，只还欠账
PICKS = [28,35,42,49,56,63,70,77,84]   // 总天数只能取 7 的倍数
DEFAULT_TOTAL = 84
WORDS_TOTAL = 2380
```

- `planOf(total)` → `{ cycles, learnDays, perDay }`，`perDay = ceil(2380 / learnDays)`。
  - 84 天 → 12 周期、72 学习日、**每天 34 新词**；28 天 → 每天 100 新词。
- `isReviewDay(d)`：`d>0 && d%7==0`。
- `dayNos(d,total)` / `dayOfNo(no,total)`：日历日 ↔ 词编号，互相换算（学习日历压缩，跳过复习日）。

**为什么总天数必须 7 的倍数**：否则最后一个周期残缺。

## 今日队列（`common/queue.js`）

```js
MAX_REVIEW = 80       // 平时一天最多复习这么多，超出顺延，免得某天"还剩 300 个"直接放弃
MAX_REVIEW_DAY = 200  // 复习日欠账全压这天，上限单独放宽
build(st, td, total) → { learn, review, dueAll, capped, pd, reviewDay, perDay }
```

- **learn**：stage==0 且 `dayOfNo(no) <= planDay(td)` 的词（欠账的新词会一直留在队列，不因日期滑走消失）。
- **review**：`isDue(...)` 的到期词，**按逾期最久的先做**排序，超 `cap` 截断（`capped` 供界面提示"还有 N 个欠着"）。
- **复习日**（周期第 7 天）：`learn` 压到下一周期，队列只剩欠账。

示例数据事实（`84 天` 计划）：

```
第 1 天 34/0  第 2 天 34/34  第 3 天 34/34  第 4~6 天 34/68  第 7 天 [复习] 0/68  第 8 天 34/68 …
单日最少/中位/最多：34 / 114 / 200     复习日峰值：200
连做 10 天后第 11 天：到期 90 → 封顶后 80（已封顶）
```

「背这个意思」字段长度分布（决定字号档）：**p50=2 / p90=7 / max=14**（366 号「那里；（there be）有」）。★ 重点词共 **870** 个。

## streak / 进度

- `streakNow`：今天没动但昨天动过，连续数还算挂着（容忍"没抬腕"）。
- `learnedCount`：stage>0 的词数（总完成度，首页环用它）。
- `afterAction`：算动作后的新 streak（同天不加、跨一天 +1、断了从 1 起）。
