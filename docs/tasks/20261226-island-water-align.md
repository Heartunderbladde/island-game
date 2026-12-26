# P4：岛屿周边水域去除素材水圈并贴合游戏海面

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`E:\island_variety_pack\island_shapes\*_base.png` / `*_mask.png` / `*_ocean.png`（只读源素材）、`src/world/island-variety-assets.js`（只改生成规则或替换嵌入数据，不要整段读回/打印）、`src/world/island-masks.js`、`src/world/island-layout.js`、`src/world/terrain.js`、`src/world/docking.js`、`src/render/islands.js`、`src/render/sea.js`；测试 `island-variety.cjs`、`tutorial-berth.cjs`、`daylight.cjs`；新增 `island-water.cjs`。不要读旧任务单、生成页面或历史。

## 现状

岛屿素材（Antigravity/pack）自带的 `_base.png`/`_ocean.png` 在岛周围画有另一套深蓝海水和浅蓝水圈。游戏把它叠在 P3 的实时海面上，岸外颜色/浪花/P6 光照与游戏海面明显不符，也容易出现水圈、素材岸线和游戏碰撞/停靠 mask 的像素偏移。

## 目标

- 把岛屿素材中的**水**与**陆地**分离：运行时岛屿只保留陆地/沙滩/内部地形/必要岸边细节，去掉自带深海背景和整圈异色水圈；岛屿周围的水由游戏海面层 + 依据 `o.shape.sea/depth/shore` 绘制的浅水/岸线浪花组成，并使用 P3 的共享海色 helper，确保内外湖、湾口和外海一致。
- 对齐视觉岸线与实际岸格：`shape.main/shore/innerShore`、停靠/渔场/码头位置、洞穴/宝箱/资源槽、树木/岩石/废墟落点必须和可见海岸一致；允许调整图片裁切、透明边、锚点或修正 mask 生成，但不得改变岛的索引、存档标识、岛屿位置/大小或原有玩法入口。若发现图片岸线与 mask 只差裁切/缩放，优先修正嵌入裁切，不要用大面积重画陆地来掩盖。
- 重新嵌入游戏的 PNG/元数据必须仍可离线单文件运行；不要提交整个 `E:\island_variety_pack`、源 ocean 大图或未使用素材。所有岛型（当前 8 套模板）都要处理，但只改被水圈影响的像素/遮罩，不重新生成整座岛。
- 不改变资源点、码头、建造、碰撞、渔场、洞穴、旧档和 16/17 岛兼容；内部对齐后仍能正常停靠/采集/绘制。

## 验收

- 任意自然岛海岸外侧不再出现素材自带的深海填充或单独水圈；岛周围是游戏海面，浅滩/浪花/夜月光与开阔海面连续，无矩形边、透明缝或突然变色的水带。
- 船只停靠/下锚/停靠目标、渔船岸点、船员上下船位置与可见海岸一致；洞穴入口/宝箱/资源槽不被水覆盖；旧档和新地图正常。
- 三视口、昼夜/天气下岸边颜色统一；8 套模板全部检查；无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs island-water island-variety tutorial-berth daylight
node scripts/build.mjs --check
```

新增 `island-water`：抽样检查岸外像素不再命中素材原水色/水圈、浅水与海面层连续、视觉岸线与碰撞/停靠点对齐；遍历全部模板并覆盖新档/旧档。不要只做一张岛截图。

## 交付报告

只写：分支/提交、改动文件、岸线/浅水绘制方式、对齐修正、测试结果、遗留风险。
