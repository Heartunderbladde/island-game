# P5：船长倒下后船内 10 秒休整与满血 E 单独下船

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/combat/island-boss.js`、`src/combat/casualties.js`、`src/combat/land.js`、`src/crew/captain.js`、`src/crew/work.js`、`src/world/docking.js`、`src/input/keyboard.js`、`src/ui/hud.js`、`src/ui/dock.js`、`src/index.template.html`、`src/styles.css`；测试 `captain-swing.cjs`、`crew-pirate-behavior.cjs`、`crew-land.cjs`、`controls.cjs`、`tutorial-gather.cjs`；新增 `captain-rest.cjs`。不要读旧任务单、生成页面或历史。

## 现状

船长 HP 归零时由 `killCrewInCombat` 直接改回 40% 血量并撤回船上，不会永久死亡；装备/接舷/驻守系统按 `idx=0` 识别船长。用户希望船长倒下后有一个约 10 秒的船内恢复过程，并在回满后按 E 单独下船，而不是召回所有船员。

## 目标

- 船长在岛上战斗（包括受击/技能/海盗/Boss）HP 降到 0 时，不永久死亡、不减少 `crewLost`/人口：改为进入**船内休整**状态（hp=0、在船上、不可战斗/不可操控），其他船员状态、位置、装备、战斗继续不变。可在现有 `killCrewInCombat` 的船长分支统一实现。
- 船内休整期间 10 秒线性回满（按当前 `crewMaxHp`；约 10s，不因工具/护甲/职业改变时长）；HUD/船旁有可见血条与剩余时间，回满后显示“按 E 下船”（仅停靠时）。
- **满血特殊 E**：船长处于该休整状态且已回满、玩家位于停靠岛时，按 E 只让船长本人下船（站到岛上、恢复可控），不调用 `startRally`、不召回其他船员、不自动起航；下船后该特殊状态清除，再按 E 仍按原规则召集全船。其它状态（正常船长、未满休整、普通船员、海上）的 E 起航/召集逻辑不变。未满时不要提前让船长下船。
- 不改普通船员的负伤/战伤/死亡规则，不改 E 的普通召集、集结队列、边缘/触屏提示或船长装备；不新增永久死亡/换船长系统，不改存档键。

## 验收

- 船长倒下立即回船休整，10 秒内血量/进度条增长且不可操控；回满后能在停靠状态按 E 单独下船，不触发 rally、不带走其他船员；普通 E 召集仍可随后使用；不在满血/未停靠时误触发。驻守/接舷/船长攻击/教程无回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs captain-rest captain-swing crew-pirate-behavior crew-land controls tutorial-gather
node scripts/build.mjs --check
```

新增 `captain-rest`：真实让船长在岛战中归零，检查不死亡、约 10s 回满、血条/提示、E 满血单独下船且不改变 other crew/离岸状态；再按 E 验证普通召集。不要只设置布尔值。

## 交付报告

只写：分支/提交、改动文件、休整/血条/E 特例、普通召集保持、测试结果、遗留风险。
