# P1：资源获得飘窗改为无背景图标 + 数字

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/render/effects.js`、`src/styles.css`（`.floatTxt`/`#floatLayer`）、`src/render/pixel-icons.js`（资源图标）、`src/combat/loot.js`、`src/world/fort-treasure.js`、`src/economy/crates.js`；测试 `crate-water.cjs`、`crew-land.cjs`、`controls.cjs`；新增 `resource-float.cjs`。不要读旧任务单、生成页面或历史。

## 现状

资源获得显示为深色圆角框“食物 +2”等，挡视野且含中文。用户要求去掉这种框，改为无背景、资源图标 + 数字（例如 `[食物图标] +2`），不要汉字。

## 目标

- 新增资源获得专用飘字（如 `floatResource(k,n,...)` 或 `floatText` 的资源变体）及 CSS 类：**无背景、无边框、无底板/阴影**，只保留图标 + 带符号数字（`+2`/`-1`），数字沿资源色/可读色；使用现有资源 UI 图标 `portArt`（不新增外部素材），不显示“食物/木材/…”汉字。图标与数字不能出现 HTML 文本溢出、堆叠或深色矩形。
- 替换资源获得类飘窗：`combat/loot.js` 的食物拾取、`world/fort-treasure.js` 的埋藏资源、`economy/crates.js` 开箱资源部分（多资源用多个图标+数字，不再写中文资源名）；其它战斗/操作/提示 `floatText` 保留原背景样式，不能整类删背景导致“掩护/战伤”等不可读。
- 资源图标从现有 UI 图标来源取，保持资源色/像素风格；图标不阻塞点击、不产生可聚焦元素/无障碍干扰；原有 +/-、数量、颜色逻辑不改。资源飘字仍使用同一个 `floaters` 生命周期/上限，不能残留空节点或泄漏 DOM。
- 不改资源数值/拾取逻辑/存档/战斗提示内容；如混合开箱含装备/遗物，非资源提示可保留原样式，资源部分拆成无背景图标数字。

## 验收

- 实际拾取食物、掘宝、开箱时只看到无背景图标和 +/-数字，不含“食物/木材”等汉字；多个资源显示多个图标；战斗/操作提示仍可读；DOM 背景/边框透明、无残留、三视口/触屏正常。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs resource-float crate-water crew-land controls migration
node scripts/build.mjs --check
```

新增 `resource-float`：真实触发资源获得，读取飘字 DOM 及 computedStyle、图标存在、文本无中文资源名，验证普通提示仍保留原样式与生命周期清理；不要只断言 CSS 文件含某 class。

## 交付报告

只写：分支/提交、改动文件、飘窗样式/图标/替换点、测试结果、遗留风险。
