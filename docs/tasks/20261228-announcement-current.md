# P2：错过报幕后只显示当前幕与当日潮讯

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/journal.js`（`state.announcements`/`updateCenterTitle`/`restoreAnnouncements`）、`src/core/loop.js`（中心报幕更新）、`src/save/persistence.js`、`src/world/events.js`（潮讯）、`tests/cases/center-title.cjs`、`journal.cjs`、`migration.cjs`；新增 `announcement-current.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`state.announcements.pending` 会累积错过的幕和潮讯；切屏/隐藏/长时间卡顿后回到游戏可能连续播放旧幕、旧日期潮讯。当前逻辑只按 `acts`/`omenDay` 去重，没有把过期队列收敛到当前幕/当前日。

## 目标

- 增加“归一化当前报幕”机制：在切回可见、读取存档、每次开始显示前、跨天时，把队列收敛为最多 **当前幕**（未看过时保留）+ **当前游戏日潮讯**（未看过时保留）；丢弃更早的幕/潮讯。旧幕加入已见记录、旧潮讯推进到当前日（避免读档/以后重播），不得删除当前未看过的。
- 若切屏时正在显示旧标题，回到可见后不继续播放旧项（显示可重置/淡出），只处理当前幕/当前日；每项仍需保留淡入/淡出、完全显现后左键提前关闭、队列不叠等既有规则。正常不切屏、一天内新幕/新潮讯仍照常显示。
- 保存收敛后的 pending，刷新/读档不补播历史；不要影响潮讯概率、幕解锁、事件、普通 toast/banner/引导；不改变 `OMEN`/`STORY_ACTS` 数据。`document.hidden`/visibilitychange 必须真实触发，不只是调用某个 helper。
- 保留当前无报幕时不显示空层；不占输入；切屏回来的当前报幕仍遵守 `canShowCenterTitle` 的战斗/弹窗/教程等条件，安全后再显示。

## 验收

- 切屏期间跨越多幕、多日潮讯，回来后只显示当前幕和当前日潮讯各一次；旧项不重播；当前未看过的仍显示；刷新不重复；正常逐日/逐幕显示、左键提前关闭、队列不叠不回归；三视口/触屏/旧档。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs announcement-current center-title journal migration controls
node scripts/build.mjs --check
```

新增 `announcement-current`：真实让页面隐藏/切回并跨幕/跨天，检查实际 DOM 顺序与持久化；不要只检查一个数组长度。

## 交付报告

只写：分支/提交、改动文件、收敛时机/当前幕/当日潮讯/存档、测试结果、遗留风险。
