# P5：四座海盗要塞差异化生成与配置（用户编号 5）

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/world/camps.js`、`src/world/fortress.js`、`src/render/fortress.js`、`src/world/fortress-assets.js`、`src/save/persistence.js`、`src/combat/camps.js`、`src/combat/land.js`、`src/render/islands.js`；测试 `camp.cjs`、`pirate-fortress.cjs`、`pirate-inner-sea.cjs`、`pirate-tower.cjs`、`migration.cjs`（新建 `pirate-variants.cjs`）。不要读旧任务单、`index.html`、`dist/`、`docs/history/`。
- 素材只用现有 `pirate_fortress_pack` 的已内嵌 `FORT_ASSETS`/布局模块；不要依赖 `E:\` 路径或引入新素材包。

## 现象

四座海盗寨目前共用同一份 `FORT_LAYOUT`、同一组建筑槽位同一套水面/舰船/装饰布局，只有名字和位置不同。需要做出**结构性**差异化，而不是只换名字/镜像/随机摆几个小道具。

## 目标

- 为 4 座海盗寨提供至少 4 套真正不同的布局主题（例如：军械主堡、黑市港、船坞要塞、烽火堡垒），由 map seed **确定性地**分配为一岛一主题；同一张地图四座不重复，重载后不变且不扰动已有地图随机序列。
- 每套主题至少在多数维度不同：地形/甲板与侧翼轮廓、主要建筑位置、瞭望塔/炮台位置、舰船与码头组合、旗帜/灯火/装饰布局、守卫出生与增援点。允许镜像作为其中一个维度，但不能只是镜像或仅换少数装饰；四座应能从轮廓/天际线看出差别。
- 把 `FORT_LAYOUT`、`fortGrid`、`fortCells`、`fortLayers`、背景缓存等从全局单一布局改为按 `o`/主题取布局；现有的 `fortWorld`/`fortCell`/`fortNearest`/`fortLandRoute`、`setupFortress`、`addCampTowers`、`scaleCampDefenses`、存档、宝箱/藏宝点与渲染都使用对应主题坐标。不要在随机主题之间共用错误的缓存或路径。
- 每座必须保留可玩的必要接口：`still/forge/depot` 对应的私酒坊/军械坊/赃物仓、`black_sail_armory` 与 `pirate_loot_warehouse` 新模型、至少现有的两座 `watchtower_beacon` 角色（`campDefense.towers` 旧键仍可读）和可登陆/可行走的路线。不能为了差异化删掉军械坊/赃物仓/塔或把它们放到水里/不可达处。
- 主题配置属于“设置”：定义各自的营地中心、守卫出生点、增援点、塔位/角色（仍保持旧存档键兼容）、舰船/装饰和主题显示名；可加少量主题防御差异，但不得重写现有难度成长曲线，任何数值改动须在报告中列出。
- 兼容 P2/P3：不同主题的静态背景缓存不能重新引入木板闪纹，也不能让背景缓存跨主题串图；海盗岛仍无资源节点，藏宝点仍按当前主题的可行走位置生成。
- 旧档兼容：旧档没有主题字段时能按确定性规则补全；已清剿、建筑 HP/库存/拆毁、守卫 HP、塔/枪手状态、占领军械坊与藏宝点状态不丢失。不要把新的主题布局进度写进新存档键。
- 不为差异化新增美术/音效/外部资源；只用现有要塞素材和可重复的坐标/组合/背景逻辑。更新相关测试和总纲中的过渡假设。

## 非目标

- 不改自然岛模板（P1）、船员翻宝藏奖励/资源规则（P3）、套索动作（P4）或 P2 的像素锐利要求。
- 不改 4 个海岛据点的数量/生成位置、难度成长公式、军械坊配方或守卫 AI 的核心战斗逻辑；不重新开放资源节点。
- 不改海盗船/货船，也不把装饰性舰船加入可交互 `ships[]`。

## 验收

- 新游戏一张地图上 4 座海盗寨分别使用 4 个不同主题，布局轮廓/主要建筑/塔与舰船/守卫点位确实不同；重载后主题相同，不消耗影响其它地图内容的随机序列。
- 每座主题仍有可到达的军械坊/赃物仓/私酒坊/两座塔，守卫和旧玩法接口正常；P3 藏宝点与 P4 套索仍工作。旧档读取后主题/位置可安全迁移，HP/清剿/占领/塔状态保持。
- 背景缓存按主题隔离且保持 P2 的锐利、无闪纹效果；三视口显示正常，无 console 错误；`camp`、`pirate-fortress`、`pirate-inner-sea`、`pirate-tower`、`migration` 不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp pirate-fortress pirate-inner-sea pirate-tower migration
node scripts/build.mjs --check
```

新增 `pirate-variants` case：断言 4 个主题 ID 互不相同、每座都有必要建筑/塔/可行走路面、存档后主题与状态一致、不同主题背景缓存不串用；并覆盖一个旧档。视觉上分别截图四座要塞，不能只看单座。

## 交付报告

只写：分支/提交、改动文件、四套主题及配置差异、兼容处理、测试结果、视觉检查、遗留风险。
