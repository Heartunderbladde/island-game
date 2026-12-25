# P4：船炮开火/命中的爆炸粒子与射击手感

- 日期：2026-12-25
- 实现：Codex
- 读取范围：`src/input/cannon.js`、`src/combat/cannon.js`、`src/input/touch.js`（`cannonHitFeedback`）、`src/render/ship.js`、`src/render/scene.js`、`src/render/effects.js`、`src/audio` 的炮击/命中音效、`src/combat/pirates.js`/`monsters.js`/`land.js` 的命中/死亡入口；测试 `cannon12.cjs`、`controls.cjs`、`crew-land.cjs`、`pirates.cjs`、`guardians.cjs`。不要读旧任务单、生成页面或历史。

## 现状

开火时船边只有一个极小的 `lastFireT` 像素闪点，命中只溅少量金色粒子/一圈闪光；视觉上没有炮口冲击、烟尘、爆炸层次或明显后坐，手感偏轻。上一批已要求删除扣血数字飘窗，本任务不得重新加回。

## 目标

- 开火瞬间：更明显的炮口火光/火星、短促烟团、船体/炮口后坐或轻微画面震动（表现层，不改船体物理/移动/瞄准）；发射与现有 `SFX.play('cannon')` 节奏对齐，避免连续开炮时粒子无限堆积。
- 命中瞬间：按目标类型给分层爆炸反馈——中心闪光、火/烟/碎屑/冲击环粒子（水面未命中则水花/涟漪），击沉/击杀或 Boss 命中可更大；保留现有受击闪白/命中标记/血条变化，不新增遮挡性大块 UI。
- 反馈要“脆、短、清楚”：粒子快速衰减、不会遮住战斗，不把目标推离命中/改变伤害、冷却、射程、散布、炮弹速度、目标选择或掉落；鼠标、键盘、触屏输入一致，移动端也不卡顿。
- 不恢复扣血数字飘窗；可以用强度/尺寸/颜色/音效区分普通命中、暴击/击杀和 Boss 命中，但不要把伤害数值再次铺在单位上。音效可复用/叠现有合成音效，不引入外链或授权音频。
- 代码保持运行时单文件离线、确定性像素风；粒子数/寿命有上限，避免连射时内存或帧率问题。

## 验收

- 真实开炮有可见炮口火光/烟尘/后坐反馈；命中海盗、海怪、岛屿野兽/巨兽、船体/建筑时有明显分层爆炸粒子；未命中水面有水花/涟漪；击杀和 Boss 命中可辨识但不过度遮屏。
- 连射/三视口下不卡顿、不残留大量粒子；炮击伤害、冷却、射程、命中判定与输入不回归；不出现新的扣血数字飘窗。
- 旧流程与 `cannon12`/`controls`/`crew-land`/`pirates`/`guardians` 通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs cannon12 controls crew-land pirates guardians
node scripts/build.mjs --check
```

新增/扩展 `cannon-feedback` case：实际调用开炮与命中，检查粒子/闪光/后坐效果被触发、无数字飘窗、命中与击杀逻辑不变；用截图/采样验证不同命中类型有差异。不要只断言常量。

## 交付报告

只写：分支/提交、改动文件、开火/命中/音效反馈、测试结果、遗留风险。
