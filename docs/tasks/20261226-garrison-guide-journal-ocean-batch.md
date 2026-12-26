# 驻守、石音效、资源引导、任务板与海浪音频（2026-12-26）

> 前置：`20261226-seagull-upgrade-resource-flip` 已合并；本批从最新 `origin/main` 开分支。

- 分支：`codex/20261226-garrison-guide-journal-ocean`。
- 顺序：P0→P5，每任务单独 commit；P6 全量回归、合并、推送 `main`。
- 关键口径：
  - 追加 debug：小地图点击（海域/已知岛）必须实际自动航行，不能让升级/装备/科技/情报/日志面板、实验室引导、教程或停靠状态静默卡在 `autoNavPaused`；普通面板让位，真正模态仍保留守卫。
  - 图一的“驻守 X 人 · 生产 X”和长段说明从岛屿面板移除，详细内容移到驻守栏末尾 `i`；`驻守管理` 改成与升级卡统一画风的紧凑卡片。
  - 图二的“住房已满”旁增加“去建造居民房屋”；停靠时直接打开/定位房屋建造卡，海上提示先停靠，不自动扣料。
  - 新引导中的“第二个最近小岛”按当前所在岛算第 1 个，目标取最近的下一个普通可探索岛；排除海盗/守卫/Boss 岛。触发条件为当前岛五类资源库存全部耗尽。
  - 任务板升级只改排版/层级，保留任务顺序、奖励、进度、持久化。
  - 海浪白噪音使用用户提供的 Bilibili 视频音频；因 8 小时原片不适合内嵌单文件，提取一段干净海浪做可循环片段，保留来源记录。公开使用前需用户确认素材授权。

## 任务

| 顺序 | 用户编号/截图 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P0 | 追加 debug | [20261226-minimap-auto-nav-debug.md](20261226-minimap-auto-nav-debug.md) | 修复小地图点击海域/岛屿自动前往静默失效 |
| P1 | 图一 + 图二 + 驻守 | [20261226-garrison-ui-housing-cta.md](20261226-garrison-ui-housing-cta.md) | 驻守说明入 `i`、驻守管理卡片化、住房已满快捷建造入口 |
| P2 | 1 | [20261226-stone-gather-sfx.md](20261226-stone-gather-sfx.md) | 修改石料采集音效 |
| P3 | 2 | [20261226-next-island-guide.md](20261226-next-island-guide.md) | 资源采尽后的下一岛引导、虚线/地图位置/一键或手动航行 |
| P4 | 3 | [20261226-quest-board-ui.md](20261226-quest-board-ui.md) | 航海日志任务线/当前任务板升级 |
| P5 | 5 | [20261226-ocean-noise-audio.md](20261226-ocean-noise-audio.md) | 从用户视频获取音频并接入海浪槽位 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P0 只修小地图点击海域/已知岛的自动航行资格、普通面板让位和停靠一键起航；不改寻路、船速、战斗、迷雾、真正模态流程或其它快捷键。
- P1 只改驻守/住房相关信息归属和 UI；不改驻守分配、岗位规则、生产/巡逻/维修/货船/装备数值，不新建住房或自动扣材料。
- P2 只改 `stone` 采集音色；不改触发时机、冷却、其它资源音效、音量偏好与采集速度。
- P3 只加下一岛引导；不改采集量、岛屿生成、自动航行核心、天气、战斗或地图已知规则；手动航行不被强制接管。
- P4 只改航海日志的任务板块呈现；不改任务链次序、完成判定、奖励、存档字段或任务自动领取逻辑。
- P5 只把用户提供音频处理并填入现有 `waves` 槽位；不改 `media.js` 播放器/音量/静音规则、不改其它音频槽位、不加入外链热播。
- 三视口、触屏、旧档、`island-boat-save-v5`、离线单文件回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P6：收尾

1. 确认工作区干净、分支包含 P0-P5 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261226-garrison-guide-journal-ocean
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、小地图自动航行/驻守/音效/引导/任务/音频结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-garrison-guide-journal-ocean-batch.md。
从最新 origin/main 开 codex/20261226-garrison-guide-journal-ocean，按顺序连续完成 P0-P5，每任务单独 commit，不等确认；P6 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
