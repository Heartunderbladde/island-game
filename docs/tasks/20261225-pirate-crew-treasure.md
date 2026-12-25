# P3：海盗岛船员改为翻宝藏，移除资源点与可采资源外观

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/world/camps.js`、`src/world/islands.js` 的 `addResourceNodes`、`src/world/fortress.js`、`src/crew/work.js`、`src/crew/garrison.js`、`src/ui/dock.js`、`src/render/islands.js`、`src/render/fortress.js`、`src/render/crew.js`/`sailors.js`、`src/save/persistence.js`；测试 `camp.cjs`、`crew-land.cjs`、`pirate-fortress.cjs`、`production.cjs`、`migration.cjs`。不要读旧任务单、生成页面/历史。

## 目标

海盗岛（4 个 `pirateBase`）是海盗寨/要塞，不应像自然岛一样有木材、石料、纤维、食物、水节点。改成“翻宝藏”：

- 海盗岛不再生成/绘制任何 `o.nodes` 资源点、资源高亮或看起来可采集的自然资源（树、矿石、树桩等）；从 `addResourceNodes`、`setupFortress`、读档后的节点恢复/重定位和渲染入口全部排除 `pirateBase`。4 座要塞的专用场景与建筑保持不变。
- 海盗岛不显示/不提供普通资源采集 UI 与优先级（停靠面板里的资源行、`pickRes` 目标等隐藏/禁用）；不再有船员进入 `gather` 状态。自然岛（P1）仍保留原有资源点逻辑。
- 所有在岛的 AI 船员（登岛船员以及在岛驻守、当前没有战斗/维修/休整任务的人员）改为寻找并翻找**藏宝点**：宝箱、藏宝堆等（可用现有 `prop_treasure_chest_closed/open` 美术，复用后再变成空/开箱状态）。保留战斗、受伤、休整、撤退、救援等现有优先级和流程。
- 藏宝点固定在可行走要塞落脚处（约每座 5–8 处，注意避开建筑/码头/炮位），有有限库存；船员靠近、播放翻找/挖掘动作（可用现有 `dig`/`doing` 帆船动作或新增 `loot` 状态），完成后给一小份现有资源/物资（可沿用现有宝箱掉落/资源生成规则，不新增货币），扣减库存并更新开的宝箱状态。多个船员可协作/分配不同宝箱，耗尽后转入等待/休整，不允许回退成资源采集。
- 用旧档已有海盗岛资源池的剩余价值作为藏宝库存迁移依据或等价折算，避免读档后凭空丢失收益；不凭空增发。海盗岛不要每天自动补充普通资源点。船长是玩家控制角色，不自动翻找；其套索行为留给 P4。
- 清剿奖励双箱（上一批已实现）仍是独立奖励，不要把它们当成普通资源点或翻找点，也不要重复发放。清剿/设施/占领军械坊等原有结算不变。

## 非目标

- 不改自然岛生成、资源数值、正常采集 AI、教程或 4 座要塞的场景美术。
- 不改海盗守卫/瞭望塔/军械坊/难度（上一批）；不改 P4 的漂浮宝箱套索。
- 不改清剿双箱与随机海箱的掉落内容；不引入新资源类型、金币或新存档键。

## 验收

- 4 座海盗岛在新建和旧档加载后 `o.nodes` 为空，画面无木/石/纤维/食物/水节点图标、无可采自然物；停靠面板不显示资源采集行/优先级；登岛船员和驻守船员不会进入 `gather` 或调用 `pickRes`。
- 可行动 AI 船员会以翻宝藏为主要岛上行为；宝箱/藏宝点有有限库存、开箱视觉和翻找动作，完成后奖励与库存变化一致；耗尽后不再采集。战斗/受伤/休整/救援仍按原逻辑优先。
- 旧档仍可读，资源价值折算合理，清剿双箱不重复；三视口正常，无 console 错误；`camp`、`crew-land`、`pirate-fortress`、`production`、`migration` 不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp crew-land pirate-fortress production migration
node scripts/build.mjs --check
```

在 `camp.cjs` 或新增 case 中断言：海盗岛无节点/无采集状态、船员全部转向藏宝点、翻找后库存减少且有奖励、耗尽不回退采集；覆盖一个旧档海盗岛。不要只做静态检查。

## 交付报告

只写：分支/提交、改动文件、藏宝点/奖励方式、测试结果、遗留风险。
