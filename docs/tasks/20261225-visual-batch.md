# 海岛小船视觉批次计划（2026-12-25）

> 本批以本文件为准。上一批 `20261225-codex-handoff.md` 已结束，不要沿用其中的停止或合并规则。

- 状态：待执行，等用户交给 Codex。
- 游戏代码基线：`main@4cc9d04`；任务文档在本文件所在的 `main` 上。
- 分支：从最新 `origin/main` 开独立分支 `codex/20261225-visual-batch`，不覆盖已有工作。
- 目标：实装用户选定的 8 个素材；补受伤坐哭姿态、野兽新形象与新动作、船长待机抽烟/尤克里里、主船全方向浪花；最后统一合入 `main`。
- 本批按 P1 → P2 → P3 → P4 → P5 → P6 连续执行，每个代码任务单独 commit；**全部完成后由执行者直接执行 P6 的收尾与合并，不等用户确认**。只有失败或真实阻塞时才停下报告。

## 顺序

| 顺序 | 内容 | 任务单 | 主要交付 |
| --- | --- | --- | --- |
| P1 | 素材本地适配与实装 | [20261225-visual-assets.md](20261225-visual-assets.md) | 01/03/06/07/08/09/10/11 八项素材落到 UI/世界 |
| P2 | 船员受伤姿态 | [20261225-crew-injured-sit.md](20261225-crew-injured-sit.md) | 坐地哭泣、泪滴外飞、新外观同步 |
| P3 | 野兽新形象/动作 | [20261225-beast-redesign.md](20261225-beast-redesign.md) | 普通野兽新像素形象与待机/移动/警觉/攻击动作 |
| P4 | 船长原地待机动作 | [20261225-captain-idle-actions.md](20261225-captain-idle-actions.md) | 原地几秒后抽烟或弹尤克里里 |
| P5 | 主船破浪/浪花 | [20261225-ship-wake.md](20261225-ship-wake.md) | 主船全方向航行浪花与尾迹 |
| P6 | 收尾与合入 main | 本文件下方 | 全量回归、合并、推送、确认 Pages |

## 执行约定（省 token）

1. 一个工作树一个写入者；沿用分支 `codex/20261225-visual-batch`，一任务一 commit，不提前合并 `main`；P6 才统一合并。
2. 启动只读 `AGENTS.md`、本文件和当前任务单；按顺序做完 P1 再做 P2，不要一次读五份任务单。旧任务单不读（P1 的选品来源除外）。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`，不输出 `sailor-strips.js` 整行 base64；先 `rg` 定位，再读目标片段。
4. 每个任务只跑任务单列出的功能 case 和 `node scripts/build.mjs --check`；全量测试只在 P6 跑一次。不要贴完整日志。
5. 改 UI 前看 `DESIGN.md`；不新增无意义循环动画，不改玩法数值、存档结构、战斗规则或快捷键。
6. 只改任务列出的模块；如果需要扩大范围，先停止报告。不把原始 JPG/EPS 或原始大图放进游戏仓库，只提交本地适配后的小图/数据。
7. 不请求人工批准；每个任务提交后直接进入下一个，全部交付完再做 P6。

## P6：收尾（必须直接执行）

1. 确认工作区干净、分支基于最新 `origin/main`。若 `main` 在期间更新，先把分支 rebase 到最新 main 并重新跑全量测试，不覆盖用户改动。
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
git merge --ff-only codex/20261225-visual-batch
git push origin main
```

不 force push。若合并/推送失败，保留分支并报告原因，不要重写历史。
4. 确认 `origin/main` 已指向本次合并提交，GitHub Pages 已更新为最新构建；不能确认时如实说明。
5. 报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。全量日志只留本地，不贴回对话。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-visual-batch.md。
从最新 origin/main 开 codex/20261225-visual-batch，按顺序连续完成 P1-P5，每个任务单独 commit，不等确认。
全部完成后按总纲 P6 跑全量回归、合并 main 并推送；中途只有失败/阻塞才停。
不要读旧批次任务单、index.html、dist、docs/history；每次只读 AGENTS.md、总纲和当前任务单。
素材用用户选定的 01/03/06/07/08/09/10/11，并做本地适配，不直接使用原图。
```
