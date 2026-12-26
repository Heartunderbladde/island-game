# 5 人口驻守教学、海盗岛与 Boss 洞穴修复批次（2026-12-26）

> 独立批次，不依赖其它未合并计划；从执行时最新 `origin/main` 开分支。编制基线：`main@67fd993`。

- 分支：`codex/20261226-pop5-guide-pirate-cave`。
- 顺序：P1→P4，每任务单独 commit；P5 统一跑全量回归并合并 `main`。
- P4 口径：两座守卫 Boss 岛（远古巨蟹、幽灵海蛇）补普通「探索洞穴」入口并保留守卫挑战；守卫挑战不增加前置小怪，保留 1 守卫 + 2 只对应小号子嗣（替换现有通用随从，不变成 1+4），并重调难度到 5 名绿装可通关、4 名不轻松通过。普通探索入口沿用现有四层洞/巨熊 Boss 规则。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261226-captain-miss-sfx.md](20261226-captain-miss-sfx.md) | 船长空手挥空才有轻量风声，不强化命中反馈 |
| P2 | 2 | [20261226-garrison-guide.md](20261226-garrison-guide.md) | 5 人口解锁捕鱼场/蒸馏厂时的驻守、生产镜头、富余守卫教学 |
| P3 | 3 | [20261226-pirate-island-buff.md](20261226-pirate-island-buff.md) | 增强黑帆海盗岛守卫与塔的数值 |
| P4 | 4 | [20261226-boss-cave-entry.md](20261226-boss-cave-entry.md) | 幽灵海蛇/远古巨蟹洞补普通探索入口；守卫挑战改两只小号子嗣并重调难度 |
| P5 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只加空手挥空的轻音效；不改命中音、伤害、攻击范围/间隔、弹药、动作判定。
- P2 只加引导与镜头；不改生产/驻守/资源/人口/建筑解锁数值，不改变原有新手教程与研究所引导的完成记录。新增引导存档字段须兼容旧档，不新建存档键。
- P3 只增强海盗岛上的守卫/瞭望塔数值（含成长后）；不增加守卫数量、不提高刷新/增援频率、不改海上/登岛海盗、船型、炮击、接舷和掠夺，不制造必败关卡。
- P4 修 Boss/守卫洞穴入口与探索流程；给两个守卫 Boss 岛补普通洞穴和独立入口，并把守卫战改成 1 守卫 + 2 只小号子嗣后重调难度；不改其它岛的空洞分布、普通洞穴规则/奖励、两岛主题、码头、藏宝与守卫奖励，旧档/新档均可进入。
- 保持 `island-boat-save-v5`、16/17 岛旧档、三视口、离线单文件无外链；不提交生成截图。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P5 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P5：收尾

1. 确认工作区干净、分支包含 P1-P4 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261226-pop5-guide-pirate-cave
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、功能/数值结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-pop5-guide-pirate-cave-batch.md。
从最新 origin/main 开 codex/20261226-pop5-guide-pirate-cave，按顺序连续完成 P1-P4，每任务单独 commit，不等确认；P5 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
