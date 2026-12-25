# 海岛多样性与海盗交互批次计划（2026-12-25）

> 本文件为本批默认入口。之前的海盗岛批次（`20261225-pirate-batch.md`）已完成，不要沿用它的停止规则。

- 状态：P1–P6 已实现。P7 的全量回归和发布步骤见下方。
- P6 的海用船图独立于要塞静态船。快艇、战船用单桅船（战船另加艉旗与铜护舷），旗舰用加利恩。原生成器的 `draw_jolly_roger` 改用 lg 档，按最近邻分别放大至 20×16、32×28。西向单桅船与东向镜像逐像素一致，运行时镜像绘制。
- 新地图共 16 座岛。旧版有些地图插入起始岛后实际包含 17 座，读档按原数量和索引恢复。
- P5 后每岛通过 `o.fort` 取得主题地形、双塔、攻防点位、分层和背景帧。`FORT_LAYOUT` 仅为共用规格和军械主堡的原始配置。主题由地图种子独立派生，旧档无需主题字段。回归包含 `pirate-variants`。
- 游戏代码基线：`main@1a8c9e7`；任务文档在本文件所在的 `main` 上。
- 分支：从最新 `origin/main` 开 `codex/20261225-island-variety-batch`，不覆盖已有工作。
- 目标：用有机岛屿模板替换自然岛的圆环切片生成；修海盗岛木板移动时的晃眼问题；海盗岛船员全部改为翻宝藏且不出现资源点/可采资源外观；船长可在岸上用套索捞取近处漂浮宝箱；四座海盗要塞差异化生成与配置；海上海盗船换成素材库黑帆海盗船并加大白骷髅；最后统一合并 `main`。
- 顺序：P1 → P2 → P3 → P4 → P5 → P6 → P7。每任务单独 commit，全部完成后执行 P7，不等确认。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-island-templates.md](20261225-island-templates.md) | 8 座有机岛屿模板；mask 碰撞；dock_px；POI + biome_scatter |
| P2 | 2 | [20261225-pirate-deck-shimmer.md](20261225-pirate-deck-shimmer.md) | 海盗岛木板移动时不再晃眼/闪纹 |
| P3 | 3 | [20261225-pirate-crew-treasure.md](20261225-pirate-crew-treasure.md) | 海盗岛无资源点；船员/驻守全部翻宝藏 |
| P4 | 4 | [20261225-pirate-crate-lasso.md](20261225-pirate-crate-lasso.md) | 船长岸上套索捞取近处漂浮宝箱 |
| P5 | 5 | [20261225-pirate-variants.md](20261225-pirate-variants.md) | 四座海盗要塞差异化生成与配置 |
| P6 | 6 | [20261225-pirate-ship-art.md](20261225-pirate-ship-art.md) | 海上海盗船换 Antigravity 黑帆船，放大白骷髅 |
| P7 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 先行必读

P1 开始前必须读素材包三份文件：

- `E:\island_variety_pack\CODEX_README.md`
- `E:\island_variety_pack\island_templates.json`
- `E:\island_variety_pack\manifest.json`

需要核对画面时再看 `previews/preview_all_islands_grid.png`；不要把 `decorated/`、`previews/` 当运行素材，也不要复制整包进游戏仓库。P2-P5 不要求通读此包，只读各自任务单列出的文件。P6 使用现有 `E:\pirate_fortress_pack\ships\` 的 Antigravity 海盗船素材，不再使用 `asset-library/ships/D-003.2`。

## 边界

- 保留现有 4 座「黑帆海上要塞」的专用场景/碰撞与四座据点流程；P1 只替换其余自然岛的圆环切片生成，不覆盖要塞。
- 保持存档键 `island-boat-save-v5`、16 座岛的数量/索引/地图角色关系和旧档可读；模板、mask、POI、dock 的坐标变换必须一致。不能为了换轮廓丢掉旧档的清剿、建筑、洞穴、驻守状态。
- P1 保留普通岛现有的可采资源逻辑与资源数量；不要把采集节点删掉。P3 才清除海盗岛的资源点与采集行为。
- P1 不得完全照抄素材包的 480×360 原图尺寸、POI/装饰满额摆法或 `decorated` 预览；按目标岛大小/角色等比适配，并按原岛资源量与可取陆地为资源点补位。
- P3 的「船员」包括登岛 AI 船员与驻守 AI 船员；战斗、受伤、休整、维修等非采集状态不强行覆盖。P4 只处理海上漂浮箱（`crate.shore` 为假的箱子），不改变已上岸的箱子与船长陆上普通攻击。
- P5 使用现有海盗要塞素材包生成 4 个结构主题，不允许只做镜像或只换装饰；每座仍保留军械坊/赃物仓/私酒坊对应的功能和两座瞭望塔等现有玩法接口。复用时保持 P2 的锐利采样/缓存修复与 P3 的无资源点、藏宝点规则。
- **P6 素材来源（用户已澄清）**：使用 Antigravity 为海盗要塞生成的黑帆船素材：`E:\pirate_fortress_pack\ships\ship_pirate_galleon.png`、`ship_pirate_sloop_e.png`、`ship_pirate_sloop_w.png`；需要重新放大白骷髅时，参考其生成源 `C:\Users\1\.gemini\antigravity\brain\ef4965fb-6848-4b60-bd72-6ccaf7d6df79\scratch\build_ships_props.py`/`pxcore.py`。不要使用或导出 `asset-library/ships/D-003.2`。
- 不要改 UI 主框架、存档键、教程主流程、海怪/海盗船/货船系统或其它任务范围；需要扩大范围先停下报告。

## 省 token 的执行约定

1. 一个工作树一个写入者；沿 `codex/20261225-island-variety-batch`，一任务一 commit；P7 才合并 `main`。
2. 启动只读 `AGENTS.md`、本文件、当前任务单；P1 才加读三份 `island_variety_pack` 文档。按顺序做完一个再读下一个，不读旧任务单或素材包历史/临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；先 `rg` 定位，再只读目标片段；不把整张 base64、整张 JPG、整张图集或整段日志贴进上下文。
4. 只嵌入实际运行需要的图片/动画条/坐标（base/mask/props/必要动画）；运行时保持单文件、离线、无外链。
5. 每个任务只跑任务单列出的功能 case + `node scripts/build.mjs --check`；全量回归只在 P7 跑一次，不贴完整日志。
6. 改 UI 前读 `DESIGN.md`；不请求人工批准。只有测试失败/真实阻塞才暂停。

## P7：收尾

1. 确认工作区干净、分支基于最新 `origin/main`；`main` 有变化先 rebase 并适配。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs
node scripts/build.mjs --check
```

全量回归（所有 case × 3 视口）和构建检查都通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261225-island-variety-batch
git push origin main
```

不 force push。失败时保留分支并报告，不重写历史。
4. 确认 `origin/main` 已指向合并提交、GitHub Pages 已更新；不能确认时如实说明。
5. 报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-island-variety-batch.md；P1 开始前先读总纲列出的三份 island_variety_pack 文档；P6 用 Antigravity 的海盗船素材，不使用 D-003.2。
从最新 origin/main 开 codex/20261225-island-variety-batch，按顺序连续完成 P1-P6，每个任务单独 commit，不等确认。
全部完成后按总纲 P7 跑全量回归、合并 main 并推送。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或素材包历史/临时文件。
```
