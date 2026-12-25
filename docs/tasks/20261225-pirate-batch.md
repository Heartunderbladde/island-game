# 海盗岛批次计划（2026-12-25）

> 本文件为本批默认入口。旧批次任务单均已结束，不要沿用其中的停止或合并规则。

- 状态：待执行，等用户交给 Codex。
- 游戏代码基线：`main@a71d4d4`；任务文档在本文件所在的 `main` 上。
- 分支：从最新 `origin/main` 开 `codex/20261225-pirate-batch`，不覆盖已有工作。
- 目标：先把海盗寨升级为完整「黑帆海上要塞」场景，修复内海行走与战后宝箱收取；船员对海盗进入战备；提高海盗岛难度并加入瞭望塔火枪手；让海盗军械坊可占领并打造两种海盗武器；最后统一合并 `main`。
- 顺序：P0 → P1 → P2 → P3 → P4 → P5 → P6。每个任务单独 commit；全部完成后执行 P6，不等确认。

## 先行必读

Codex 在读写任何游戏源码前，必须先读素材包中的三份文件；这些文件是本批海盗要塞接入的事实来源：

- `E:\pirate_fortress_pack\CODEX_README.md`
- `E:\pirate_fortress_pack\manifest.json`
- `E:\pirate_fortress_pack\layout_sea_fortress.json`

需要核对画面时再看 `previews/preview_fortress_scene_1x.png` 或 `concept/`；不要把预览/概念图当成游戏贴图，也不要复制整包进游戏仓库。P0 检查完后再读当前任务单。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P0 | 5 | [20261225-pirate-fortress-scene.md](20261225-pirate-fortress-scene.md) | 完整黑帆海上要塞场景；替换军械坊/赃物仓；关闭图片平滑 |
| P1 | 1 | [20261225-pirate-inner-sea.md](20261225-pirate-inner-sea.md) | 要塞水陆分区下，海盗不再走入内海/水面 |
| P2 | 2 | [20261225-pirate-shore-chests.md](20261225-pirate-shore-chests.md) | 清剿奖励宝箱刷在要塞岸上、可步行收取 |
| P3 | 4 | [20261225-pirate-crew-ready.md](20261225-pirate-crew-ready.md) | 海盗交战时船员停止采集、进入战备/战斗 |
| P4 | 3 + 6 的瞭望塔 | [20261225-pirate-difficulty-tower.md](20261225-pirate-difficulty-tower.md) | 提高海盗岛难度，启用要塞瞭望塔火枪手 |
| P5 | 6 的军械坊 | [20261225-pirate-armory-weapons.md](20261225-pirate-armory-weapons.md) | 军械坊可占领，打造海盗弯钩/粗制火枪 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P0 的完整场景优先覆盖现有 4 个黑帆寨，保持 4 个据点、任务、奖励、生产与存读档关系；不要改用另一个海岛系统或删减据点。
- P0 的军械坊/赃物仓替换保持当前 `forge`/`depot` 的伤害、库存、拆毁、旧档语义；现有 `still` 可映射到最接近的 `pirate_tavern` 视觉，但产出不变。其它布局建筑先作为场景实体/装饰，P4/P5 再增加玩法交互。
- 新场景的瓦片、临水立面、墙、桥、船、装饰与动画层级按 `layout_sea_fortress.json` / `manifest.json`；全场景禁用平滑缩放。不要让单位把水域当成可行走地面。
- P1-P5 都在 P0 的新场景/坐标上进行；P1 负责把路径与目标选择真正修到新水陆布局上。不要等另一个任务或反复回滚 P0。

## 省 token 的执行约定

1. 一个工作树一个写入者；沿分支 `codex/20261225-pirate-batch`，一任务一 commit；P6 合并 `main`。
2. 启动先读 AGENTS.md、本文件、三份素材包文档和当前任务单；按顺序做完一个再读下一个，不要一次读六份；不读旧任务单/旧 agent 临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；先 `rg` 定位目标片段；不把整张 base64 图集、整张 JPG 或整段旧日志贴进上下文。素材元数据读 `manifest.json`，不要逐张打印图片。
4. 运行时保持单文件、离线、无外链；从素材包只嵌入实际用到的运行资源（建筑/瓦片/桥墙/船/道具/动画条/必要坐标），不要把 2.5MB 的 preview/concept 全塞进仓库。
5. 每个任务只跑任务单列出的功能 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次，不贴完整日志。
6. 不请求人工批准；每个任务提交后直接进入下一个。只有测试失败/真实阻塞才停下报告。

## P6：收尾

1. 确认工作区干净、分支基于最新 `origin/main`；如 `main` 已改变，先 rebase 并适配。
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
git merge --ff-only codex/20261225-pirate-batch
git push origin main
```

不 force push。失败时保留分支并报告，不重写历史。
4. 确认 `origin/main` 已指向合并提交、GitHub Pages 已更新；不能确认时如实说明。
5. 报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-pirate-batch.md，并先读其中列出的三份 pirate_fortress_pack 文档。
从最新 origin/main 开 codex/20261225-pirate-batch，按顺序连续完成 P0-P5，每个任务单独 commit，不等确认。
全部完成后按总纲 P6 跑全量回归、合并 main 并推送。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或另一个 agent 的临时文件。
```
