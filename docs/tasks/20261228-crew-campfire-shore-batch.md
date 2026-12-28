# 船员休整/营火、潮汐风浪与资源点保证（2026-12-28）

> 前置：`codex/20261228-map-bgm-day` 已合并（当前 `main@8c31c5a`）；BGM 与 3 分钟日长已生效。本批只改下列 5 项。

- 分支：`codex/20261228-crew-campfire-shore`。
- 顺序：P1 船员休整动画 + 营火资格 → P2 沙滩潮汐 + 风向海浪 → P3 资源点保证 → P4 全量回归、合并、推送 `main`。
- 关键口径：
  - 船员休整时不再在画面上方弹“休整”两字（其它 UI 状态文字可保留）；休整/低血量船员吃鸡腿：完整鸡腿 → 一口咬下 → 只剩骨头循环，同时血条以现有回血速度显示平滑回复/绿色恢复段；不改数值和存档。
  - 篝火入座不再以“满血”为门槛：未满血且可休息的普通船员（待命/休整）也能围坐；战伤/外伤的独立恢复流程、战斗/工作/离船状态保持原规则。
  - 海岛沙滩增加随潮汐进退的洗岸浪/湿沙动画：夜间高潮、白天低潮，随 180 秒游戏日平滑过渡；只做视觉，不改碰撞/停靠/资源。
  - 海面增加随风向漂移的小海浪洋流（小波纹/弧线），方向跟随 `windVector()`，强度随风；与现有 `drawWind` 风线并存但不挡岛/船/资源点；不改航行速度。
  - 资源点：1 圈所有非初始小岛至少保证可建食物/水设施（`ranch`/`distillery` 资源点）并有食物/水节点；初始岛之后的第一个可达普通岛必须同时有纤维、石头、食物、水四种资源节点和相应生产资源点（保证能采集材料造生产建筑）。初始岛不新增采石厂建筑/不重排已有岛；不重掷地图随机流。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1、4 | [20261228-crew-eat-campfire.md](20261228-crew-eat-campfire.md) | 删除“休整”浮字、鸡腿→骨头动画、血条回复动画、未满血可围坐、修复休整与营火观察流程 |
| P2 | 2、3 | [20261228-tide-wind-currents.md](20261228-tide-wind-currents.md) | 昼夜潮汐沙滩洗岸、风向海浪洋流小动画 |
| P3 | 5 | [20261228-ring1-resources.md](20261228-ring1-resources.md) | 1 圈食物/水资源点、首个岛四资源节点保证 |
| P4 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- 只改船员休整/营火显示与准入、海岸/海面绘制、资源生成保证及对应测试；不改战斗/治疗数值、科技/装备/建筑/驻守规则、岛屿索引/地图种子/存档键、BGM/日长。
- 动画为低开销像素绘制，不动用新外部图片/依赖；夜间/雨天/390 仍可读；不改变船只碰撞、停靠、采集速度。
- 资源保证必须保持初始岛现状（不添加初始采石厂、不移除用户已有建筑/站点；旧档已建对象不丢），不破坏 `island-boat-save-v5` 兼容。
- 每个任务单独 commit；P4 前接最新 `origin/main`；三视口、触屏、旧档、离线单文件回归；不默认读旧任务单/生成页/无关大文件。

## P4：收尾

1. 确认工作区干净、分支包含 P1-P3 且接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs crew-eat-campfire campfire-small sailor-look crew-land shore-tide-currents sea-look daylight ring1-resources island-variety recipes next-island-guide controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261228-crew-campfire-shore
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证休息动画/围坐/潮汐风浪/资源点；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261228-crew-campfire-shore-batch.md。
从最新 origin/main 开 codex/20261228-crew-campfire-shore，完成 P1-P3 后跑 P4：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
