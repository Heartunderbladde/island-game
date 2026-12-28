# P4：船长装备后默认优先给其他船员，升级武器例外

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/gear.js`（`crewRoster`/`data-eqsel` 默认目标）、`src/crew/equipment.js`（`state.equip`/装备数据）、`src/core/state.js`、`src/save/persistence.js`；测试 `gear-discard.cjs`、`ship-gear-ui.cjs`、`controls.cjs`；新增 `gear-captain-priority.cjs`。不要读旧任务单、生成页面或历史。

## 现状

装备卡默认目标固定为玩家索引 0（船长）；玩家反映船长已有装备后其余装备仍默认堆给船长，只有品质更高的武器才应优先船长。

## 目标

- 将装备分配下拉的默认目标改为确定性的 `defaultGearTarget(g)`：
  1. 武器：船长当前没有武器，或 `g.rarity` 高于船长当前武器稀有度时，默认船长（品质比较用稀有度，不按攻击力猜）。
  2. 船长已有任意装备但新装备不是更高品质武器：默认给**其他船员**（优先同槽为空，其次同槽低稀有度/低战力，非船长）。
  3. 船长完全没有装备时，首件装备仍可默认船长；没有其他船员时回退船长。
  - 同一个面板里用户手动改过的 `data-equip`/`manual` 选择不得被默认算法覆盖；重新打开/新获得时按当前装备状态重新计算。不要自动装备，仍由玩家点「装备」；不改变已有已装备物品。
- 保证船长是唯一/满员时可用；不能选到不存在的船员；装备后仍走 `equipGear` 旧/新装备交换逻辑、属性/存档不变。船用装备/丢弃/容量/战斗自动选 5 人规则不改。
- 不改装备数值/掉落/稀有度，不改海豹/水域/事件/BGM；默认算法只影响 UI 的默认选择，不自动把物品塞进任何人。

## 验收

- 船长已有装备时，新武器/护甲默认目标为其他空闲船员；新武器稀有度高于船长当前武器时默认船长；相同/更低品质不给船长；第一把武器/无装备首件与无其他船员回退正确；手动选择保持；旧档/三视口/触屏/刷新。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs gear-captain-priority gear-discard ship-gear-ui controls migration
node scripts/build.mjs --check
```

新增 `gear-captain-priority`：真实打开装备面板检查每张卡默认 select 值、手动覆盖、装备后下一件默认变化；不要只断言函数返回 0/1。

## 交付报告

只写：分支/提交、改动文件、默认目标规则/手动保留、测试结果、遗留风险。
