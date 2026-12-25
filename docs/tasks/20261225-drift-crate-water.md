# P1：漂流补给箱不得出现在岸上

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/economy/crates.js`、`src/combat/camps.js`、`src/combat/raids.js`、`src/combat/boarding.js`、`src/combat/monsters.js`、`src/world/events.js`、`src/world/terrain.js`、`src/world/island-masks.js`、`src/core/runtime.js`；测试 `camp.cjs`、`events.cjs`、`guardians.cjs`、`pirates.cjs`、`cargo.cjs`。不要读旧任务单、生成页面或历史。

## 现状

自然漂流箱在 `boat` 附近随机 200–500 像素生成时不检查陆地；`updateCrates` 直接让箱子 `x/y` 漂移也不做岛体碰撞。因此箱子会落在岛上或被浪推上岸。海面掉落物（击沉海盗/海怪、事件宝箱）也不统一保证在水域。营地清剿奖励有些是明确放在岛上、由船员拾取的 `shore` 宝箱，必须保留这个例外。

## 目标

- 统一区分**漂浮箱**（`c.shore` 为空，供船/海面拾取）与**岸上奖励箱**（`c.shore` 为岛，供驻岛船员拾取）。漂浮箱生成与移动时必须位于可航行水域，绝不能压在岛屿陆地内；岸上奖励箱保持原位，不被推入海里。
- `spawnCrate` 的默认自然刷新、击沉海盗/海怪/接舷/事件的箱子、Boss 掉落箱都使用安全水域定位或碰撞处理；显式传入坐标若落在陆地/内部水域/不可达水域，要移到最近的可行外海点（不能把岸上奖励箱误移）。可复用/扩展现有 `campCrateWaterPoint` 的靠岸点思路，但需覆盖非营地岛和要塞岛。
- `updateCrates` 对漂浮箱每帧做岛屿碰撞/推离或反弹，不能靠岸；岸上 `c.shore` 箱不套用碰撞。保持箱内内容、稀有度、寿命、标记、拾取半径/方式、漂流速度范围不变；不要删除箱子来“修”问题，不要改航行/停靠。
- 自然刷新位置要避免落在岛体上；也要避免被放到船无法到达的封闭内水。若找不到安全海面点，跳过该次生成而不是放岸上。所有临时/旧式箱子一旦非 `shore` 也应被安全移回水域。

## 验收

- 在多种子、高密度岛屿、贴近岸边的船位下连续生成/漂移，任意非 `shore` 箱子都不在任何岛的陆地内，且可被船或海面拾取逻辑访问；没有任何箱子卡进内湖/要塞墙。
- 海盗营地/清剿后的 `shore` 宝箱仍在岛上可被船员拾取；普通漂流箱仍能自然出现、漂流和拾取。三视口无 console 错误。
- 箱子内容/概率/寿命/标记/掉落流程和既有事件不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs crate-water camp events guardians pirates cargo
node scripts/build.mjs --check
```

新增 `crate-water` case：大量生成并从多个方向漂向各类型岛（自然岛/要塞岛），逐帧断言非 `shore` 箱不进入陆地；同时验证 `shore` 宝箱保持在合法岸上、船/船员仍能拾取。不要只测默认出生点。

## 交付报告

只写：分支/提交、改动文件、漂浮/岸上分类与避岸方式、测试结果、遗留风险。
