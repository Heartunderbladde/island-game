# P1：接手 WIP——教程目标岛泊位圈与自然岛 1.56 倍收尾

- 日期：2026-12-25
- 实现：Codex
- 现有 WIP：本地 `codex/island-scale-tutorial-berth` 的未提交改动；用户已确认**全部收尾**。先保留这些改动，不要 reset。若在手工作树中找不到 WIP，按下方目标补做。
- 读取范围：`src/ui/tutorial.js`、`src/world/docking.js`、`src/world/island-masks.js`、`src/world/island-layout.js`、`src/world/starter.js`、`tests/cases/tutorial-berth.cjs`、`tests/cases/island-variety.cjs`、`tests/cases/tutorial-gather.cjs`、`tests/cases/crew-land.cjs`、`tests/cases/migration.cjs`。不要读旧任务单、`index.html`、`dist/`、`docs/history/`。

## 现状

`main` 的教程目标圈仍用 `islandShorePoint`，会指向固定栈桥/港口，而不是船当前一侧最近的真实泊位。现有 WIP 已把目标圈、箭头和实际停靠统一到 `playerDockPoint`，并加入 `tutorial-berth` 测试；同时 WIP 还含自然岛在上一版 1.3 倍基础上再放大约 20%（到 1.56 倍）、开局船与岛留 48 净空、码头/渔场岸格适配。

## 目标

- 完成并验证 WIP 的教程目标圈：步骤 0/1 的目标圈、引导箭头和停靠必须使用船当前一侧最近的可行水面泊位，不再固定港口；任何方向的来船都应指向真实泊位。靠岸时只移动“目标岛”文字，不让文字挡住船体/血条/船长名，圈心仍为实际泊位。
- 保留并完成 WIP 的 `playerDockPoint` 复用（实际停靠使用同一点）、1.56 倍自然岛缩放、出生净空与码头/渔场岸格适配；验证不会造成岛体重叠、资源/营火/码头落水或初始船被陆地覆盖。
- 保留 8 套自然模板、16/17 岛兼容和旧档可读。把原有 `tutorial-berth` 测试纳入提交，不删除测试或降低断言。
- 只收尾这组已有 WIP；不要顺手改战斗、洞穴、天气或其它系统。

## 验收

- 新档从初始岛东/西等方向靠近，教程圈与箭头始终对准同一最近泊位；停靠后船心与圈心一致；非栈桥方向也成立。`tutorial-berth` 三视口通过。
- WIP 的缩放/码头/渔场测试通过；`island-variety` 的岛间距、出生净空、停靠/捕鱼岸格、8 模板和新旧档断言通过；`tutorial-gather`、`crew-land`、`migration` 不回归。
- 无 console 错误；工作区干净，WIP 改动完整进入 P1 commit。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs tutorial-berth tutorial-gather island-variety crew-land migration
node scripts/build.mjs --check
```

必须用 `tutorial-berth` 的实际渲染/停靠断言验证目标圈，不只看常量；至少跑一个旧档地图。

## 交付报告

只写：分支/提交、WIP 收尾项、改动文件、测试结果、遗留风险。
