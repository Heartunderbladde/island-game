# P0：黑帆海上要塞完整场景接入（用户编号 5）

- 日期：2026-12-25
- 实现：Codex
- **先行必读**：`E:\pirate_fortress_pack\CODEX_README.md`、`E:\pirate_fortress_pack\manifest.json`、`E:\pirate_fortress_pack\layout_sea_fortress.json`。需要对照画面时再看 `previews/preview_fortress_scene_1x.png` 或 `concept/`；不要读 `index.html`、`dist/`、`docs/history/` 或另一个 agent 的临时文件。
- 读取范围：先读 `AGENTS.md`、总纲和本任务单；素材事实以三份包文档为准。源码只读 `src/world/camps.js`、`src/combat/camps.js`、`src/render/defenders.js`、`src/render/islands.js`、`src/render/scene.js`、`src/world/terrain.js`、`src/scripts.txt` 和目标测试 `tests/cases/camp.cjs`、`crew-land.cjs`。

## 目标

把现有黑帆海盗寨（当前 4 座 `pirateBase`）从简化营地升级为从素材包接入的完整「黑帆海上要塞」：

1. **完整布局**：用 `layout_sea_fortress.json` 的 `terrain`、`bridges`、`stairs`、`walls`、`placements` 接入 32×24 瓦片、1024×768 逻辑场景（`tile_size=32`）。按包内 README 的 10 层顺序绘制：水动画 → 地形 → 临水立面（木栈桥 `tile_deck_stilt_front` / 石堡 `tile_stone_cliff_front`，按水陆相邻关系推导）→ 桥/楼梯 → 礁石 → 舰船/划艇/沉船（按 y 排序）→ 城墙/栅栏/石柱 → 建筑/道具（底部中心 pivot，按 y 排序）→ 骷髅水门 overhead → 暖光。
2. **动画帧**：按 `manifest.json` 的 `w/f/h/frames/fps/pivot` 使用对应动画条（水 3 帧、主楼/酒馆/军械坊/赃物仓/水门/烽火塔等 4 帧、旗帜/火盆/篝火按各自帧率）；静态帧不能截错误帧。动画以游戏时间为准，不能每帧随机。
3. **替换**：`black_sail_armory` 替换「黑帆军械坊」（当前 `campBuildings` 的 `forge`），`pirate_loot_warehouse` 替换「海盗赃物仓」（当前 `depot`）。现有 `still` 可映射到完整布局中最接近的 `pirate_tavern` 视觉，但其产出、岗位与拆毁规则不变。**不要再同时绘制旧版简化营房**，不要保留重复的军械坊/赃物仓。
4. **像素约束**：进入新场景绘制前设置 `ctx.imageSmoothingEnabled = false`，所有瓦片/建筑/道具/动画条都保持最近邻；不要用平滑缩放或 CSS 模糊。场景本身以 layout 逻辑尺寸为准；如必须适配现有岛位，只允许整个场景统一等比缩放（最近邻、整数位移）并报告，不要逐组件拉伸，也不要改动包内比例。
5. **坐标与状态**：黑帆寨位置、4 个据点数量、任务、奖励、库存、耐久、拆毁与旧档语义保持不变；把军械坊/赃物仓等可交互建筑的逻辑坐标对齐到 layout 对应位置。`campBuildings` 中可被摧毁的军械坊/赃物仓仍要显示拆毁状态（停动画、褪色/烟尘/废墟覆盖，不能继续显示完好新模型）。布局里的其它建筑、城墙、桥、舰船和装饰先按场景实体处理。
6. **可行走数据**：从 layout 的水域/陆地方格推导并保留每座要塞的可行走区域（水格不可走，栈桥/石地/桥等按布局可走；城墙/建筑是否阻挡按实际落地接口处理），供 P1 的守卫寻路和 P2 的宝箱落点使用。P0 不要把单位刷到水里，也不要把旧海岛圆形范围硬套在要塞的水面上。
7. **舰船**：布局中的加利恩、单桅帆船、划艇、沉船时 `water_entity` 是场景装饰，不是新的 `ships[]` 货船或可交互海盗船；不要改货船、海盗船生成或存档。
8. **离线内嵌**：运行时仍是单文件离线游戏。只把实际用到的图片/动画条/坐标数据内嵌到 `src/`（如 data URL 包或等价方案），不要运行时访问 `E:\`；不要把 previews/concept 整包或重复大图塞进仓库。必要时用生成脚本，源码中保持可重建。

## 非目标

- 不改 4 个海盗据点的数量、任务、清剿奖励、难度、守卫 AI、瞭望塔火枪手机制或军械坊占领交互——这些分别是后续 P1-P5。
- 不改普通岛屿、玩家船/货船、海怪、洞穴、事件或 UI 主框架。
- 不做新的海上要塞航行系统或新存档键；不要引入外部网络资源/字体。
- 不要把包内 `spritesheet` 与单独文件重复嵌入造成浪费；选一套清晰的运行时资产组织。

## 验收

- 每个黑帆寨显示完整海上要塞，而不是旧简化营地：地形、水、临水立面、桥、墙、船、主要建筑和装饰都来自 layout，边缘不露出旧海盗岛底图；物体遮挡/前后关系与 y 排序合理。
- 军械坊和赃物仓分别用 `black_sail_armory` / `pirate_loot_warehouse` 的新动画模型，旧简化模型不再出现；4 帧动画按 manifest 播放。拆毁后不冒充完好。
- `imageSmoothingEnabled=false` 生效；画面无模糊/白边/拉伸；旋转/缩放后的像素保持锐利。至少检查 1280×720、2048×1152、390×844。
- 4 个黑帆寨的旧档能读取；清剿状态、建筑 HP/拆毁、守卫和宝箱位置仍对应新布局；没有把装饰舰船写进存档。
- 更新/新增的 `pirate-fortress` 测试能证明资源加载、坐标/可行走数据、替换映射和旧档读取；`camp`、`crew-land`、`migration` 不回归；无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp crew-land migration
node scripts/build.mjs --check
```

建议新增 `tests/cases/pirate-fortress.cjs`：校验包内关键资产已加载、4 个据点使用完整布局、forge/depot 映射到新资产、scene draw 时 smoothing 关闭、旧档清剿/建筑状态一致。视觉至少截图检查整座要塞、新军械坊/赃物仓、拆毁状态和三视口；不要只做静态代码检查。

## 交付报告

只写：分支/提交、改动文件、采用的内嵌/布局方案、测试结果、视觉检查、遗留风险。
