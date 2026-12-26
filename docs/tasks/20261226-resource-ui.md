# P4：五种资源统一图标、配色与资源框

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`DESIGN.md`、`src/ui/dock.js`、`src/ui/hud.js`、`src/index.template.html`、`src/styles.css`、`src/core/stats.js`（`RES_COLOR`/`RES_CN`）、`src/render/pixel-icons.js`、`asset-library/ui/DD0193/catalog.md`（仅在授权确认时选用像素图标）；测试 `building-cards.cjs`、`controls.cjs`；新增 `resource-ui.cjs`。不要读旧任务单、生成页面或历史。

## 现状

停靠面板资源行只有纤维带叶子小图标，其他资源没有一致图标；进度条统一绿色，和资源身份无关；顶部 HUD 资源也是 emoji + 文字，和底部资源行不统一。图三的资源行看起来像临时调试样式。

## 目标

- 建立一套五种资源的统一小图标 + 文字标签：木材、石料、纤维（复用现有叶子）、食物、水；图标用游戏内像素风自绘/已确认可用的素材，保持小尺寸、对齐，不换成花哨大图。`portArt` 已有图标可复用；未确认授权的素材不入库。
- 停靠面板资源行改为接近部落冲突的紧凑资源框/行：左图标 + 文字，资源当前值/上限（如现有以采集上限显示）、目标/优先级标记、**资源专属颜色**的进度条；不要统一绿色。颜色以 `RES_COLOR` 为基础并保证文字/图标对比度（木棕、石灰、纤维绿、食物暖红/橙、水蓝）。
- 顶部 HUD 的资源 chip 也使用同一套图标/资源色视觉，保留 `rWood`/`rStone` 等 DOM id 和数值刷新；资源框样式与资源行统一，但不要挤压状态行/按钮或在 390 溢出。
- 保留点击资源行设优先级、目标材料标记、资源采集/消耗数值、上限、键盘可访问性（role/tabindex/aria）和所有生产逻辑；不新增/删除资源，不改字体层级和现有 UI 其它面板。

## 验收

- 五种资源均有可辨小图标+文字；停靠资源和 HUD 对应一致；每个进度条使用自己的资源色，目标/优先级标记仍对齐可读。
- 点按/键盘仍能切换采集优先级，目标材料高亮仍生效；数值刷新不丢 id；三视口和 390 触屏无溢出/错位，无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs resource-ui building-cards controls
node scripts/build.mjs --check
```

新增 `resource-ui`：真实渲染五种资源行与 HUD，检查每类图标/文字/颜色、点击优先级/目标标记、数值更新和 390 触屏布局；用像素/DOM 混合断言，不要只检查 CSS 类存在。

## 交付报告

只写：分支/提交、改动文件、图标/配色/资源框、测试结果、遗留风险。
