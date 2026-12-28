# P3：1 圈资源点与首个可达岛四资源保证

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/world/islands.js`（`ringMapPlan`/`finishIslands`/`addResourceNodes`）、`src/economy/sites.js`（`desiredSiteTypes`/`ensureBuildSites`）、`src/world/island-layout.js`（只读站点布局）、`src/ui/tutorial.js`（`nearestExplorableIsland`，只读首个引导目标选择）、`src/save/persistence.js`（只读旧档岛屿恢复）；测试 `island-variety.cjs`、`recipes.cjs`、`next-island-guide.cjs`、`migration.cjs`；新增 `ring1-resources.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户报告

初始岛没有采石厂；1 圈小岛未必都有能生产食物/水的生产资源点，且从初始岛到的第一个岛不保证同时有纤维、石头、食物、水四种资源节点，可能无法采集材料造生产建筑。`nearestExplorableIsland` 首次引导会选最近的非特殊岛。

## 目标

- 对**新生成地图**，在 `addResourceNodes` 之前/Max 资源确定阶段保证：
  - 1 圈所有非初始普通小岛：`max.food>0`、`max.water>0` 且生成对应资源节点；建筑资源点（`buildSites`）至少各有 1 个 `ranch`（食物）和 1 个 `distillery`（水），保证能生产食物和水。
  - 从初始岛出发的**第一个可达普通岛**（与 `nearestExplorableIsland(startingIsland)`/首次下一岛引导同目标）：`max.fiber>0`、`max.stone>0`、`max.food>0`、`max.water>0`，并有四个对应资源节点；资源点至少包含 `quarry`（采石）与前述食物/水生产点；确保能取得造生产建筑的材料/有一处采石生产点。不要把初始岛算作目标。
- 初始岛保持现状：**不自动新增/不删除采石厂建筑或站点**、不重排已有资源/建筑；只让首个岛满足要求，避免让初始岛自给所有生产链。
- 使用确定性生成/挑岛，不改变地图种子、岛屿索引、已有位置、已建建筑、保存键；优先在生成后补足缺失资源/站点，不能让失败地图继续随机跳到下一个岛。旧档已有资源点/建筑必须保留；缺失时按最少侵入修复（不重掷地图、不移动已有），并跑迁移。资源站点如果已有被占用/已建，不能删/覆盖。
- 不改任何产出倍率/配方/建筑成本/等级/人口解锁/科技规则，不改变首个岛特殊过滤（仍排除海盗/守卫/Boss/堡垒）。

## 验收

- 新地图 1 圈非初始普通岛都有食物、水节点和 `ranch`/`distillery` 站点；初始岛第一可达普通岛有纤维/石头/食物/水四种节点和 `quarry`+食物/水生产站点；初始岛没有新增采石厂；旧档建筑/站点不丢。多地图种子/旧档/首岛引导均通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ring1-resources island-variety recipes next-island-guide migration
node scripts/build.mjs --check
```

新增 `ring1-resources`：检查真实 `islands` 的 `max`/`nodes`/`buildSites` 与首个引导目标（多种子或重建地图），并验证初始岛未新增采石厂、已建对象保留；不要只断言 `o.ring===1`。

## 交付报告

只写：分支/提交、改动文件、1 圈/首岛保证、初始岛保持、旧档/多地图验证、测试结果、遗留风险。
