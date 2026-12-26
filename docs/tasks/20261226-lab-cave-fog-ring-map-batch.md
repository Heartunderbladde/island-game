# 实验室进度、洞穴、迷雾、环状世界与大地图批次（2026-12-26）

> 前置：上一批 `20261226-pop5-guide-pirate-cave` 已合并。从执行时最新 `origin/main` 开分支；编制基线：`main@ff39d82`。

- 分支：`codex/20261226-lab-cave-fog-ring-map`。
- 顺序：P1→P5，每任务单独 commit；P6 统一跑全量回归并合并 `main`。
- 关键口径：
  - 环状世界生成：新游戏/重新开局使用新地图布局（岛体/岸线尺寸也随环递增）；旧档为保护存档保留旧地图布局（新规则不改旧档岛位、尺寸、海盗/守卫/Boss分配），新存档写入 `mapVersion`。旧档用户需重新开局才能看到环状地图。
  - 迷雾按岛屿为单位：未开图岛屿隐藏；章节 P3/P5 的“已知”状态持久保存。海域 Boss 巢穴不再标记在小地图上，改为人口达到 30 后在现有航海日志中解锁“海域守卫坐标”区块给出实际坐标；移动海盗船、货船、箱子、怪物等动态标记保持现有地图显示。
  - 大地图保留小地图现有“点岛一键前往”；大图默认只展示已开图岛屿轮廓和航线，点击已开图岛屿时，只有已研究二级望远镜才进入实时观测。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1、2 | [20261226-lab-bar-bare-range.md](20261226-lab-bar-bare-range.md) | 实验室实时进度条；船长空手近战距离小幅提升 |
| P2 | 3 | [20261226-cave-difficulty-medkit.md](20261226-cave-difficulty-medkit.md) | 洞穴野兽概率/数值小幅提升，洞穴内可用 1 号药包 |
| P3 | 4 | [20261226-island-fog-discovery.md](20261226-island-fog-discovery.md) | 小地图迷雾、岛屿开图记录；海域 Boss 巢穴改由人口 30 航海日志坐标提示 |
| P4 | 5 | [20261226-ring-world-generation.md](20261226-ring-world-generation.md) | 新游戏环状海岛、岛体尺寸、设施/动物/海盗/各 Boss 的远近分布 |
| P5 | 6 | [20261226-big-map-routes.md](20261226-big-map-routes.md) | 大地图放大、已开图轮廓与航线、二级望远镜观测入口 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只加实验室上方进度条和空手距离数值；不改研究解锁/速度/花费、建筑耐久、持剑/火枪、伤害/冷却/攻击判定逻辑（空手距离除外）。
- P2 只调普通洞穴房间概率/野兽数值并新增药包使用；不改守卫 Boss、洞穴奖励、商人价格、道具获得概率、洞外药包效果、洞穴队伍上限/成功率。
- P3 只加岛屿发现状态、地图显隐和海图海域 Boss 坐标日志；不改岛屿实际生成/位置、主世界可见性、移动和战斗，不改海盗/货船/箱子/怪物等动态标记显示。旧档无发现字段时按已有驻守/建筑/探索/航线等玩家痕迹补齐，不把所有岛默认全开。海域 Boss 巢穴标记从地图移除，不在地图上重新画；人口达到 30 后仅用航海日志坐标解锁提示。
- P4 只影响新游戏地图生成/新地图上的岛体尺寸、设施与强度分配；旧档保持旧地图。不得破坏 `island-boat-save-v5`、16/17 岛旧档、地图种子、停靠/教程/导航/海盗战绩。Boss 位置：幽灵海蛇（较低）2 环、远古巨蟹（较高）3 环；两海域 Boss 巢穴 3 环；最终巨兽 Boss 岛 3 环外。
- P5 只增大地图入口/视图和现有二级望远镜观测联动；不改小地图单击前往、情报面板、世界模拟/暂停规则，无新外链/运行时依赖。大图只画已开图岛屿轮廓与航线，不画海域 Boss 巢穴或动态单位。
- 三视口、触屏、旧档和离线单文件均需回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P6：收尾

1. 确认工作区干净、分支包含 P1-P5 且接上最新 `origin/main`；有变化先 rebase 并适配。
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
git merge --ff-only codex/20261226-lab-cave-fog-ring-map
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、各地图/功能结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-lab-cave-fog-ring-map-batch.md。
从最新 origin/main 开 codex/20261226-lab-cave-fog-ring-map，按顺序连续完成 P1-P5，每任务单独 commit，不等确认；P6 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
