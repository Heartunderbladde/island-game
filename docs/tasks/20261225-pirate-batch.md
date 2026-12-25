# 海盗岛批次计划（2026-12-25）

> 本文件为本批默认入口。旧批次任务单均已结束，不要沿用其中的停止或合并规则。

- 状态：待执行，等用户交给 Codex。
- 游戏代码基线：`main@a71d4d4`；任务文档在本文件所在的 `main` 上。
- 分支：从最新 `origin/main` 开 `codex/20261225-pirate-batch`，不覆盖已有工作。
- 目标：修海盗岛内海行走与战后宝箱收取；船员对海盗进入战备；提高海盗岛难度并加入瞭望塔火枪手；让海盗军械坊可占领并打造两种海盗武器。
- 顺序：P1 → P2 → P3 → P4 → P5；用户编号 5（海盗岛场景/建筑大改）由另一个 agent 进行中，本轮不交给 Codex；等用户确认后再执行 P6 收尾合并。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-pirate-inner-sea.md](20261225-pirate-inner-sea.md) | 海盗守军不再走入内海/水面 |
| P2 | 2 | [20261225-pirate-shore-chests.md](20261225-pirate-shore-chests.md) | 清剿奖励宝箱刷在岸上、可步行收取 |
| P3 | 4 | [20261225-pirate-crew-ready.md](20261225-pirate-crew-ready.md) | 海盗交战时船员停止采集、进入战备/战斗 |
| P4 | 3 + 6 的瞭望塔 | [20261225-pirate-difficulty-tower.md](20261225-pirate-difficulty-tower.md) | 提高海盗岛难度，加入瞭望塔与火枪手 |
| P5 | 6 的军械坊 | [20261225-pirate-armory-weapons.md](20261225-pirate-armory-weapons.md) | 军械坊可占领，打造海盗弯钩/粗制火枪 |
| GATE | 5 | 另一个 agent 处理中 | 海盗岛风味、建筑统一重设计、海上要塞场景；本轮不执行 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- GATE 未解决时，Codex 不访问、不修改另一个 agent 的海盗岛场景/建筑重设计工作；不要从其它工作树复制或覆盖。若该成果已在最新 `origin/main`，先 rebase 再适配已有建筑接口。
- P4/P5 在现有 `campBuildings`/海盗寨逻辑上实现，建筑数据保持可替换，方便之后套用 GATE 的新布局或美术。不要等 GATE 才开始 P1-P5。
- P4/P5 不做海上要塞场景本体；不替换岛屿生成/地图布局。
- P6 只在用户确认 GATE 已处理（合入、接手或明确不纳入）后执行；否则 P1-P5 完成后先停，不合 main。

## 省 token 的执行约定

1. 一个工作树一个写入者；沿分支 `codex/20261225-pirate-batch`，一任务一 commit；P6 才合并 `main`。
2. 启动只读 `AGENTS.md`、本文件和当前任务单；按顺序做完一个再读下一个，不要一次读五份；不读旧任务单和另一个 agent 的临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；先 `rg` 定位目标片段；不把整张 base64 图集或整段旧日志贴进上下文。
4. 每个任务只跑任务单列出的功能 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次，不贴完整日志。
5. 改 UI 前读 `DESIGN.md`；不改无关数值、存档键、快捷键或其它战斗路径。需要扩大范围时先停下报告。
6. 不请求人工批准；每个任务提交后直接进入下一个。GATE 或测试失败是唯一需要暂停的情况。

## P6：收尾（用户确认 GATE 后执行）

1. 确认工作区干净、分支基于最新 `origin/main`；如 `main` 已改变，先 rebase 并适配。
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
git merge --ff-only codex/20261225-pirate-batch
git push origin main
```

不 force push。失败时保留分支并报告，不重写历史。
4. 确认 `origin/main` 已指向合并提交、GitHub Pages 已更新；不能确认时如实说明。
5. 报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-pirate-batch.md。
从最新 origin/main 开 codex/20261225-pirate-batch，按顺序连续完成 P1-P5，每个任务单独 commit，不等确认。
用户编号 5（海盗岛场景/建筑大改）另有 agent，先不要动；完成 P1-P5 后停下，等用户确认后再执行 P6 全量回归、合并 main 并推送。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或另一个 agent 的临时文件。
```
