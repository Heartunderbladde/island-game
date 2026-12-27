# P1：船速/炮弹速度基准、海怪红血条、海盗船血量 +18%

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/core/stats.js`、`src/world/navigation.js`、`src/input/cannon.js`、`src/combat/pirates.js`、`src/combat/pirate-skills.js`、`src/combat/skills.js`、`src/render/enemies.js`、`src/render/defenders.js`、`src/economy/ship-gear.js`；测试 `pirates.cjs`、`pirate-variants.cjs`、`cannon12.cjs`、`ship-gear-ui.cjs`、`boss-balance.cjs`；新增 `combat-speed-hp.cjs`。不要读旧任务单、生成页面或历史。

## 现状

主船最高航速随船帆/船体/装备最高可超过玩家炮弹速度 110，炮弹反而追不上船；普通海盗炮弹固定 85。海怪血条普通单位仍为绿色；海盗船血量需要整体上调。

## 目标

- **统一普通炮弹基准**：按目标船当前最高航速计算（玩家主炮与海盗普通炮使用同一套规则/辅助函数），普通炮弹速度至少为目标船最高航速的 **1.5 倍**，保证不会慢于目标船；基础阶段仍接近现有手感，高帆/高阶装备时弹速同步提升。Boss/海怪专用技能弹幕保持各自原有节奏，不改。不要降低主船航速或改寻路、风向、碰撞。
- 炮弹伤害、射程、冷却、散布、瞄准、碰判定和爆炸效果不变；普通海盗炮弹的命中/躲闪逻辑保留，只调速度。
- **海怪血条**：`monsterHealth` 的填充条统一为明显红色（普通海怪、巨兽、岛屿 Boss 都适用；保留深色底、名字/阶段标签与护甲条颜色），不改血条位置/宽度/伤害判定。
- **海盗船血量**：普通海盗快艇/战船/旗舰的全部生成路径血量整体 ×1.18（含成长/事件/存档恢复后的同一公式）；四舍五入规则保持一致。攻击、护甲、速度、接舷敌人人数、货船/玩家不受影响。
- 旧档继续读取；不改存档字段。

## 验收

- 基础/满帆/满装/有船帆装备时，玩家炮弹速度都高于主船最高速度；普通海盗炮弹也遵循统一基准；Boss/怪物技能弹速原值不变。海怪血条填充红色，海盗船同 growth 血量精确 ×1.18。
- 现有海盗/船炮/船 gear/Boss 数值测试通过；三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs combat-speed-hp pirates pirate-variants cannon12 ship-gear-ui boss-balance
node scripts/build.mjs --check
```

新增 `combat-speed-hp`：逐档船帆/船体/船帆装备真实开炮并比较速度；海盗船三档同 growth 血量比例；canvas 采样海怪血条红色；不要只断言常量。

## 交付报告

只写：分支/提交、改动文件、速度公式/覆盖范围、血条/海盗数值、测试结果、遗留风险。
