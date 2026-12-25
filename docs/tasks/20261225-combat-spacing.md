# P5：野兽、海盗、船员与洞穴战的作战距离/站位

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/combat/land.js`、`camps.js`、`island-boss.js`、`boarding.js`、`guardian-caves.js`、`src/crew/work.js`、`garrison.js`、`captain.js`、`src/economy/equipment.js`、`src/world/cave-run.js`、`src/render/crew.js`、`defenders.js`、`boarding.js`、`cave-beasts.js`、`src/core/stats.js`；测试 `beasts.cjs`、`crew-land.cjs`、`cave.cjs`、`cave-beasts.cjs`、`pirates.cjs`、`camp.cjs`、`captain-swing.cjs`、`garrison-panel.cjs`。不要读旧任务单或生成页面。

## 现状

陆战单位都朝同一目标中心走并停在极小射程内，多个船员/海盗/野兽会叠在同一个点；接舷/洞穴虽有一段 7 像素分离，仍容易挤成一团。洞穴战和甲板战共用 `updateBoarding`，需要一起处理。

## 目标

- 建立统一的战斗站位层：每个近战 AI 单位围绕目标获得**唯一槽位**（陆战用错开的环形角度，接舷/洞穴用前后排 + 错开的横向巷位）；目标周围按单位体型/数量分配位置，不能多个单位占同一槽位。
- 远程单位保持原有射程/后排站位，不被挤到近战中心；玩家操作的船长仍由输入控制，AI 单位给船长让出空间。所有战士都有可动的软组织避让，不能穿过/叠成一团。
- 把近战实际交战/停步距离调到与站位半径匹配，保证站到槽位上的单位仍能命中；伤害、血量、冷却、速度、目标选择、掉落不变。体型大的野兽/首领/守卫使用更大的站位/攻击半径，不能照搬船员尺寸。
- 覆盖：登岛船员与驻守者、营地守卫/登岛海盗、普通野兽与巨兽首领、普通洞穴野兽、守卫洞穴/接舷战（含海盗与船员）。海怪/海战船体不在本次范围；若共用函数被牵动，必须回归。
- 陆上槽位要落在可行走陆地；洞穴/甲板只在战斗区域内选位；找不到安全槽位时退回最近可用位置，不把单位卡进墙/水里或导致无限绕圈。保持朝向/攻击/血条/名字跟随实际位置。

## 验收

- 5 名船员对 1 只野兽/首领时，至少 4 个不同攻击槽位且不在同一点；5 对 3 的洞穴战/接舷战也能看出前后排与横向间隔，没有全员重叠。
- 双方仍能正常出手、受击、死亡和结算；数值/掉落不回归；远程仍保持距离；洞穴/甲板边界内无出界/卡住。
- 三视口无 console 错误；相关 case 与截图检查通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs beasts crew-land cave cave-beasts pirates camp captain-swing garrison-panel
node scripts/build.mjs --check
```

在战斗中实际推进到多人接战，采样单位坐标/槽位与最小间距，并跑完整战斗确认仍能结束；不要只断言某个速度/距离常量。

## 交付报告

只写：分支/提交、改动文件、站位/距离策略、测试结果、遗留风险。
