# P5：驻守巡逻船员自动捡起本岛的肉

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/crew/garrison.js`（`patrolIsland`/`updateGarrisonCombat`/岗位/巡逻点）、`src/combat/loot.js`（`pickups`/`dropPickup`/`collectPickup`）、`src/render/islands.js`（肉绘制）、`src/economy/buildings.js`（`productionInventory`/`creditIsland`）、`src/crew/work.js`（主船员 `nearestPickup`，只读对照）；测试 `production.cjs`、`patrol.cjs`、`garrison-panel.cjs`、`cargo.cjs`；新增 `garrison-meat-pickup.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 驻守船员中处于**巡逻**岗位（`g.patrol`，非休息/非战斗/非维修/非生产）且可行动者，自动寻找本岛（`pk.isl===o`）最近的 `kind==='meat'` 掉落（图三红肉），走到位置并拾取；只捡肉，不捡 gear/relic/item/，不抢主船员已锁定目标/不破坏掉落其它逻辑。战斗/海盗袭击/休整优先，结束后恢复巡逻与捡肉；找不到/被抢先/不可达时回到原巡逻，不能卡死。
- 拾取后肉应从 `pickups` 消失并使队伍获得同等食物：主船停靠该岛时进入当前共享库存；主船不在时记入该岛 `o.stock.food`（与船长收取/货船的同一账本），不得同时加主船与岛；不重复拾取/不凭空生成肉。具体数值沿用 `pk.amount`，不改普通野兽掉落/主船员拾取规则。`pickups` 仍为临时世界对象，不新增存档字段。
- 只有巡逻岗位生效（生产/守岗不擅离，除非原有战斗优先级）；动画/巡逻路线/岗位提示保持，不改变驻守编制/战斗/生产/货船。三视口/触屏可达。

## 验收

- 驻守岛有肉时巡逻船员实际走过去拾起，肉消失、对应库存按上述规则增加；主船在/不在分别验证；战斗/休整/生产不拾取；不捡 gear/relic/item；多巡逻不重复、不可达不卡；主船员/船长/货船规则不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs garrison-meat-pickup production patrol garrison-panel cargo controls migration
node scripts/build.mjs --check
```

新增 `garrison-meat-pickup`：真实生成肉掉落、安置驻守巡逻员并推进移动/拾取，检查库存增量与情形，不要只调用 `collectPickup`。

## 交付报告

只写：分支/提交、改动文件、巡逻/只捡肉/库存账本/战斗优先、测试结果、遗留风险。
