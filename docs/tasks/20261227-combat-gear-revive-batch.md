# 战斗速度、白色水枪、引导/海图、船长与沉船、修漏回血（2026-12-27）

> 前置：当前音频修复及工作树里的其它已合并提交先落地；本批从最新 `origin/main` 开分支，每任务单独 commit。

- 分支：`codex/20261227-combat-gear-revive`。
- 顺序：P1→P7；P8 全量回归、合并、推送 `main`。
- 关键口径：
  - 普通炮弹与船速统一到同一基准，炮弹不能慢于目标船；海怪血条填充改红；普通海盗船整体血量 ×1.18。Boss/怪物技能弹幕的专门节奏不改。
  - 装备卡默认目标改回船长，只改默认选择、不自动穿装备；新增“白色（普通）”水枪，永远只造成 1 点伤害，带水花/射击效果和专属设计。
  - 两座 Lv1 实验室必须正好是 2× 研究速度；确认/补强现有多实验室线性叠加，并在科技面板显示总倍率，不重复乘倍。
  - 下一岛引导不能被海盗战斗清掉：战斗后引导目标、面板、虚线/一键恢复仍可用；大地图悬停已占岛屿显示该岛建筑清单。
  - 船长 HP 归零后进入船内休整，10 秒回满；回满后按 E 只让船长下船、不召回船员；其它状态下 E 的正常召集不变。
  - 修漏/用修理包只堵漏、不回船体耐久；靠岸停靠时自动按“1 木材 = 2 耐久、每秒最多一次”消耗木材回血，离岸/无木/满血停止。
  - 船沉不重开、不删档、不刷新；在最近一座有驻守船员的岛复活并自动停靠（无则最近有玩家建筑的岛/起始岛），船体/帆/船炮回到 1 级、船 HP=20；其它进度、资源、科技、船员与装备保留。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1、2、10 | [20261227-combat-speed-monster-hp.md](20261227-combat-speed-monster-hp.md) | 船/弹速度基准、海怪红血条、海盗船血量 +18% |
| P2 | 3、7 | [20261227-gear-default-watergun.md](20261227-gear-default-watergun.md) | 装备默认船长、白色水枪与 1 点水花攻击 |
| P3 | 5 | [20261227-two-lab-research.md](20261227-two-lab-research.md) | 两座实验室 = 双倍研究速度与倍率显示 |
| P4 | 4、8 | [20261227-guide-pirate-map-buildings.md](20261227-guide-pirate-map-buildings.md) | 海盗战斗后引导续行；大地图悬停建筑清单 |
| P5 | 6 | [20261227-captain-ship-rest.md](20261227-captain-ship-rest.md) | 船长倒下后船内 10 秒恢复、满血 E 单独下船 |
| P6 | 11 | [20261227-hull-leak-dock-repair.md](20261227-hull-leak-dock-repair.md) | 堵漏不回血；停靠自动木材修船 |
| P7 | 9 | [20261227-ship-sink-revive.md](20261227-ship-sink-revive.md) | 沉船改为驻守岛复活、降级与 20 血 |
| P8 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 不改炮弹伤害/射程/冷却/散布/瞄准，不改海盗攻击/速度/护甲；只调普通炮弹速度与指定血量/血条颜色。
- P2 不动掉率档位、装备属性/容量/存档、自动穿装或配装规则；水枪只作为普通白色武器，不污染高级品质。
- P3 不改研究成本/时间/进度/科技解锁；两个实验室只按现有线性叠加验证/核验，不叠加额外倍率。
- P4 不改海盗遭遇/接舷规则、地图开图/观测规则、岛屿资源或任务；悬停只读、不触发观测/选中/传送。
- P5 不永久杀死船长，不改变普通 E 召集流程；只新增船长倒下后的特殊休整状态和 E 下船特例。
- P6 不改漏水概率/伤害、修理包/木材库存上限、船体升级、货船/驻守维修；不新增手动船体回血按钮。
- P7 不重置资源/科技/建筑/船员/装备/岛屿进度；不改货船沉没规则或新一局逻辑，不使用 `location.reload` 或删除存档。
- 三视口、触屏、旧档、`island-boat-save-v5`、离线单文件回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P8 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P8：收尾

1. 确认工作区干净、分支包含 P1-P7 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261227-combat-gear-revive
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、速度/血条/海盗血量/装备/水枪/研究/引导/海图/船长/沉船/回血结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261227-combat-gear-revive-batch.md。
从最新 origin/main 开 codex/20261227-combat-gear-revive，按顺序完成 P1-P7，每任务单独 commit；P8 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
