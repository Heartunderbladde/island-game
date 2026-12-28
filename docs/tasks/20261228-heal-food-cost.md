# P3：船员自然回血吃食物，船长保留回船回血

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/crew/work.js`（休整/营火回血）、`src/crew/garrison.js`（驻守休整）、`src/crew/captain.js`（船长休整/回船恢复）、`src/core/state.js`、`src/core/stats.js`、`src/save/persistence.js`、`src/render/crew.js`（恢复表现，只读）；测试 `campfire-full-heal.cjs`、`crew-injured.cjs`、`campfire-small.cjs`、`migration.cjs`；新增 `heal-food-cost.cjs`。不要读旧任务单、生成页面或历史。

## 现状（WIP 注意）

上一轮 P3 未提交 WIP 已把 **船长** `updateCaptainRest`/`updateCaptainAshore` 也接到 `payForHealing`/食物门控，这不符合用户最新要求。恢复时必须保留/撤回船长相关改动，只让船员吃食物。

## 目标

- **船员**自然生命恢复改为真实消耗食物：默认 **每恢复 5 点生命消耗 1 食物**（`HEAL_FOOD_PER_HP=0.2`，集中常量配置；按实际恢复量累计/整点结算，避免重复扣）。覆盖主船船员休整（`st==='rest'`）、营火围坐回血（含 `wait` 围坐）、驻守船员休整、船员回船上/战后返船自然回血；药包/医疗道具/洞穴商品等已有物品成本的恢复不额外重复扣食物。
- 食物必须真实从 `state.res.food` 扣除，不能扣成负数；食物不足时不产生白回血：船员自然恢复暂停，对应休整/驻守恢复的计时同步暂停，补到食物后继续；不能因计时到点而凭空回满/留下负食物。**每点船员自然恢复只扣一次**（营火与休整重叠等路径不能双扣）。
- **船长例外**：保留现有“回船上回血”机制（`captainRestLeft` 10 秒计回、`updateCaptainRest` 的 HP 恢复与船上休整）以及船长既有休整恢复节奏，**不套用船员吃东西回血、不扣食物、不被食物门控**；无食物也能按原规则回船恢复。不要改船长回船计时/伤害/登岛规则。若 WIP 已加船长食物扣费/暂停，撤回。
- 保持现有自然回血速率/上限（船员 2HP/秒、驻守 1HP/秒、船长原恢复节奏）和现有治疗/动画/血条表现；不改战斗伤害、装备、资源产出、日耗食物、兵工厂/药包、存档键、海豹/BGM/事件。食物为 0 的提示不要刷屏；可小提示但不新增阻塞 UI。
- 现有 `state.res.food` 可被日耗/治疗叠加；存档读档后不能因累计器丢失而重复扣/免费回；旧档兼容。

## 验收

- 低血船员休整、围营火、驻守休整、回船自然恢复实际扣食物且比例正确；无食物时船员血量不涨、恢复计时暂停，补粮继续；不同时双扣；药包/道具成本不变。**船长回船/休整照旧回血，不扣食物、无食物也能恢复**。日耗/存档/三视口/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs heal-food-cost campfire-full-heal campfire-small crew-injured controls migration
node scripts/build.mjs --check
```

新增/更新 `heal-food-cost`：逐项隔离船员休整、营火、驻守，检查 1食物/5HP、无食物暂停、补粮、计时、无重复扣和药包不扣；同时明确断言船长回船回血不扣食物、无食物仍恢复、不暂停 10 秒计时。不要只测一个总数或直接调用扣食物函数。

## 交付报告

只写：分支/提交、改动文件、船员恢复来源/比例/无粮暂停/单次扣、船长保留回船恢复、测试结果、遗留风险。
