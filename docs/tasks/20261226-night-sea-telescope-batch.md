# 夜间海图、主船、生产动画与二级望远镜批次（2026-12-26）

> 独立批次，不依赖尚未合并的其它计划；从执行时最新 `origin/main` 开分支。编制基线：`main@fadc10d`。

- 分支：`codex/20261226-night-sea-telescope-batch`。
- 顺序：P1→P8，每任务单独 commit；P9 统一跑全量回归并合并 `main`。
- 参考：夜间/海水风格沿用本仓库 P6 的 Two Kings（为了吾王）式光照；主船参考现有 Antigravity 海盗船的纵向高桅/船帆比例；岛屿原图来自 `E:\island_variety_pack`。参考素材只作本地改绘，不新增运行期外链。
- 说明：当前 `main` 的科技表没有「低光眼镜」；P8 会新增它作为前置科研（建议人口 32），再新增二级望远镜（建议人口 38）。若你另有低光眼镜设计，以用户后续说明为准。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1、2 | [20261226-night-torch-moon.md](20261226-night-torch-moon.md) | 船员夜间手持火把、月光方向光与夜间海面/阴影优化 |
| P2 | 3 | [20261226-main-ship-art.md](20261226-main-ship-art.md) | 主船本体竖向高桅造型重制，船首破浪/尾迹对齐 |
| P3 | 5 | [20261226-sea-look.md](20261226-sea-look.md) | 参考 Two Kings 的俯视海水质感微调 |
| P4 | 6 | [20261226-island-water-align.md](20261226-island-water-align.md) | 去除岛屿素材自带水圈，改用游戏浅水/浪花并对齐岸线 |
| P5 | 4、9 | [20261226-production-animations.md](20261226-production-animations.md) | 蒸馏厂、配给厨房、凝水厂的工人动作与器具接触重设计 |
| P6 | 7、8 | [20261226-crew-pirate-priority.md](20261226-crew-pirate-priority.md) | 船员受野兽攻击时自卫优先；停泊主角船不被海盗船持续炮击 |
| P7 | 10 | [20261226-ship-gear-refresh.md](20261226-ship-gear-refresh.md) | 船用装备即点即生效并立即刷新装备界面 |
| P8 | 11 | [20261226-telescope-view.md](20261226-telescope-view.md) | 低光眼镜前置科研 + 二级望远镜实时岛屿观测模式 |
| P9 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1/P3/P4 只做视觉与渲染；不改昼夜长度、天气生成、资源消耗、船速、碰撞、战斗数值。夜间火把仍受现有火把模式和木材门控，不新增/不增加木材消耗；围火休息的船员不拿火把。
- P2 只改主船视觉和破浪/尾迹/船首泡沫的锚点；不改船体/船帆等级数值、成船移动、碰撞、开炮冷却、船炮伤害、货船/海盗船/要塞静态船；不把海盗骷髅/黑帆直接套到主角船上。
- P5 只改三座生产建筑的工人动作/器具绘制；不改配方、产出、间隔、库存扣除、工人岗位、失败/缺料状态、建筑等级与升级。
- P6 只改船员个人自卫目标和海盗对停泊主角船的炮击选择；不改海盗登岛数量/触发、登岛战斗、海盗船型/出现率、货船可被海盗攻击的规则与其它战斗数值。
- P7 只修 UI 即时刷新与统计重算；不改装备掉落、槽位、价格、稀有度、存档结构和船用装备数值。
- P8 不改已有一级情报面板的数据、筛选、自动航行联动；新增低光前置和二级观测模式。二级观测是只读实时镜头，不暂停世界、不移动主角船、不改变战斗；未研究二级时不能进入。旧档无需新增存档字段，科技缺省即未研究。
- 保持 `island-boat-save-v5`、16/17 岛旧档、三视口和现有无依赖单文件运行方式；不提交整个素材包或外部资源。

## 省 token 的执行约定

1. 一个工作树一个写入者；本批从最新 main 开分支，不携带/丢弃其它 WIP。
2. 启动只读 `AGENTS.md`、总纲、当前任务单；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P9 跑一次。视觉任务需检查三视口截图但不要提交生成截图。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P9：收尾

1. 确认工作区干净、分支包含 P1-P8 且接上最新 `origin/main`；有变化先 rebase 并适配。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs
node scripts/build.mjs --check
```

全量 case × 3 视口通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261226-night-sea-telescope-batch
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、各视觉/功能结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-night-sea-telescope-batch.md。
从最新 origin/main 开 codex/20261226-night-sea-telescope-batch，按顺序连续完成 P1-P8，每任务单独 commit，不等确认；P9 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
