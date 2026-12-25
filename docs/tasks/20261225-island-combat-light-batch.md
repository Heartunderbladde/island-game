# 海岛教程、战斗可读性与昼夜光影计划（2026-12-25）

> 本文件是本批唯一入口。上一批（荒岛化/停靠/营火/放大）已完成；不要沿用旧任务单。

- 状态：待执行。
- 代码基线：`main@62edd1f`。
- 已有未完成 WIP：本地分支 `codex/island-scale-tutorial-berth`（未提交）含教程目标圈修复、自然岛再放大 20%（1.3→1.56）、码头/渔场适配和 `tutorial-berth` 测试；用户已确认**全部一起收尾**。先保留该 WIP，不要 reset/丢弃。
- 执行分支：`codex/20261225-island-combat-light-batch`。若当前工作树仍有上述 WIP，先保留改动切到批次分支，P1 在其上收尾并 commit；随后 P2-P6 同分支继续；P7 才合并 `main`。
- 顺序：P1→P2→P3→P4→P5→P6→P7。每任务单独 commit，不等确认。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-tutorial-berth-finish.md](20261225-tutorial-berth-finish.md) | 接手 WIP：目标岛圈改为真实最近泊位；WIP 的 1.56 倍放大与码头适配收尾 |
| P2 | 2 | [20261225-start-island-no-cave.md](20261225-start-island-no-cave.md) | 初始岛不再生成/入口洞穴 |
| P3 | 3 | [20261225-garrison-house-remove.md](20261225-garrison-house-remove.md) | 删除驻守黄旗小房子，保留人数提示 |
| P4 | 4 | [20261225-combat-damage-text.md](20261225-combat-damage-text.md) | 去掉战斗扣血数字飘窗，保留关键事件反馈 |
| P5 | 5 | [20261225-combat-spacing.md](20261225-combat-spacing.md) | 野兽、海盗、船员、洞穴战拉开站位与作战距离 |
| P6 | 6 | [20261225-daylight-weather.md](20261225-daylight-weather.md) | 昼夜/天气分时光影、方向光与长影；阴雨不出现太阳 |
| P7 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- 本批只做上述 6 项和已确认的 P1 WIP；不改海战规则、海盗要塞生成、资源产出、存档键或无关 UI。
- P1 保留 16/17 岛旧档兼容和 8 套自然岛模板轮换；P2 只禁初始岛洞穴，其它岛洞穴与守卫进度不变；P4/P5 不改变伤害、血量、冷却、掉落或目标选择（P5 允许为站位调整近战交战/停步距离）。
- P3 只删场景假小屋图形，保留 `驻守×N` 文本和驻守功能；P4 只删战斗扣血**数字**，保留血条、受击、骨折/掩护/战死、拾取/修复等非数字提示。
- P6 遵守 `DESIGN.md`：像素/确定性绘制、无外部素材、无紫色霓虹或大发光；游戏性 `isNight`/`dayTime` 阈值和存档不改。**晴/风才有太阳方向光和日相图标，雨/雷暴不得出现太阳（含 HUD ☀、日盘、光束或硬阴影）。**
- P1 的额外 20% 放大和码头/渔场适配是用户明确确认纳入的；不要在其它任务再改缩放。

## 省 token 的执行约定

1. 一个工作树一个写入者；不要在 P1-P6 期间并行开另一个 Codex。两个未提交状态：批次的 WIP 和 P1 的修复必须保留。
2. 启动只读 `AGENTS.md`、本文件、当前任务单；按顺序做一个再读下一个。不读旧任务单、旧 handoff、素材包历史或临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；先 `rg` 定位再读目标片段；不要贴 base64/整段日志。
4. 每任务只跑任务单列出的 case + `node scripts/build.mjs --check`；全量回归只在 P7 跑一次。
5. 改视觉前读 `DESIGN.md`；不改无关数值、快捷键、触屏操作或海盗船/要塞系统。现有失败要修复，只有真实阻塞才停下报告；不请求人工批准。
6. 完成后保留分支并合并 main，不 force push；不自动 tag。

## P7：收尾

1. 确认工作区干净、分支包含 P1-P6 且已接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261225-island-combat-light-batch
git push origin main
```

不 force push。失败时保留分支报告，不重写历史。
4. 确认 `origin/main` 指向合并提交、GitHub Pages 已更新；不能确认就如实说明。
5. 只报告：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-island-combat-light-batch.md。
不要丢弃当前工作树中 codex/island-scale-tutorial-berth 的未提交 WIP；按总纲切到 codex/20261225-island-combat-light-batch，从 P1 开始连续完成 P1-P6，每个任务单独 commit，不等确认。
P1 要把未完成的目标圈修复与自然岛 1.56 倍放大/码头适配一起收尾（用户已确认）。
全部完成后按总纲 P7 跑全量回归、合并 main 并推送。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
