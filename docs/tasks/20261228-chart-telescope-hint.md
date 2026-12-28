# P3：无二级望远镜点击其他岛的小提示

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/minimap.js`（`chartChoose`/海图 UI）、`src/ui/intel.js`（`canObserveIsland`/观测）、`src/index.template.html`（海图区）、`src/styles.css`（小提示）、`src/input/touch.js`（触摸选岛）；测试 `big-map.cjs`、`next-island-guide.cjs`、`minimap-auto-nav.cjs`；新增 `chart-telescope-hint.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 在玩家没有满足远程观测条件（`!canObserveIsland()`，或明确未获得二级望远镜）时，于海图点击/选择**其他已知岛**（不是当前停靠岛、不是玩家自己），弹出一个小型、非模态提示：“获得2级望远镜后可远程查看岛屿情况”。提示不得挡选岛、拖动、缩放、自动导航或遮挡海图关键信息；短时间冷却/触发间隔，避免连续点击刷屏；关闭海图或条件满足后隐藏/清除。
- 仍保留海图原有选择/信息栏/“点岛实时观测”等行为；若能远程观测，不弹此提示，正常观测。点未知岛/自己/空白不弹；触屏点击与鼠标确认一致；不要把它做成新的阻塞弹窗或全局事件卡。
- 不改望远镜/科技解锁条件、岛屿信息、自动导航、观测量规则或海图布局（只加小型提示）；文案用「2级望远镜」；获得后无需刷新页面即停止提示。

## 验收

- 无二级望远镜时点其他已知岛，海图出现小提示且选岛/导航仍正常；多次点击有节流；点击当前岛/空白/未知岛不弹；满足条件后点击只观测不提示；关闭/重开清除；三视口与触屏通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs chart-telescope-hint big-map next-island-guide controls migration
node scripts/build.mjs --check
```

新增 `chart-telescope-hint`：真实海图点击已知其他岛/当前岛/空白，断言提示文字、时序、冷却、点击穿透和望远镜满足后消失；不要只查字符串存在。

## 交付报告

只写：分支/提交、改动文件、提示触发/冷却、触屏、测试结果、遗留风险。
