# P1：海盗守军走入内海的 debug

- 日期：2026-12-25
- 实现：Codex
- 读取范围：先读 `AGENTS.md`、总纲和本任务单；只读 `src/combat/camps.js` 的 `updateCampPirateGuard`、`src/world/camps.js` 的据点生成/守卫出生、`src/crew/work.js` 的 `moveTo`/`landRoute`、`src/world/terrain.js` 的 `insideIsland`；测试 `tests/cases/camp.cjs`。不要读生成页面/历史。

## 现象

海盗岛上，海盗守卫在追击、返营或闲逛时可能走到岛的内海/湖湾/水域上。需要定位是出生点、追击目标、寻路失败后的直线穿越，还是视觉位置问题。

## 目标

- 在海盗岛（尤其 `crescent`/`atoll` 这类有内部水域的岛型）复现并修复；修复后，海盗守卫与其它海盗陆战单位始终满足 `insideIsland(o,x,y)`，包括追击、绕过内海、返营和闲逛。
- 不得用“每帧把越界海盗瞬移回岸上”掩盖问题；要修复寻路/目标选择。当前 `moveTo` 在 `landRoute` 失败时会设置 `crossing` 并直线移动，明确检查这是否是根因。
- 当海盗与目标被水域隔开、没有可行陆路时，应选择可达目标、换目标、停在岸上或等待，而不是直线穿水。不得把海盗移出岛，也不得让守卫卡死在原地。
- 不改变船员、普通野兽、货船寻路或登岛海盗的其它行为；若共享路径函数确实需要修正，必须回归相关 case 并只做必要的局部修改。不要提前实现后续 P4 的瞭望塔。

## 验收

- 包含内海的多个海盗岛、不同守卫与不同目标位置下，更新多帧后所有 `isCampPirate` 坐标仍在岛上；追击不会穿越内海。
- 目标不可达时守卫有合理行为（等待/选择可达目标），不会瞬移、抖动或长期卡在错误位置。
- 1280/2048/390 三视口正常，无 console 错误；`camp`、`crew-land`、`patrol` 不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp crew-land patrol
node scripts/build.mjs --check
```

在 `camp.cjs` 或新 case 中用真实岛屿/海盗 base 数据触发跨内海追击，断言守卫位置始终在 `insideIsland` 内、路径不穿水；不要只做静态检查。报告根因和修复点。

## 交付报告

只写：分支/提交、改动文件、根因、测试结果、遗留风险。
