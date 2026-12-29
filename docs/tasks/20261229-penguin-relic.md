# P5：企鹅遗物“企鹅企鹅企鹅鹅鹅”——持续航行加速至130%与满速跃出

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/economy/relics.js`（`RELICS`/随机池/效果文案）、`src/core/stats.js`（`shipCruiseSpeed`/`maxSpeed`，注意隔离）、`src/world/navigation.js`（`updateBoat`/自动航行）、`src/core/loop.js`（调用点）、`src/render/`（新企鹅/水面演出挂点）、`src/core/state.js`、`src/save/persistence.js`、`src/render/seal.js`（像素参考，只读）；测试 `cargo.cjs`、`navigation`/自动航行、`seal-model.cjs`、`controls.cjs`、`migration.cjs`；新增 `penguin-relic.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 新增唯一特殊遗物 **`penguin`**，名字必须为 **“企鹅企鹅企鹅鹅鹅”**，图标/文案可取企鹅；**不进入随机遗物池**，只能由 P4 南极 NPC 赠礼获得（已持有不重复）；旧档无该字段默认未持有；显示/日志/`relicEffectSummary` 支持。
- 持有后主船**持续航行**：以 `shipCruiseSpeed()` 原有基础上乘从 100% 平滑升到最高 **130%**（约 10 秒连续航行；有曲线/上限，不超 130%，不倒退）。手动与自动巡航都生效；只改主船移动速度，不改变货船、船炮初速/冷却、追击 AI、风速/天气/漂流。靠岸/登岛/进入洞穴/进入战斗/停船（速度归零）及读档时重置到 100%；离开停靠重新起航从头累积。
- 达到满速时（并保持满速期间约每 4 秒）在主角船附近水面触发**卷毛红围巾企鹅**跃出演出：从水面跃起、腾空/摆尾/红围巾飘动、落水水花，随后消失；它是纯演出，不是可碰撞/可攻击/可捕获 NPC，不生成存档实体/额外战斗/额外资源。低动态模式可减少/不播放跃出但不影响速度；附近有战斗/进洞/停靠时不无脑叠加。演出图像与 P4 NPC 同一形象、可识别。
- 增加简短速度状态提示（如“企鹅加速 130%”或同等清晰提示，可自行选 UI 位置），不新增阻塞界面；不把 speed boost 写进随机遗物/旧档键。三视口/触屏/旧档/自动巡航/导航/存档兼容。

## 验收

- 无遗物无加速；赠礼后实测 10 秒平滑升至 130% 并封顶，停船/停靠/读档重置，手动/自动都生效；货船/炮速不变；满速出现企鹅跃出/水花/红围巾且不生成实体；随机遗物池无企鹅；三视口/触屏/旧档不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs penguin-relic cargo controls migration
node scripts/build.mjs --check
```

新增 `penguin-relic`：真实放置遗物/推进航行/停靠/自动巡航，测速度曲线、上限、重置、只影响主船与跃出触发；不要只断言 RELICS 有 key。

## 交付报告

只写：分支/提交、改动文件、遗物/加速曲线/上限/重置、跃出演出、测试结果、遗留风险。
