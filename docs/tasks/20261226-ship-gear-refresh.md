# P7：船用装备点击后立即生效并刷新界面

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/economy/ship-gear.js`、`src/ui/gear.js`、`src/ui/hud.js`、`src/core/stats.js`（只查船体统计）、`src/ui/dock.js`（只查装备统计显示）；测试 `gear-discard.cjs`、`hull-repair.cjs`、`cargo.cjs`；新增 `ship-gear-ui.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`equipShipGear`/`unequipShipGear` 会更新 `state.shipEquip` 并保存，但装备按钮处理没有立即调用 `renderGearPanel(true)`/`updateHUD()`；玩家点“装备”后必须关闭再打开装备库，才能看到“已装备”与槽位/属性变化。

## 目标

- 点击船用装备的“装备”/“卸下”后，无需关闭面板：当前卡片即时变为“已装备”/恢复按钮，船体槽位行和属性摘要即时刷新，HUD/船体耐久等统计立即重算；火炮伤害/冷却、钢板耐久/减伤、帆速的应用与数值显示同步。继续调用既有 `equipShipGear`/`unequipShipGear` 保存逻辑，不重复扣费/误改库存。
- 保留装备库滚动位置、移动端布局和现有按钮事件绑定；重复点击/切槽/多件同类装备不出现旧按钮或失效事件。钢板卸下/换装后若当前耐久超过新上限要正确截断（沿用既有逻辑）。
- 只改 UI 即时刷新和统计重算；不改装备掉落、槽位、价格、稀有度、存档结构或装备数值。

## 验收

- 1280/2048/390 三视口点击“装备”后不关闭面板即可看到已装备状态、槽位数值与对应属性变化；点击“卸下”同样即时；滚动位置保持，按钮仍可用。
- `maxHp/maxSpeed/船炮伤害与冷却` 立即反映最新装备；现有装备丢弃/船体修理/货船逻辑不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ship-gear-ui gear-discard hull-repair cargo
node scripts/build.mjs --check
```

新增 `ship-gear-ui`：真实点击装备库中的船用装备并保持面板打开，断言 DOM 状态、槽位/属性/HP 与统计在下一帧即变化；再测卸下、重复选择和滚动位置。不要只调用 `equipShipGear` 后断言状态字段。

## 交付报告

只写：分支/提交、改动文件、刷新路径、测试结果、遗留风险。
