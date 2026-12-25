# 海岛荒岛化与交互收尾批次计划（2026-12-25）

> 本文件为本批默认入口。之前的海岛/海盗批次已完成，不要沿用旧任务单的停止点。

- 状态：P1-P4 已完成并合并 `main@cf94d89`；P5 收尾已执行。
- 游戏代码基线：`main@202257a`；任务文档在本文件所在的 `main` 上。
- 分支：从最新 `origin/main` 开 `codex/20261225-island-polish-batch`，不覆盖已有工作。
- 目标：初始岛改用简单无内海轮廓；自然岛四周都能停靠；削减自然岛上无意义小物件并保留稀疏营火，资源耗尽且无驻守任务的空闲船员中选 1–2 人围火弹尤克里里；自然岛整体再放大 30%；最后统一合并 `main`。
- 顺序：P1 → P2 → P3 → P4 → P5。每任务单独 commit，全部完成后执行 P5，不等确认。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261225-island-start-simple.md](20261225-island-start-simple.md) | 初始岛选简单、无内海模板 |
| P2 | 2 | [20261225-island-dock-anywhere.md](20261225-island-dock-anywhere.md) | 自然岛任意岸段可停靠 |
| P3 | 3 | [20261225-island-campfire-idle.md](20261225-island-campfire-idle.md) | 减杂物/去帐篷/单营火；空闲船员围火弹琴 |
| P4 | 4 | [20261225-island-size-boost.md](20261225-island-size-boost.md) | 自然岛整体放大 30% 并适配碰撞/布局 |
| P5 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- 本批的「岛」指 P1 接入的**自然岛**；4 座「黑帆海上要塞」保留当前 P5 主题、尺寸与 P3 翻宝藏逻辑，不随本批放大或去装饰。`pirateBase` 不参与营火闲聊逻辑。
- 保持存档键 `island-boat-save-v5`、16 座岛的数量/索引/角色关系、8 套自然模板轮换和旧档可读；旧档里 17 岛的兼容逻辑不能破坏。
- 停靠改动只改变玩家靠岸位置，不改变船体碰撞、岛心、任务或其它海岸交互；安全时船的落点仍必须在海面、登山点必须在陆地。
- 荒岛化不得删资源节点、资源产出或正常玩家建筑；营火每自然岛最多 1 个，不新增帐篷。资源耗尽且无驻守任务时，所有符合条件的空闲船员都围坐在火边，但只选 1–2 人弹尤克里里，不能全员弹琴。
- 资源耗尽判定以该自然岛当前资源池/采集目标为空为准；不要为了演示永久禁用资源点。战斗、受伤、探索、携带交付、已分配驻守/生产/巡逻任务的船员不参与。
- 不新增外部素材、新 UI 主体、存档键或新玩法；需要扩大范围先停下报告。

## 省 token 的执行约定

1. 一个工作树一个写入者；沿 `codex/20261225-island-polish-batch`，一任务一 commit；P5 才合并 `main`。
2. 启动只读 `AGENTS.md`、本文件、当前任务单；按顺序做完一个再读下一个。不读旧任务单、旧 handoff、素材包历史或临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`、`docs/history/`；先 `rg` 定位，再只读目标片段；不要把 base64 图集或整段日志贴进上下文。
4. 每个任务只跑任务单列出的功能 case + `node scripts/build.mjs --check`；全量回归只在 P5 跑一次，不贴完整日志。
5. 改 UI 前读 `DESIGN.md`；不改无关数值、快捷键、鼠标/触屏操作或海盗船/要塞系统。不请求人工批准。
6. 现有任务和测试失败是真实阻塞；修复后继续，不要只报告。

## P5：收尾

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
git merge --ff-only codex/20261225-island-polish-batch
git push origin main
```

不 force push。失败时保留分支并报告，不重写历史。
4. 确认 `origin/main` 已指向合并提交、GitHub Pages 已更新；不能确认时如实说明。
5. 报告只写：分支/各任务提交、改动文件、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261225-island-polish-batch.md。
从最新 origin/main 开 codex/20261225-island-polish-batch，按顺序连续完成 P1-P4，每个任务单独 commit，不等确认。
全部完成后按总纲 P5 跑全量回归、合并 main 并推送。
每次只读 AGENTS.md、总纲和当前任务单；不要读旧任务单、index.html、dist、docs/history 或素材包历史/临时文件。
```
