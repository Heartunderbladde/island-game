# P3：船用装备也可以丢弃

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/ui/gear.js`（`state.shipGear`/`sgCards`/`data-sequip`/`data-sunequip`）、`src/crew/equipment.js`（船用装备/属性）、`src/save/persistence.js`；测试 `ship-gear-ui.cjs`、`gear-discard.cjs`、`migration.cjs`；新增 `ship-gear-discard.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 船用装备库每张卡（图2，`双层船板`、`码头护板`等）增加“丢弃”按钮；与船员装备丢弃一致采用两步确认（第一次显示确认丢弃，第二次才移除；移动/换选/关闭面板取消确认），按钮不能误触装备。
- **已装备**的船用装备也可丢弃：确认后先清除对应 `state.shipEquip` 槽位并重算船体属性/显示，再从 `state.shipGear` 移除；未装备则直接移除。不得导致空槽仍引用已删装备、`shipStats`/减伤/耐久/航速/开炮显示错误或重新装备旧对象。
- 丢弃是永久移除，不返还资源/不迁回其它槽；不改变船用装备库容量公式、装备数值、装备/卸下逻辑、船员装备库丢弃规则。保存到存档；刷新后不复现，`shipGear`/`shipEquip` 保留其它物品。
- 无引导/无确认模态；不能误删船员武器/护甲/道具。三视口/触屏能点到，按钮不挤坏列表；键盘/触屏两步确认可靠。

## 验收

- 未装备和已装备船用装备都能两步丢弃；已装备清除槽位且属性即时重算；其它船用/船员装备/道具/存档不丢；取消确认、关面板、重开、刷新正确。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ship-gear-discard ship-gear-ui gear-discard controls migration
node scripts/build.mjs --check
```

新增 `ship-gear-discard`：真实点击两类卡的两步 discard，检查 `state.shipGear`/`shipEquip`/船体属性、取消与重开/刷新；不要只调用删除数组。

## 交付报告

只写：分支/提交、改动文件、未装备/已装备丢弃、属性重算、测试结果、遗留风险。
