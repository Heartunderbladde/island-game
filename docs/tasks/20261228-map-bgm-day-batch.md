# 大地图玩家位置、第二岛刷新、BGM 与 3 分钟一天（2026-12-28）

> 前置：`codex/20261227-night-torch-restore` 已完成并合并（当前 `main@c094874`）。用户已确认提供音频文件用于本轮。

- 分支：`codex/20261228-map-bgm-day`。
- 顺序：P1 地图玩家位置 → P2 第二岛刷新 debug → P3 BGM 区块 → P4 3 分钟一天 → P5 全量回归、合并、推送 `main`。
- 关键口径：
  - 大地图上新增玩家当前位置标记，位置随船实时变化，不遮挡岛名/下一岛圈，不改变点击选岛与自动导航。
  - 复现并修复“引导到第二岛后世界看不见岛、死亡复活才出现”的刷新问题；不靠增加视野/直接强制全图显示掩盖。修复后到达目的地即可看见岛，无需死亡或刷新页面。
  - BGM 分区块随机播放：现有 `ukulele` 区块作为主 BGM，加入 `B-Chasing-Waves-Full.mp3`、`D-Wave-Call-Full.mp3`；新增 `campfire` 区块放 `A-Sea-Breeze.mp3`、`C-Afterglow.mp3`，船员围在营火旁时播放。每个区块独立洗牌、避免立即重复；以后只加 `media.json` 列表即可。旧版权 BGM 继续关闭。
  - `DAY_LEN` 120→180 秒，保持昼夜比例、事件/结算逻辑；更新依赖 120 的测试。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261228-big-map-player.md](20261228-big-map-player.md) | 大地图实时玩家位置标记 |
| P2 | 2 | [20261228-next-island-refresh.md](20261228-next-island-refresh.md) | 第二岛到达后立即显示，回归验证 |
| P3 | 3、5 | [20261228-bgm-blocks.md](20261228-bgm-blocks.md) | 主/营火 BGM 两区块、四首音频、随机播放 |
| P4 | 4 | [20261228-day-3min.md](20261228-day-3min.md) | 每个游戏日 3 分钟 |
| P5 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- 只改本计划列出的地图/引导刷新/BGM/日长相关代码、配置、音频、测试；不改岛屿生成随机流/存档格式、海图选岛逻辑、战斗/资源/科技/建筑/驻守规则、旧 BGM、UI 布局。
- 音频使用用户提供的四个文件；不引入外链/额外素材。营地 BGM 不能与主 BGM 同时叠播；音乐开关、隐藏标签页、结束/静音规则保持一致。
- 三视口、触屏、旧档迁移、`island-boat-save-v5`、离线单文件回归；不提交生成截图或扫描/转换的无关大文件。
- 每个任务单独 commit；P5 前把分支接入最新 `origin/main`。

## 省 token 的执行约定

1. 一个工作树一个写入者；只读 AGENTS.md、总纲、当前任务单和列出的文件；不读旧任务单、`index.html`、`dist/`、`docs/history`、无关临时文件。
2. 先 `rg` 定位再读片段；不默认看整张地图/音频/旧日志。
3. 音频文件路径只作为复制来源；不分析/转码，不把原始 WAV 或重复音频提交。
4. 真实测试；测试失败必须修复；只有真实阻塞才停下报告。不请求人工批准。
5. 不加无意义循环动画/新依赖；不 force push/tag；不触碰其它工作树/WIP。

## P5：收尾

1. 确认工作区干净、分支包含 P1-P4 且接上最新 `origin/main`；有变化先 rebase 适配。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs big-map next-island-guide next-island-refresh big-map-player bgm-blocks day-length audio-media bgm-off migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再运行完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261228-map-bgm-day
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 GitHub Pages 已更新；确认线上哈希与 `main` 构建产物一致，并在真实页面验证大地图玩家标记、第二岛显示、BGM 切换和游戏日时长。报告只写：分支/提交、改动文件、玩家标记/岛刷新/BGM 区块/日长结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261228-map-bgm-day-batch.md。
从最新 origin/main 开 codex/20261228-map-bgm-day，按 P1-P4 完成并各自 commit；P5 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
