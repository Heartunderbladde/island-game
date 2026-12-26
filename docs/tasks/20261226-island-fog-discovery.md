# P3：小地图迷雾与岛屿开图记录

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/ui/minimap.js`、`src/core/state.js`、`src/save/persistence.js`、`src/world/docking.js`、`src/crew/garrison.js`、`src/economy/cargo.js`、`src/world/navigation.js`、`src/core/loop.js`、`src/world/islands.js`；测试 `controls.cjs`、`cargo.cjs`、`migration.cjs`、`tutorial-gather.cjs`、`tutorial-berth.cjs`；新增 `island-fog.cjs`。不要读旧任务单、生成页面或历史。

## 现状

小地图始终遍历所有 `islands`，显示所有岛名、海盗营地、守卫/Boss 标记；加载旧档后同样全开。玩家没有“开过图”的记录。

## 目标

- 为每座岛增加持久化的发现/开图状态（`known` 或等价字段），随现有 `island-boat-save-v5` 存档保存；不新增存档键。初始只有初始岛已知。
- 开图条件必须是完成/到达而非纯 UI 浏览：玩家船靠近岛屿可发现范围、停靠/上岸、驻守该岛、或玩家船队/货船实际到达或明确建立该岛航线时标记；之后永久保留。未开图岛屿在小地图和小地图点击/悬停中完全隐藏（图标、名称、海盗营地/守卫/Boss/已拜访标记都不显示），不能通过点中隐藏岛触发自动航行。主世界航行、岛体碰撞、战斗与岛屿实际存在不受影响。
- 小地图的迷雾只隐藏“岛屿及其岛属标记”；海域 Boss 巢穴、移动海盗/货船/箱子/怪物等现有动态/海域标记沿用原显示，避免破坏任务和战斗情报。小地图缩放到跟随/全图两种模式都遵守同一发现状态；旧档无字段时按现有持久痕迹迁移（初始岛、有建筑/码头/工坊/驻守/洞穴探索/当前航线端点的岛视为已知），不把所有岛默认全开。
- 不改变岛的生成/位置、玩家航行、自动航行到岛/海面的逻辑（只是未知岛不出现在可选地图里），不改变情报面板/货船面板；不做全局战争迷雾遮罩或动态单位隐身。

## 验收

- 新游戏只显示初始岛；靠近/停靠/驻守后岛出现并保留；未知岛无法被小地图命中或设为目的地；读档后开图状态恢复；旧档按已有玩家痕迹补齐，不崩、不丢进度。
- 小地图全图/跟随、鼠标悬停、点击、手机点按都正确；动态标记行为不大变；三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs island-fog controls cargo migration tutorial-gather tutorial-berth
node scripts/build.mjs --check
```

新增 `island-fog`：新档开图、靠近/停靠/驻守/航线触发、未知岛点击拦截、读档保留、旧档迁移和全图/跟随两模式；用真实指针/触屏点击，不要只检查一个数组。

## 交付报告

只写：分支/提交、改动文件、发现条件/持久化、地图显隐、测试结果、遗留风险。
