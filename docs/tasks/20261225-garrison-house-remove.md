# P3：删除驻守中的黄旗小房子

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/render/defenders.js`（`drawGarrison`）、`src/render/islands.js` 的调用点、`tests/cases/garrison-panel.cjs`、`patrol.cjs`、`island-variety.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`drawGarrison(o,t)` 在 `o.garrison>0` 时会在 `campPos` 画一个黄旗、旗杆和棕色小帐篷/房子，并叠加 `驻守×N` 文本；这个“小房子”不是玩家建筑，也不对应驻守岗位，用户要求删除。

## 目标

- 删除小房子/旗杆/黄旗/帐篷图形（`drawGarrison` 中的绘制块）；不再以为场景画一个假房子表示驻守。
- 保留 `驻守×N` 文本作为人数提示（按需调整垂直位置，避免悬空挡视线），保留 `campPos`、营火、驻守岗位逻辑、驻守面板和真实玩家建筑。`drawGarrison` 的调用时机可保留。
- 不改驻守数值、巡逻/生产、战斗或其它建筑/营火绘制；不要误删营火和 `campPos` 本身。

## 验收

- 有驻守时场景不再出现黄旗小房子图形；仍有驻守人数文本（位置不挡重要单位）；无人驻守时无驻守标记。
- 驻守、驻守管理、巡逻、营火、建筑相关 case 不回归；三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs garrison-panel patrol island-variety crew-land
node scripts/build.mjs --check
```

用真实场景/截图确认小房子消失且人数提示仍可读；不要只检查函数存在。

## 交付报告

只写：分支/提交、改动文件、保留与删除内容、测试结果、遗留风险。
