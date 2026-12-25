# P1：初始岛改用简单、无内海的自然模板

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/world/island-layout.js` 的 `assignIslandShapes`/`setIslandShape`、`src/world/island-masks.js`、`src/world/islands.js`、`src/world/terrain.js`、`src/crew/work.js` 的 `newShoreTarget`；测试 `tests/cases/island-variety.cjs`、`startres.cjs`、`tutorial-gather.cjs`、`migration.cjs`。不要读旧任务单、`index.html`、`dist/`、`docs/history/`。

## 现状

`assignIslandShapes` 给初始岛固定偏好 0/7 两套模板；它们可能是新月湾/火口湖一类有内湾、内水或熔岩口的不规则轮廓，不符合“初始小岛尽量简单、不要内海”。

## 目标

- 初始岛（离出生点最近的 `startingIsland`/near0 岛）按 **mask 实际形态** 选择模板：没有封闭内水/内湖（也不要靠内弯形成明显内海），岸线/形状尽量简单、紧凑；不要继续固定偏向 0/7。
- 优先候选可参考 `island_03_guardian_crag`（紧凑、无内水）或评分等价的简单模板；必须用现有 8 套模板数据计算选择，不要靠名称硬编码或改地图模板图。若初始岛与守卫洞的角色偏好冲突，初始岛优先，重新分配其它岛的模板。
- 保持自然岛的模板轮换约束（8 套模板仍都参与轮换）、16 座岛数量/索引/角色关系；初始岛仍具备原有全部资源类型、栈桥/落点、营火位置，并保留旧档可读。
- 只改变初始岛的模板选择；不改其它自然岛的轮廓、不在这里做 30% 放大（P4）。旧档初始岛的设施/落点若因形状变化不再有效，按现有站点/停靠迁移逻辑安全重定位，不丢进度。

## 验收

- 新档/多个地图种子下，初始岛无封闭内水或明显内湾，形状比原来的新月/火口类简单紧凑；仍是最近出生岛的完整起始岛。
- 8 套模板仍被自然岛使用；守卫/首领/海盗要塞等既有角色不回归；初始资源、教程和通行正常。
- 旧档可加载；三视口无 console 错误；`island-variety`、`startres`、`tutorial-gather`、`migration` 通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs island-variety startres tutorial-gather migration
node scripts/build.mjs --check
```

在 `island-variety` 或新 case 中实际检查起始岛 mask 是否有内水/内湾、形状评分和资源/落点；覆盖至少一个新档地图和一个旧档。不要只看模板 id 常量。

## 交付报告

只写：分支/提交、改动文件、初始岛模板与选择依据、测试结果、遗留风险。
