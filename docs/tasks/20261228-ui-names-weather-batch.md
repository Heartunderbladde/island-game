# 资源飘窗、报幕、开局雷暴、船员姓名与休整显示修复（2026-12-28）

> 前置：`codex/20261228-bgm-heal-seal` 已合并（当前 `main@64769ce`）。本批只做用户列出的 5 项。

- 分支：`codex/20261228-ui-names-weather`。
- 顺序：P1 资源飘窗 → P2 报幕去旧 → P3 开局两天无雷暴 → P4 船员姓名系统 → P5 休整吃鸡腿/删浮字 → P6 全量回归、合并、推送 `main`。
- 关键口径：
  - 资源获得飘窗不再是“食物 +2”深色框：只保留资源图标（沿用现有 UI 图标）+ 带符号数字（如 `+2`），无中文、无背景/边框/底板；不挡视野。其它战斗/操作提示飘字保持原样式。只改资源获得类飘窗，不误删其它提示。
  - 报幕若因切屏/隐藏/卡顿错过旧幕、旧潮讯，只保留并显示**当前幕**和**当前日期潮讯**；旧项丢弃/标记已见，读档也不重播旧报幕；当前未看过的仍正常显示。
  - 开局第 1、2 个游戏日不生成随机雷暴/闪电；雨/风/晴正常，第 3 天起恢复原概率。Boss/技能触发的其它天气效果不在此列。
  - 船员有名字系统：100 个唯一基础名（西式/音译如约翰、强尼、本）；自动生成不重名。`look.hair===3`（金色黄发）的新船员有 50% 概率叫「迪奥·不懒惰」，出现一名存活者后其他黄发不会再自动获得该名；新船员有 5% 概率叫「王泽涛」；自动生成的名字不与存活船员重复；战死/死亡名的船员有 25% 概率被之后新船员沿用同名（复用者仍须只保留一个存活同名）。所有船员可改名（船长已有改名，其它船员补改名入口），不增加新手引导。
  - 修复上一批遗漏：移除驻守/ garrison 绘图函数中残留的“休整”浮字（当时只修了主船员）；所有休整船员（含驻守）实际显示吃鸡腿→骨头循环和血条回复，不再只是文字。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261228-resource-float.md](20261228-resource-float.md) | 资源飘窗无背景、图标+数字、无中文 |
| P2 | 2 | [20261228-announcement-current.md](20261228-announcement-current.md) | 切屏/读档只报当前幕与当日潮讯 |
| P3 | 3 | [20261228-storm-early-days.md](20261228-storm-early-days.md) | 前两个游戏日无雷暴 |
| P4 | 4 | [20261228-crew-names.md](20261228-crew-names.md) | 100 基础名、黄发迪奥、王泽涛、去重、死亡复用、全员改名 |
| P5 | 5 | [20261228-rest-display-fix.md](20261228-rest-display-fix.md) | 驻守休整吃鸡腿、删“休整”浮字、血条表现 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- 只改上述 5 项的 UI/报幕/天气/姓名/休整绘制及必要存档/测试；不改 BGM、海豹、潮汐、战斗数值、经济/科技/建筑/驻守规则、地图种子、原有遗物随机池或事件权重。
- 姓名系统不得给船长/海豹/货船无名单位重复命名造成 UI 破坏；不改船长原有改名流程，不改 `island-boat-save-v5` 键；旧档补充名字但不重复、不丢人、不改变 crew idx 语义；读档不重新生成已存在名字。
- 资源飘窗仅资源获得/拾取使用新样式，其它 `floatText` 通知保留背景，避免调试/战斗信息不可读。
- 每个任务单独 commit；P6 前接最新 `origin/main`；三视口、触屏、旧档、离线单文件回归；真实浏览器测试；只读 AGENTS.md、总纲、当前任务单和列出的文件。

## P6：收尾

1. 确认工作区干净、分支包含 P1-P5 且接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs resource-float announcement-current storm-early-days crew-names rest-display-fix center-title journal crew-eat-campfire campfire-small crew-land sailor-look gear-discard controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261228-ui-names-weather
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证资源飘窗、报幕、开局天气、姓名与休整动画；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261228-ui-names-weather-batch.md。
从最新 origin/main 开 codex/20261228-ui-names-weather，完成 P1-P5 后跑 P6：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
