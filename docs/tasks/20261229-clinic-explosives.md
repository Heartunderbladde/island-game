# P4：潮汐诊所产药包 + 新增产炸药建筑（人口 60）

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/economy/buildings.js`（`BUILDINGS`/`TECHS`/`produceBuilding`/`buildingRecipeLine`/`buildingDesc`）、`src/economy/sites.js`（`updateBuildings`）、`src/core/stats.js`（`addItem`/`itemSlots`）、`src/ui/dock.js`（配方/卡片/救治按钮）、`src/render/buildings.js`（诊所/新建筑绘制）、`src/ui/hud.js`、`src/crew/garrison.js`（生产岗位/到岗）、`src/save/persistence.js`；测试 `production.cjs`、`building-cards.cjs`、`buildingsort.cjs`、`building-move.cjs`、`clinic`/`medicine` 相关、`controls.cjs`、`migration.cjs`；新增 `clinic-explosives.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- **潮汐诊所（用户称医疗馆，现有 `clinic`）**：保留原解锁 30/科技 `medicine`/造价/救治按钮与救治效果，同时新增周期生产：需要 1 名驻守到岗，每轮（集中常量，建议 1 药包 / 30s）产出 1 个 **药包 `medkit`**；建筑卡/描述/配方/图标/生产进度显示“药包”，不再只写救治。救治不改费用/效果。
- **新增建筑：潮汐火药坊**（`powderworks`，可命名）放后续人口：**人口 60 解锁**，位于诊所(30)后、灯塔(100)前，不新增科技门槛；造价合理（木/石/纤维），施工/修复/升级/破坏延续现有建筑系统；1 名驻守到岗周期（集中常量，建议 1 炸药 / 30s）产出 1 个现有 **炸药 `keg`**。建筑卡/描述/配方/图标/生产进度显示“炸药”；不改变现有炸药战斗效果/炮术科技/其它建筑解锁/生产规则。
- **道具产出机制**：`produceBuilding` 支持产出道具（item）而不只资源；两种产出进入**主船全局道具库存 `state.items`**（与现有药包/炸药一致）。受 `itemSlots()` 上限约束：库存满时不产出、不扣材料、不转成木材、不丢产出，腾出槽后继续；不另建岛上道具库存/不改存档键。无驻守到岗/损坏/海盗/未生产时不产出；离开主船所在岛仍可生产（走现有驻守生产循环），但道具仍进全局库存。不得改变现有资源生产/配方/比例/空投/商店。
- UI/提示：修复 `BUILDINGS` 描述/配方输出对 `res` 的假设，避免 `d.res` 为空报错；新建筑图标/像素美术与现有风格一致；诊所救治按钮保留。旧档已有诊所/建筑/ garrison 兼容，新建筑旧档仍可建造，不重复/不丢库存；三视口/触屏/键盘/离线。

## 验收

- 真实造诊所/火药坊、驻守到岗并推进生产：药包/炸药进入全局库存、每轮一次、无到岗不产、库存满暂停不转木；旧建筑/救治/资源生产不回归；火药坊 60 解锁、诊所 30/medicine 不变；三视口/触屏/旧档。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs clinic-explosives production building-cards buildingsort building-move controls migration
node scripts/build.mjs --check
```

新增 `clinic-explosives`：真实生产/到岗/满库存/无材料/救治/新建筑解锁/旧档；不要只查 BUILDINGS 配置。

## 交付报告

只写：分支/提交、改动文件、诊所/火药坊解锁/产出节奏/到岗/满库存/旧档、测试结果、遗留风险。
