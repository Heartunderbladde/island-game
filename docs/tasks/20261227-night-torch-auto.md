# N1：夜间自动举火把出工（不恢复控制入口）

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/crew/work.js`、`src/economy/calendar.js`、`src/core/state.js`、`src/core/loop.js`、`src/render/crew.js`、`src/save/persistence.js`、`src/index.template.html`、`src/styles.css`；测试 `night-light.cjs`、`crew-land.cjs`、`controls.cjs`、`tutorial-gather.cjs`、`migration.cjs`；新增 `night-torch-restore.cjs`。不要读旧任务单、生成页面或历史。

## 现状

上一份 UI 批次为删除“夜间出工控制面板”同时把夜间行为改成了固定停工：`state.torchMode=false`、`updateTorch` 空实现、夜间 `newShoreTarget` 直接返回/工人 wait。用户明确：**只删除控制入口**，保留原来的“消耗木材举火把继续工作/探索”设定；现在晚上员工自动挂机是 bug。

## 目标

- 夜间只要木柴 > 0，船员沿原有工作/采集/探索状态自动继续，不再强制回 `wait`；白天行为不变。恢复火把耗木：有实际出工/探索时每 15 秒全队消耗 1 木材（沿用旧 `updateTorch` 频率与是否工作的条件），不工作时不吃木；木材耗尽时按旧规则停工/歇息，天亮/补到木材后恢复自动出工。
- 不再有玩家“夜间出工”开关：不恢复顶部按钮、功能栏入口、快捷键、设置或状态偏好；旧存档 `torchMode` 字段可保留兼容但不得再把夜间关成挂机。内部火把视觉/判断需随夜间自动工作正常显示（可用固定启用或明确新状态，但不得产生新的手动控制）。
- 不改变火把耗木的 15 秒节拍、资源产出、采集时长、探索/船员移动、夜晚照明、天气/时间、配方、战斗、UI 功能栏或存档键；不改 P1-P3 其它改动。

## 验收

- 夜间有木时船员继续采集/探索，木材按 15 秒实际工作消耗；无木/无工作时停止，天亮或补木恢复；无“夜间出工”按钮/快捷键/设置，旧档不会因 `torchMode:false` 挂机。游戏循环不再空转卡住，HUD/教程/触屏正常。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs night-torch-restore night-light crew-land controls tutorial-gather migration
node scripts/build.mjs --check
```

新增 `night-torch-restore`：真实在夜间让工人工作并推进 15 秒，检查产出/木材扣除、无工作时不吃木、木材 0 停工、天亮恢复；断言旧档 `torchMode:false` 也自动工作，且 DOM 无夜间控制。不要只调用 `updateTorch`。

## 交付报告

只写：分支/提交、改动文件、夜间自动/耗木/停工边界、移除的控制入口、测试结果、遗留风险。
