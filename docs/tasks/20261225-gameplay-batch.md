# 海岛小船战斗/体验批次计划（2026-12-25）

> 本文件为本批默认入口；之前的 `20261225-visual-batch.md` 已完成，不要沿用其中的停止点或范围。

- 状态：待执行，等用户交给 Codex。
- 游戏代码基线：`main@5ea2bef`；任务文档在本文件所在的 `main` 上。
- 分支：从最新 `origin/main` 开 `codex/20261225-gameplay-batch`，不覆盖已有工作。
- 目标：完成洞穴野兽、开枪动作、海盗形象、装备默认与地精文案、洞穴/甲板战伤规则、绷带战伤外观、食物/水生产周期；最后统一合入 `main`。
- 顺序：P1 → P2 → P3 → P4 → P5 → P6 → P7 → P8。每个任务单独 commit；全部完成后由执行者直接执行 P8 合并，不等确认。

## 任务

| 顺序 | 用户编号 | 任务单 | 主要交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-cave-beast-look.md](20261225-cave-beast-look.md) | 普通洞穴四类野兽的新形象与动作 |
| P2 | 2 | [20261225-gunfire-actions.md](20261225-gunfire-actions.md) | 船员、船长、海盗的远程开枪动作模组 |
| P3 | 3 | [20261225-pirate-look.md](20261225-pirate-look.md) | 甲板/岛屿海盗新形象，铁钩近战 |
| P4 | 4 + 5 | [20261225-ui-clarity.md](20261225-ui-clarity.md) | 装备默认目标与地精商人消耗/获得文案 |
| P5 | 6 | [20261225-combat-casualties.md](20261225-combat-casualties.md) | 洞穴与甲板战 50% 真死/50% 伤，60 秒恢复，人口代价回退 |
| P6 | 6 | [20261225-bandaged-wounded.md](20261225-bandaged-wounded.md) | 战伤 60 秒状态的绷带外观 |
| P7 | 7 | [20261225-production-interval.md](20261225-production-interval.md) | 食物/水生产周期 8 秒档改 7 秒 |
| P8 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 覆盖普通洞穴的洞窟蝙蝠、岩甲蜥、毒囊蛛、洞穴巨熊；守卫洞穴的巨蟹/幽灵海蛇不在本轮。
- P3 改甲板战和岛上/据点海盗的人物形象；海盗船图标保持现有船只画法。远程海盗使用 P2 的枪火动作。
- P5/P6 的战斗负伤规则应用普通洞穴、守卫洞穴和海上甲板战；船长保留现有不真实死亡的保底，不算入 50% 真死。
- P7 按当前代码字面值处理：只把仍为 8 秒的 `distillery`（蒸馏厂）、`collector`（集雨水站）改为 7 秒；`kitchen`（配给厨房）已经 7 秒不动，`ranch`（捕鱼场）10 秒不动。

## 省 token 的执行约定

1. 一个工作树一个写入者；沿分支 `codex/20261225-gameplay-batch`，一任务一 commit；P8 才合并 `main`。
2. 启动只读 `AGENTS.md`、本文件和当前任务单；按顺序做完一个再读下一个，不要一次读七份；旧任务单不要读。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；不打印 `sailor-strips.js` 整行 base64；先 `rg` 再读目标片段。
4. 每个任务只跑任务单列出的功能 case + `node scripts/build.mjs --check`；全量回归只在 P8 跑一次，不贴完整日志。
5. 改 UI 前读 `DESIGN.md`；不改无关数值、存档键、快捷键或已有功能。
6. 需要跨模块或扩大范围时先停下报告；不顺手大重构。所有最终材料必须离线、无外链。

## P8：收尾（必须直接执行）

1. 确认工作区干净、分支基于最新 `origin/main`。若 `main` 已更新，先 rebase 并重跑全量测试，不覆盖用户改动。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs
node scripts/build.mjs --check
```

全量回归（所有 case × 3 视口）和构建检查都通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261225-gameplay-batch
git push origin main
```

不 force push。失败时保留分支并报告，不重写历史。
4. 确认 `origin/main` 已指向本次合并提交，GitHub Pages 已更新；不能确认时如实说明。
5. 报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-gameplay-batch.md。
从最新 origin/main 开 codex/20261225-gameplay-batch，按顺序连续完成 P1-P7，每个任务单独 commit，不等确认。
全部完成后按总纲 P8 跑全量回归、合并 main 并推送；中途只有失败/阻塞才停。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history。
```
