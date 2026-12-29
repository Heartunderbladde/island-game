# P4：南极陆块、固定卷毛企鹅 NPC 与极光冰洞

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/world/islands.js`（`ringMapPlan`/`makeRingIslands`/地图生成）、`src/world/island-layout.js`、`src/render/islands.js`、`src/world/docking.js`、`src/world/caves.js`、`src/world/cave-run.js`、`src/ui/cave-run.js`、`src/render/cave-run.js`、`src/world/seal.js`（生成点过滤参考）、`src/core/state.js`、`src/save/persistence.js`、`src/ui/dock.js`、`src/ui/intel.js`、`src/input/keyboard.js`/`mouse.js`/`touch.js`、`src/index.template.html`、`src/styles.css`；测试 `cave-world-actions.cjs`、`cave.cjs`、`cave` 相关、`event-scenes.cjs`、`migration.cjs`；新增 `antarctica-penguin.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 地图最下方新增固定特殊陆块 **南极**（可见、已知；推荐底部中间，若有普通岛占位则在不移动任何原有岛/不改变原随机流的前提下沿底部找空位）。**必须在普通岛屿/巢穴全部生成之后追加**，不能改 `ringMapPlan` 的随机序列、普通岛索引/坐标/种子/旧档海图；旧档追加后也正常出现。南极标记 special/ice，不被普通探岛/守卫洞穴/海怪巢/海盗/普通事件/房屋上限当作普通岛；但仍可航行、自动巡航、停靠。
- 南极**不存在基础物资**：不生成 wood/stone/fiber/food/water 资源点/产出、树木、野兽、普通建筑、工位、驻守/生产/房屋；不生成普通洞穴/守卫；没有常规商队/野兽掉落。外观为冰雪/冰架/极光，能清楚区别于普通岛，地图/小地图有“南极”标识。停靠后不开放普通建造/资源采集；只需保留必要的特殊交互。
- 南极陆上固定一只**卷毛企鹅 NPC**（参考用户图：蓬松黑/白像素边、白肚、圆白头、大眼、橙喙/橙脚、鲜红围巾；纯 Canvas 像素绘制，不用外链图/不依赖附件）。固定坐标、不跟随船、不移动；点击/触屏可交互（不占用 E 停靠键）。无物品时提示“冰洞里似乎有发光的东西”；持有极光冰晶时给“赠送极光冰晶”操作/tooltip。
- 新增一次性特殊洞穴 **极光冰洞**（雪/冰/极光视觉）：非普通洞穴/守卫洞穴，短篇冰主题流程/环境选择（冰桥、冻湖、极光厅），没有普通随机基础物资/地精商人/巨熊 Boss/随机装备；首次完成必得唯一关键物品 **极光冰晶**；取走后标记已取、不可重复刷。流程可重试/失败不永久丢进度（以本地流程设计为准，但冰晶只能首次给一次）。入口在洞穴正上方可点/触屏，需停靠南极。
- **关键物品极光冰晶**：唯一、非普通资源/物品槽/装备，不入随机掉落/商店；进入南极后可在 NPC 处看到持有状态；赠礼时消耗且只触发一次，成功授予 `state.relics.penguin`（名称“企鹅企鹅企鹅鹅鹅”；效果由 P5 接入）并播放企鹅开心/跃起反馈，保存。无冰晶不能给，已给过不重复给；南极/NPC/冰洞/冰晶状态保存/旧档默认兼容。NPC 给遗物后仍固定留在南极，不消失、不改变后续对话。
- 三视口/触屏/旧档/自动巡航到南极与离开、海豹/普通洞穴/事件/战斗/导航不回归；不改 BGM/天气/其它岛资源/数值。

## 验收

- 新档和旧档底部都出现南极且原有岛位置/索引不变；南极无基础资源/野兽/普通建筑且可停靠；固定企鹅可点、无冰晶提示、冰洞可进且首次给冰晶、冰晶给 NPC 后授予企鹅遗物；旧档迁移/再次读档正确；自动巡航/小地图/镜头/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs antarctica-penguin event-scenes cave controls migration
node scripts/build.mjs --check
```

新增 `antarctica-penguin`：真实生成/读旧档、检查原有岛坐标/索引不变、南极无资源/位置、停靠、冰洞取冰晶一次、NPC 无/有物品/赠礼/重复赠礼、持久化；不要只查 `ANTARCTICA` 常量。

## 交付报告

只写：分支/提交、改动文件、南极位置/原图兼容、无基础物资、NPC/冰洞/冰晶/赠礼、测试结果、遗留风险。
