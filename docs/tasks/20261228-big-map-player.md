# P1：大地图显示玩家当前位置

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/minimap.js`（`drawBigMap`/`chartView`/`chartRoutes`/`chartNames`）、`src/render/ship.js`（只读船标风格）、`src/core/state.js`（`boat` 初始化）、`src/world/navigation.js`（自动航线，只读）；测试 `big-map.cjs`、`next-island-guide.cjs`、`minimap-auto-nav.cjs`、`controls.cjs`；新增 `big-map-player.cjs`。不要读旧任务单、生成页面或历史。

## 现状

海图显示岛屿、航线、下一岛圈，但没有玩家船位置；玩家无法判断自己在海图上的位置。`drawBigMap` 使用 `chartView()` 把世界坐标映射到画布。

## 目标

- 在 `drawBigMap` 上实时画出玩家位置标记：用 `boat.x/boat.y` 经 `chartView()` 映射，船头朝向 `boat.angle`；标记须有深色描边/亮色主体、明显区别于岛名、资源点、下一岛黄色圈、货船/自动航线和未知岛剪影；靠近边缘时仍能看见，缩放 1×-4× 位置正确。可用小三角/船形，不新增外链图片。
- 标记必须随船实时移动并随地图平移/缩放更新；停靠/海上、自动航行、手动移动、教程/旧档都正确。不要把它画在静止的旧位置或只在打开地图时计算一次。
- 不改变海图点击选岛、观测、悬停、自动导航、路线/岛名/下一岛标记逻辑；标记只作为绘制层，不拦截点击，不遮挡/替换下一岛目标圈和岛名。可加“你”小标签但不得盖住关键信息。
- 只改大地图，不改小地图/海面船绘制（除非抽出复用函数且无行为变化）。

## 验收

- 打开大地图能看到玩家当前位置；船移动/缩放/拖动地图后标记同步。点击选岛和自动导航不回归；390/1280/2048 都可见，标记不遮岛名/下一岛圈。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs big-map-player big-map next-island-guide minimap-auto-nav controls
node scripts/build.mjs --check
```

新增 `big-map-player`：真实打开海图，记录绘图/像素验证玩家标记在 `chartView` 对应坐标，移动船/缩放后位置更新；同时验证地图点击选岛、下一岛圈仍工作。不要只检查变量存在。

## 交付报告

只写：分支/提交、改动文件、标记样式/位置更新、测试结果、遗留风险。
