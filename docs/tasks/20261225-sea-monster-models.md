# P1：海怪、洞穴 Boss 与最终巨兽模型/动作重做

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`DESIGN.md`、`src/render/enemies.js`、`src/render/defenders.js`、`src/render/boarding.js`、`src/render/cave-beasts.js`、`src/render/skills.js`、`src/render/effects.js`、`src/combat/monsters.js`、`src/combat/guardian-caves.js`、`src/combat/island-boss.js`、`src/combat/boarding.js`、`src/world/cave-run.js`、`src/world/islands.js`、`src/core/state.js`；测试 `guardians.cjs`、`guardian-legacy.cjs`、`cave.cjs`、`cannon12.cjs`、`beasts.cjs`。不要读旧任务单、生成页面或历史。

## 范围

- 重做普通海怪 `shark`（礁鲨）/`eel`（盲鳗）、海域 Boss `kraken`（深海巨章）/`leviathan`（利维坦）、洞穴 Boss `serpent`（幽灵海蛇）/`crab`（远古巨蟹）、岛屿 Boss 的普通巨兽与最终 `深渊之主`（两者同一实体的阶段外观）。
- 不重做普通岛兽、普通洞穴巨熊/洞窟小怪、海盗/海盗船、洞穴 Boss 战中的两个随从。它们可共用/相邻的旧绘制与数值不得回归。

## 目标

- 为上述每个类型做**全新、可区分的像素模型**：体型、轮廓、材质、配色、眼睛/触手/甲壳/骨刺等特征都要能和旧版一眼区分；最终巨兽有普通巨兽→深渊之主的阶段/狂暴外观差异。不要只在旧形状上换色或外加一个大轮廓。
- 增加动作表现并绑定现有战斗状态（不新增技能规则）：海怪的警戒/游动/追击、撕咬、受击、转阶段/回巢、死亡/消失，以及现有 `MONSTER_SKILLS` 各技能可见的起手/释放姿态（冲撞、墨潮、漩涡、风暴、巨浪、水柱、缠绕、铁甲壳、海床暗流等）；洞穴 Boss 的待机/移动、攻击/突进、受击、败退；最终巨兽的移动、近战/震地、战吼/唤兽、深渊施法、阶段变化和死亡。
- 动作帧与逻辑时序对齐：攻击/技能伤害生效点对应可见动作，预警期间和实际命中前有清楚起手；不要出现模型已做攻击但逻辑未到/相反。受击闪白、血条、名字、影子、朝向和死亡反馈跟随新模型。
- **模型对齐**：为每类定义并统一使用的身体中心/锚点、视觉包围尺寸和命中半径；调整炮弹/远程命中判定使用的半径、碰撞体、血条与名字偏移，以及攻击/技能的作用点，使新模型“看到的身体”就是被打中的身体。视觉大小可调整但不改变伤害/冷却/速度/技能参数（数值留给 P3）。
- 运行时仍无外部依赖；可用 Canvas 像素绘制或离线生成后嵌入的像素帧，`imageSmoothingEnabled=false`。不要引入新技能、额外攻击判定或新的存档字段；如需临时动作字段，必须能从现有状态推导且旧档安全。
- 海怪模型在海上/洞穴 Boss 在侧视洞穴/最终巨兽在岛上都要保持可读，不能因为尺寸变大挡住血条/名字或出界；洞穴 Boss 战的两个随从按原绘制/逻辑保留。

## 验收

- 每种目标的旧模型被新模型替换，普通海怪和 Boss 同屏可分辨；每个类型都有对应动作状态，战斗、技能预警、受击、死亡时动作连贯且不闪回/不重叠。
- 新模型的身体锚点/命中半径/血条/名字与逻辑一致，炮击/近战命中与视觉相符；洞穴/甲板/岛上都不出界；旧档、守卫、最终 Boss 流程不回归。
- 三视口无 console 错误；`guardians`、`guardian-legacy`、`cave`、`cannon12`、`beasts` 通过；新增/扩展的模型截图 case 至少覆盖全部目标类型与主要动作。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs guardians guardian-legacy cave cannon12 beasts
node scripts/build.mjs --check
```

新增 `monster-models` 或扩展现有 case，实际渲染各类型/动作并截图/采样；不要只检查函数存在或常量。P1 不改数值；若为了验证临时调整生命值，必须在最后一个测试前还原，不要把它当平衡结果。

## 交付报告

只写：分支/提交、改动文件、各类型模型/动作、命中锚点适配、测试结果、遗留风险。
