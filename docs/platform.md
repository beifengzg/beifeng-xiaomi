# 平台与工程骨架

目标设备：**Xiaomi Watch S3**，型号 **M2313W1**，**466×466 圆形屏**。运行 **Vela 快应用**（Quick App 的一个 AIoT 分支），上架平台是 **AstroBox**。

## 工程长什么样

```
apps/words/
├── package.json          scripts: gen / build / release / server；devDep: aiot-toolkit@^2.0.5
├── src/
│   ├── manifest.json     应用清单（见下）
│   ├── app.ux            应用级（生命周期 / 全局样式）
│   ├── common/           纯逻辑模块（不依赖 @system，可在 Node 单测）
│   ├── data/             生成的数据模块（别手改）
│   ├── pages/<名>/<名>.ux  每个页面 = template + style + script 三段
│   └── ...
├── data/*.csv            词库源表（gen 的输入）
├── tools/                生成器 / 量化工具
└── test/                 纯函数单测 + headless 版式复测
```

一个 `.ux` 文件 = `<template>`（类 Vue 模板，数据用 `{{ }}` 绑）+ `<style>` + `<script>`（`export default { private, public, protected, data, onInit, onShow, ... }` 生命周期）。

## manifest.json 关键字段

示例应用的清单（`apps/words/src/manifest.json`）：

```jsonc
{
  "package": "com.beifengzg.danci",   // 换应用必换；决定存储隔离与签名对象
  "name": "背单词",
  "versionName": "0.3.0",              // 每次改视觉/发版手动 +
  "versionCode": 3,                    // 整数，送审/覆盖装递增
  "minPlatformVersion": 1200,
  "icon": "/common/icon.png",
  "deviceTypeList": ["watch"],
  "features": [                        // 用到的系统能力必须在这里声明
    { "name": "system.router" },       // 页面跳转
    { "name": "system.storage" },      // 本地存储
    { "name": "system.device" },
    { "name": "system.prompt" },       // toast
    { "name": "system.vibrator" }      // 点击反馈（try/catch 包，没震动不影响）
  ],
  "config": { "logLevel": "log", "designWidth": 466 },
  "router": {
    "entry": "pages/home",
    "pages": {
      "pages/home":   { "component": "home",   "launchMode": "singleTask" },
      "pages/study":  { "component": "study",  "launchMode": "singleTop" },
      "pages/test":   { "component": "test",   "launchMode": "singleTop" },
      "pages/setting":{ "component": "setting","launchMode": "singleTop" },
      "pages/browse": { "component": "browse", "launchMode": "singleTop" }
    }
  }
}
```

要点：

- **`designWidth: 466`** —— CSS 里的 `px` 就是设计稿像素；圆屏按 466×466 铺满，中心是 (233, 233)。所有几何都按这个算（见 [design-system.md](design-system.md)）。
- **`launchMode`**：入口 `home` 用 `singleTask`（返回键回到主菜单栈底）；其余页 `singleTop`。
- 用到的 `@system.xxx` 能力**一定**要在 `features` 里声明，否则 import 后调用失败。

## 工具链与命令

- **Node**：示例在 v22 跑通。
- **`aiot-toolkit@2.0.5`**：AIoT/Vela 快应用脚手架（build/release/server/调试）。
  ```bash
  npx aiot release   # 出 .rpk，落 dist/
  npx aiot server    # 真机/模拟器联调
  ```
- **跑内部脚本**要 `export NODE_OPTIONS=--no-warnings`（去掉告警噪音）。
- 出图相关：`google-chrome` headless（版式复测截图）、`python3` + **Pillow + numpy + 思源黑体 NotoSansCJK**（把单帧拼成预览合图）。

## 版本现状（示例应用）

- `0.2.0` = 干净基线：底部**直胶囊按钮**，无弧钮。
- `0.3.0` = 加了贴边**弧形按钮** → 作者否决、废弃（见 [DECISIONS.md](DECISIONS.md)）。
- 待发的 **`0.3.1`（versionCode 4）** = 删弧钮、改**左右滑动翻页**、进度环**从左边起**。manifest 里此刻还写着 0.3.0/3，发版前手动改。
