# P1：海图二级望远镜提示改为新手教程样式的显著引导

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/minimap.js`（`chartTip`/`chartChoose`/海图 DOM）、`src/index.template.html`、`src/styles.css`、`src/ui/intel.js`（`canObserveIsland`）；测试 `chart-telescope-hint.cjs`、`big-map.cjs`、`controls.cjs`；新增 `telescope-guide.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户反馈

无二级望远镜时点击其他岛，现有提示只是海图最底部 12px 的一行小字（`#chartTip` bottom:48px），像“偷偷摸摸”，不清晰。用户要求像新手教程一样显眼、清楚。

## 目标

- 把提示改成教程式引导卡（不是底部细条）：有明确的标题、图标/装饰、正文和清晰层级，木/金框或与新手教程一致的风格；位置显著（海图上半部/中上部，不贴底），字号/宽度足以一眼读到“获得2级望远镜后可远程查看岛屿情况”。不遮死选岛信息/地图；不成为阻塞模态、不需要强制确认。
- 触发保持原条件：无远程观测（`!canObserveIsland()`）时点击**其他已知岛**显示；点击当前岛/空白/未知岛不显示；有关闭按钮或短暂自动消失，重复点击不叠多张、有合理冷却；关闭海图、获得二级望远镜后清除。不能挡住选岛/拖动/缩放/自动导航/观测按钮。
- 不改科技/观察规则、海图交互、海豹/面板；文案用“2级望远镜”；390/1280/2048 都完整可见，不溢出、不压底部/触屏控制。
- 复用现有教程面板视觉（可在海图内做 tutorial 样式卡，不新增教程步骤/引导队列）；原 `#chartTip` 底部样式删除/替换，避免两套提示同时出现。

## 验收

- 无二级望远镜点其他已知岛出现显著教程式引导卡，含图标/标题/正文和关闭方式；不是底部一行；不挡选岛/导航；有冷却、关闭/获得后消失；当前岛/空白/未知岛不弹；三视口/触屏/旧档。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs telescope-guide chart-telescope-hint big-map controls migration
node scripts/build.mjs --check
```

新增 `telescope-guide`：真实点海图其他岛，检查卡的矩形位置/字号/图标/标题/正文、关闭与冷却、点击穿透、获得观测条件后消失；不要只查旧底部元素 hidden。

## 交付报告

只写：分支/提交、改动文件、卡片位置/样式/交互、关闭/冷却、测试结果、遗留风险。
