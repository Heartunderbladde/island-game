# P1：海盗船靠岛后释放登岛海盗

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/combat/raids.js`、`src/combat/pirates.js`、`src/combat/land.js`、`src/combat/island-boss.js`、`src/world/island-masks.js`、`src/world/terrain.js`、`src/world/docking.js`、`src/core/runtime.js`；测试 `pirates.cjs`、`camp.cjs`、`pirate-inner-sea.cjs`、`pirate-fortress.cjs`、`cargo.cjs`。不要读旧任务单、生成页面或历史。

## 现状与根因

- `updateShoreRaid`/`updateGarrisonRaid` 都通过 `islandShorePoint(o, p.x, p.y, 18)` 找目标点；在 `o.shape` 自然岛上 `islandShorePoint`/`maskShorePoint` 总是返回固定 `o.jetty` 栈桥点，不看海盗船当前在岛的哪一侧。玩家已可在任意岸边停靠且岛体放大后，海盗船常停在玩家/驻守岛的某一侧，却被迫绕去远端栈桥；撞岛或超过 `raidApproachT>18` 后根据固定栈桥距离直接撤退，导致“船停在岛周围但不放人”。
- `deployRaiders` 的登岛落点同样取固定 `islandShorePoint(...,-8)`，不是船所在那一侧；即使勉强释放，海盗也会从错误的栈桥/远岸生成。

## 目标

- 为海盗船增加**按船当前位置找最近可行登岛点**的入口：目标岛为 mask 自然岛时，从外岸线/当前可停水域选最近、可让船靠近的外海岸段（排除陆地、封闭内水和墙内水面），并返回水侧泊位与陆侧落点；对旧式岛/要塞岛用同等语义的海岸登岛点。不能再用固定 `o.jetty` 作为唯一登陆点。
- 岸线选择要稳定：一次进攻锁定 `raidLanding`，不要每帧在两侧之间跳；目标岛改变或落点失效时才重算。登岛船必须在最近岸边的合理距离内停靠并释放；若船已经在目标岛周围，不能因为离固定栈桥远/离岛心距离>阈值而先撤退。
- 重新评估 `raidApproachT>18` 的兜底：它不能成为远端栈桥路径的提前退场条件；若船确实卡在不可达位置，允许有限次换岸/超时撤退，但不得一直围绕或穿岛。保持“玩家停靠岛”和“驻守岛 `raidIsland`”两种触发，不得新增未停靠岛的登岛。
- 释放海盗时，所有 `raider` 的初始坐标必须落在目标岛陆地上、靠近同一实际登陆岸段，继续使用原有数量（快艇2/战船3/旗舰4）、血量/伤害/成长、拆除/战斗/`p.raided`/`p.retreat` 逻辑；海盗船释放后照旧撤退，不穿岛。`p.raidLanding` 仅作运行期字段（不存档、不显示）。
- 保留固定栈桥给玩家码头/货船/捕鱼等其它系统；不修改海盗船模型或接舷战。测试必须覆盖“玩家在非栈桥侧停靠”“驻守岛（玩家不在该岛）”“已被指定 raidIsland”等路径。

## 验收

- 自然岛、要塞岛和驻守岛：海盗船从岛的任意侧靠近/停泊后，都能在最近可行岸边释放正确数量的登岛海盗；不再出现船在岸边停着却因固定栈桥太远/18 秒超时撤退。
- 海盗落点都在陆地上且在目标岛内，船不在陆地上；释放后船按原逻辑撤退。非停靠、非 `raidIsland` 的海盗船不会误登岛；固定栈桥的正常玩家使用不回归。
- 原海盗血量/伤害/拆建筑/战斗/接舷/事件/掉落不回归；三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs pirate-landing pirates camp pirate-inner-sea pirate-fortress cargo
node scripts/build.mjs --check
```

新增 `pirate-landing` case：对至少一座大号自然岛和一座驻守岛，在不同方向停靠/放置海盗船并实际推进 `updatePirates`；断言锁定最近岸边、raider 在陆地、数量正确、船脱离、未提前撤退；覆盖非栈桥侧与要塞/旧岛。不要只断言某个距离常量。

## 交付报告

只写：分支/提交、改动文件、根因与登陆点选择方式、测试结果、遗留风险。
