# 海面漂流箱、营火派人、船员外观稳定（debug 热修计划，2026-12-25）

> 独立 debug 热修，不依赖尚未合并的 `20261225-island-combat-light-batch` 或 `20261225-sea-monster-batch`。若它们已先合入，按最新 `origin/main` 适配；不要丢弃当前工作树中的其它未提交 WIP。编制基线：`main@c3c0ea3`。

- 分支：从最新 `origin/main` 开 `codex/20261225-island-debug-batch`。
- 顺序：P1→P2→P3→P4。每任务单独 commit，不等确认；P4 才合并 `main`。
- 目标：漂流补给箱不再出现在陆地；海岛资源耗尽后少量刷新时，营火旁只派一人去采；船员外观随机个性化但每个人固定、不在行走/作业时随机换模样。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | debug1 | [20261225-drift-crate-water.md](20261225-drift-crate-water.md) | 所有海面漂流箱/掉落箱始终处于可行水域，不落到岸上 |
| P2 | debug2 | [20261225-campfire-small-stock.md](20261225-campfire-small-stock.md) | 资源少量刷新时营火旁只派一人，其余继续围火 |
| P3 | debug3 | [20261225-sailor-look-stability.md](20261225-sailor-look-stability.md) | 船员外观固定且随机个性化，不随行走/切索引变脸 |
| P4 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只处理非 `shore` 的漂流箱/海面掉落箱；海盗营地/清剿奖励中**明确放在岸上给船员捡的 `shore` 宝箱**保持原样。不改变箱内资源/装备/寿命/标记/拾取门槛。
- P2 只改变营火等待模式下“小量刷新”的派工；不改变正常采集速度、资源产出、营火人数/弹琴上限、驻守任务，也不能把所有人放出去。不要把未耗尽资源的普通岛误判为营火等待。
- P3 只改外观稳定性与个性化；不新增/更改船员身份存档系统，不改装备、战力、位置、血条、名字、碰撞或战斗。随机只发生一次在船员生成/外观对象创建时；渲染中禁止 `Math.random()`。随机差异可以超出原四行/四套配色，但不能变成另一套画风；船长保持独立授权外观。
- 保持 16/17 岛、旧档、存档键 `island-boat-save-v5`、现有 5 人上限和所有场景（岸上/驻守/生产/接舷/洞穴/受伤/营火）不回归；无新运行期依赖或外链素材。
- 不顺手修未要求的问题；P4 前不手改生成物。

## 省 token 的执行约定

1. 一个工作树一个写入者；若当前工作树有其它未提交 WIP，先保留，不要 reset/丢改动。
2. 启动只读 `AGENTS.md`、总纲、当前任务单；按顺序做一个再读下一个。不读旧任务单、旧 handoff、`docs/history` 或无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴 base64/完整日志。改视觉前读 `DESIGN.md`。
4. 每任务跑任务单列出的 case + `node scripts/build.mjs --check`；全量回归只在 P4 跑一次。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P4：收尾

1. 确认工作区干净、分支包含 P1-P3 且已接上最新 `origin/main`；有变化先 rebase 并适配。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs
node scripts/build.mjs --check
```

全量 case × 3 视口全部通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261225-island-debug-batch
git push origin main
```

不 force push。失败时保留分支并报告。
4. 确认 `origin/main` 指向合并提交、GitHub Pages 已更新；不能确认就如实说明。报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-island-debug-batch.md。
从最新 origin/main 开 codex/20261225-island-debug-batch，按顺序连续完成 P1-P3，每个任务单独 commit，不等确认；P4 跑全量回归、合并并推送 main。
当前工作树若有其它批次的未提交 WIP，不要丢弃；本批不要带入它们。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
