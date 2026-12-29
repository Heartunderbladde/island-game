# 船员配装界面与装备库 UI 重设计（2026-12-29）

> 前置：`codex/20261229-antarctic-cave-journal` 已合并（当前 `main@0831306`）。使用 Codex Ultra reasoning。

- 分支：`codex/20261229-roster-gear-ui`。
- 顺序：P1 船员名册头像/图标/改名弹窗 → P2 装备库与配装目标 UI → P3 全量回归、合并、推送 `main`。
- 关键口径：
  - **船员名册**（G 装备面板中“全员配装”、以及驻守名册）：每行显示与实际小人一致的像素头像 + 名字；攻击=小型交叉双刀 UI + 数值，生命=红色爱心 UI + 数值，护甲=盾牌 UI + 数值；**删除可见的“战力”**（战力计算仍保留给接舷自动选人，不显示在界面），删除不必要的中文标签/“武器：”“护甲：”文字，用剑/盾图标与装备名/颜色表达。保留随船/驻守/接舷等重要状态但尽量紧凑；编辑名字用小型铅笔/编辑图标或紧凑按钮，不能把整行挤爆。
  - **船员改名 UI**：不再用左上角原生 `<dialog>`；改为和船长改名一致的居中遮罩+金边面板（标题、说明、输入框、确认/取消、Esc/Enter、可点遮罩、焦点），同一套视觉；保留重名/船长名/空名校验、12 字上限、保存后立即刷新名册与驻守面板。船长改名样式不回归。
  - **装备库**：重新设计卡片（像素图标、名字/稀有度、紧凑数据）；攻击用交叉双刀/攻击 UI + `+6`，射程用能看懂是“攻击距离”的弓/测距箭头 UI + 数值，冷却用小钟 UI + 秒数；删除“近战/远程/攻击/射程/冷却”等多余汉字，稀有度颜色保留；船用装备的伤害/冷却同样用图标；空状态/操作按钮保留。
  - **装备目标**：未装备卡片当前的目标下拉 `小龙 · 随船 · 战力 33` 改成**头像+名字**的紧凑目标 UI（可打开同风格头像选择列表；不显示战力）；装备/丢弃/默认推荐/重名/船长优先/满库逻辑不变。所有属于船员名字的配装目标（含驻守配装控件如共用）统一头像+名字；不要求改战斗内其它非本面板文字。
  - 所有头像来自对应船员的实际外观（`sailorLookFor`/profile seed），不是统一剪影；纯 Canvas/SVG/CSS 内联，不新增外链图片。图标全部有 `aria-label`/`title` 或语义文本，触屏 390/键盘可操作。只改 UI/CSS/可访问性/测试，不改数值、掉率、装备效果、自动配装/接舷选人逻辑、存档键。
- 旧档/三视口/触屏/离线兼容；不改计划外系统。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261229-roster-rename-ui.md](20261229-roster-rename-ui.md) | 名册头像/双刀/红心/盾牌，去战力；改名居中弹窗 |
| P2 | 2 | [20261229-gear-library-ui.md](20261229-gear-library-ui.md) | 装备卡图标/射程/时钟与新目标头像 UI |
| P3 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- 战力只是隐藏展示，`combatPower()` 及自动选人/默认推荐/排序仍必须保留并使用；不要删除数据/算法或改变装备效果。
- 头像/图标是可读性 UI，不可用 emoji 代替全部设计/不可只改文字；必须与既有像素风格一致，390 触屏点得中，焦点/键盘/无障碍不回归。
- 改名、装备、卸下、丢弃、确认丢弃、默认目标、船长优先、满库、重名、旧档均要真实测试；不能为了简洁隐藏必要功能或移除 `data-*`/无障碍标签。
- 每个任务单独 commit；P3 前接最新 `origin/main`；三视口/触屏/旧档/离线回归；真实浏览器测试；只读 AGENTS.md、总纲、当前任务单和列出的文件。

## P3：收尾

1. 确认工作区干净、包含 P1-P2、接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs roster-ui rename-modal gear-library-ui crew-names roster gear-captain-priority watergun ship-gear-discard controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261229-roster-gear-ui
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证名册头像/图标、无战力、改名弹窗、装备卡/射程/时钟/目标头像；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261229-roster-gear-ui-batch.md。
从最新 origin/main 开 codex/20261229-roster-gear-ui，完成 P1-P2 后跑 P3：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
