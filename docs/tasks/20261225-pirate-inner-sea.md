# P1：海盗守军在要塞内海行走的 debug

- 日期：2026-12-25
- 实现：Codex
- 读取范围：先读 `AGENTS.md`、总纲和本任务单；只读 P0 新增的要塞 layout/可行走数据、`src/combat/camps.js` 的 `updateCampPirateGuard`、`src/world/camps.js` 的守军出生、`src/crew/work.js` 的 `moveTo`/`landRoute`、`src/world/terrain.js` 的陆水判定函数；测试 `tests/cases/camp.cjs`、`crew-land.cjs`、`patrol.cjs`。不要读生成页面/历史。

## 现象

P0 已把海盗寨接入完整黑帆海上要塞；要塞内部有港湾、水道、木栈桥、桥和石堡平台。海盗守军在追击、返营或闲逛时仍可能走到水面/内海上；需要在新 layout 下复现并修复。

## 目标

- 在新要塞场景下定位真实原因：守卫出生/目标点、`landRoute` 失败后 `moveTo` 的 `crossing` 直线穿越、layout 的可行走掩码没有接入，还是纯视觉坐标问题。优先使用 P0 从 `layout_sea_fortress.json` 推导的可行走瓦片/水陆分区，而不是继续依赖旧海岛的圆形 `insideIsland` 判定。
- 修复后，海盗守军与其它海盗陆战单位在追击、绕过港湾/水道、过桥、返营、闲逛时始终处于可走陆地/栈桥/桥面，不能出现在 `.`/`~` 水面上。不得用每帧瞬移回岸掩盖路径问题。
- 当目标在水的另一边且没有可行陆路时，应选择可达目标、停在可行走区域或等待，不要直线穿水；不得把守卫卡死或移出要塞。后续 P4 的塔枪手若是固定位置，也沿用同一可行走/可达规则。
- 不改要塞美术层级、不重新设计场景；不改变船员、普通野兽、货船寻路或登岛海盗的其它行为。共享路径函数若需修改，只做最小改动并回归相关 case。

## 验收

- 在完整要塞 layout 中，多种守卫起始点/目标位置下更新多帧后所有 `isCampPirate` 坐标都在可行走区域且不在水面；跨港湾追击不会穿水。
- 目标不可达时守卫有合理行为（等待/换可达目标），不会瞬移、抖动或长期卡住。
- 1280/2048/390 三视口正常，无 console 错误；`camp`、`crew-land`、`patrol` 不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp crew-land patrol
node scripts/build.mjs --check
```

在 `camp.cjs` 或新 case 中用真实堡垒可行走数据触发跨内海/跨港湾追击，断言守卫位置始终陆上、路径不穿水；报告根因和修复点。不要只做静态检查。

## 交付报告

只写：分支/提交、改动文件、根因、测试结果、遗留风险。
