# P4：Boss/守卫洞穴入口修复

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/world/islands.js`、`src/combat/guardian-caves.js`、`src/world/island-layout.js`、`src/world/island-masks.js`、`src/world/cave-run.js`、`src/world/caves.js`、`src/ui/dock.js`、`src/ui/cave-run.js`、`src/input/keyboard.js`、`src/save/persistence.js`；测试 `cave.cjs`、`guardians.cjs`、`guardian-legacy.cjs`、`boss-lairs.cjs`、`island-variety.cjs`、`migration.cjs`；新增 `boss-cave-entry.cjs`。不要读旧任务单、生成页面或历史。

## 现状与根因

- 当前 `setupGuardianCaves` 会优先挑选 `o.cave=false` 的岛给幽灵海蛇/远古巨蟹，所以两座守卫 Boss 岛通常**只有「守卫洞穴 · 选择队伍」，没有普通「探索洞穴」入口**。玩家把这些 Boss 洞理解为可探索洞穴时会无法进入探索；`guardians.cjs` 还明确断言了 `!o.cave`，因此现有测试没有覆盖这一路径。
- 普通四层洞穴（终点巨熊 Boss）与守卫洞是两套入口/结算；若用户实际是在普通洞点「探索洞穴」无反应，也必须在同一任务中复现并修复，不要只改 `o.cave` 标志。

## 目标

- 给幽灵海蛇、远古巨蟹这两座守卫 Boss 岛补齐 **普通探索洞穴入口**：`o.cave=true`、合法陆上 `cavePos`，与 `o.guardianGate` 为两个不重叠、都可达的独立洞口；停靠面板同时显示「守卫洞穴」与「探索洞穴」，分别进入守卫挑战和四层洞穴探索，排队/开始/结算互不干扰。保留两岛现有主题、资源、码头、藏宝、守卫难度与奖励。
- 只改变这两座守卫 Boss 岛的普通洞穴存在性；不重排其它岛的 `o.cave` 分布，不改变普通洞穴的规则/奖励/冷却/探索记录，不改守卫 Boss 战斗与潮汐密钥流程。旧档读入后这两座岛也获得同样的普通洞穴（探索/冷却字段缺省为未探索/0，已有守卫封印记录继续有效）。
- 修复任何导致「探索洞穴」「选择队伍」「开始探索/进入洞穴」点不动、弹窗不出、队伍不可用或 `startCaveRun` 无反应的入口条件；确保两套入口的按钮、选队、开始和返回流程互不串线。若发现是 `o.cave` 缺失而非点击逻辑问题，就以上面的补洞方式解决，不要伪造按钮或绕过状态。
- 更新原有测试里 `!o.cave` 的旧假设，并补充新档/旧档/保存重载/两入口都实际开始的覆盖；不改其它 Boss/普通洞的预期。

## 验收

- 新档和旧档中，幽灵海蛇岛、远古巨蟹岛都有两个可进入的洞穴入口；普通探索（四层巨熊洞）和守卫挑战均能从停靠面板开始，一个进行中不会误触/误判另一个；普通洞失败冷却/通关记录与守卫封印互不影响。
- 普通四层洞穴岛屿原本的「探索洞穴」仍正常；两座 Boss 岛的入口在陆地、不重叠、不被主题物件/码头遮挡；旧档不崩、筛选/情报显示正常；三视口无 console 错误。
- `guardians` 的旧断言与 `boss-lairs` 的主题布局断言同步更新并保持主题完整。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs boss-cave-entry cave guardians guardian-legacy boss-lairs island-variety migration
node scripts/build.mjs --check
```

新增 `boss-cave-entry`：真实停靠两座守卫 Boss 岛，分别点「探索洞穴」和「选择队伍」，断言两个队伍弹窗、`startCaveRun`/`boarding.cave` 状态、返回与保存；覆盖新档/旧档/重载、入口不重叠和普通洞不回归。不要只检查 `o.cave===true`。

## 交付报告

只写：分支/提交、改动文件、复现到的真实根因、两入口实现、测试结果、遗留风险。
