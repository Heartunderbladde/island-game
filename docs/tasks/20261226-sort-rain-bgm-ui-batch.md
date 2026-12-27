# 解锁排序、雨天白噪音、关闭旧 BGM 与 UI 选稿（2026-12-27）

> 前置：上一批 `garrison-guide-journal-ocean` 已合并到 `main@e613c7c`。本批从最新 `origin/main` 开分支。

- 分支：`codex/20261226-sort-rain-bgm-ui`。
- 顺序：P1→P4；**P4 只做 UI 方案供用户挑选，完成后停下汇报，不实现正式 UI、不合并 main**。用户选定后继续 P5 实装选中方案，再执行 P6 全量回归与 main 合并。
- 关键口径：
  - 先实现 P1-P3（排序、雨天白噪音、关闭旧 BGM）；P4 生成 3 套完整 UI 视觉方向，每套同时覆盖图2“人口与住房”区块、图3整个岛屿面板、图4顶部 HUD；等用户选择，不擅自替用户定稿。
  - 雨天音频取自用户指定 Bilibili 视频 `BV1MSwWeyEjB`；下雨/雷暴时停原海浪白噪音、换雨声，转晴后恢复海浪。沿用现有音频槽位/离线内嵌/静音规则，保留来源记录。
  - 旧 BGM（普通、战斗、Boss/最终）全部暂时停用，保留代码/素材便于以后接入新 BGM；海浪/雨声/尤克里里/短音效不受影响。
  - UI 方案只参考风格与信息层级，不复制外部游戏素材；使用现有像素素材与 CSS；方案图片不入正式 UI、不写业务逻辑。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261226-build-unlock-order.md](20261226-build-unlock-order.md) | 建筑卡片按解锁先后排序，实验室在采石场前 |
| P2 | 2 | [20261226-rain-noise-audio.md](20261226-rain-noise-audio.md) | 雨天切换到指定视频的雨声白噪音，停原海浪 |
| P3 | 3 | [20261226-disable-legacy-bgm.md](20261226-disable-legacy-bgm.md) | 暂时关闭旧普通/战斗/Boss BGM |
| P4 | 4、5 | [20261226-ui-theme-options.md](20261226-ui-theme-options.md) | 3 套完整 UI/面板/HUD 视觉方案，仅供挑选 |
| P5 | 选中后 | [20261226-apply-chosen-ui-theme.md](20261226-apply-chosen-ui-theme.md) | 按用户选中的方案实装 UI |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只改建筑/蓝图的展示顺序；不改 `BUILDINGS` 对象顺序/采集资源点/建筑数值/解锁条件/存档。
- P2 只改雨天音频触发与槽位内容；不改天气概率、雨丝/雨面粒子、其它音频槽位、音量偏好、存档。雨天文件缺失时保留现有海浪回退。
- P3 只停用旧 BGM 播放；不删除其它音频/不改音效、海浪、雨声、尤克里里、静音规则或存档；不新增设置项。
- P4/P5 UI 只改视觉表面/布局和 CSS；不改采集/生产/研究/建造/战斗/地图/存档逻辑，不新增外链素材；若需微调标记，保持现有按钮功能与 DOM 可测试性。
- 不擅自合并 P4 方案到 main；P5 必须等用户明确选中某套方案或指定混搭。
- 三视口、触屏、旧档、`island-boat-save-v5`、离线单文件回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P6：收尾

1. 确认工作区干净、分支包含 P1-P5 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261226-sort-rain-bgm-ui
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、排序/雨天音频/BGM/选稿结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-sort-rain-bgm-ui-batch.md。
从最新 origin/main 开 codex/20261226-sort-rain-bgm-ui，连续完成 P1-P3；P4 生成 3 套完整 UI 选稿后停下汇报，不实现正式 UI、不合并 main。
选稿等用户确认后再做 P5 和 P6。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
