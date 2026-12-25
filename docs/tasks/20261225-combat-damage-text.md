# P4：删除战斗扣血数字飘窗

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/render/effects.js`、`src/render/boarding.js`、`src/combat/land.js`、`camps.js`、`island-boss.js`、`boarding.js`、`src/crew/work.js`、`garrison.js`、`captain.js`、`src/combat/monsters.js`、`src/combat/pirates.js`、`src/combat/skills.js`、`src/economy/cargo.js`、`src/economy/buildings.js`、`src/input/touch.js`；测试 `beasts.cjs`、`crew-land.cjs`、`cave.cjs`、`pirates.cjs`、`captain-swing.cjs`、`cannon12.cjs`。不要读旧任务单、生成页面或历史。

## 现状

战斗里大量 `-n` 伤害数字使用 `.floatTxt`（大号、带底板、2.6 秒）叠在单位/船体上；洞穴和接舷的 `boarding.texts` 也把伤害数字直接画在战斗区。会遮住人物、武器与血条。

## 目标

- 按用户允许的直接删除方案：移除战斗中的**纯扣血数字飘窗**（`'-'+dmg` 及其带伤害数字的变体）：
  - 陆战/船员的 `floatText` 伤害数字；
  - 洞穴/守卫/接舷的近战、火枪、炮击和技能伤害数字（含 `b.texts`）；
  - 海战船体/建筑的纯扣血数字。
- 复合文本只保留事件信息、去掉数字（如 `深渊震荡 -8` → 仍可显示 `深渊震荡`，但不显示 `-8`）；没有信息价值的纯数字直接删除。不要把骨折、掩护、战死、击沉、战利品/装备、修复/制造/资源提示一起删掉。
- 不改变伤害、血量、冷却、掉落、目标选择、攻击判定；生命条、受击闪白/闪红、武器与技能动画继续给出反馈。不要全局按字符串匹配过滤（修复/消耗/资源文本也有负数），要在战斗调用点处理。
- 旧档/UI 不受影响。

## 验收

- 陆战、洞穴战、接舷、海战中实际命中后不再生成 `-数字` 伤害飘窗；血条与受击效果仍变化，伤害仍结算。骨折/掩护/战死/拾取/修复等非数字信息仍显示。
- 静默期无残留弹字；三视口无 console 错误；战斗 case 全通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs beasts crew-land cave pirates captain-swing cannon12
node scripts/build.mjs --check
```

在战斗 case 中记录 `floaters`/`boarding.texts` 或实际 DOM，断言命中后没有纯扣血数字、生命值正常下降且事件提示保留；不要只检查 `floatText` 定义。

## 交付报告

只写：分支/提交、改动文件、保留的反馈、测试结果、遗留风险。
