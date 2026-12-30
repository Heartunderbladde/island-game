# P5：寻岛指引不重复、避免两岛互相导航

- 日期：2026-12-30
- 实现：Codex
- 读取范围：`src/ui/tutorial.js`（`nextIslandTarget`/`nearestExplorableIsland`/`updateNextIslandGuide`/`nextIslandGo`/`drawNextIslandRoute`）、`src/core/state.js`（`nextIslandGuide`）、`src/ui/minimap.js`（next 标记）、`src/world/docking.js`（到访/停靠）、`src/save/persistence.js`；测试 `next-island-guide.cjs`、`minimap-auto-nav.cjs`、`tutorial-*`、`controls.cjs`、`migration.cjs`；新增 `next-island-unique.cjs`。不要读旧任务单、生成页面或历史。

## 现状/目标

现在 `nearestExplorableIsland(from)` 只按距离找最近，`nextIslandGuide.seen` 只记录离开的当前岛；A 与 B 互相最近时会 A→B→A 反复。用户要求不只是最近岛，要给出不重复的岛屿指引。

- 改目标选择：普通安全可探索岛（继续排除 pirateBase/guardian/boss/fort/南极/当前岛）中，排除 `state.nextIslandGuide.seen` 中已到访/已指引的岛，再选未重复的下一目标（可按最近未重复者实现，但不能仅选绝对最近）；把出发岛与目标岛都记入该轮 `seen/visited`，确保不出现 A↔B 互指或旧目标重复。所有候选都已在 `seen` 时开始新一轮（重置 loop 但不立刻指回当前/上一目标，仍排除当前），遍历完整周期后才允许回访。到访当前目标后清除 target，照旧进入下一段；关闭/手动/自动前往/探测 `known`/路线/按钮/标签距离行为保留。
- 旧档 `seen` 数组兼容（按索引去重、剔除无效/南极）；不改变岛屿数量/坐标/生成/南极隐藏/普通岛到访探测，不改变自动航行速度/目标。若玩家手动前往别的岛、停靠或关闭引导，计数/轮次合理不丢；不能把海盗/守卫/堡垒等错误指引。三视口/触屏/旧档。

## 验收

- 构造 A/B 最近且 A/B 互为首选：先离开 A 指 B，离开 B 指下一个未重复 C 或重置轮次，绝不回指 A/上一目标；遍历所有安全岛才轮回；目标距离/方向/路线/按钮/known/overlay 正常；旧档 seen/手动/关闭/南极不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs next-island-unique next-island-guide minimap-auto-nav controls migration
node scripts/build.mjs --check
```

新增 `next-island-unique`：真实设置 A/B/C 点位与 seen，模拟离开/到访/关闭/手动/旧档，断言目标不重复及完整轮次；不要只测 helper 一次。

## 交付报告

只写：分支/提交、改动文件、去重/轮次/旧档/UI 不回归、测试结果、遗留风险。
