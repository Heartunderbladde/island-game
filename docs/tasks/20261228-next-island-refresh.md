# P2：引导到第二岛后不显示岛的刷新问题（debug）

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/tutorial.js`（`nextIslandGuide`/`nearestExplorableIsland`/`updateNextIslandGuide`）、`src/world/navigation.js`（`resolveAutoNavTarget`/`updateAutoNav`）、`src/world/docking.js`、`src/render/islands.js`、`src/render/scene.js`、`src/core/loop.js`（`camFocus`/相机/`garrisonView`）、`src/ui/intel.js`（观测/返回）、`src/ui/minimap.js`（charted 坐标）、`src/save/persistence.js`；测试 `next-island-guide.cjs`、`big-map.cjs`、`island-fog.cjs`、`tutorial-gather.cjs`、`migration.cjs`；新增 `next-island-refresh.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户报告

玩家拿到“下一岛”引导并导航到第二岛（如海图“白沙洲”）后，海图/抵达提示显示已到，但真实海面看不到该岛、也无法正常靠近/停靠；直到被 Boss 打死并在该岛复活，岛才出现。用户判断像“刷新显示异常”。目前只确定是**到达后世界刷新不显示**，不能预设为小地图视野或 `known` 字段问题：最新源码中岛屿世界绘制并不按 `known` 隐藏，需先复现定位。

## 目标

- 按真实引导链路复现：起始岛清空资源 → 生成下一岛目标 → 点“一键导航” → 实际自动航行抵达目的地；用同一时刻检查/记录：目标岛索引/名称/坐标/`R`/`shape`/图片是否加载、`known`、船位置与摄像机中心、`viewScale`、`pan`、`garrisonView`/`observation`、自动航行目标/抵达距离、地图标记与世界坐标，找出“提示已到但岛不显示”的真实原因并修复。
- 修复后：完成引导导航到达目的地，岛体立即在海面正常可见、可接近并停靠；无需死亡复活、刷新页面或手动查找。不得靠强制全图可见/扩大显示范围/删掉视距优化来掩盖。
- 同时检查相机焦点/引导恢复/观测状态/守军镜头/自动航行终点是否让画面停在错误位置；若问题是岛体资源或刷新时序，需在正确时机刷新而不是只在复活流程里修。复活流程可以继续工作，但不能是唯一修复点。
- 不改岛屿生成随机流/索引/存档格式、海图/选岛逻辑、战斗/资源数值、BGM 或日长；不新增 debug 按钮/外露日志。只在必要处添加可测试的只读检查点。

## 验收

- 在 1280/2048/390 真实引导一次到第二岛，抵达画面内即可看到岛（至少包含目标岛地面/海岸渲染而非只有海和图章），靠近可停靠；无需死亡。手动航行、读档再导航、旧 v1/v2 地图、白天/夜晚、自动航行中断后重规划均不回归。修复需说明根因与为什么复活路径原先能“修复”它。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs next-island-refresh next-island-guide big-map island-fog tutorial-gather migration
node scripts/build.mjs --check
```

新增 `next-island-refresh`：真实点击“一键导航”并等待抵达，检查目标岛在当前相机范围内且图体实际绘制（像素/Draw 调用）、不依赖死亡；再走手动/读档场景。不要只断言 `island.known` 或目标索引。

## 交付报告

只写：分支/提交、改动文件、根因、修复点、三视口/旧档/手动/自动验证、测试结果、遗留风险。
