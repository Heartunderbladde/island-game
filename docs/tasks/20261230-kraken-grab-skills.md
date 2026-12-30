# P2：章鱼/利维坦技能组差异化与触须擒抱

- 日期：2026-12-30
- 实现：Codex
- 读取范围：`src/combat/monsters.js`（`MONSTER_SKILLS`/`monsterSkillCd`/`monsterWarnTime`/`fireMonsterSkill`/`monsterSkills`/`updateMonster`/`cueMonsterAction`）、`src/combat/skills.js`（zones/boatStatus/root/slow）、`src/combat/pirates.js`/`cargo.js`（只读伤害接口）、`src/render/monsters`/`scene` 绘制、`src/ui/hud.js`（状态提示）；测试 `monsters.cjs`、`guardian-caves`/`boss` 平衡、`cargo`、`controls`；新增 `kraken-grab-skills.cjs`。不要读旧任务单、生成页面或历史。

## 现状/目标

现技能组：章鱼 `charge, shockRings, vortex, inkFan`；利维坦 `charge, storm, waveLine, waterJets`，两者共用冲撞、特色不够。用户要章鱼有一个“从船下伸触须抓住船/头”的专属控制技并轻微扣船体血，难度不要变化太大，同时两组技能更不同。

- **章鱼（深海巨章）**：改为控制/触手主题：去掉共用 `charge`，新增 **`tentacleGrab` 触须擒抱**；保留/组合 `shockRings`、`vortex`、`inkFan`（四技能组 `tentacleGrab`,`shockRings`,`vortex`,`inkFan`）。`tentacleGrab`：目标船下方/周围出现明确触须包围预警圈（可躲），生效时数条触须从船下伸起、缠住船头/船长，短暂抓住船体后松开；造成**温和的一次性船体伤害**（约 4–6，不能高于其它重技能/不能秒杀）并短暂减速/禁锢（约 0.8–1.0 秒，需可躲、不能连续无缝控），随后释放；没有持续 DPS 或最多极低；冷却约 15–18 秒。命中/未命中都有水花/触须/受击/音效反馈，锁头/抓取不准穿过其它目标；对货船 target 也应有合理伤害/反馈（可按住但时间短）。不能变成新难度墙：整体命中率/平均 DPS/生存压力与旧组接近，其他三技能保留。
- **利维坦**：保留 `charge, storm, waveLine, waterJets` 四件套并作为“冲撞/风暴/巨浪/水柱”天气-水攻主题；**`charge` 只属利维坦**（章鱼不再有）；可仅做视觉/命名标识强化，不重做/不增加新技能、不改血量/伤害/钥匙。其它海蛇/巨蟹技能组不动。
- `MONSTER_SKILLS`/冷却/预警/技能调度必须支持新 id；新技能冷却/首次 ready/狂暴（半血）表现沿用现有逻辑，不能无限连发/重置计时错误/刷伤害；Boss/守卫/普通海怪的战斗状态/奖励/进度/存档键不变；技能动画/区域/状态对象在战斗结束/怪物离场/读档清理，不残留。

## 验收

- 章鱼、利维坦技能列表明显不同且章鱼独有触须擒抱、利维坦保留冲撞；真实触发擒抱能预警、命中/未命中、船体小幅扣血+短控、松开/冷却；狂暴/终止/读档不残留/不连控；平均战斗难度不暴涨；其它怪/钥匙/奖励/UI 不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs kraken-grab-skills boss-balance monster-models pirates cargo controls migration
node scripts/build.mjs --check
```

新增 `kraken-grab-skills`：真实开两只 Boss，比较技能组/触发新技能，测预警/命中/未命中/伤害上限/控制时长/冷却/狂暴/清理；不要只查技能数组。

## 交付报告

只写：分支/提交、改动文件、章鱼/利维坦技能组/触须擒抱伤害与控制/难度对比/测试结果、遗留风险。
