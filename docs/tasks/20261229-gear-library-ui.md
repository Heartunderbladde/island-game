# P2：装备库卡片、属性图标与目标头像 UI 重设计

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/ui/gear.js`（`renderGearPanel`/`cards`/`sgCards`/`select[data-eqsel]`/装备绑定）、`src/crew/equipment.js`/`src/economy/equipment.js`（`gearStatText`，文本用途保留）、`src/economy/ship-gear.js`（`shipGearStatText`）、`src/ui/tutorial.js`/`src/ui/dock.js`（只读共用）、`src/index.template.html`、`src/styles.css`；测试 `roster.cjs`、`gear-captain-priority.cjs`、`watergun.cjs`、`ship-gear-discard.cjs`、`controls.cjs`、`migration.cjs`；新增 `gear-library-ui.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- **装备卡视觉重做**（船员武器/护甲、船用装备卡统一风格）：左侧装备图标，名字（稀有度颜色/紧凑稀有度标识），属性改成小型图标+数字：攻击=交叉双刀/剑 + `+6`；射程=能直接看懂“攻击距离”的弓箭/测距箭头 UI + 数字；冷却=小钟 + `0.75s`；删除“攻击+6/射程6/冷却0.75s/近战/远程/装备类型”等多余中文（稀有度颜色/必要操作按钮保留）。船用装备的伤害/冷却也应使用对应小图标，不要整句中文。
- **目标头像 UI**：未装备卡片现在 `[select] 小龙 · 随船 · 战力 33` 改为紧凑的**头像+名字**目标控件（当前选中者显示头像+名字；点击打开同风格列表/网格选择，列出当前有效船员/船长）；不再显示“战力”。保持默认推荐（谁最需要）、船长优先、手动选择、满库、装备后卡片移动、丢弃确认、背包/装备库上限、`data-eqsel` 等测试/自动化所需语义尽量兼容（可保留隐藏/语义 select 与可见自定义选择器同步；如改选择器需更新旧测试）。驻守/货船的装备目标如与同一控件共用则统一头像+名字。
- 头像与 P1 同一 helper/实际 profile/look（不是通用图/emoji）；图标纯 Canvas/SVG/CSS，无外链图片。卡片在 1280/2048/390 上对齐/不挤压/可滚动，触屏目标选择/装备/丢弃/键盘可操作； aria/title 可读。
- 不改装备数值/效果/稀有度/掉落/价格/自动推荐算法/船只装备逻辑/存档键；`gearStatText` 等纯文本函数继续供横幅/日志/选项使用，只有本面板改用图形 UI，避免破坏其它文案。

## 验收

- 真实打开装备库：卡片显示装备图标/名字/双刀攻击+6/射程图标/钟冷却；无多余中文标签；目标选择显示头像+名字、可切换、无战力；装备/卸下/默认优先/满库/丢弃确认/船只装备/触屏/键盘/三视口不回归；自动选人/数值不变。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs gear-library-ui roster gear-captain-priority watergun ship-gear-discard controls migration
node scripts/build.mjs --check
```

新增 `gear-library-ui`：真实检查图标/数字/无多余文案/目标头像/切换装备/丢弃两步/三视口，更新旧选择器测试；不要只查 CSS 类名。

## 交付报告

只写：分支/提交、改动文件、卡片/属性图标/目标头像/逻辑兼容、测试结果、遗留风险。
