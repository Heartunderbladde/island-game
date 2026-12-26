# 房屋信息、海鸥、升级封面、资源框与翻卡详情（2026-12-26）

> 前置：先完成并合并 `codex/20261226-map-rain-audio-gather` 批次（含共享音频接口）；本批从交接时最新 `origin/main` 开分支。

- 分支：`codex/20261226-seagull-upgrade-resource-flip`。
- 顺序：P1→P5，每任务单独 commit；P6 全量回归、合并、推送 `main`。
- 关键口径：
  - 先行把人口/住房规则正文加入房屋详情；停靠/升级面板只留紧凑状态，避免同一段话在多处重复。
  - 海鸥是高空纯装饰生物，不复用海豚的水面入口/玩法；雨天/雷暴不刷新，无血条、无选中、无碰撞、无存档。
  - 升级封面优先自绘/复用游戏内像素图；素材库原包如未确认授权不入公开仓库，矢量船图不直接当像素素材。
  - 信息翻面是**共享详情卡**的正面/反面（建筑、升级、研究共用），不复制 Supercell 素材或版式细节。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 先行改动 | [20261226-house-housing-info.md](20261226-house-housing-info.md) | 人口/住房规则完整进入房屋 information，面板改紧凑摘要 |
| P2 | 1 | [20261226-seagull-flight.md](20261226-seagull-flight.md) | 高空随机海鸥飞行、无雨天刷新、音效槽位 |
| P3 | 2 | [20261226-upgrade-cards-covers.md](20261226-upgrade-cards-covers.md) | 升级界面紧凑卡片与船体/船帆/工具/船炮封面 |
| P4 | 3 | [20261226-resource-ui.md](20261226-resource-ui.md) | 五种资源统一图标/文字/资源色与资源框 |
| P5 | 4 | [20261226-card-flip-info.md](20261226-card-flip-info.md) | 建筑/升级/研究共享详情卡翻面动画 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只调整人口/住房信息归属和展示；不改人口增长、消耗、住房容量、住房升级或资源规则。
- P2 只加高空海鸥飞行装饰/预留音效；不改天气、航线、水/空生物、战斗目标、掉落、地图、存档。
- P3 只改升级界面卡片与封面视觉，保留所有升级/安装/目标/修船/里程碑/研究/重新开局入口和现有数值、条件、提示；不改主船/船帆/工具/船炮升级逻辑。
- P4 只改资源图标、文字对齐、进度条配色和资源框样式；保留点击设优先级、目标材料标记、资源数值/上限/采集规则。
- P5 只改共享信息弹层的翻面表现与内容位置，不删详情、不改卡片主操作或研究/建造/升级逻辑；未知人口卡不能泄露信息。
- 三视口、触屏、旧档、`island-boat-save-v5`、离线单文件回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`；用素材库前读对应 `catalog.md` 的授权说明。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P6：收尾

1. 确认工作区干净、分支包含 P1-P5 且接上最新 `origin/main`；有变化先 rebase 并适配。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs
node scripts/build.mjs --check
```

全量 case × 3 视口通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261226-seagull-upgrade-resource-flip
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、房屋信息/海鸥/升级/资源/翻卡结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-seagull-upgrade-resource-flip-batch.md。
从最新 origin/main 开 codex/20261226-seagull-upgrade-resource-flip，按顺序连续完成 P1-P5，每任务单独 commit，不等确认；P6 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
