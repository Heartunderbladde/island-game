# P1：利维坦潜入水下、无敌阴影追踪与 0.5 秒预警出水

- 日期：2026-12-30
- 实现：Codex
- 读取范围：`src/combat/monsters.js`（`MONSTER_SKILLS`/`monsterSkillCd`/`fireMonsterSkill`/`monsterSkills`/`updateMonster`/目标/伤害入口）、`src/render/enemies.js`（`monsterWarnTime`/`monsterPose`/`drawMonster`/阴影）、`src/render/scene.js`（水下绘制层）、`src/combat/cannon.js`/`skills.js`（命中/区域）、`src/combat/monsters` 相关目标选择/伤害、`src/economy/items.js`（炸药命中）、`src/ui/hud.js`/`loop.js`；测试 `boss-balance.cjs`、`monster-models.cjs`、`pirates.cjs`、`cargo.cjs`、`controls.cjs`、`migration.cjs`；新增 `leviathan-submerge.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 仅在利维坦（`leviathan`）技能组加入 **`submerge` 潜入**（加在现有冲撞/风暴/巨浪/水柱中，不改其它四技能识别/作用，不新增给章鱼/海蛇/巨蟹）。技能有独立冷却（建议 20–24 秒）、只对仍有效的玩家主船目标触发；脱战/停靠/目标失效时取消并恢复可见。
- 潜入阶段（建议 4.0–4.5 秒，集中常量）：
  - 从水面下潜，**不绘制本体/名称/血条**，只在当前位置绘制一个彩色圈/水下阴影（可呼吸/水纹，不能再露出怪物轮廓）；玩家能通过圈看出它在哪。
  - **不可被选中、不可被锁定、不受任何伤害**（船炮、自动锁敌、炸药/道具、技能/区域等所有实际命中入口都要覆盖；不能只隐藏外观仍能被打中）。水下不触发普通近身拍击/其它主动技能/风暴等，避免无敌期白打/叠加伤害。
  - 主动追踪玩家**主船当前位置**（不是固定起点/货船目标），水下移动速度为基础速度的 **1.15 倍**（+15%）；会随玩家转向/移动改变方向，不能穿岛/出界；有移动水痕/阴影可读。
  - 结束前/出水前给 **0.5 秒**明确预警（圈变色、内收/水花、警示声/文字），随后在原位钻出水面；仅当主船在出水命中范围/判定内时造成一次适度船体伤害（建议约 10–12，不秒杀、不额外持续伤害/多重命中），玩家在 0.5 秒内驶离可躲避。出水后立即恢复本体可见、可被攻击、正常速度/技能/冷却，本体轮廓回到正常目标集合。
- 失败/未命中也可能出水但无伤；不得卡在隐身状态、重复出水伤害、无敌无限刷新、冷却不生效；不影响 Boss 领地脱离/回巢/回血/奖励/钥匙/其它怪物/货船/存档键；低动态/三视口/触屏。

## 验收

- 真实触发利维坦潜入：本体/血条消失只剩彩色圈，目标不可被锁定/炮击/炸药伤害，速度实测 +15%，追踪移动船体，4 秒后 0.5 秒预警出水，命中/躲开扣血或无伤，恢复可攻击与正常速度/技能/冷却；章鱼/海蛇/巨蟹/其它 Boss 流程不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs leviathan-submerge boss-balance monster-models pirates cargo controls migration
node scripts/build.mjs --check
```

新增 `leviathan-submerge`：真实构造利维坦/目标/海况，检查 `submerge` 触发、隐藏/不可选中/不可受伤、1.15速度、追踪船、0.5秒预警、命中/躲避/恢复/冷却/清理；不要只查技能数组。

## 交付报告

只写：分支/提交、改动文件、阶段/不可选中/1.15速度/预警/出水伤害/恢复、测试结果、遗留风险。
