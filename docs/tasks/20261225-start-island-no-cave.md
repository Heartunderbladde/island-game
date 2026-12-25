# P2：初始岛不再存在洞穴

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/world/islands.js`、`src/combat/guardian-caves.js`、`src/world/island-layout.js`、`src/world/starter.js`、`src/save/persistence.js`；测试 `tests/cases/cave.cjs`、`island-variety.cjs`、`startres.cjs`、`migration.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`makeIsland` 对每座岛有约 55% 概率设置 `o.cave=true`；`setupGuardianCaves` 会排除初始岛不安排守卫，但普通洞穴仍可能落在离出生点最近的初始岛上，玩家开局就有洞穴入口/探索目标。

## 目标

- 在确定初始岛（`near0`/`startingIsland`）后，明确移除其普通洞穴：`o.cave=false`、`o.cavePos=null`、`o.caveCd=0`、`o.caveExplored=false`，并确保它不会被 `setupGuardianCaves` 安排守卫（现状已有排除，保留）。要放在任何依赖 `o.cave` 的布局/洞口落位之前。
- 初始岛不显示洞穴入口，不出现洞穴探索菜单/提示；其它自然岛的洞穴、洞穴冷却/探索进度、守护者洞穴不受影响。
- 旧档若记录初始岛有洞穴/已探索，读档后仍按“初始岛无洞穴”呈现，不能报错或因残留洞口占用营地/资源点；其它岛的旧进度照常保留。存档键不变。

## 验收

- 新档多种子下初始岛 `cave=false`、无洞口/无探索入口；其它岛仍能保留洞穴，守卫洞正常。
- 旧档含初始岛洞穴时安全读入；`cave` 用例与 `migration` 通过；`island-variety`/`startres` 不回归。
- 三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs cave island-variety startres migration
node scripts/build.mjs --check
```

在新档与旧档两种状态下验证初始岛无洞穴、其它岛洞穴不消失；不要只删 `cavePos` 而留下可触发的 `cave` 标志。

## 交付报告

只写：分支/提交、改动文件、初始岛清理方式、测试结果、遗留风险。
