# 海图探索轨迹、守卫洞选队、劳作优先级、雨天光影与海豚小动画（2026-12-26）

> 独立批次，不依赖未合并计划；从最新 `origin/main` 开分支。编制基线：`main@efc432e`。用户把海图轨迹列为“首要问题”。

- 分支：`codex/20261226-chart-trail-dolphin`。
- 顺序：P1→P5，每任务单独 commit；P6 统一跑全量回归并合并 `main`。
- 说明：海豚素材/动画由 Codex 直接用现有像素美术风格自绘或程序化完成，不依赖用户再提供素材；仍不得下载外链素材。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 首要问题 | [20261226-chart-sea-trail.md](20261226-chart-sea-trail.md) | 海图上记录并即时显示走过的海面轨迹，开过图永久保留 |
| P2 | 1 | [20261226-boss-cave-party.md](20261226-boss-cave-party.md) | 修复双洞穴时守卫 Boss 选队入口，普通洞不抢守卫挑战 |
| P3 | 2 | [20261226-labor-priority.md](20261226-labor-priority.md) | 劳作者优先工作，野兽交给巡逻；海盗仍优先战斗后回工 |
| P4 | 3 | [20261226-rain-lighting.md](20261226-rain-lighting.md) | 雨天/雷暴的漫射光、湿地反光、雨雾与闪电光影优化 |
| P5 | 4 | [20261226-dolphin-animation.md](20261226-dolphin-animation.md) | 主角船附近海面随机海豚跃水小动画 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只改海图显示/轨迹存档；不改岛屿生成、碰撞、航行、自动航线、真实海洋可见性、地图点击前往、海域 Boss 日志。轨迹持久化不新建存档键；旧档缺少轨迹时按已知岛/船位做保守初始化。
- P2 只修复守卫洞穴和普通洞穴共存时的守卫挑战选队入口/模式冲突；不改守卫战难度、子嗣、奖励、潮汐密钥、普通洞穴规则/冷却/奖励。
- P3 只改工作状态船员对普通野兽的响应；海盗威胁下“优先战斗、结束后回工”、巡逻/驻守者打野兽和原海盗支援/掩护逻辑保持。不得让全体船员放弃工作围殴野兽，也不得改变野兽 AI、数值和刷怪。
- P4 只改雨天/雷暴的视觉光影；不改天气生成概率、雷击掉血规则、海面/昼夜时间、船速或资源。无新外链素材。
- P5 只加随机海豚动画；不改鱼群/捕鱼、航海碰撞、战斗目标、掉落、地图标记、存档和资源；海豚不可选中/不造成伤害。海豚帧图由 Codex 自绘/程序化内嵌，不下载外链素材。
- 保持存档键 `island-boat-save-v5`、16/17 岛旧档、三视口、触屏、离线单文件；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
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
git merge --ff-only codex/20261226-chart-trail-dolphin
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、地图/功能/视觉结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-chart-trail-dolphin-batch.md。
从最新 origin/main 开 codex/20261226-chart-trail-dolphin，按顺序连续完成 P1-P5，每任务单独 commit，不等确认；P6 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
