# P1：删除遇到 Boss 级海怪的追踪事件

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/world/events.js`（`EVENTS.monsterTracks`/事件抽取/`familyHasEvents`）、`src/render/event-scenes.js`（事件视觉映射）、`src/economy/buildings.js`（石材厂事件文案）、`src/combat/monsters.js`（只读确认 `spawnRoamingBoss` 其它调用）；测试 `event-scenes.cjs`、`guardian-legacy.cjs`、`events.cjs`、`controls.cjs`；新增 `no-boss-track.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 从事件池彻底移除 **海怪踪迹**（`EVENTS.monsterTracks`，含“追踪/不追”、`spawnRoamingBoss(true)` 入口）：它不再被随机抽取、`avail`/`familyHasEvents`/海图事件列表/建筑提示/事件视觉映射引用；删除无用的事件视觉 `monsterTracks` 映射和石材厂“海怪踪迹”文案（换为不含该事件的中性文案/留空）。不删除海域 Boss 本体、BossLairs、守卫、其它机会/挑战/商队事件或 Boss 奖励、刷新/追击逻辑。
- 更新所有旧测试对 `EVENTS.monsterTracks` 的引用（如 `event-scenes` 不再强制触发、`guardian-legacy` 不再读 `.avail()`），确保事件 ID 不存在时事件池/测试不报错；不保留不可达的死事件。`spawnRoamingBoss` 仍保留给其它 Boss 来源（若存在），不因本事件删除而改变调用。

## 验收

- 随机/强制事件不会出现海怪踪迹或“引来 Boss”的选项；新档/旧档无该事件残留；其它事件、Boss 生成/战斗/守卫结果不变；所有旧测试更新并通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs no-boss-track events event-scenes guardian-legacy controls migration
node scripts/build.mjs --check
```

新增 `no-boss-track`：检查 `EVENTS.monsterTracks` 不存在、事件池/可用家族不含它、旧档读入不恢复、其它事件仍可触发；不要只断言源码字符串没有某词。

## 交付报告

只写：分支/提交、改动文件、移除引用/保留 Boss 机制、测试结果、遗留风险。
