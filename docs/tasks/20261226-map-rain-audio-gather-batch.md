# M 键修复、雨面粒子、音频接口与采集音效（2026-12-26）

> 前置：先完成并合并 `codex/20261226-compact-card-info` 批次；本批从交接时最新 `origin/main` 开分支。

- 分支：`codex/20261226-map-rain-audio-gather`。
- 顺序：P1→P4，每任务单独 commit；P5 全量回归、合并、推送 `main`。
- 关键口径：
  - 音频文件尚未交接；本批只做可用的接口/空槽、触发条件与安全静音，之后用户给文件直接填 manifest，不下载外链素材。雨声/海浪/尤克里里不凭空用替代音频。
  - 尤克里里歌单暂无；只预留随机队列播放器和调用接口，不自动抢当前 BGM；歌单和触发场景到位后可直接接入。
  - 采集音效由游戏内合成/少量变体实现，不依赖新增音频文件；以真实采集完成反馈为目标，不堆叠大量音源。
  - 音频开关沿用现有“全开/仅音效/静音”，不加新设置项。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261226-map-m-debug.md](20261226-map-m-debug.md) | 修复 M 无效，按真实按钮语义打开/关闭大地图 |
| P2 | 2 | [20261226-rain-particles.md](20261226-rain-particles.md) | 雨打水面粒子特效 |
| P3 | 2 | [20261226-audio-media-slots.md](20261226-audio-media-slots.md) | 预留雨声、海浪背景音与尤克里里歌单接口 |
| P4 | 3 | [20261226-gather-sfx.md](20261226-gather-sfx.md) | 小人采集物资的轻量反馈音效 |
| P5 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只修快捷键/入口一致性；不改地图内容、观测、小地图一键前往、世界暂停/运行规则与真正模态流程（选队、驻守、船长命名、洞穴、接舷、观测、结算）。若测试发现是其它输入冲突，按根因修并保留回归测试。
- P2 的粒子只发生在雨天/雷暴的可视海面，不改天气概率、雨丝层现有光影/雷击数值、地形或海面物理；不改交互、碰撞、存档。
- P3 的音频仅为接口/播放器和未来 manifest；没有实际音频文件时保持静音、不报错、不阻断开局手势。未来文件放入本地后应只填 manifest 即可启用相应槽位；离线构建的嵌入预留必须可用。
- P4 只加采集反馈音效；不新增/改变采集数值、速度、动画、寻路、战斗、掉落或存档。
- 三视口、触屏、旧档、`island-boat-save-v5` 与离线单文件回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉/音频改前读 `DESIGN.md` 和现有 `src/audio/playback.js` 接口。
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
git merge --ff-only codex/20261226-map-rain-audio-gather
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、M/雨面/音频接口/采集音效结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-map-rain-audio-gather-batch.md。
从最新 origin/main 开 codex/20261226-map-rain-audio-gather，按顺序连续完成 P1-P4，每任务单独 commit，不等确认；P5 跑全量回归、合并并推送 main。
音频文件尚未提供：只预留接口/空槽，保持静音，不下载外链；用户后续给文件后直接填 manifest。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
