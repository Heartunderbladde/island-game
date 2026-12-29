# 海怪事件移除、海豹交互、房屋上限与南极企鹅（2026-12-29）

> 前置：`codex/20261229-autonav-event-seal` 已合并（当前 `main@45b9d07`）。使用 Codex Ultra reasoning。

- 分支：`codex/20261229-antarctica-seal-houses`。
- 顺序：P1 移除海怪追踪事件 → P2 海豹三形态/喂食/拒绝 → P3 居民房屋上限 → P4 南极、固定企鹅 NPC、特殊冰洞 → P5 企鹅遗物加速与跃出 → P6 全量回归、合并、推送 `main`。
- 关键口径：
  - **删除 Boss 级海怪追踪事件** `EVENTS.monsterTracks`（海怪踪迹/追踪选项）及事件视觉/建筑提示/测试引用；不删除海域 Boss、守卫、追踪之外的事件。其它 Boss 生成/战斗/奖励不变。
  - **海豹**：E 只负责停靠/登岛，不再被海豹交互截胡；海豹改用独立交互（UI 按钮 + `R` 喂食、`Q` 拒绝，手柄/触屏用按钮）。保留原食物消耗与三次喂食得遗物：首次形态略瘪，吃到食物逐次变圆、更胖，共三形态；喂食有抛鱼→接住→吃下→变圆润→摇尾/冒爱心；拒绝有哭泣→心碎→离开。连续拒绝三次后该档永久不再来访；成功喂食/抚摸重置拒绝连击。原每日抚摸/奖励/存档兼容。
  - **居民房屋**：每岛上限按难度，简单/内圈 3 座，外圈 4 座（以 `ring` 判定：ring≤2 或起点=3，ring≥3=4；南极不建）；达到上限禁止新建并提示，UI 显示已建/上限；旧档超限房屋保留但不新增，不拆除、不改原容量/造价/升级/框架营造。
  - **南极**：地图最下方新增固定、已知的冰雪陆块“南极”，生成时预留空间不压现有岛屿/巢穴/水道；无基础资源节点/资源产出/野兽/普通建筑/驻守/普通商队；有固定红围巾卷毛企鹅 NPC（按用户图：黑白圆身、白肚、大眼、橙喙橙脚、红围巾；纯 Canvas 像素绘制，不引外部图片）。
  - 南极有一次性**极光冰洞**：冰雪/极光风格的特殊洞穴，短流程、非普通洞穴/守卫、无随机基础物资/Boss/商队；首次通关必得唯一关键物品“极光冰晶”（不占普通物品槽），取走后该洞标记已取。持冰晶点击/触屏企鹅 NPC 才能赠礼；成功消耗冰晶并授予遗物，未持有时给提示、不可给；NPC 固定不移动、不重复给。
  - 遗物 **“企鹅企鹅企鹅鹅鹅”**（`penguin`，唯一、不进随机遗物池）：主船持续航行时航速从 100% 平滑升到最高 130%，约 10 秒达上限；航行时间累积、停船/靠岸/登岛/进入洞穴或战斗/读档恢复初始；手动与自动航行均生效。只改主船移动速度，不改货船/炮速/追船/风速，不叠加进随机遗物。达满速时（并保持满速约每 4 秒）同形象企鹅在主角船附近水面跃出、带红围巾/水花，纯演出无碰撞、无额外 NPC/战斗实体；低动态可减弱。旧档/读档/三视口/触屏/离线兼容。
- 不改 BGM、海豹/事件/洞穴/Boss/战斗/经济数值（除新退休与速度遗物），不新增普通外链资源；不破坏旧档和潜水/飞行/停靠/自动航行。`favicon.ico` 404 非本批范围。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261229-remove-monster-tracks.md](20261229-remove-monster-tracks.md) | 删除 Boss 海怪追踪事件 |
| P2 | 2 | [20261229-seal-forms-reject.md](20261229-seal-forms-reject.md) | 海豹三形态、独立交互、喂食/拒绝动画与三拒绝访 |
| P3 | 3 | [20261229-house-limit.md](20261229-house-limit.md) | 每岛居民房屋 3/4 上限 |
| P4 | 4 | [20261229-antarctica-penguin.md](20261229-antarctica-penguin.md) | 南极陆块、固定企鹅 NPC、极光冰洞与冰晶 |
| P5 | 4 | [20261229-penguin-relic.md](20261229-penguin-relic.md) | 企鹅遗物 100%→130% 航速与满速跃出 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并、发布 |

## 边界

- P1 只删追踪事件及其引用，保留其它 Boss/守卫/事件机制；P2 不改海豹速度/每日窗口/奖励数值/食物消耗；E 的停靠行为必须恢复；拒绝三连仅针对海豹来访。
- P2 的三种形态与拒绝计数需要旧档默认/保存兼容；不能未给食物就变圆，不能拒绝后仍无限来，不能重复触发喂食/拒绝。
- P3 以现有“居民房屋”建筑为对象，不是自动白送房屋；外圈/简单定义写入 helper 并测试；旧档超限不得删除。
- P4/P5 只增南极特殊陆块/NPC/冰洞/关键物品/遗物；不得让南极生成基础资源/普通建筑/野兽；不与既有岛屿/巢穴/航线重叠或抢占随机流。企鹅遗物只由 NPC 给予，一次性/不随机掉落；跃出是纯演出，不生成战斗/NPC/存档实体。
- P4/P5 的冰雪视觉、企鹅/冰洞演出和速度 ramp 需可读、低动态与移动端可用；不能影响自动巡航到南极/离岛/旧档/海豹/Boss 事件。
- 每个任务单独 commit；P6 前接最新 `origin/main`；三视口/触屏/旧档/离线回归；真实浏览器测试；只读 AGENTS.md、总纲、当前任务单和列出的文件。

## P6：收尾

1. 确认工作区干净、包含 P1-P5、接上最新 `origin/main`。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs no-boss-track seal-forms house-limit antarctica-penguin penguin-relic seal-model seal-milestones seal-slower seal-daily event-scenes events guardian-legacy production patrol cargo controls migration
node scripts/build.mjs --check
node scripts/build.mjs --offline
node scripts/build.mjs --offline --check
```

再跑完整 `node tests/game.cjs`，全部通过才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261229-antarctica-seal-houses
git push origin main
```

不 force push；失败保留分支并报告。
4. 确认 GitHub Pages 已更新，线上验证追踪事件消失、海豹喂食/拒绝/三形态/三拒绝访、E 停靠、房屋 3/4、南极与冰洞、企鹅 NPC/遗物/满速跃出；报告只写：分支/提交、改动文件、各项结果、测试/线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261229-antarctica-seal-houses.md。
从最新 origin/main 开 codex/20261229-antarctica-seal-houses，完成 P1-P5 后跑 P6：全量测试、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
