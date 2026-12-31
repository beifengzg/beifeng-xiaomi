# 测试：不用真机也能复测版式

手表真机调试成本高（要联调、要装包、要看现象）。这里的方法是在 **headless Chrome 里把版式复刻一遍**，量出每个块离圆心的距离，超线的直接报。**每次改视觉/几何之前、之后，都跑它，把预览合图拿给作者定样式再改工程。**

## 两个测试

### `test/logic.mjs` —— 纯函数单测

`common/*.js` 都不 import `@system`，直接在 Node 里跑：模拟连背 N 天，检查排期、封顶、streak、进度串编解码等。跑得快、结论确定。

```bash
export NODE_OPTIONS=--no-warnings
node test/logic.mjs
```

期望最后打印"全部通过"。

### `test/render-flow.mjs` —— 版式复测 + 出预览图

- 用 HTML **复刻** `.ux` 里钉死的槽位（kicker/sub/word/pos/rec 的坐标）、居中流（stack/bstack）、进度环（从左边起，SVG `rotate(-180 ...)` 视觉等价）和每档字号（读同一份 `src/data/size.js`）。
- 每帧注入一段 `MEASURE` 脚本，遍历 `.wrap` 里所有块，用 `getBoundingClientRect` 算四角离圆心的距离：
  - 任何角 **r > 216 → 报"撞环 Npx"**。
  - 弧钮那条带（r 158..208 且特定角度）—— 现已不用（弧钮已删），代码保留兼容。
- 用 `google-chrome --headless=new --screenshot` 出每帧 PNG，再用 Python(Pillow) 拼成 **`/data/mock/words4/flow-final.png`** 预览合图交付。

```bash
export NODE_OPTIONS=--no-warnings
node test/render-flow.mjs
```

达标示例（14 帧全部 ≤ 216，最贴的还剩 1.8px，无"撞弧钮"）：

```
05-learn  四角最贴的离环内缘还有 1.8px  [kicker ...]
09-review-answer  四角最贴的离环内缘还有 1.8px  [kicker ...]
...
```

## 复刻脚本的坑（改 render 脚本时注意，都踩过）

- **`MEASURE` 是塞进模板字符串的 JS**：里面若有 `out.join('\n')`，`\n` 会被外层模板字符串塌成**真换行** → 注入的 JS 语法错。写 `out.join('\\n')`。
- **别把 MEASURE 当文本插进 `<body>`**：要用 `<script>${MEASURE}</script>` 包起来，否则浏览器把 JS 当文字渲染。
- **`.rec/.word/.pos/.sub/.hint2` 都要设 `line-height = 槽高`**：否则内层 `<t>` 行盒比固定槽高出一丝 → 误报"撞环"。

## 出图给人定样式（不是工程内）

改视觉前若只是探索，用 `/data/mock/preview_*.py` 这类 PIL 脚本画候选样张（Pillow + numpy + 思源黑体），**不碰 `src/`**。作者看着定稿了再改工程 + `render-flow` 复测。

## 交付

- 预览合图用附件交付给作者；**文件名 ASCII**。
- 作者**看不到沙箱文件系统**，所有图/文件都要走附件交付，别只贴路径。
