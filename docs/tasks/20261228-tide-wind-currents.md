# P2：昼夜潮汐沙滩洗岸 + 风向海浪洋流

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/render/islands.js`（`naturalCoast`/`drawNaturalCoast`）、`src/render/sea.js`（`drawWind`/海面绘制）、`src/render/scene.js`（绘制顺序）、`src/economy/calendar.js`（`dayTime`/`isNight`，只读）、`src/world/weather.js`（`windVector`/`isWindy`）、`src/core/loop.js`（只读）；测试 `sea-look.cjs`、`daylight.cjs`、`rain-light.cjs`、`controls.cjs`、`ocean-sound.cjs`；新增 `shore-tide-currents.cjs`。不要读旧任务单、生成页面或历史。

## 现状

海岸只有固定泡沫点按正弦闪动，没有随游戏日潮汐进退；海面有 `drawWind` 的直线风线，但没有随风向漂移的浪潮/洋流小动画。两者均为纯视觉，本轮不能改船的碰撞/航行/停靠/资源。

## 目标

- **潮汐**：提供可读的 `tideLevel()`（0=最低，1=最高），每个 180 秒游戏日平滑循环： nighttime 高潮、白天低潮，黄昏/清晨过渡，不能用随机或固定时间脱离 `dayTime`。让自然岛的沙滩/海岸出现随潮位进退的洗岸浪：1-3 像素级湿沙/泡沫带上下变化、薄浪线周期性推进/退回；高潮覆盖更多沙滩，低潮露出湿沙；夜间/雨天/风暴下仍可辨，不遮住资源/建筑/船员，不影响碰撞和停靠。优先复用/增强 `naturalCoast` 的岸线数据，避免每帧全岛大范围重算/掉帧；可缓存静态岸线数据。
- **风浪洋流**：新增随风向产生的小海浪/洋流动画（小弧线/波纹/短箭头状水纹，非现有直线风线本身），方向跟随 `windVector()`，随天气风向变化；有风时明显、无风/平静时轻微或停止；随风强弱调整速度/密度/长度，颜色贴合海面与昼夜光照。与 `drawWind` 风线可并存但不可压住岛/船/资源点/角色，低透明度；不得改变风速效果/航行速度/天气逻辑。仅在海面范围绘制，不重复铺满 UI。
- 两个动画都由现有时间/游戏时钟驱动，不新增外部图片、存档字段或全局大数组；390/1280/2048 性能可接受，不出现旧帧残留。

## 验收

- `dayTime` 日夜切换时海岸洗岸线明显进退（夜间高潮/白天低潮），同一 `dayTime` 结果可复现；风向从 N/E/S/W 改变时小海浪的漂移方向跟着变；平静/雨天/夜晚不出现刺眼闪烁。海面/海岸仍正常显示，碰撞/航行/停靠/资源不变。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs shore-tide-currents sea-look daylight rain-light controls ocean-sound
node scripts/build.mjs --check
```

新增 `shore-tide-currents`：真实切换 `dayTime` 与四种风/平静，记录绘制位置或像素变化，验证潮位进退、风向漂移、关闭不再绘制；截图/视觉对比三视口。不要只测试一个 `tideLevel` 常量。

## 交付报告

只写：分支/提交、改动文件、潮汐周期/岸线、风向/密度、性能/测试结果、遗留风险。
