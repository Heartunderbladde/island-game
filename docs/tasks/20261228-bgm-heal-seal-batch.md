# 常驻 BGM、篝火回满、望远镜提示与海豹 NPC（2026-12-28）

> 前置：`codex/20261228-crew-campfire-shore` 已合并（当前 `main@39c06ea`）。本轮用户提供两张新音乐和一张白色海豹玩偶参考图。

- 分支：`codex/20261228-bgm-heal-seal`。
- 顺序：P1 常驻 BGM → P2 篝火回满 → P3 望远镜提示 → P4 海豹三节点 → P5 海豹遗物每日来访 → P6 全量回归、合并、推送 `main`。
- 关键口径：
  - E/F 只加入现有 `ukulele` **常驻主 BGM** 池（与 B/D 一起随机）；现有 `campfire` 池仍只放 A/C，不混池。旧版权 BGM 保持关闭。
  - 已能围坐的未满血船员（待命/休整；现有战伤限制不变）在篝火旁按现有 2 HP/秒平滑回血，一直恢复到满血，不能因休整的 62% 复工线提前起身；已有吃东西/食物/血条动画继续适用。只改围坐恢复，不改离开篝火的休整规则。
  - 无 2 级望远镜/不能远程观测时，在海图点击其他已知岛只弹小型、不阻塞操作的提示：“获得2级望远镜后可远程查看岛屿情况”；不改变选岛/自动导航。
  - 小海豹为像素自绘 NPC（参考用户白色玩偶：白身、黑豆眼、灰吻部、白色鳍肢；不引入外部图片）。人口 15/20/25 节点各一次，达成后先等当前非战斗，再随机 15-25 秒从镜头外游到当前岛边或船边浮出；玩家靠近交互，依次请求 20/40/60 食物，第三次后获得唯一遗物「海豹的报恩」。
  - 持有该遗物后，每天在清晨或夕阳时分（每天只安排一次，清晨/夕阳交替或确定性选择）海豹按同样规则游到玩家附近；靠近抚摸（动画+镜头）给 30 食物，每个游戏日最多一次；海豹出现/互动期间不触发海盗事件。不能从随机遗物/宝箱/事件池获得「海豹的报恩」。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261228-bgm-add-e-f.md](20261228-bgm-add-e-f.md) | E/F 入常驻 BGM 池 |
| P2 | 2 | [20261228-campfire-full-heal.md](20261228-campfire-full-heal.md) | 篝火旁未满血船员平滑回到满血 |
| P3 | 3 | [20261228-chart-telescope-hint.md](20261228-chart-telescope-hint.md) | 无望远镜点其他岛的小提示 |
| P4 | 4 | [20261228-seal-milestones.md](20261228-seal-milestones.md) | 海豹三次节点来访、喂食与遗物 |
| P5 | 4 | [20261228-seal-relic-daily.md](20261228-seal-relic-daily.md) | 遗物每日海豹、抚摸动画/镜头、30 食物、禁海盗事件 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- P1 只加文件/媒体列表/署名；P2 只改营火休整回血与显示；P3 只加海图提示；P4/P5 新增海豹/遗物但不得改经济/建筑/科技/战斗数值、原有遗物随机池规则、地图种子/存档键/导航逻辑。
- P4/P5 交互不得抢占/误触发 `E` 停靠/起航（海豹范围优先拦截并在离开范围后恢复正常），不得阻塞移动/战斗/教程/弹窗；不得让海豹生成海盗或改现有海盗和平/事件权重。
- 海豹状态与每日奖励需进存档（兼容旧档、`island-boat-save-v5`）；旧档/读档测试。新遗物只能海豹任务获得，随机 `addRelic()` 池必须排除。
- 每个任务单独 commit；P6 前接最新 `origin/main`；三视口、触屏、旧档、离线单文件回归；真实浏览器测试。只读 AGENTS.md、总纲、当前任务单和列出的文件；不读旧任务单/生成页/无关大文件。

## P6：收尾

1. 确认工作区干净、分支包含 P1-P5 且接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs bgm-blocks audio-media bgm-off campfire-small campfire-full-heal big-map chart-telescope-hint seal-milestones seal-daily controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261228-bgm-heal-seal
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证 BGM、篝火回满、望远镜提示、海豹三阶段/遗物每日来访；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261228-bgm-heal-seal-batch.md。
从最新 origin/main 开 codex/20261228-bgm-heal-seal；先完成 P1-P3，再做 P4/P5，每任务 commit，P6 全量回归后合并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
