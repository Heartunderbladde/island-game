# P5：实装用户选中的 UI 视觉方案

- 日期：2026-12-27
- 实现：Codex
- 触发条件：**必须等用户明确选择 P4 的 A/B/C 方案（或指定混搭）后才执行**；未收到选择时停下。
- 读取范围：`DESIGN.md`、用户选中的 `ui-audit/ui-options/` 方案、`src/ui/hud.js`、`src/ui/dock.js`、`src/ui/cards.js`、`src/styles.css`、`src/index.template.html`、`src/scripts.txt`；测试 `resource-ui.cjs`、`building-cards.cjs`、`research-cards.cjs`、`card-flip.cjs`、`controls.cjs`；新增/扩展 `ui-theme.cjs` 或视觉回归。不要读旧任务单、生成页面或历史。

## 目标

- 按用户选中的 P4 方案实装视觉（如需混搭，按用户指定组合），覆盖：
  - 人口与住房头部/区块（图2）：采用选中的资源条语言、层级、i 入口位置与交互，不改变人口/住房数据和按钮语义。
  - 整岛面板（图3）：背景、边框、分区标题、卡片/按钮表面、间距、滚动条/弹出层与选中方案的像素画风一致。
  - 顶部 HUD（图4）以及共享面板（升级、研究/蓝图、装备、日志、情报、详情卡等）使用同一套背景/边框/字体层级 token；保持资源颜色、状态颜色、选中/禁用/危险态可读。
- 使用 CSS 变量/共享样式实现，保留共享 compact card、翻卡、资源框、按钮/下拉/触控热区和 DOM 可测试 id；不改业务逻辑、数据、布局功能、存档或外部素材。选择方案中的元素如果无法原样实现，优先保持风格和功能并报告差异。
- 清理 P4 未采用的临时预览代码/文件；正式方案截图可重新生成到 `ui-audit/`（不提交生成截图）；旧 BGM/雨天/音频行为保持 P2/P3 状态。

## 验收

- 选中的视觉方案在 1280/2048/390 落地：人口/住房、整岛面板、HUD、共享面板一致；文字对比/按钮可见/滚动/触屏/翻卡/资源条不回归。
- 无业务逻辑/存档变化；三视口截图/测试通过；未选方案不应成为默认 UI。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ui-theme building-cards research-cards card-flip resource-ui controls
node scripts/build.mjs --check
```

## 交付报告

只写：分支/提交、选中的方案、改动文件、各区域实装结果、测试结果、遗留风险。
