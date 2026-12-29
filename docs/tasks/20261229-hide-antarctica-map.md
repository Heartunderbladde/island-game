# P2：南极不在地图上出现，不提前告诉玩家

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/world/antarctica.js`（`known:true`/特殊标志）、`src/world/islands.js`（`landmasses`）、`src/ui/minimap.js`（海图/小地图/南极特殊标注/点击/目标）、`src/ui/intel.js`、`src/ui/journal.js`（海图坐标，只读）、`src/world/navigation.js`（导航目标/到站）、`src/render/antarctica.js`（世界图，只读确认不删世界）；测试 `antarctica-penguin.cjs`、`chart-sea-nav.cjs`、`next-island-guide.cjs`、`minimap-auto-nav.cjs`、`controls.cjs`、`migration.cjs`；新增 `antarctica-hidden.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 南极**不再出现在大地图**：移除/过滤所有 `antarctica` 特殊地图绘制、标签“南极”、坐标提示、hover/点击命中、地图目标列表/自动前往提示、图例/海图详情；同样不出现在小地图、望远镜/情报、海图坐标列表与自动航行目的地 UI 中（这些 UI 会把位置告诉玩家）。不显示为 known/已发现岛，不提供“确认后自动前往”之类的南极入口。
- 不改南极的世界坐标/碰撞/停靠/自动航行允许经过/企鹅/冰洞/冰晶/旧档海图；玩家仍可在世界里航行到最下方自然发现，但地图不告诉玩家位置。发现/停靠/读档后也不重新出现在地图上（保持隐藏）；不删除世界陆块/不移动它/不改旧档岛屿索引或原图。`landmasses`/导航碰撞等仍需能找到它，不能因为隐藏破坏停靠/世界渲染。
- 保留其它已发现普通岛的海图观察/点击/坐标/导航；不给南极新增坐标/路线标记。不能影响“点击海域自动巡航”的功能（点普通海域仍导航，只是不显示南极岛）。

## 验收

- 新档/旧档/发现并停靠南极后，大地图、小地图、情报/望远镜均无南极标记/标签/坐标/前往目标；世界仍能看到/停靠/进入冰洞，自动巡航经过/普通海域点击正常，普通岛海图不变；三视口/触屏/旧档不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs antarctica-hidden antarctica-penguin chart-sea-nav next-island-guide minimap-auto-nav controls migration
node scripts/build.mjs --check
```

新增 `antarctica-hidden`：真实打开各类地图 UI、发现前后检查南极不渲染/不命中/不可设目标，同时验证世界停靠/冰洞仍可用；不要只断言 `known=false`。

## 交付报告

只写：分支/提交、改动文件、隐藏的 UI 层/世界保留/旧档/普通岛不回归、测试结果、遗留风险。
