# P6：海盗船换成 Antigravity 黑帆船并放大白骷髅（用户编号 6）

- 日期：2026-12-25
- 实现：Codex
- 素材来源（用户已澄清）：使用 **Antigravity** 为海盗要塞生成的黑帆船素材，不用 `asset-library/ships/D-003.2`。现有素材：`E:\pirate_fortress_pack\ships\ship_pirate_galleon.png`（128×108）、`ship_pirate_sloop_e.png` / `ship_pirate_sloop_w.png`（80×72）；生成源参考 `C:\Users\1\.gemini\antigravity\brain\ef4965fb-6848-4b60-bd72-6ccaf7d6df79\scratch\build_ships_props.py` 和同目录 `pxcore.py`（`draw_jolly_roger` 有 sm/md/lg 多档）。不提交/不修改 Antigravity 的原始 scratch 目录。
- 读取范围：上述素材和 `build_ships_props.py`/`pxcore.py`、`E:\pirate_fortress_pack\manifest.json`；`src/render/enemies.js`（`drawPirate`）、`src/combat/raids.js`、`src/render/fortress.js`、`src/world/fortress-assets.js`、`src/render/scene.js`；测试 `tests/cases/pirates.cjs`、`camp.cjs`。不要读旧任务单、`index.html`、`dist/`、`docs/history/`。

## 目标

- 把海上海盗船（`drawPirate`；`PIRATE_KINDS` 的快艇/战船/旗舰）从代码方块船，替换为 Antigravity 生成的黑帆白骷髅海盗船。包里有单桅东/西和旗舰三种，按现有船型与 `p.size` 使用；若战船没有独立模型，可用单桅/旗舰放大或复用，保持三类能区分。
- **加大黑色船帆上的白色骷髅头**：相对 Antigravity 原图明显加大，保持白色、黑色船帆，三视口和正常战斗镜头下能清楚读出骷髅；不要留下原小骷髅重影，不要压住桅杆/索具/船体。可用同生成器把海用船型的 `draw_jolly_roger` 放大（例如 sloop 从 sm 提到 md，galleon 从 md 提到 lg）或等价手改，但必须保持 Antigravity 的像素风和色彩。
- 优先生成**海用变体**（同一个 Antigravity 船体/帆/配色，只加大白骷髅），尽量不要改要塞场景里的静态港口船；若必须共用素材，确保 P5 要塞静态船和 P2 背景缓存不回归。
- 适配海上显示：透明 PNG、船头朝向/旋转、船心、`p.size`、阴影/水花、受击闪白、血条/名字与成长外观（红旗/护甲等）保持对齐；`imageSmoothingEnabled=false`，不要用平滑覆盖像素风。可调显示尺寸，但碰撞、射程、攻击和 `PIRATE_KINDS` 数值不变。
- 运行时单文件离线：只嵌入实际使用的海用船图（可复用现有 `FORT_ASSETS` 的加载方式或新增小资源模块）；不要把 Antigravity 临时目录、FLA、预览或大图包写进仓库。不要改玩家船/货船或要塞静态船的行为。

## 非目标

- 不使用/导出 `asset-library/ships/D-003.2`，不处理它的授权门禁。
- 不改海盗船生成概率、血量/伤害/航速/接舷/掉落，不改 `PIRATE_KINDS` 数值；不改海怪、船员或要塞守卫。
- 不重做 P5 要塞布局、P2 木板修复或 P3/P4 交互；只替换海上海盗船外观和白骷髅大小。

## 验收

- 海上 3 类海盗船都显示 Antigravity 黑帆白骷髅船；白骷髅明显大于原素材/旧方块船，清楚且无重影；没有旧方块船残留。三种尺寸、旋转和三视口下船体/血条/名字不错位。
- 背景透明、离线加载、无 console 错误；受击/成长/死亡/接舷流程不回归；没有误改玩家船、货船和要塞静态船。
- 素材只来自 Antigravity 海盗船生成成果；不出现 D-003.2 文件或引用。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs pirates camp crew-land
node scripts/build.mjs --check
```

至少检查快艇、战船、旗舰三种尺寸与三视口；测试要确认海用船图加载成功，骷髅放大后可读；不要只验证逻辑不验证素材。

## 交付报告

只写：分支/提交、改动文件、所用 Antigravity 船型与骷髅放大方式、测试结果、视觉检查、遗留风险。
