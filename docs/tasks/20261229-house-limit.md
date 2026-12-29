# P3：每岛居民房屋上限 3/4（按岛屿难度）

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/economy/sites.js`（`build`）、`src/economy/buildings.js`（房屋定义/`buildingPlot`/建筑状态）、`src/ui/dock.js`（建筑卡/已建列表/预览）、`src/input/cannon.js`/`touch.js`（建筑点击，只读）、`src/save/persistence.js`、`src/ui/tutorial.js`/`lab-guide.js`（房屋目标，只读）；测试 `production.cjs`、`tutorial-gather.cjs`、`lab-guide.cjs`、`migration.cjs`、`controls.cjs`；新增 `house-limit.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 以现有“居民房屋”（`house` 建筑）为对象，新增每岛上限：**简单/内圈（无 ring 或 ring≤2，含起点岛）3 座；外圈（ring≥3）4 座**。集中 helper（如 `houseLimit(o)`）供建造/UI/测试共用；不自动白送房屋、不改变居民容量/造价/升级/框架营造。
- 达到上限后禁止新建并给出明确提示；UI 在建筑卡/已建列表显示 `房屋 x/上限`（或禁用/已满提示），不出现还能点但失败的误导；建造入口/节点点击/自动目标也遵守同一限制。上限计数包括所有已建房屋（含施工中/损毁，防止修复绕过），不把普通建筑算进去。
- 旧档若某岛已超过上限：保留现有房屋与容量，不删除/不强行拆，之后不能再新建；其它建筑/资源点/工位/人口/教程引导不变。南极（P4）不新建普通房屋。三视口/触屏/旧档不回归。

## 验收

- 简单岛第 4 座、外圈第 5 座被拒并提示，卡片显示 x/3 或 x/4；已建/损毁/施工计数正确；旧档超限保留；容量/升级/框架营造/教程/建筑移动不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs house-limit production tutorial-gather lab-guide controls migration
node scripts/build.mjs --check
```

新增 `house-limit`：真实建满简单/外圈岛、检查拒绝与 UI/提示、旧档超限保留（不要只断言 helper 返回值）。

## 交付报告

只写：分支/提交、改动文件、3/4 划分/计数/UI/旧档、测试结果、遗留风险。
