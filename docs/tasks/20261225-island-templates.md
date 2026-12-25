# P1：8 座有机岛屿模板替换圆环切片生成

- 日期：2026-12-25
- 实现：Codex
- **先行必读**：`E:\island_variety_pack\CODEX_README.md`、`E:\island_variety_pack\island_templates.json`、`E:\island_variety_pack\manifest.json`。画面参考 `previews/preview_all_islands_grid.png`；不要读旧任务单、`index.html`、`dist/`、`docs/history/`。
- 读取范围：`src/world/islands.js`、`terrain.js`、`src/core/runtime.js`（`collideIslands`/`islandShorePoint`）、`src/world/docking.js`、`src/world/navigation.js`、`src/render/islands.js`、`src/render/scene.js`、`src/combat/guardian-caves.js`、`src/economy/sites.js`、`src/save/persistence.js`；测试 `tests/cases/island-variety.cjs`（新建）、`camp.cjs`、`migration.cjs`、`guardians.cjs`、`tutorial-gather.cjs`。

- **不要照抄模板**：素材包的轮廓、480×360 画布、`dock_px`、`poi_slots` 和 `biome_scatter` 数量只是输入，不是最终游戏摆法。必须按现有岛屿的实际大小/角色和世界坐标做等比缩放、裁剪/稀疏化与位置适配，不能把每座岛的原始尺寸、满额装饰、POI 数量或 `decorated` 预览布局原样复制；也不要让岛变大/变小到破坏地图间距、船/人物比例和性能。

## 目标

1. 把除 4 座「黑帆海上要塞」外的 12 座自然岛的圆环/极坐标海岸生成，替换为 `island_templates.json` 的 8 座有机模板。保留 16 座岛的数量、索引、特殊角色关系和 `pirateBase` 要塞。
2. 按岛屿角色/`tags` 优先选模板（守卫洞→有 cave 的模板，Boss→崖/火山类，起始岛→港湾/绿洲类；其余按资源倾向或随机），确保 8 种模板都进入轮换、避免连续重复；选择用 map seed 派生的独立 RNG，结果可复现。
3. 用 `base_file` 替代原 `drawNaturalIsland` 的圆形色带轮廓；用 `mask_file` 判断陆地/水面，并替换 `insideIsland`、`sampleOn`、`moveOnLand`、`islandShorePoint`、`fixedCampPoint`、`shorePointNear`、`collideIslands`、`pointBoatClear` 以及依赖 `coastAt` 的停靠/寻路/巡逻/码头逻辑。不要留下“视觉换了但碰撞仍按旧圆形”的路径。
4. `dock_px` 是模板的登岛木栈桥点：用同一变换转成世界坐标，画 `landmark_wooden_jetty`，作为玩家停靠/船长与船员上岸/`findNear` 的判定依据；玩家自建码头逻辑仍保留。4 座要塞维持自己的码头逻辑。
5. 按 `poi_slots` 放核心地标：`cave` 普通洞穴用 `landmark_cave_open`，守卫洞按现有封印状态选 open/sealed 并接现有守卫洞入口；`camp`→帐篷+篝火，`ruin`→遗迹拱/符文石碑，`chest`→藏宝沙堆，`wreck`→沉船龙骨，`tidepool`→潮池；`dock` 用 `dock_px` + 木栈桥。已有交互的洞穴/守卫/码头接原入口；其余地标先作为场景视觉，不新增假按钮。
6. 按 `biome_scatter` 的类别数组和 `*_count` 撒装饰：树、花草、岩石、矿石、海岸细节。全部落在 mask 陆地内，避开 POI、dock、现有建筑/资源点及其它撒点；shore 类靠岸线。全部按底部 y 排序绘制，动画用 manifest/strip 帧；不要每帧随机重撒。
7. 普通岛原有的功能性资源节点、树木可砍伐行为、资源池数量和产出保持可用；在新 mask 内重新定位，避免被装饰/POI压住；若模板对应位置没有资源槽，要在陆地内补位并按原资源量适配。不要把资源节点删掉或变成纯装饰。P3 之后才清除海盗岛资源点。
8. 运行时继续单文件离线：只内嵌实际需要的 base/mask/props/动画条/坐标（可仿 `scripts/fortress-assets.mjs` 生成 `src/world/island-variety-assets.js`），不要依赖 `E:\` 路径、外链或 `previews/`、`decorated/` 大图。
9. 绘制 base 与 props 前设 `ctx.imageSmoothingEnabled = false`，保持最近邻；旧档仍能按索引加载。保存的站点/洞口/码头/建筑坐标若落到新 mask 外，要有明确的安全重定位或迁移，不能读档后卡死。

## 非目标

- 不改 4 座黑帆海上要塞的 fortress 场景、碰撞、资源、守卫或宝藏逻辑。
- 不重写资源经济、建筑系统、船员采集数值；不新增全局存档键；不把 `decorated` 预览当运行贴图。
- 不新增洞穴/宝箱/遗迹的玩法系统；只接入现有可用入口。

## 验收

- 新地图自然岛实际使用 8 种模板，`base_file`、`mask_file`、`dock_px`、`poi_slots`、`biome_scatter` 都来自包数据，但尺寸/坐标/装饰数量已按当前岛屿大小适配；4 座要塞保持不变。
- 碰撞/寻路/岸线/停靠按 mask 与 `dock_px` 工作：船不能穿陆地，船长/船员不在水面，模板岛可在栈桥点停靠；带内湖/狭窄海岸模板也不漏判。
- 所有 scatter/POI 在 mask 内且不重叠建筑/码头/核心 POI；底部 y 排序正常；三视口清晰、无模糊、无 console 错误。
- 普通岛旧资源行为、洞穴/守卫、教程、旧档迁移不回归；`migration`、`guardians`、`camp`、`crew-land` 通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs island-variety camp migration guardians crew-land tutorial-gather
node scripts/build.mjs --check
```

新增 `island-variety` case：用多个 seed/直接调用验证模板/mask/dock/scatter/POI 边界与旧档；并检查 `state.docked` 时停靠点确实来自 `dock_px`。视觉上至少检查整岛、栈桥、洞穴/营地/遗迹/沉船、树/花草/矿石和海岸细节。

## 交付报告

只写：分支/提交、改动文件、模板与碰撞方案、测试结果、视觉检查、遗留风险。
