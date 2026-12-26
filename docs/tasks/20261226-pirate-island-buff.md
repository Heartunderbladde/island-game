# P3：增强黑帆海盗岛守卫数值

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/world/camps.js`、`src/combat/camps.js`、`src/core/stats.js`（只查 `threatGrowth`）、`src/ui/dock.js`（只查显示）；测试 `camp.cjs`、`pirate-variants.cjs`、`pirate-tower.cjs`、`pirate-fortress.cjs`；新增 `pirate-camp-balance.cjs`。不要读旧任务单、生成页面或历史。

## 现状

海盗岛上的普通守卫与塔由 `setCampStrength` 缩放：守卫当前 HP `16+18g`、伤害 `4+4g`，塔当前 HP `24+28g`、伤害 `3+4g`、射程 `112+36g`、射击间隔 `2.6-0.8g`。实际围攻时压力偏低，海盗岛缺少应有的门槛。只改海盗岛的守卫/瞭望塔，不改海上巡逻海盗、普通登岛海盗或接舷战。

## 目标

- 提高海盗岛守卫与瞭望塔的数值，建议目标（g 为现有 `campRank`/`threatGrowth` 增长，仍沿用现有人数与增援阈值）：
  - 近战守卫：HP `24+26g`、伤害 `5+6g`（当前 `16+18g` / `4+4g`）；其余寻敌、速度和 AI 不改。
  - 瞭望塔：HP `34+38g`、伤害 `4+5g`、射程 `120+40g`、射击间隔 `2.4-0.8g`；仍共用塔/枪手寿命和既有瞄准规则。
  - 不增加初始守卫数、预备增援数或出现频率；`makeCampGuardObject` 的占位/显示值同步一致。最终数值应让玩家感到明显更硬，但不改变取胜路径：可击败、可拆建筑、清剿/宝箱/军械坊奖励和退款不变。
- 不改 `threatGrowth` 的全局公式、普通海盗船的 `pirateGrowthStats`、登岛海盗 `deployRaiders`、海盗岛主题/位置/藏宝；旧档读入后按新公式重整当前存活守卫/塔的满血/属性，但不恢复已损失血量、不重新生成守卫。不要通过增加敌人数量来“增强”。

## 验收

- g=0 与 g=1 的守卫/塔 HP、伤害、塔射程/间隔符合新数值；初始和成长后都明显强于旧值，且实际仍可用现有队伍清剿。保留伤害飘字关闭状态与其它战斗反馈。
- 敌方数量、增援阈值、清剿奖励、建筑库存、海盗岛码头/军械坊/旧档均不回归；普通海盗船与登岛海盗测试不受影响。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs pirate-camp-balance camp pirate-variants pirate-tower pirate-fortress
node scripts/build.mjs --check
```

新增 `pirate-camp-balance`：对 0/中/高成长核对实际 `maxHp`、伤害、塔射程/间隔，并验证守卫数量和普通海盗船未被改变；做一次实际围剿/拆建筑的基准，不要只断言常量字符串。

## 交付报告

只写：分支/提交、改动文件、新旧数值对照、测试结果、遗留风险。
