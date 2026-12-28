# P1：移除“休整”浮字、吃东西动画与未满血围坐

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/render/crew.js`、`src/render/sailors.js`（营火/受伤绘制）、`src/crew/work.js`（`syncCampfire`/rest）、`src/combat/casualties.js`、`src/ui/garrison.js`（只读状态文字）；测试 `campfire-small.cjs`、`sailor-look.cjs`、`crew-land.cjs`、`controls.cjs`、`migration.cjs`；新增 `crew-eat-campfire.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`drawCrew` 在 `st==='rest'` 时于头顶绘制“休整”两字；营火 `syncCampfire` 的 idle 条件还要求 `hp>=crewMaxHp(c)`，所以未满血的待命/休整船员无法入座。`st==='rest'` 已有每 2 HP/秒恢复，但没有吃东西/血条回复表现。

## 目标

- **删除浮字**：不再绘制船员头顶的“休整”两字（`worldLabel('休整',...)`）；`garrisonDuty`/面板等其它 UI 的状态文字可保留。不要留下空标签/占位。
- **吃东西动画**：休整中的船员（`st==='rest'`，包括在营火旁休整者）循环播放像素动画：完整鸡腿 → 咬一口 → 只剩骨头 → 下一根鸡腿；用时间/船员相位驱动，无新存档字段、无外链素材、不改变实际回血速率/时长。营火旁其余船员保持坐姿/琴手表现；休整者不要被分配成琴手。
- **血条回复动态**：休整时血条本身平滑向上填充（可在当前填充前加短暂亮绿恢复段/脉冲），现有 2 HP/秒恢复照旧；不把血条隐藏或在低血时不显示。进入/退出休整、满血、结束/离船时动画清理干净。
- **未满血围坐**：去掉“必须满血”门槛，让未满血且可休息的普通船员（`wait` 待命、`rest` 休整，非战斗/非工作/非离船/非战伤硬直）能获得 `campSeat` 并在营火旁按现有姿势入座。`rest` 船员可在营火旁继续按既有速率回血/吃东西；不要让 `syncCampfire` 的低库存补采把休整者派去干活，也不要让休整者成为 `ukulele` 琴手。`battleWound`/`injured` 的独立 60 秒战伤恢复流程和优先级不变。
- 不改恢复速率、战斗/装备/建筑/值守规则、BGM/日长/存档键；不把满血营火的隐藏血条逻辑扩展到非满血。

## 验收

- 休整时看不到“休整”浮字；鸡腿→骨头循环可见，血条随恢复上升；未满血待命/休整船员能在营火就坐（不再被满血门槛卡住）；休整者不会被补采/琴手抢走；战伤、战斗、工作、离船状态和旧档不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs crew-eat-campfire campfire-small sailor-look crew-land controls migration
node scripts/build.mjs --check
```

新增 `crew-eat-campfire`：真实安排低血 `rest`/`wait` 船员、营火场景和逐帧渲染/状态推进，检查不绘制“休整”、鸡腿→骨头阶段、血条填充随 HP 上升、非满血 `campSeat`、rest 不被派工/不被选为琴手；不要把只检查 `st` 当验收。

## 交付报告

只写：分支/提交、改动文件、浮字/动画/血条/围坐/campSeat 边界、测试结果、遗留风险。
