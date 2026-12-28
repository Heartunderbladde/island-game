# P3：小海豹游来速度降低，给玩家看清过程

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/world/seal.js`（`moveSeal`/`updateSeal`/`sealVisit`）、`src/render/seal.js`、`src/save/persistence.js`（海豹持久化，只读）；测试 `seal-model.cjs`、`seal-milestones.cjs`、`seal-daily.cjs`、`controls.cjs`；新增 `seal-slower.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户反馈

小海豹从当前屏幕外游到玩家处过快（当前 `moveSeal` 约 `dt*125` 像素/秒），过程看不清；用户希望稍微慢一点游过来。

## 目标

- 把海豹接近速度降为约 **82 像素/秒**（相对 125 约慢三分之一；集中常量/可配置），让它从屏幕外到等待点的过程清楚可见；不要慢到卡顿/看不见/等太久。
- 保持现有触发窗口、每日来访/保存恢复、等待/互动距离与时间、喂食/奖励/食物/遗物规则、离开动画、冲突检测（`sealDanger`）、低动态模式；不改玩家船速、其它 NPC、镜头、BGM。
- 如果屏幕外生成点/到达判定依赖固定时间，随速度同步调整测试或常量，但不改变总玩法窗口；存档中的旧 `sealVisit` 仍需兼容（不重置进度/奖励）。不要改 `sealVisit` 的锚定/保存字段，除非兼容迁移并测试。

## 验收

- 真实触发海豹，按新速度从屏幕外到等待点耗时明确变长、可观察；到达后互动/喂食/奖励/离开/每日限制不变；重载/旧档/缩小动态/三视口/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs seal-slower seal-model seal-milestones seal-daily controls migration
node scripts/build.mjs --check
```

新增 `seal-slower`：真实触发并测 `sealVisit` 接近速度/耗时（不是只查常量），确认互动/奖励仍可完成；旧档兼容。

## 交付报告

只写：分支/提交、改动文件、旧/新速度/到达耗时、触发/奖励/保存、测试结果、遗留风险。
