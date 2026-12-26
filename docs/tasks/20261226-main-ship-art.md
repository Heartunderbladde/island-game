# P2：主船本体外观重制与破浪对齐

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`DESIGN.md`、`src/render/ship.js`、`src/render/scene.js`、`src/render/effects.js`、`src/world/navigation.js`；参考素材 `E:\pirate_fortress_pack\ships\ship_pirate_galleon.png`（只读、仅作比例/造型参考）；测试 `ship-wake.cjs`、`captain-idle.cjs`、`cannon-feedback.cjs`、`controls.cjs`；新增 `ship-art.cjs`。不要读旧任务单、生成页面或历史。

## 现状

主船当前是横向侧视像素船，`drawBoatHullArt`/`drawBoatSailArt` 的桅杆/帆面相对扁；船首泡沫和尾迹用 `L/W` 和固定船首位置计算。玩家希望主船本体更像 Antigravity 海盗船那种**纵向、高桅、帆面向上撑起**的形象，并且破浪/尾迹与新船体对齐。

## 目标

- 重绘玩家主船的 8 级船体与 8 级船帆：在现有像素风/主角配色/升级辨识度下，提高纵向构图与桅杆、层叠方帆、船头/船尾的高度和存在感；整体比当前更挺拔，不再像横躺的扁船。可以借鉴 Antigravity 海盗船的船体/高桅/帆形比例，但不得直接套用黑帆骷髅或敌人船型；船长、船员舱、船体血量、船名称仍属主角船。
- 保持现有关卡/升级命名、`BOAT_HULL_L/W` 或等价碰撞尺寸、航行、相机、船长位置、船炮/接舷逻辑不变；重绘后可调整纯视觉锚点，但飞船位置/血条/名字/炮口不能错位。
- 船首泡沫、浪花、尾迹、船炮后坐/命中特效的锚点要与新船首/船尾/水线一致，航行时破浪方向跟随航向；避免浪花与船体穿插、尾迹从船身中间冒出。增加/优化破浪起伏的视觉反馈但不改物理。
- 不新增运行期外链或未使用的素材；不改变海盗船、货船、要塞静态船。

## 验收

- 8 级船体/8 级帆都可读、风格统一且更纵向挺拔；三视口和所有航向下船头/船尾/血条/名字/炮口不漂移；船首泡沫、尾迹、破浪动画与船体连续对齐。
- 不改变船速、碰撞、开炮/命中、贴岸和停靠行为；海盗船/货船外观不回归；无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs ship-art ship-wake captain-idle cannon-feedback controls
node scripts/build.mjs --check
```

新增 `ship-art`：至少遍历 8 级船体/船帆、多航向与停靠/推进状态，检查视觉锚点与破浪不脱节；截图检查只用于人工核对，不提交生成截图。

## 交付报告

只写：分支/提交、改动文件、船体/帆形与参考取舍、破浪/尾迹对齐方式、测试结果、遗留风险。
