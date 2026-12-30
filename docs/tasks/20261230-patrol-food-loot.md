# P6：驻守巡逻船员捡起动物死后的全部食物战利品

- 日期：2026-12-30
- 实现：Codex
- 读取范围：`src/crew/garrison.js`（`patrolIsland`/`patrolMeat`、岗位/战斗优先级）、`src/combat/loot.js`（`collectPickup`/食物入账）、`src/combat/camps.js`（动物/营地掉落）、`src/render/islands.js`（食物掉落绘制）、`src/economy/buildings.js`（账本，只读）；测试 `patrol.cjs`、`production.cjs`、`garrison-meat-pickup.cjs`、`cargo.cjs`、`controls.cjs`、`migration.cjs`；新增 `patrol-food-loot.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户要求

当前主线已有 `patrolMeat`：巡逻员在战斗/休整之外会捡本岛 `kind==='meat'` 掉落，但用户再次明确要求“巡逻船员可以捡起动物死后地上掉落的食物战利品”。本任务审计现有实现并覆盖所有动物食物战利品，而不是只按某一处按钮/单一示例。

- 明确统一判定：动物死亡产生、可入食物账本的拾取物（当前 `meat`，如后续有 food 类动物掉落也按同一判定），驻守巡逻员（`g.patrol`、非休整/维修/生产、可行动）在无战斗/袭击/休整时自动寻路、走到并拾取本岛（`pk.isl===o`）全部此类掉落；只要动物食物，不捡 gear/relic/item/非动物资源；主船在/不在本岛按现有 `collectPickup(pk,o)` 帐本规则进主船共享/岛库存，不重复/不丢数量。战斗、海盗袭击、休整、修复、岗位工作优先，结束后恢复巡逻/捡食物；不可达/被抢先/消失/换岗释放目标，不卡死。
- 检查 `patrolMeat` 与 `collectPickup` 的当前行为/账本/入账 UI；如已满足就保持并补强统一判定/遗漏路径，不重复造第二套拾取；不改动物掉落概率/数量/种类、普通野兽战斗、主船员拾取、货船/储存/存档键、建筑/巡逻路线。多巡逻员不重复抢同一目标/不把未到手的食物重复计账；旧档/三视口/触屏。

## 验收

- 动物死亡掉落食物（含多个/多巡逻员/主船在/不在岛/不可达/战斗/休整/生产）：巡逻实际走过去拾起、掉落消失、账本数量正确；只捡动物食物；不重复/不卡死/旧规则不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs patrol-food-loot garrison-meat-pickup patrol production cargo controls migration
node scripts/build.mjs --check
```

新增 `patrol-food-loot`：真实生成动物食物掉落、驻守巡逻员/多员/不可达/战斗/休整/主船在岛/离岛；不要只调用 `collectPickup` 或只查 `patrolMeat` 存在。

## 交付报告

只写：分支/提交、改动文件、判定/账本/战斗优先/不重复/旧档、测试结果、遗留风险。
