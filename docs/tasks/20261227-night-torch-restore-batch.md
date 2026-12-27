# 夜间自动火把出工与捕鱼场/驻守引导修复（2026-12-27）

> 前置：`20261227-tab-hud-guides` 已完成并合并，最新 `origin/main` 包含 P1-P4 的新 Tab 栏、左上 HUD 与引导。用户确认“只删除夜间出工的控制面板，保留消耗木材举火把探索/工作的设定”；并追加捕鱼场/驻守引导文案要跟随新面板、黄色焦点边框要动起来。

- 分支：`codex/20261227-night-torch-restore`。
- 顺序：N1 修复夜间出工；N2 修正捕鱼场/驻守引导文案和焦点动画；N3 全量回归、合并、推送 `main`。
- 关键口径：
  - 删除**控制入口**（按钮/开关/快捷键/设置）而不是删除夜间火把机制；夜间不再自动挂机。
  - 夜间只要有人处于原有出工/探索状态且木材 >0，就自动举火把继续工作；全队共用火把每 15 秒消耗 1 木材（沿用旧机制/频率）；木材为 0 时按旧规则停工/休息，天亮恢复。白天不消耗火把木材。
  - 不再有 `torchMode` 玩家偏好；旧存档字段忽略/兼容，不影响行为。不得恢复顶部“夜间出工”按钮、Tab 入口或快捷键。
  - 不改白天/夜晚时长、资源产出、采集速度、探索规则、夜灯/天气/渲染其它效果；不改 UI 功能栏与 P1 其它行为。

## 任务

| 顺序 | 任务单 | 交付 |
| --- | --- | --- |
| N1 | [20261227-night-torch-auto.md](20261227-night-torch-auto.md) | 夜间自动火把工作、耗木与停工边界 |
| N2 | [20261227-garrison-fishing-guide.md](20261227-garrison-fishing-guide.md) | 捕鱼场/驻守引导文字跟随新面板、黄色焦点边框动画 |
| N3 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- 只恢复夜间自动火把出工链路与对应测试/状态兼容；不恢复夜间出工 UI，不改资源/采集数值、科技、装备、建筑、战斗、存档键或 P1/P2/P3 UI。
- 保留现有火把视觉/火把耗木逻辑，不改 15 秒节拍；夜间无木材应停工，不在木材 0 时继续产出。
- N2 只修捕鱼场/驻守引导文案与焦点动画；不改建筑/驻守/科技/装备数值、教程其他条件、面板结构或游戏逻辑。
- 三视口、触屏、旧档、`island-boat-save-v5`、离线单文件回归；不提交生成截图或无关 WIP。

## N3：收尾

1. 确认工作区干净、分支包含 N1-N2 且接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs night-torch-restore garrison-fishing-guide controls crew-land tutorial-gather garrison-guide migration
node scripts/build.mjs --check
```

全量 `node tests/game.cjs`、离线构建检查通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261227-night-torch-restore
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 GitHub Pages 已更新；报告只写：分支/提交、改动文件、夜间出工/耗木/停工/存档结果、捕鱼场/驻守引导文案/动画结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261227-night-torch-restore-batch.md。
从最新 origin/main 开 codex/20261227-night-torch-restore，完成 N1/N2 后跑 N3：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
