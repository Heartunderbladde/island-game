# P1：洞穴探索/挑战入口移到洞穴正上方

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/dock.js`（`btnCave`/`btnGuardian`）、`src/render/islands.js`（洞穴/守卫门坐标）、`src/ui/tutorial.js`（只读教程/焦点）、`src/input/touch.js`、`src/styles.css`、`src/index.template.html`；测试 `cave.cjs`、`boss-cave-entry.cjs`、`boss-cave-party.cjs`、`guardians.cjs`、`guardian-legacy.cjs`、`controls.cjs`；新增 `cave-world-actions.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 从停靠/建筑面板中移除 `探索洞穴`/`挑战守卫` 两个按钮（以及该行仅属于这两按钮的旧布局/星标；不要误删其它建筑/资源项）；把入口移到**洞穴正上方**的世界空间 UI：
  - 挑战守卫：刀/盾形状的像素 UI 图标（可加简短“挑战守卫”文字），保留守卫星级信息；已封印时显示不可用/已封印。
  - 探索：火把形状的像素 UI 图标（可加简短“探索洞穴”文字）；已探索/冷却按旧状态禁用或显示状态。
  - 两个入口透明/无背景、无按钮底板，不挡洞穴/角色，不用固定面板；直接悬在洞穴（普通 `cavePos` / 守卫 `guardianGate`）正上方的水面/岸线上方。玩家停靠该岛且入口在视野内时可点，离开/未停靠/切换视图隐藏，避免在航行时误触。
- 点击/触屏世界图标调用现有 `showCaveParty`/入口处理；保留队伍选择、冷却、已封印/已探索、Boss 战、普通洞穴、存档和胜利/失败流程。图标有足够触控命中区（390），位置稳定不随缩放错位，不挡住船/路径/其它资源点。
- 删除面板旧按钮后更新回归测试对 `#btnCave`/`#btnGuardian` 或新世界按钮的检查；不改变玩法规则、奖励、冷却/星数、教程强制目标（若教程引用旧按钮，改指世界入口）。图标无外部素材；不改其它 UI。

## 验收

- 停靠时洞穴正上方出现无背景的挑战（刀盾）与探索（火把）入口，可点/触屏并打开原队伍选择；面板不再有这两个按钮；海上/视线外/已封印/冷却状态正确；战斗/洞穴/守护/旧档/三视口不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs cave-world-actions cave boss-cave-entry boss-cave-party guardians guardian-legacy controls migration
node scripts/build.mjs --check
```

新增 `cave-world-actions`：真实停靠、定位洞穴、检查面板旧按钮消失、世界图标坐标/无背景/图标、点击与触屏打开正确面板、离开/状态变化隐藏；不要只断言 SVG 存在。

## 交付报告

只写：分支/提交、改动文件、面板移除/世界图标/位置/状态、测试结果、遗留风险。
