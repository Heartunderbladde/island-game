# Codex 交付计划（2026-12-25）

> 默认入口：本文件只负责排期、启动方式和边界。每个任务单已经写清目标、落点、验收和测试，**执行时只读当前任务单**。

- 状态：待执行（交接受限解除后由用户交给 Codex）。
- 基线：游戏代码 `main@9bfa594`；任务文档已放在 `main` 的 `docs/tasks/` 中。若 Codex 看到的 `main` 已前进，先看工作区是否已包含同名改动。
- 本批总目标：完成船员/船长外观收尾，接着完成洞穴更新；再修掉人多时的闪烁卡顿、补驻守面板、让未装备的装备可丢弃、做事件资源成长并移除一个固定选项；素材由 Codex 独立挑选候选，暂不实装。

## 顺序

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-crew-captain-look.md](20261225-crew-captain-look.md) | 船员小差异化、船长新形象、共享挥刀动作、独立出拳小模组 |
| P2 | 洞穴 | [20261224-cave-exploration-dungeon.md](20261224-cave-exploration-dungeon.md) | 四层组队洞穴探索；P1 完成后立即做 |
| P3 | 6 | [20261225-crew-perf-flicker.md](20261225-crew-perf-flicker.md) | 人多时闪烁/卡顿定位并修复 |
| P4 | 2 | [20261225-garrison-panel.md](20261225-garrison-panel.md) | 驻守面板：岗位选择 + 面板内配装 |
| P5 | 新增 | [20261225-discard-gear.md](20261225-discard-gear.md) | 未装备的装备可丢弃（P4 之后做） |
| P6 | 4 + 5 | [20261225-event-scaling-tribute.md](20261225-event-scaling-tribute.md) | 事件资源随时间成长；黑帆索贡移除「避其锋芒」 |
| P7 | 3 | [20261225-asset-shortlist.md](20261225-asset-shortlist.md) | Codex 独立选品，给用户选；不实装 |

P3 放在 P4 前面：P4 会复用驻守名单和装备面板，先消除基础渲染/重排问题。P2 洞穴按用户要求紧随 P1。

## 省 token 的执行约定

1. **一个工作树一个写入者**。建议 Codex 在独立分支 `codex/20261225-batch` 顺序做，一任务一 commit；全部代码任务完成并通过全量回归后，按收尾步骤合并 `main`，未到最终集成前不要提前合并。
2. **一次只读当前任务单**。启动时只读 `AGENTS.md`、本文件和当前任务单；按用户要求连续执行 P1 → P2 洞穴 → P3 性能修复，三项各自提交后再停；其余任务每完成一个停下等下一次指令。
3. **不要默认读**：`index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`、`sailor-strips.js` 的整行 base64。需要看图时只打开任务指定的截图或按任务单渲染小样。
4. **先 `rg` 定位，再读目标片段**。只改任务单允许的文件；发现必须改其它模块时，先在报告里说明，不要顺手大重构。
5. **每个任务只跑列出的功能 case + `node scripts/build.mjs --check`**。全量 `node tests/game.cjs` 留到最后由集成者/用户要求时跑，避免每个任务都跑全部 3 视口。
6. **完成后就停**：报告只写分支/提交、改动文件、测试结果、遗留风险。除 P1→P2→P3 外，用户说「继续下一项」再做下一个，不要把全部任务一次性做完。

## 交接提示词（03:05 后先发这一段）

```text
先读 AGENTS.md 和 docs/tasks/20261225-codex-handoff.md。
按顺序连续执行 P1、P2、P3，不再等确认：
- P1：docs/tasks/20261225-crew-captain-look.md
- P2：docs/tasks/20261224-cave-exploration-dungeon.md
- P3：docs/tasks/20261225-crew-perf-flicker.md
每个任务提交并通过其指定测试后，直接开始下一个；P3 提交后停。
不要读其它任务单、index.html、dist、docs/history。
从最新 origin/main 开独立分支 codex/20261225-batch；每个任务单独 commit；最终集成前不要合并 main。
运行各任务单指定的相关测试和 build --check；报告只写分支/commit、改动文件、测试结果、风险。
```

后续每个任务只需发：

```text
在 codex/20261225-batch 上继续，只执行 docs/tasks/<下一个任务单>。同样只读 AGENTS.md、计划、当前任务单；做完提交并停。
```

## P7 素材选品（用户编号 3）

- 具体要求和读取路径见 [20261225-asset-shortlist.md](20261225-asset-shortlist.md)。
- 选品由 Codex 自己看原始素材后决定；不要沿用这里或旧 catalog 里的任何选品结论，也不要先入为主。只负责把候选挑出来并做预览，用户选完再另开实装任务。

## 收尾

六个实现任务（P1–P6）完成后，由集成者再跑一次完整 `node tests/game.cjs`、`node scripts/build.mjs --check`，检查发布页和旧档。通过并经用户确认后，把 `codex/20261225-batch` 合并到 `main` 并确认 GitHub Pages 已更新；不要把全量日志贴回对话。
