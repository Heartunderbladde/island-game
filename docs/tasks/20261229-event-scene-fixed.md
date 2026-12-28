# P2：事件场景生成后固定在世界位置，不随船漂移

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/render/event-scenes.js`（`eventBerth`/`startEventScene`/`updateEventScene`/`drawEventScene`）、`src/core/loop.js`（调用/清理事件场景）、`src/world/events.js`（`ev.active`/选择/超时）、`src/render/scene.js`；测试 `event-scenes.cjs`、`controls.cjs`；新增 `event-scene-fixed.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户反馈（图二）

事件发生时的动画/事件船与主角船看起来相对静止、跟着船走，很诡异；用户要求“生成后不改变位置”：事件场景在触发时选定世界坐标，之后不随主角船移动。

## 目标

- `startEventScene` 只在事件触发时根据当时附近空水面选一次泊位/绝对坐标；`eventScene.x/y` 在该次事件生命周期内固定，不再每帧由 `boat.x/boat.y` 重算，不因主角航行/转向/镜头缩放移动或重新找泊位。`eventBerth` 只用于初始选址（且初始位置避岛/避角色/避已有船），不可变成每帧跟随。
- 事件内所有动画（商队划近/交易、漂流者下沉/解救、搁浅船、黑帆、鱼群/瓶子等）仍可相对这个固定场景坐标播放、靠近/离开；不能带动场景整体追随主角。镜头聚焦只读固定场景坐标，事件结束/拒绝/超时清理后镜头恢复；如果主角已开走，事件留在原处、卡片仍可正常选择/超时，不得强行把场景瞬移/吸附回船。
- 保持现有事件结果/奖励/概率/冷却/右侧卡片/超时/动画清理/临时对象不生成可战斗单位/不重复生成海盗；不改事件种类或事件网络。场景固定后仍需保证事件卡截图位置/命中/触屏可点。

## 验收

- 触发事件后记录场景 `x/y`，移动主角船多次后场景坐标不变、画面不跟随；交易/解救动画仍在原场景完成；结果/清理/镜头恢复/卡片时序不回归；初始场景不压岛/主角/资源点。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs event-scene-fixed event-scenes controls migration
node scripts/build.mjs --check
```

新增 `event-scene-fixed`：真实触发并移动船，断言场景绝对坐标不随船变化，动画 actor 围绕固定场景运动而非跟船；关闭/超时清理。不要只静态断言字段存在。

## 交付报告

只写：分支/提交、改动文件、初始选址/坐标固定/动画与镜头/清理、测试结果、遗留风险。
