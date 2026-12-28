# P3：船员/船长自然回血真实消耗食物

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/crew/work.js`（休整/营火回血）、`src/crew/garrison.js`（驻守休整）、`src/crew/captain.js`（船长休整）、`src/core/state.js`、`src/core/stats.js`、`src/save/persistence.js`、`src/render/crew.js`（恢复表现，只读）；测试 `campfire-full-heal.cjs`、`crew-injured.cjs`、`campfire-small.cjs`、`migration.cjs`；新增 `heal-food-cost.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 自然生命恢复改为真实消耗食物：默认 **每恢复 5 点生命消耗 1 食物**（`HEAL_FOOD_PER_HP=0.2`，可集中常量配置；按实际恢复量累计/整点结算，避免重复扣）。覆盖主船船员休整（`st==='rest'`）、营火围坐回血（含 `wait` 围坐）、驻守船员休整、船长休整/恢复；药包/医疗道具/洞穴商品等已有物品成本的恢复不额外重复扣食物。
- 食物必须真实从 `state.res.food` 扣除，不能扣成负数；食物不足时不产生白回血：该自然恢复暂停，对应休整/船长休整/驻守恢复的计时同步暂停，补到食物后继续；不能因计时到点而凭空回满/留下负食物。**每个自然恢复只扣一次**（营地与休整重叠/船长 `updateCaptainRest` 两条路径不能双扣）。
- 保持现有自然回血速率/上限（2HP/秒、驻守 1HP/秒、船长原恢复节奏）和所有现有治疗/动画/血条表现；不改战斗伤害、装备、资源产出、日耗食物、兵工厂/药包、存档键、海豹/BGM/事件。食物为 0 的提示不要刷屏；可在恢复时用小提示/状态表现，但不新增阻塞 UI。
- 现有 `state.res.food` 可被日耗/治疗叠加，存档读档后不能因累计器丢失而重复扣/免费回；旧档兼容。

## 验收

- 低血船员休整、围营火、驻守休整、船长休整实际扣食物且比例正确；无食物时血量不涨且恢复计时暂停；补粮继续；不同时双扣；药包/其它道具成本不变；日耗食物与存档/三视口/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs heal-food-cost campfire-full-heal campfire-small crew-injured controls migration
node scripts/build.mjs --check
```

新增 `heal-food-cost`：逐项隔离休整、营火、驻守、船长，推进 HP/食物，检查 1食物/5HP、无食物暂停、补粮、计时、无重复扣和药包不扣；不要只测一个总数或直接调用扣食物函数。

## 交付报告

只写：分支/提交、改动文件、恢复来源/比例/无粮暂停/单次扣、测试结果、遗留风险。
