# 海怪模块更新计划：模型、Boss 巢穴、数值与船炮反馈（2026-12-25）

> 本文件是本批唯一入口。**前置：上一批 `20261225-island-combat-light-batch` 已完成并合并 main**；否则先不要混跑本批（战斗、飘窗、站位、渲染文件重叠）。编制基线：`main@359acb0`。

- 分支：从包含上一批的最新 `origin/main` 开 `codex/20261225-sea-monster-batch`。
- 顺序：P1→P2→P3→P4→P5。每任务单独 commit，不等确认；P5 才合并 `main`。
- 目标范围：所有海怪（普通海怪礁鲨/盲鳗、海域 Boss 深海巨章/利维坦、洞穴 Boss 幽灵海蛇/远古巨蟹）与最终巨兽（巨兽/深渊之主）的模型与表现；两个洞穴 Boss 岛屿的地盘特质；它们的数值大幅上调但不卡关；船炮发射/命中反馈强化。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-sea-monster-models.md](20261225-sea-monster-models.md) | 海怪、洞穴 Boss、最终巨兽新模型与动作/对齐 |
| P2 | 2 | [20261225-cave-boss-islands.md](20261225-cave-boss-islands.md) | 幽灵海蛇/远古巨蟹岛屿与巢穴的地盘特质 |
| P3 | 3 | [20261225-boss-balance.md](20261225-boss-balance.md) | 海怪 Boss/最终巨兽数值大幅上调与可通关基准 |
| P4 | 4 | [20261225-cannon-feedback.md](20261225-cannon-feedback.md) | 船炮开火/命中爆炸粒子与手感反馈 |
| P5 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 模型范围：`shark`/`eel`（普通海怪）、`kraken`/`leviathan`（海域 Boss）、`serpent`/`crab`（洞穴 Boss）、岛屿 Boss 的巨兽/深渊之主形态。**不重做**普通岛兽（野猪/灰狼/巨蜥）、普通洞穴巨熊/洞窟小怪、登岛海盗、海盗船；洞穴 Boss 战现有的两个随从保持原机制与类型，不换皮、不新增敌人。
- P2 只主题化 `o.guardian.id` 为 `serpent`/`crab` 的两座洞穴 Boss 岛及其 Boss 洞穴内部；不改普通岛、海域 Boss 巢穴、最终岛或其它岛屿。主题只由 guardian id 推导，不新增存档键；不得阻塞洞穴入口/栈桥/资源/建筑。
- P3 只大幅上调海怪/Boss/最终巨兽的数值与现有技能伤害，不新增技能、不改 5 人队伍上限、装备稀有度上限、科技/方舟门槛、掉落与奖杯规则。普通海怪也要更强，但不能破坏开局 5 分钟后的基础船况可应对性。
- **P3 硬门槛**：4 个海怪 Boss 中最弱的洞穴 Boss（幽灵海蛇）必须至少需要 5 名绿色以上满装船员才能击败。测试基准按出战队伍总人数 5/4（船长若入队计 1 人）、每位武器+护甲均≥精良（绿色，rarity 1）、工具等级 12、无遗物/临时消耗品；4 人同装必须失败，5 人同装必须可通关。其余 3 个 Boss 与最终巨兽仍须在现有上限内可通关，不制造卡关。
- P4 不改炮击伤害、冷却、射程、瞄准/输入、炮弹逻辑或掉落；不在命中时恢复扣血数字飘窗（上一批 P4 已移除）。爆炸粒子/震屏/音效不得遮住战斗或导致性能问题。
- 保留 16/17 岛旧档兼容、5 人战斗上限、现有存档键和全部现有 trophy/任务/日志；不新增运行期依赖或外链素材。P1 允许本地离线生成并嵌入新像素帧，但运行时必须单文件离线；不要把临时生成脚本/大图源塞进仓库。

## 省 token 的执行约定

1. 一个工作树一个写入者；不要在 P1-P4 期间并行开另一个 Codex。批前确认上一批已在 main，否则停下报告。
2. 启动只读 `AGENTS.md`、本文件、当前任务单；按顺序做一个再读下一个。不读旧任务单、旧 handoff、历史或无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；先 `rg` 定位再读片段，不贴 base64/整段日志。
4. 每任务跑任务单列出的 case + `node scripts/build.mjs --check`；全量回归只在 P5 跑一次。改视觉先读 `DESIGN.md`。
5. 不修改上一批已完成的教程/停靠/营火/战斗站位/昼夜逻辑，除非任务单明确需要；不清理用户未提交 WIP。
6. 现有测试失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P5：收尾

1. 确认工作区干净、分支包含 P1-P4 且已接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261225-sea-monster-batch
git push origin main
```

不 force push。失败时保留分支并报告。
4. 确认 `origin/main` 指向合并提交、GitHub Pages 已更新；不能确认就如实说明。报告只写：分支/各任务提交、改动文件、平衡数据、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-sea-monster-batch.md。确认上一批 20261225-island-combat-light-batch 已合并到最新 origin/main，再开 codex/20261225-sea-monster-batch。
按顺序连续完成 P1-P4，每个任务单独 commit，不等确认；P5 跑全量回归、合并并推送 main。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
