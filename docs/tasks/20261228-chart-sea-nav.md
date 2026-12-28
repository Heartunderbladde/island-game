# P6：大地图点击海域自动巡航到该区域

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/minimap.js`（`chartView`/`chartChoose`/`chartCanvas.onpointerup`/`chartIslandAt`）、`src/world/navigation.js`（`setAutoNavDestination`/`resolveAutoNavTarget`/`autoNavPaused`）、`src/core/loop.js`、`src/index.template.html`、`src/styles.css`；测试 `big-map.cjs`、`next-island-guide.cjs`、`minimap-auto-nav.cjs`、`map-m-debug.cjs`、`controls.cjs`；新增 `chart-sea-nav.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 大地图点击**非岛屿的海域**（空白海面，不是岛、岛名、岛屿标签、按钮或拖拽）时：把点击位置转换为世界坐标，调用 `setAutoNavDestination(wx,wy,0,false,true)`（`fixedIsland=false`），关闭大地图并自动巡航到该目标海域；目标显示为“目标海域”，不走最近岛吸附。船在停靠时也应自动起航/集结后巡航（沿用现有自动起航规则）；到达/取消/接管/其它现有自动导航流程照常。
- 保留点击已知岛/岛名的原海图观测/选择行为及无二级望远镜提示；点击岛屿不能改成普通海域导航。点击海图上的 UI 按钮/缩放/拖拽阈值不能误触发。未知/海上区域不需生成岛或改变资源，不写入新目标岛索引/永久世界实体；不改海图/自动航线当前位置标记/下一岛引导/小地图导航规则。
- 自动巡航中重复点海面会替换目标；到达后自动停止；`WASD`/方向键/摇杆接管、取消按钮/提示条、战斗/停靠/面板/教程等现有 `autoNavPaused` 规则保持；不因新目标卡住或保存脏数据。三视口/触屏；地图关闭后应有清晰路线/自动航行状态提示（沿用现有 HUD 即可）。
- 不改 BGM/海豹/事件/装备/回血；真实测试点击海域、岛屿、空白/拖拽、海上/停靠/自动航行中断与到达。

## 验收

- 海上/停靠打开大地图点击海域，自动生成到该坐标的自动航行并关闭海图，目标不是岛；路线可走、到达停止，取消/接管/面板暂停正常；点岛仍观测/原提示；拖拽/点按钮/点空白 UI 不误导航；旧档/三视口/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs chart-sea-nav big-map next-island-guide minimap-auto-nav map-m-debug controls migration
node scripts/build.mjs --check
```

新增 `chart-sea-nav`：真实点海面计算目标世界坐标、调用自动航行、关闭海图、到达/取消/接管，并验证点岛仍观测；不要只断言 autoNav 非空。

## 交付报告

只写：分支/提交、改动文件、海面/岛屿/拖拽/停靠/到达、测试结果、遗留风险。
