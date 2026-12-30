# 利维坦潜入水下技能（2026-12-30）

> 前置：`codex/20261230-combat-items-nav` 已合并（当前 `main@9bef950`）。使用 Codex Ultra reasoning。

- 分支：`codex/20261230-leviathan-submerge`。
- 关键口径：
  - 利维坦新增 **潜入水下 `submerge`** 技能（用户“无法被激动”按“无法被锁定/击中、不可受伤”理解；“传体”按“船体/主船”理解）。
  - 触发后：从海面潜入、本体**不可见/不可被瞄准/不可受伤**，只显示一个随位置移动的彩色圈/水下阴影作为提示；水下保持一段时间（建议 4–4.5 秒），主动追踪玩家主船当前位置，水下移速比正常**提高 15%**。
  - 水下结束前给 **0.5 秒**明确提示（圈变色/收缩/水花/警示音），随后在当前位置钻出水面并对主船造成一次伤害（建议约 10，不能太高；玩家可在 0.5 秒内移开范围躲避水柱/冲击）；出水后恢复本体可见/可攻击/正常速度/正常技能，进入技能冷却（建议 20–24 秒），不趁水下无敌期白打/不无限连发。
  - 不改海怪血量/奖励/钥匙/其它技能/其它海怪/存档键；不新增可攻击/战斗实体；不得破坏既有冲撞、风暴、巨浪、水柱、Boss 领地/脱战/回血、货船目标、炮击、船员/炸弹命中。低动态/三视口/触屏/离线兼容。
- 交付：一个实现任务 + 全量回归/合并/发布。

## 任务

| 顺序 | 任务单 | 交付 |
| --- | --- | --- |
| P1 | [20261230-leviathan-submerge.md](20261230-leviathan-submerge.md) | 利维坦潜水无敌追踪、15%加速、0.5s预警出水伤害 |
| P2 | 本文件下方 | 全量回归、合并、推送 main |

## 边界

- `submerge` 是 Leviathan 专属，不能加到章鱼/海蛇/巨蟹；不改变章鱼 `tentacleGrab` 或它们技能组。 
- 水下不可选中/不可受伤必须覆盖所有命中入口（船炮、道具/炸药、其它伤害/技能，按实际存在实现），不能只隐藏绘制但仍能被打；本体不能显示（含名称/血条/本体像素），仅阴影/预警圈。
- 水下追踪目标为主船船体；出水伤害仅在预警结束且玩家仍在命中范围时触发；船已停靠/怪物脱战/战斗结束时取消并清理阴影，不得卡住隐身状态/残留伤害。
- 只改利维坦技能/状态/渲染/命中判定/必要 UI/测试；不改其它数值、掉落、剧情、工具/建筑/海豹/南极/舰队。

## P2：收尾

1. 工作区干净、包含 P1、接最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs leviathan-submerge boss-balance monster-models pirates cargo controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261230-leviathan-submerge
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证利维坦潜水/阴影追踪/15%加速/0.5s预警出水伤害/不可命中/恢复；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261230-leviathan-submerge-batch.md 与任务单。
从最新 origin/main 开 codex/20261230-leviathan-submerge，完成 P1 后跑 P2：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
