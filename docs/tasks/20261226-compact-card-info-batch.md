# 部落冲突式紧凑建筑/研究卡片（2026-12-26）

> 前置：先完成并合并 `codex/20261226-building-forms-move` 批次；本批从交接时最新 `origin/main` 开分支。

- 分支：`codex/20261226-compact-card-info`。
- 顺序：P1→P2，每任务单独 commit；P3 全量回归、合并、推送 `main`。
- 参考的是 Supercell《部落冲突》的**信息层级**（大图、资源成本、点 `i` 看详解），不复制其素材、商标、字体或版式细节；全部使用游戏内现有像素素材/自绘缩略图，无外链。
- 关键口径：
  - 阶段一先做**共享的紧凑卡片 + 信息弹层**，并改造停靠面板的建筑/工坊卡片；阶段二让研究/蓝图面板复用同一套组件与信息逻辑。
  - 每张卡只保留：一张图/缩略图、名称与等级、关键状态徽标、几项资源消耗、主要操作按钮、右上角 `i`。原来的描述、耐久/维修、配方缺料、岗位、容量、研究条件、失败原因等文字全部移到 `i` 弹层，不丢信息。
  - 建筑缩略图优先复用当前建筑绘制函数/现有素材；研究卡使用现有科技大图标；不凭空新建另一套画风。
  - 移动、拆除、救治、目标、工坊锻造等现有操作必须有明确入口，不能因卡片缩紧而丢失或误触。

## 任务

| 顺序 | 任务单 | 交付 |
| --- | --- | --- |
| P1 | [20261226-building-cards-info.md](20261226-building-cards-info.md) | 共享信息弹层 + 建筑/工坊卡片紧凑化与缩略图 |
| P2 | [20261226-research-cards-info.md](20261226-research-cards-info.md) | 研究/蓝图卡片复用同一套紧凑卡片与 `i` 详解 |
| P3 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只改停靠面板的建筑/工坊**卡片展示与信息入口**；不改建造/升级/拆除/移动/救治/目标逻辑、价格、耗时、耐久、岗位、生产与存档。人口/资源/驻守/货船业务区不在本次改动范围。
- P2 只改研究/蓝图面板的卡片展示与信息入口；不改科技解锁、研究速度/花费/进度、建筑蓝图条件或前往建造逻辑。
- 不改变主世界；不复制外部游戏素材；不引入运行时依赖/外链；不提交生成截图。
- 三视口、触屏、旧档、`island-boat-save-v5` 与离线单文件都需回归；已有“建筑移动/建造/研究”按钮的语义不能回退。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P3 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P3：收尾

1. 确认工作区干净、分支包含 P1-P2 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261226-compact-card-info
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、卡片/信息层结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-compact-card-info-batch.md。
从最新 origin/main 开 codex/20261226-compact-card-info，按顺序连续完成 P1-P2，每任务单独 commit，不等确认；P3 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
