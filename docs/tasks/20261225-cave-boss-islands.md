# P2：洞穴 Boss 岛屿与巢穴的地盘特质化

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`DESIGN.md`、`src/combat/guardian-caves.js`、`src/world/islands.js`、`src/world/island-layout.js`、`src/world/island-masks.js`、`src/render/islands.js`、`src/render/boarding.js`、`src/render/effects.js`、`src/ui/dock.js`、`src/ui/journal.js`；测试 `guardians.cjs`、`guardian-legacy.cjs`、`island-variety.cjs`、`migration.cjs`、`preview.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 只针对两座洞穴 Boss 岛：`o.guardian.id === 'serpent'`（幽灵海蛇）和 `'crab'`（远古巨蟹）。从 guardian id 在运行时推导主题，不新增存档字段；旧档/新档都会得到主题，击败/封印后主题仍保留。不要让普通岛、海域 Boss 巢穴、最终岛或其它岛套用主题。
- 每座岛要做到“从海图/停泊视角一眼看出这是某某 Boss 的地盘”，而不只是给旧岛染一层颜色：需要不同的大型领地地标、地表/岸线/水面/氛围、洞口或巢穴特征。建议：
  - 海蛇：青绿/暗绿湿岸、巨型蛇蜕/盘骨/肋骨架、毒囊或毒潮池、蛇牙形礁石、绿色薄雾/鳞光；洞口有蛇盘/毒牙痕迹。
  - 巨蟹：赤/赭色碎裂岩地、巨螯/巨壳/蜕壳、螯痕、潮池与壳屑、橙红泡沫/潮线、甲壳状洞口。
  - 两者在大地图、白天/夜晚/雨天都要有可辨认轮廓；可复用岛包已有道具，不足的可做本地像素绘制，不引外链。
- 同时主题化两座 Boss 的**洞穴战斗场景**（`boarding.cave`，幽灵海蛇/远古巨蟹的守卫战背景）：海蛇用潮湿暗绿洞窟、蛇蜕/骨拱/毒水；巨蟹用赤色岩壁、巨壳/螯痕/潮池。普通洞穴/洞穴探索与其它守卫战不换主题。
- 主题地标应像“Boss 地盘”而不是无意义杂物：每岛保留少量大型、叙事性强的物件和少量环境粒子，不铺满；不得遮挡/占用洞口、栈桥、营火、资源点、建筑位，不能改变岛体碰撞/可走范围、资源、洞穴入口/守卫流程。
- 不重排旧档的岛型/岛心/地形，不新增地图随机数消费或破坏 8 套模板轮换；所有主题摆位需确定性生成，重载后一致。现有 `DESIGN.md` 的像素/确定性/无霓虹约束照旧。

## 验收

- 新档与旧档中，幽灵海蛇岛和远古巨蟹岛均显示各自主题；两张岛与普通岛、彼此之间明显可辨，地图缩放/雨天/夜晚下仍能看出。普通岛无这些主题物件。
- 两场洞穴 Boss 战的背景/氛围与对应 Boss 一致，普通洞穴和其他场景不回归；洞口标签、封印状态、停靠/登岛/资源/建筑/守卫战均可正常使用。
- 主题物件不压住互动位置、不改变碰撞与资源；旧档可读；三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs guardians guardian-legacy island-variety migration preview
node scripts/build.mjs --check
```

新增/扩展 `boss-lairs` case：对 serpent/crab 岛检查主题标记与洞口/资源/落点的可达性，并截图对比两张 Boss 岛与正常岛；覆盖新档和旧档。不要只检查某个 `theme` 常量。

## 交付报告

只写：分支/提交、改动文件、两套主题内容/摆位方式、旧档兼容、测试结果、遗留风险。
