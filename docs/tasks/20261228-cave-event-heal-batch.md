# 洞穴入口、事件场景、回血耗粮、船长刀光与巡航面板暂停（2026-12-28）

> 前置：`codex/20261228-seal-gear` 已合并（当前 `main@1c7c3cc`）。本批含用户追加任务；使用 Codex Ultra reasoning。

- 分支：`codex/20261228-cave-event-heal`。
- 顺序：P1 洞穴世界入口 → P2 事件形象/动画/镜头 → P3 自然恢复食物 → P4 船长持刀 AOE/视觉对齐 → P5 自动巡航面板暂停时间 → P6 大地图点击海域自动巡航 → P7 全量回归、合并、推送 `main`。
- 关键口径：
  - 挑战守卫/探索洞穴从停靠面板移出，直接以无背景世界 UI 出现在洞穴正上方：刀盾图标 + 挑战守卫、火把图标 + 探索洞穴（保留原有可用/冷却/封印/星级状态）；停靠时可见可点。
  - 有抉择的事件在主角附近生成对应像素场景：商队（两舟两人）划来交易，漂流者（半沉船/扒船人）待救；按事件类型匹配商队/老水手/搁浅渔船/远洋商船/漂流瓶/鱼群/黑帆/触手等合理形象。事件出现给镜头看商船/落水者并让右侧抉择框同时出现；交易/解救有分阶段动画；事件结束/拒绝/超时清理，镜头恢复，不阻塞选择与原有数值。
  - **船员（含驻守）** 回船上/休整/营火/驻守自然回血改为吃东西回血并真实消耗食物：默认 1 食物 / 5 HP（2HP/秒休整、1HP/秒驻守、篝火回满均适用；药包等已有物品成本不重复扣），无食物时不回血并暂停相应恢复计时，补粮继续，不扣负数/不能白回/不能双扣。**船长保留回船上回血的原设定（`updateCaptainRest` 的 10 秒计回/回船恢复与船长既有恢复节奏），不套用船员吃东西扣食物规则**；当前 WIP 已给船长加的食物门控/扣费要撤回。
  - 船长持刀攻击：命中真实 AOE/距离与刀光视觉效果统一，扇面半径/角度/朝向/基准用同一常量/helper，实际扇区内多敌/营地建筑全部命中一次、扇区外/背后不中；视觉不能只画刀尖小十字，不能反向缩小真实 AOE。
  - 自动巡航中打开装备/升级/蓝图/日志/情报/守军等管理面板时世界时间与自动航行一起暂停；关闭恢复原时间/航线，不能半暂停或补帧跳跃。
  - 大地图点击非岛屿海域（不是岛/标签/按钮/拖拽）应转换为世界坐标并自动起航/巡航到该海域；点已知岛仍保持观测/原提示，未知海面不生成岛、不改其它导航规则。
- 不改 BGM、海豹/遗物、科技/装备数值、地图种子、事件概率/奖励/冷却、海盗和平、战斗/事故规则、日耗食物、存档键；不新增引导（洞穴世界入口不是教程）。旧档/三视口/触屏/离线兼容。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261228-cave-world-actions.md](20261228-cave-world-actions.md) | 洞穴上方无背景刀盾/火把入口 |
| P2 | 2 | [20261228-event-scenes.md](20261228-event-scenes.md) | 事件像素场景、交易/解救动画、镜头、右侧抉择 |
| P3 | 3 | [20261228-heal-food-cost.md](20261228-heal-food-cost.md) | 船员回血吃食物；船长保留回船回血 |
| P4 | 追加 | [20261228-captain-sword-aoe.md](20261228-captain-sword-aoe.md) | 船长持刀 AOE 命中与斩击扇面视觉对齐 |
| P5 | 追加 | [20261228-panel-pause-auto-nav.md](20261228-panel-pause-auto-nav.md) | 自动巡航时装备等面板暂停世界时间 |
| P6 | 追加 | [20261228-chart-sea-nav.md](20261228-chart-sea-nav.md) | 大地图点击海域自动巡航 |
| P7 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- 事件场景只用临时视觉对象/现有 Canvas 绘制，不改事件结果、奖励、冷却、触发概率、现有海盗/商船逻辑；事件场景不能生成可战斗单位/改碰撞/改 `ship`/`pirates`；不得重复 spawn 黑帆船。
- 洞穴入口保留原 `showCaveParty` 入口、冷却/封印/已探索状态与 Boss/普通洞穴规则；只移动 UI 与无背景表现。
- 船员回血扣食物必须在食物为 0 时停自然恢复，不能通过时间推进/读档绕过；已有物品治疗不额外扣，不能把食物扣到负数；船长回船上回血不扣食物/不被食物门控。
- 船长持刀只改命中/视觉一致性，不新增额外 AOE 伤害倍率、不改其它船员/炮击/远程/移动。
- 面板暂停只改时间冻结/恢复和自动航行状态，不改变手动操船时原有面板策略、不增删面板、不改输入/存档/事件数值。
- 海域点击只改海图点击到自动航行的映射；不改变点岛观测/提示、海图拖拽/缩放、自动航行速度/到站/取消规则，不在海面生成岛/资源。
- 每个任务单独 commit；P7 前接最新 `origin/main`；三视口/触屏/旧档/离线回归；真实浏览器测试；只读 AGENTS.md、总纲、当前任务单和列出的文件。

## P7：收尾

1. 确认工作区干净、包含 P1-P6、接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs cave-world-actions event-scenes heal-food-cost captain-sword-arc panel-pause-auto-nav chart-sea-nav cave boss-cave-entry boss-cave-party guardians events captain-swing big-map next-island-guide sea-swallow-speed minimap-auto-nav map-m-debug controls campfire-full-heal crew-injured migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261228-cave-event-heal
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证洞穴图标、商队/漂流者动画与镜头、右侧选择框、船员回血扣食物与船长保留回船回血、船长持刀 AOE 与刀光范围、自动巡航面板暂停、海域点击自动巡航；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261228-cave-event-heal-batch.md。
从最新 origin/main 开 codex/20261228-cave-event-heal，完成 P1-P6 后跑 P7：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
