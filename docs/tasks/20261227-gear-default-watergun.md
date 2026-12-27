# P2：装备默认目标改为船长 + 新白色水枪

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/ui/gear.js`、`src/crew/equipment.js`、`src/crew/captain.js`、`src/crew/work.js`、`src/combat/boarding.js`、`src/combat/loot.js`、`src/economy/equipment.js`、`src/economy/crates.js`、`src/economy/workshops.js`、`src/render/crew.js`、`src/render/sailors.js`；测试 `roster.cjs`、`captain-swing.cjs`、`captain-miss.cjs`、`crew-land.cjs`、`crew-pirate-behavior.cjs`、`cave.cjs`、`gear-discard.cjs`；新增 `watergun.cjs`。不要读旧任务单、生成页面或历史。

## 现状

装备卡下拉框当前优先选“无装备船员/空槽船员”，最后才回退船长（这是上一条 UI 需求）；用户现在要默认给船长。没有水枪；空白手/普通船员伤害与工具等级、职业相关。

## 目标

- **装备默认船长**：每张未装备装备卡的下拉默认目标固定为船长（crew index 0），武器/护甲都一样；玩家手动改选后仍记住本次选择；仍然必须点“装备”才实际穿上，不自动装备/替换，不改装备属性、库存、掉落、驻守或接舷规则。更新 `roster` 的默认值断言。
- **白色水枪**：新增普通白色（rarity 0）武器“水枪”，只能以普通品质出现（基础装备/基础宝箱池可获取；不进入精良及以上品质，不污染高阶随机池/高级锻造）。它是短程远程武器，可给船长或船员装备。
  - 每次命中固定 **1 点伤害**（不受工具等级、战斗型/抗伤型职业倍率、武器品质/其它加成影响；不因护甲/目标类型变 0，最终 Boss 等结算也至少 1），明确低于船长空手 2 点拳头伤害；保留自己的冷却/射程；不能打建筑时例外，仍按现有规则结算。
  - 有专属像素外观/图标、短水柱或水弹发射层、命中水花/水滴粒子与轻量音效；水花只在可视区域/命中/射击时出现，不常驻循环、不遮 UI、不卡顿、不改变命中判定。
  - 背包装备面板能正确显示名称、白色品质、伤害/射程/冷却和“1 伤害”特性；可手动选择目标；现有长剑/火枪/护甲与海盗武器不回归。
- 不改存档键、装备库容量、稀有度权重，不新增付费/外链素材。

## 验收

- 装备默认总是船长；手动改选保持；未点击装备不换装。水枪始终白色、命中伤害精确 1（工具最高、战斗/抗伤职业、最终 Boss/海盗/野兽均验证），水花/发射效果可见且不回归其它武器。
- 三视口、触屏、旧档、装备/接舷/船长攻击测试通过；无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs watergun roster captain-swing captain-miss crew-land crew-pirate-behavior cave gear-discard controls
node scripts/build.mjs --check
```

新增 `watergun`：真实装备给船长/船员、连续攻击不同目标、改变工具/职业仍只扣 1；强制品质只能 0；canvas 检测水花；同时验证默认下拉为船长和手动选择保留。

## 交付报告

只写：分支/提交、改动文件、默认目标、水枪获取/伤害/特效、测试结果、遗留风险。
