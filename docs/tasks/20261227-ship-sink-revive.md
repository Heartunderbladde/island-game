# P7：沉船不重开，驻守岛复活与船体降级

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/combat/pirates.js`（`breach`）、`src/world/docking.js`、`src/world/navigation.js`、`src/core/loop.js`、`src/core/state.js`、`src/save/persistence.js`、`src/ui/hud.js`、`src/ui/dock.js`、`src/crew/work.js`、`src/combat/boarding.js`、`src/combat/skills.js`、`src/combat/monsters.js`；测试 `sinking.cjs`（若存在）、`hull-repair-dock.cjs`、`controls.cjs`、`migration.cjs`、`tutorial-gather.cjs`；新增 `ship-sink-revive.cjs`。不要读旧任务单、生成页面或历史。

## 现状

主船耐久归零调用 `breach()`：设置 `over=true`、清空/禁止保存、删除 `SAVE_KEY`、3 秒后 `location.reload()`，等于整局重开。没有“驻守过的岛”复活点。

## 目标

- 移除沉船重开：`boat.hp<=0` 不设置 `over`、不删除存档、不 `location.reload()`；改为可靠的**原地复活**流程。清掉当前沉船原因/战斗冻结（接舷、炮弹/弹幕、`boatStatus` 等临时战斗状态），关闭暂时浮层/观测，保留世界和所有非船进度。
- **复活点**：优先选择距离沉船位置最近、当前有驻守船员的岛；若没有，则最近有玩家建筑的岛；再没有则 `startingIsland`。把船放到该岛的安全泊位并停靠（使用现有真实泊位/停靠流程，不瞬移到未开图/岛内），标记已知；在该岛泊位复活后 20 HP 的船不会再被旧弹道立即击沉。不新增/丢失旧档字段；旧档按当前 garrison/建筑推断。
- 复活时把 `state.up.hull=1`、`state.up.sail=1`、`state.up.cannon=1`（即使原 cannon 为 0 也按字面置 1），`boat.hp=20`、清 leak/减速/根固状态；**不**重置 `tools`、crew 数量、equipment、tech/researched、资源、建筑、gear、遗物、货船/驻守、岛屿/任务进度；不删档、不整局重开。船长/船员按现有真实停靠流程恢复可操作，但保留已存活身份/装备/战伤规则。
- 显示明确 banner（在哪座驻守岛复活、等级/HP 变化），刷新 HUD/面板；保存当前状态。不能让 P6 自动靠岸修船在复活前把耐久改回或把 20 HP 隐藏；复活初始必须是 20，之后再按靠岸规则运行。
- 不改变货船沉没规则、玩家手动 E 停靠/起航、Boss/海盗 AI 或战斗结算。

## 验收

- 船体归零后页面不刷新、不删档、`over=false`，船在最近驻守岛的真实泊位以 HP=20 恢复，hull/sail/cannon=1，工具/科技/资源/建筑/船员装备保留；连 1 秒后仍可按靠岸规则变化。
- 无驻守岛/无建筑/旧档能回退并读档；接舷/炮弹/弹道清理；全程无重复复活/无不可操作状态；三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ship-sink-revive hull-repair-dock controls migration
node scripts/build.mjs --check
```

新增 `ship-sink-revive`：真实让船在海上归零（海盗/漏水各一），监听页面/存储不被重载/删除，断言复活岛、HP20、三档等级1、其它进度保留、战斗状态清理；覆盖无驻守回退和旧档。不要只调用复活函数。

## 交付报告

只写：分支/提交、改动文件、复活点规则/降级/清理、测试结果、遗留风险。
