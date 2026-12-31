# 北风与小米 · Xiaomi Watch S3 快应用开发经验

这里放的是在 **小米手表 S3（Vela 快应用 / Quick App，AstroBox 上架）** 上做应用的**完整开发经验**——踩过的坑、平台限制、架构套路、可复用的测试工具链，以及一个跑通的示例应用「背单词」。

> 这个仓库的一个主要读者是 **AI 助手**。作者会用不同的 AI 继续迭代这些应用；每个 AI 上手前先读这里，就能跳过重新摸索平台限制的时间，直接接着做新任务。见 [docs/START-HERE-for-ai.md](docs/START-HERE-for-ai.md)。

## 目录结构

```
beifeng-xiaomi/
├── README.md                 你在看的总入口
├── docs/                     开发经验知识库（平台 / 坑 / 架构 / 算法 / 测试 / 决策）
│   ├── START-HERE-for-ai.md  给接手的 AI 的引导 + 硬约束清单
│   ├── platform.md           平台与工程骨架：manifest、单位、能力模块、工具链版本
│   ├── gotchas.md            血泪坑（真机上验证过的限制与规避法）
│   ├── architecture.md       一个快应用怎么拆：页面 / 公共层 / 数据 / 存储
│   ├── algorithms.md         示例应用的核心算法（间隔复习 SRS + 排期 + 队列）
│   ├── design-system.md      466 圆屏的可复用设计系统（安全矩形 / 槽位 / 配色 / 字号档）
│   ├── testing.md            不用真机也能测：headless Chrome 版式复测 + 纯函数单测
│   ├── DECISIONS.md          版本决策日志（为什么这么改、付出了什么代价）
│   └── ROADMAP.md            还没做、值得做方向
├── apps/
│   ├── words/                示例应用「背单词」（高考 2380 词 SRS，五页）
│   ├── gaokao/               示例应用「备考倒计时」（日期倒数 + 提醒）
│   ├── tomato/               实验「番茄钟」
│   └── swipetest/            实验「滑动验证」（圆屏手势验证）
└── .gitignore
```

## 收录的应用

- **背单词**（`apps/words`）——主力示例，最能体现设计系统与算法。
- **备考倒计时**（`apps/gaokao`）——第二个完整应用，同一套 466 圆屏底子。
- **番茄钟 / 滑动验证**（`apps/tomato`、`apps/swipetest`）——小实验，验证手势与计时交互。

> 各 app 独立可 `aiot release`；`node_modules`、`build`、`dist`、`sign`（签名私钥）均不入库。

## 一句话背景

示例应用 **背单词**：高考 2380 词、7 天一周期、间隔复习（SRS），打进一个 rpk、只给作者本人戴在手表上背。包名 `com.beifengzg.danci`，五个页面：首页 / 背诵 / 测试 / 设置 / 翻阅。设计原则是**圆屏上零打字输入**——全靠点击和左右滑动，不需要用手表键盘。

## 怎么跑起来（工具链）

环境：Node（示例在 v22 上跑通）、`aiot-toolkit@2.0.5`（AIoT/Vela 快应用脚手架）、`google-chrome`（版式复测用 headless）、Python + Pillow + numpy + 思源黑体（预览图用）。

```bash
cd apps/words
npm install
npm run gen       # 用 data/*.csv 重新生成 src/data/（改词库后才需要）
npm run release   # 出包，rpk 落在 dist/
node test/logic.mjs       # 算法纯函数单测
node test/render-flow.mjs # headless 复测 14 帧版式并出预览图
```

## 免责 / 边界

- `sign/`（应用签名私钥）不入库，已在 `.gitignore` 排除。要自己打包需自行生成签名证书。
- 示例应用是**个人自用**取向，没有做无障碍、多语言、异常恢复等上架级打磨；作为「经验样本」而非「成品 SDK」。
- 具体上架审核的逐条结论不在这里展开，只保留可复用的工艺经验。
