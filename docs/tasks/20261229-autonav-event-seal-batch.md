# 自动巡航面板、固定事件场景、海豹减速、洞穴引导、巡逻捡肉与驻守岛粮（2026-12-29）

> 前置：`codex/20261228-cave-event-heal` 已合并（当前 `main@cd72ede`）。本批包含用户对上一批“面板暂停时间”的反向修正与 5 项新增。

- 分支：`codex/20261229-autonav-event-seal`。
- 顺序：P1 自动巡航不因面板暂停 → P2 事件场景生成后固定 → P3 海豹减速 → P4 首次洞穴引导 → P5 巡逻船员捡肉 → P6 驻守吃岛内食物 → P7 全量回归、合并、推送 `main`。
- 关键口径：
  - **修正上批 P5**：自动巡航进行时，打开装备/升级/蓝图/日志/情报/守军/Tab 面板（含卡片详情等可浏览管理面板）不再暂停世界时间、日期/消耗、天气/事件/船员或自动航行；玩家可以边看面板边自动开船，关闭面板也不补算。手动操船时现有面板暂停策略不变；真正的阻断式模态/教程流程按现有规则。
  - 事件场景（商队/漂流者/搁浅船等）在生成时选定一个世界位置后**固定不变**，不随主角船移动/船体相对漂移；动画演员、物体和水面演出只在固定场景内运动。事件结束/拒绝/超时清理；镜头可看场景后恢复。
  - 小海豹从屏幕外游来的速度从当前约 125 降到约 82 像素/秒（约慢 1/3），让玩家看清过程；到达等待/互动/每日来访/保存恢复与奖励规则不变，不改变时间窗口/触发概率/食物/遗物。
  - 第一次遇到洞穴时给一次小型教程式说明，解释火把=探索、刀盾=挑战守卫、选队/冷却/封印/奖励等，图标仍在洞穴上方；每档只出现一次、不新增主教程步骤、不重复/不挡操作；旧档未读也只补一次，读档不重播。
  - 驻守巡逻船员在非战斗/非休整时自动捡起本岛掉落的 **肉**（pickup kind `meat`）；只捡肉不捡装备/遗物/道具；战斗/受伤优先，捡完回到巡逻。肉记到本岛/当前可收取库存的同一账本，船长来收取或货船送货时自然少掉。
  - 驻守船员自然回血改吃**本岛的食物库存**：消耗 `o.stock.food`（若主船正停靠该岛则使用当前共享 `state.res.food`，因为货已收回）；不发食物时不回血；船长之后 `reclaimStock` 收取到更少，货船“快艇/送货”从 `o.stock` 装货也少掉；不一并扣主船远海食物。
  - 不改 BGM、海豹/事件/洞穴/战斗数值、地图种子、存档键、导航目标/到站规则；旧档/三视口/触屏/离线兼容。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261229-autonav-panels-live.md](20261229-autonav-panels-live.md) | 自动巡航时看面板不暂停时间/航行 |
| P2 | 2 | [20261229-event-scene-fixed.md](20261229-event-scene-fixed.md) | 事件场景生成后位置固定 |
| P3 | 3 | [20261229-seal-slower.md](20261229-seal-slower.md) | 海豹游来速度降低 |
| P4 | 4 | [20261229-cave-first-guide.md](20261229-cave-first-guide.md) | 首次洞穴引导与说明 |
| P5 | 5 | [20261229-garrison-meat-pickup.md](20261229-garrison-meat-pickup.md) | 驻守巡逻船员自动捡肉 |
| P6 | 追加 | [20261229-garrison-island-food.md](20261229-garrison-island-food.md) | 驻守吃岛内食物，收取/送货等量减少 |
| P7 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- P1 只改自动巡航下的时间/自动航行暂停规则，不改手动操船面板暂停、自动航线/到站/取消、输入、存档；不得让阻断式模态被穿透或自动巡航无休止。
- P2 只改事件场景锚定/演出，不改触发概率/奖励/冷却/事件结果、现有海盗/商船实体、镜头恢复/输入；不得生成新可战斗单位。
- P3 只改海豹游来速度常量/移动时间及其测试，不改触发窗口、等待/互动时间、奖励、保存恢复、其它 NPC。
- P4 只加首次洞穴说明，不改洞穴/守卫数值、队伍选择/奖励/冷却、现有洞穴按钮/图标；引导不得阻断/叠窗/重复。
- P5/P6 只改驻守巡逻捡肉与岛内食物账本，不改普通野兽掉落/主船员拾取/货船规则/资源数值/存档键；不能把岛库存扣成负数，不能在岛外偷用主船食物；船长/货船收取结果必须对得上。
- 每个任务单独 commit；P7 前接最新 `origin/main`；三视口/触屏/旧档/离线回归；真实浏览器测试；只读 AGENTS.md、总纲、当前任务单和列出的文件。

## P7：收尾

1. 确认工作区干净、包含 P1-P6、接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs auto-nav-panels-live event-scene-fixed seal-slower cave-first-guide garrison-meat-pickup garrison-island-food panel-pause-auto-nav event-scenes seal-model seal-milestones seal-daily cave-world-actions captain-sword-arc heal-food-cost production patrol garrison-panel cargo controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261229-autonav-event-seal
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证自动巡航看面板、事件不漂移、海豹速度、洞穴引导、巡逻捡肉、驻守吃岛粮与收取；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261229-autonav-event-seal-batch.md。
从最新 origin/main 开 codex/20261229-autonav-event-seal，完成 P1-P6 后跑 P7：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
