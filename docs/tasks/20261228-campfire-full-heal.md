# P2：篝火围坐把未满血船员平滑回满

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/crew/work.js`（`syncCampfire`/休整回血）、`src/render/crew.js`、`src/render/sailors.js`（营火/吃东西/血条）；测试 `campfire-small.cjs`、`crew-eat-campfire.cjs`、`crew-land.cjs`；新增 `campfire-full-heal.cjs`。不要读旧任务单、生成页面或历史。

## 现状

围坐船员已有未满血入座和休整吃东西/血条表现；休整状态在营火旁按 2 HP/秒回血，但 62% 时可能按原休整逻辑起身；待命船员围坐不回血，因此不能稳定“围在篝火旁回满”。

## 目标

- 所有已能围坐的未满血普通船员（`campSeat` 的 `st==='wait'` 或 `st==='rest'`，沿用现有战伤/战斗/工作/离船/离岛限制）在篝火旁按 **现有 2 HP/秒**平滑回血，直到 `crewMaxHp(c)` 完全回满；满血后停止回血、可继续围坐，不产生额外回复/叠加。
- 营火休整中不再因“60% 恢复线”在营火旁提前结束/起身；`campSeat` 时守到满血再按正常休整/待命逻辑转换。离开篝火后未满时的原有休整 62% 复工规则保持不变（不进营火不要改）。
- 复用并保持已实现的鸡腿→骨头动画、平滑血条/绿色恢复表现、无“休整”浮字；围坐回血也必须有同样可读的表现。满血时已有隐藏血条规则不变；不要让恢复动画影响其它船员/UI。
- 不改战斗/装备/建筑/事件/海盗/日长/BGM、恢复速率/上限、存档键和其它休整规则。`battleWound`/`injured` 仍按既有 60 秒流程。

## 验收

- 未满血待命/休整船员在篝火就座后平滑到满血，且不会在 62% 提前起身；满血停止；离开篝火/发生威胁/被补采选走时停止回血；非营火休整仍按原 62% 逻辑。血条/动画/旧档不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs campfire-full-heal campfire-small crew-eat-campfire crew-land controls migration
node scripts/build.mjs --check
```

新增 `campfire-full-heal`：真实时钟推进、低血 wait/rest 船员就座/离座、跨过 62% 到 100% 的边界检查，并断言 2 HP/s、满血停止、无人/离火不回复；不要只测一个 `hp` 终值。

## 交付报告

只写：分支/提交、改动文件、回血速率/62% 边界/满血停止/动画、测试结果、遗留风险。
