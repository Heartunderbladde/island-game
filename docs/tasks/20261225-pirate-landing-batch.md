# 海盗船靠岛后无法释放登岛海盗修复（debug 热修，2026-12-25）

> 独立热修，不依赖尚未合并的战斗/昼夜或海怪计划；从执行时最新 `origin/main` 开分支。编制基线：`main@f21a0f1`（最新 main 若已包含后续批次，先包含并适配）。

- 分支：`codex/20261225-pirate-landing`。
- 顺序：P1→P2。P1 单独 commit；P2 才合并 `main`。
- 目标：修复海盗船靠近/停泊在岛屿周围后不释放登岛海盗、或无故超时撤退的问题；自然岛、要塞岛、驻守岛和玩家停靠岛都要按船实际位置从最近可行岸边登岛。

## 任务

| 顺序 | 任务单 | 交付 |
| --- | --- | --- |
| P1 | [20261225-pirate-landing.md](20261225-pirate-landing.md) | 海盗船按最近岸线登陆并正常释放登岛海盗 |
| P2 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- 只改海盗船靠岛→登陆→释放 `raider` 的寻岸/判定/落点；不改海盗出现概率、船型、血量/伤害/护甲、登岛队伍规模、拆建筑/战斗逻辑、接舷战、掉落、舰队事件与海盗要塞生成。
- 保持现有触发条件：玩家停靠岛（`state.docked`）或明确指定 `p.raidIsland` 的驻守岛才会登岛；普通海上追逐/未停靠时不得新增登岛。玩家船、货船、海怪、洞穴系统不受影响。
- 不改岛心/资源/守卫/洞穴/停靠契约；固定栈桥 `dock_px` 仍用于码头场景，但不再作为海盗唯一登陆点。登岛海盗必须落在目标岛陆地上，海盗船不能穿岛/上岸，也不能无限兜圈。
- 不新增存档字段、运行期依赖或 UI；不重做海盗船/船员模型。原有 `p.raided`/`p.retreat`、炮击、日志/横幅保留。

## 省 token 的执行约定

1. 一个工作树一个写入者；若当前工作树有其它批次未提交 WIP，不要丢弃；从最新 main 开本批分支。
2. 启动只读 `AGENTS.md`、本总纲、当前任务单；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴 base64/完整日志。改视觉前读 `DESIGN.md`。
4. 只跑任务单列出的 case + `node scripts/build.mjs --check`；全量回归只在 P2 跑一次。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P2：收尾

1. 确认工作区干净、分支包含 P1 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261225-pirate-landing
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 指向合并提交、GitHub Pages 已更新；报告只写：分支/提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-pirate-landing-batch.md。
从最新 origin/main 开 codex/20261225-pirate-landing，按任务单 P1 修复海盗靠岛后的登陆释放，单独 commit；P2 跑全量回归、合并并推送 main。
每次只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history。
```
