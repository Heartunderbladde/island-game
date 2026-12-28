# P6：驻守船员吃本岛食物回血，船长收取/货船送货等量减少

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/crew/garrison.js`（驻守休整/回血）、`src/core/stats.js`（`payForHealing`/`healRestingCrew`，只读对照）、`src/economy/buildings.js`（`productionInventory`/`creditIsland`）、`src/world/docking.js`（`reclaimStock`）、`src/economy/cargo.js`（`loadCargo`/`cargoArrival`）、`src/save/persistence.js`；测试 `production.cjs`、`patrol.cjs`、`cargo.cjs`、`heal-food-cost.cjs`、`migration.cjs`；新增 `garrison-island-food.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 驻守船员休整回血改为吃**本岛食物库存**，沿用船员 1 食物/5 HP、2HP/s 自然恢复/无食物停回血并暂停恢复计时的口径（只改来源，不改速率/上限）；消耗 `o.stock.food`。若主船正停靠该岛，使用与当前共享的 `state.res.food`（已收回/共享库存，不重复扣）；主船不在该岛时不得扣主船 `state.res.food`，无岛内食物就不回血/不产生免费进度。食物不能扣成负数，恢复/库存累计器读档一致。
- 驻守消耗必须真实减少该岛库存：之后船长停靠 `reclaimStock` 收到的食物等量更少；货船/“快艇送物资”从 `o.stock.food` 装货也自然少装等量，不与回血另做一次扣减/重复加回。主船在岛时按共享库存处理；生产直接进共享库存时不要扣两次。其它驻守行为（巡逻/捡肉 P5/战斗/生产）、主船员吃饭/休息/船长回船恢复规则不变。
- 岛库存仍由生产/送货入账、收取/装货出账；不改变资源 UI 汇总/日耗食物/货船容量/路线/到站/奖励，不新生成资源。不能把驻守吃粮误扣到主船食物当主船远海、也不能让船长收取数量对不上。

## 验收

- 主船离岛、驻守低血且岛有 food：真实回血并扣 `o.stock.food`，主船 food 不变；无岛粮不回血；之后停靠收取数量准确减少；货船从该岛取货装货量准确减少；主船停靠时用共享库存不双扣；存档/负库存/三视口/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs garrison-island-food production cargo patrol heal-food-cost controls migration
node scripts/build.mjs --check
```

新增 `garrison-island-food`：真实驻守回血、岛 stock、主船 food、reclaimStock、货船装货四条路径；不要只调用 `payForHealing` 或只断言库存数。

## 交付报告

只写：分支/提交、改动文件、驻守来源/补给账本/召回与货船/共享停靠/测试结果、遗留风险。
