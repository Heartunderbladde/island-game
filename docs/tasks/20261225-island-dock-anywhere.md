# P2：自然岛周围任意岸段都可以停靠

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/world/docking.js`、`src/world/island-masks.js`（`maskShorePoint`/`maskDock`）、`src/world/terrain.js`（`crewLanding`/`islandShorePoint`）、`src/core/runtime.js`、`src/crew/work.js`；测试 `crew-land.cjs`、`tutorial-gather.cjs`、`island-variety.cjs`、`guardians.cjs`。不要读旧任务单、生成页面/历史。

## 现状

自然岛模板在 mask 时代后，`maskShorePoint` 始终围绕 `dock_px` 的木栈桥返回点，`findNear`/`toggleDock` 因此实际只能在那个栈桥附近停靠；岛的另一侧即使贴着岸边也不能停。

## 目标

- 自然岛（`o.shape`）的玩家停靠改为**任意外岸段**：船贴近岛任何一侧的可行岸线时都能停靠；不再要求靠近 `dock_px`。`dock_px`/木栈桥继续作为场景码头保留，但不再是唯一停靠条件。
- 在 `island-masks.js` 增加按船当前位置求最近外岸的函数：从 `o.shape.shore` 找最近可行岸格，返回水侧停船点、陆侧落点、方向和距离；不能选内湖/封闭水域、不能落到陆地或墙体里。
- `findNear` 用它判断任意方向是否可停；`toggleDock` 用该侧的停船点/落点，并设置 `o.landingPos`，保证 `crewLanding`/船员从玩家靠岸这一侧下船，而不是跑回栈桥。保留船体贴岸的船头角度、避障与推离逻辑。
- 4 座黑帆要塞、玩家自建码头、货船/登岛海盗/洞穴等其它海岸交互按既有行为保留；不要顺手改写与停靠无关的 `islandShorePoint` 调用，除非为共享根因且回归全部相关 case。
- 旧档的 `landingPos` 若不在新岸或停靠后过期，能重新计算；不能读档后船员卡在旧码头或海里。

## 验收

- 同一自然岛从北/东/南/西及斜侧贴近外岸都能出现停靠并成功停靠；船在任意一侧的近岸水面；船员从同一侧上岸。岛内有湖湾时不能停到内水或陆地上。
- 栈桥仍在场景中；原先栈桥停靠不回归；4 座要塞、货船/海盗登岛、洞穴入口可用；操作提示正常。
- 三视口无 console 错误；`crew-land`、`tutorial-gather`、`island-variety`、`guardians` 通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs crew-land tutorial-gather island-variety guardians
node scripts/build.mjs --check
```

在 `crew-land` 或新 case 中把船放到自然岛多个方向的实际岸线外，分别按停靠、断言成功、`state.docked`、船在面水、落点/船员在陆上；另验证远离岸边和内湖不能停。不要只测栈桥方向。

## 交付报告

只写：分支/提交、改动文件、岸边选择方式、测试结果、遗留风险。
