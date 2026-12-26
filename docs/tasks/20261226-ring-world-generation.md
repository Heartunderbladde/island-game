# P4：新游戏环状世界、设施/强度与海盗/各 Boss 分布

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/world/islands.js`、`src/world/terrain.js`、`src/world/camps.js`、`src/world/island-layout.js`、`src/combat/guardian-caves.js`、`src/combat/monsters.js`、`src/economy/sites.js`、`src/combat/land.js`、`src/combat/island-boss.js`、`src/core/state.js`、`src/save/persistence.js`、`src/ui/upgrade-panel.js`（重置）；测试 `camp.cjs`、`guardians.cjs`、`boss-balance.cjs`、`island-variety.cjs`、`tutorial-berth.cjs`、`migration.cjs`；新增 `ring-map.cjs`。不要读旧任务单、生成页面或历史。

## 目标与规则（仅新游戏地图 v2）

- 新游戏使用 `mapVersion:2` 的环状/距离分层生成；旧档没有 `mapVersion` 时保持当前旧地图的岛位、特殊岛分配、生产点数量、动物强度和要塞难度，并写回 legacy 版本，避免读档换图/换 Boss。`mapVersion` 只作为存档元数据，不新增存档键；重新开局走 v2，16/17 岛旧档继续可读。
- 以初始岛为圆心、按距离分 4 层（**不是画正圆**，带角度/半径抖动）生成 16 岛，建议目标分布 ring1/2/3/外层 = 4/5/5/2（含初始岛）；各层保证足够岛位承载下述角色。初始岛仍在 ring1、仍是教程岛（四资源点、无洞穴、可建 4 点等旧规则）。
- 岛屿尺寸也随环数递增：在新地图生成半径/尺寸上按环叠加递增倍率（建议 ring1 1.0、ring2 1.1、ring3 1.2、外层 1.3；可带少量个体抖动），外层/远岛的岛体、岸线、岛内设施落位与截图比例一并增大；不得只放大画面而让碰撞/停靠/资源点仍按旧半径，也不要因变大互相重叠或顶出世界边界。初始岛和 ring1 保持当前基础尺寸，旧档尺寸不变。生成器必须用放大后的半径做岛间距、环形落点和海面 Boss 巢穴避让。
- 特殊岛分布：
  - 4 个黑帆海盗营地：ring1 1 个、ring2 2 个、ring3 1 个；不得占用初始岛/海盗 Boss/守卫岛。
  - 幽灵海蛇（较低难度）守卫 Boss 岛在 ring2；远古巨蟹（较高难度）在 ring3；各自仍保留独立守卫洞与普通探索洞入口。
  - 两个海域领地 Boss 巢穴（深海巨章、利维坦）放在 ring3 的海面；最终巨兽/Boss 岛放在 ring3 外。
  - 海盗要塞难度随环数递增（ring1 最易、ring2 中、ring3 最难，建议在现守卫/塔基础数值上约 0.85/1.0/1.2 倍，人数和增援阈值仍不变）。**不把该倍率再次套到海上/登岛海盗或其它 Boss**。
- 生产建筑数量随距离增加：初始岛保持 4 个资源点；ring1 普通岛建议 2–3 个、ring2 3–4 个、ring3 4–5 个、外层 5 个（每岛仍从伐木/石材/蒸馏/捕鱼中随机，保持当前资源点生成/停靠/渔场规则）。不要改普通建筑（厨房/集雨站等）科技解锁。
- 远岛普通陆兽数值递增（建议 ring1 1.0、ring2 1.12、ring3 1.24、外层 1.36 基础倍率；可在 `beastGrowthStats` 的既有成长上乘算），不改守卫 Boss、海域 Boss、最终 Boss 的既有基准、动物数量/刷新方式与洞穴野兽；旧档按 1.0。动物倍率只用于新地图的普通岛兽。
- 生成必须确定性、可回放：同 seed 重启生成一致；不额外消费/打乱旧版随机序列。保留现有岛型/资源/模板规则、最小间距、可航行/可停靠性和教程目标；新环位与小地图/情报/自动航行/海盗岛/守卫岛主题/洞穴/宝箱不冲突。
- 若旧档没有地图版本，游戏仍可在该旧地图上使用新小地图/迷雾/大地图，但不重新分配旧岛角色或改变数值。

## 验收

- 多地图种子新开局：环分布/数量稳定、海盗营地 1/2/1、海蛇 ring2、巨蟹 ring3、两海域 Boss 巢穴 ring3、巨兽 Boss 岛 ring3 外；近远生产点数量递增；岛体/岸线尺寸随环递增且不相撞；远岛普通兽倍率递增；海盗岛难度按环递增但人数不变。
- 旧 16/17 岛档的岛位、尺寸、海盗/守卫/Boss、生产点、兽值与要塞强度保持旧地图；新开局与重置使用 v2；全部地图仍可自动航行/停靠/完成教程。
- 三视口、导航、建筑/守卫/海盗测试不回归，无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ring-map camp guardians boss-balance island-variety tutorial-berth migration
node scripts/build.mjs --check
```

新增 `ring-map`：至少 3 个种子 + 新开局/重置，断言环分布、角色、岛体/岸线尺寸、生产点、兽值和要塞强度；另造一个无 `mapVersion` 的旧 16/17 档验证旧地图原样保留。不要只测生成函数返回的 ring 数字。

## 交付报告

只写：分支/提交、改动文件、环生成/角色分布/尺寸与数值倍率、旧档兼容、测试结果、遗留风险。
