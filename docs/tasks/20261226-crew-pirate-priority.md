# P6：船员自卫优先与停泊船免遭海盗持续炮击

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/crew/work.js`、`src/combat/land.js`、`src/combat/raids.js`、`src/combat/pirates.js`、`src/crew/garrison.js`（只查野兽目标/战斗状态）；测试 `crew-land.cjs`、`beasts.cjs`、`pirates.cjs`、`pirate-landing.cjs`；新增 `crew-pirate-behavior.cjs`。不要读旧任务单、生成页面或历史。

## 现状

- 有海盗威胁时，`updateCrew` 先进入海盗警报分支并调用 `raiderAlertTarget`，普通野兽协助分支只在没有海盗威胁时生效。因此正在赶往海盗的船员即使被野兽锁定/咬，也不会优先还击野兽。
- `pirateSupportFire` 的候选列表包含 `boat`，没有像 `pirateTargetValid` 那样排除停泊状态；船员停靠岛屿时，近岛海盗仍会不断朝主角船开炮。

## 目标

- 船员个人受到野兽主动攻击/锁定（而非只是附近有野兽）时，优先把该野兽作为战斗目标，即使他原本正在赶往登岛海盗；只改变被攻击的这个船员，不把全体船员从海盗目标拉走。只对实际威胁自己的野兽自卫，避免路过时被任意野兽拉走。野兽死亡/不再敌对/威胁解除后，恢复原来的海盗警报目标；海盗已清完则正常回岗。保留掩护、低血撤退、战斗范围、武器和现有工作状态。
- 停泊中的主角船不可被海盗船炮击/持续炮击：当 `state.docked` 时，海盗的普通支援炮火/技能目标排除主角船；其他货船仍按原规则可被攻击。离港后恢复原海盗目标规则。海盗靠近→释放登岛队伍→登岛战斗的触发、2/3/4 数量、拆建筑和撤退完全不变；不能因为不再炮击停泊船就取消或拖延登陆。
- 不修改野兽/海盗数值、仇恨范围、生成概率、登岛路径、货船规则和接舷战。

## 验收

- 一名船员正在赶往登岛海盗途中，被野兽锁定/咬后优先反击该野兽；其他船员仍继续海盗目标；野兽威胁结束后恢复海盗目标，不卡在半路。
- 停泊状态推进海盗接近时，主角船 HP 不因海盗炮火下降，但登岛海盗仍正常释放；未停泊时海盗可继续炮击主角船，货船仍可被攻击。三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs crew-pirate-behavior crew-land beasts pirates pirate-landing
node scripts/build.mjs --check
```

新增 `crew-pirate-behavior`：用真实 `updateCrew`/`updatePirates` 推进“赶往海盗→被野兽攻击→解决→恢复”和“停泊不挨炮/仍登岛→离港可挨炮”两条链。不要只设置 target 或 HP 后做静态断言。

## 交付报告

只写：分支/提交、改动文件、自卫判断与目标恢复、停泊炮击规则、测试结果、遗留风险。
