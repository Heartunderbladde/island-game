# 望远镜引导、海豹模型/存活、船用装备丢弃与船长装备优先级（2026-12-28）

> 前置：`codex/20261228-ui-names-weather` 已合并（当前 `main@bc20e3c`）。本批按用户截图与反馈只修 4 项；实现使用 Codex 最新 Ultra reasoning 配置。

- 分支：`codex/20261228-seal-gear`。
- 顺序：P1 望远镜引导 → P2 海豹模型/动作/切屏存活 → P3 船用装备丢弃 → P4 船长装备默认优先级 → P5 全量回归、合并、推送 `main`。
- 关键口径：
  - 二级望远镜提示不能再是海图最底部一行小字；做成**新手教程风格的显著引导卡**（有图标/标题/正文与清晰层级，位置明显、字号足够、可读、非阻塞海图操作，不挡选岛/导航）；用户在无二级望远镜时点击其他已知岛触发，满足条件后不再出现。
  - 海豹形象参考用户白色海豹玩偶与反馈：更圆润、面部白色留白更多、吻部/嘴呈两个蛋蛋般的圆润双瓣、黑豆眼、白鳍；优化游动/浮水/抚摸/下潜动作帧。海豹等待位置必须在水中（岛边浅水/船边），不能游上岸/进入岛内；切换标签页/隐藏/恢复/页面重载后不能莫名其妙消失，正在进行的节点来访/每日来访应保留或可恢复，不丢遗物/重复扣食。
  - 船用装备库每张卡都支持丢弃（包括已装备卡）；两步确认，丢弃已装备需清除槽位并重算船体属性，未装备则移除；不误删其它船用装备/船员装备/道具。
  - 装备默认选择目标：船长当前武器被更高品质新武器压过时优先船长；否则优先给其他船员（优先同槽为空、再低品质/低战力，船长不能一直是默认）。第一把武器可按“高于无武器”视为优先船长。仍由玩家点装备、不自动穿装；手动选择的船员不被重写。
  - 不改 BGM、海豹触发食物/遗物数值、日长、地图、事件权重、战斗/经济规则、存档键；不新增引导步骤（除 P1 的海图引导卡本身）；旧档兼容。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261228-telescope-guide.md](20261228-telescope-guide.md) | 海图望远镜提示改为教程风格显著引导 |
| P2 | 2 | [20261228-seal-model.md](20261228-seal-model.md) | 圆润白海豹模型、动作、水中位置、切屏/重载存活 |
| P3 | 3 | [20261228-ship-gear-discard.md](20261228-ship-gear-discard.md) | 船用装备可丢弃（含已装备） |
| P4 | 4 | [20261228-captain-gear-priority.md](20261228-captain-gear-priority.md) | 装备默认目标按船长品质/其他人优先 |
| P5 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- 海豹相关只改海豹渲染/行动/位置/切屏恢复与必要存档，不改既有送食/遗物/每日 30 食物/海盗屏蔽逻辑；不能在修复时重复发放食物或遗物。所有海豹等待点必须验证在海水面，不改停靠/碰撞。
- 船用装备丢弃/装备默认选择只改对应 UI 和默认目标；不改装备数值/稀有度、船体属性公式、GEAR_CAP/随机池、战斗自动选取最高战力 5 人的规则。
- P1 的引导卡不能阻塞海图点击/拖动/缩放/观测/自动导航，不能遮住当前选岛信息到无法操作；不把提示改成另一个全局中心报幕或需要手动关闭的模态弹窗。
- 每个任务单独 commit；P5 前接最新 `origin/main`；三视口、触屏、旧档、离线单文件回归；真实浏览器测试；只读 AGENTS.md、总纲、当前任务单和列出的文件。

## P5：收尾

1. 确认工作区干净、分支包含 P1-P4 且接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs telescope-guide chart-telescope-hint seal-model seal-milestones seal-daily ship-gear-discard ship-gear-ui gear-captain-priority gear-discard controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261228-seal-gear
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证望远镜引导、海豹模型/切屏、船用装备丢弃、船长装备优先级；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261228-seal-gear-batch.md。
从最新 origin/main 开 codex/20261228-seal-gear，按 P1-P4 完成并各自 commit；P5 全量回归后合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
