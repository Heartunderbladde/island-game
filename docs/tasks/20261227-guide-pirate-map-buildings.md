# P4：下一岛引导抗海盗中断 + 大地图悬停建筑清单

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/ui/tutorial.js`（nextIslandGuide）、`src/ui/minimap.js`（小地图/大地图）、`src/world/navigation.js`、`src/combat/boarding.js`、`src/combat/pirates.js`、`src/core/loop.js`、`src/index.template.html`、`src/styles.css`、`src/ui/cards.js`；测试 `next-island-guide.cjs`、`big-map.cjs`、`island-fog.cjs`、`controls.cjs`、`pirate-fortress.cjs`；新增 `guide-pirate.cjs`、`map-buildings-hover.cjs`。不要读旧任务单、生成页面或历史。

## 现状 A：引导被海盗战斗中断

现有下一岛引导在资源采尽后给出目标、虚线、一键/手动按钮；用户报告海盗战斗会打断引导。需要按真实流程确认是引导目标/Marker/按钮/自动航行还是面板显示被清掉，而不是只看到战斗暂停就当作消失。

## 目标 A

- 海盗遭遇/接舷/战斗结果期间，引导目标可暂不抢输入，但**不丢失**：战后引导面板、目标岛、虚线/地图标记仍存在；之前的一键自动航行如仍在且未被手动接管，应自动恢复；若玩家在战斗中手动接管，保留引导但按既有规则取消自动航行，一键按钮重新可用。
- 海盗战败/胜利、船体受损、切换面板、读档后均不误清新引导；不得通过关闭引导、强制自动航行或改写战斗流程来规避。只在到目标岛停靠或玩家主动关闭时清除（既有规则）。
- 不改海盗遭遇/接舷/伤害/掉落/目标选择，不改上一岛/下一岛选择算法/资源条件。

## 现状 B：大地图没有岛屿建筑悬停

大图当前只显示已知岛名/坐标/观测入口；鼠标悬停在已占岛屿不会显示岛上建筑。

## 目标 B

- 大地图 `chartCanvas` 在非拖动状态下，鼠标靠近**玩家已占/曾驻守的已知岛**（建议判定：岛上有玩家建筑、驻守人员、铁匠/武器铺或已占领军械坊）显示紧凑工具提示：岛名 + 建筑清单（如 民居 Lv2、方舟实验室 Lv1、铁匠铺、已占领军械坊等）及等级/数量；没有玩家建筑的岛不显示。悬停不改变 `chart.selected`、不触发观测、不影响点击前往/拖拽/缩放。
- 清单必须来自真实建筑/驻守数据，不缓存成固定文本；鼠标移开、开始拖动、缩放、关图、读档/世界重绘后及时隐藏/更新；1280/2048 鼠标悬停与 390 触屏不溢出、不挡地图按钮。可复用现有 `chartInfo` 之外的轻量 tooltip，样式沿用当前木框/海图风格。
- 只读展示，不改地图开图、岛屿/建筑、资源、观测、传送或任何游戏进度。

## 验收

- 引导在海盗/接舷战斗中被保留，战后恢复/可继续；手动接管仍取消自动航行但不清引导。大地图悬停真实已占岛的多个建筑能逐项显示，非占领岛不显示，移开/拖拽/关图无残留，不触发观测。三视口、旧档、触屏无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs guide-pirate map-buildings-hover next-island-guide big-map island-fog controls
node scripts/build.mjs --check
```

`guide-pirate` 用真实海盗/接舷流程验证目标/面板/航线存活与恢复；`map-buildings-hover` 用真实鼠标悬停不同建筑数量的岛，检查 tooltip 内容/隐藏/不触发观测，不能只检查数组。

## 交付报告

只写：分支/提交、改动文件、引导根因/保活结果、悬停口径/清单、测试结果、遗留风险。
