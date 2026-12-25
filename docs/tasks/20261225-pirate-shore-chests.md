# P2：海盗岛清剿奖励宝箱改为岸上直接收取

- 日期：2026-12-25
- 实现：Codex
- 读取范围：先读 `AGENTS.md`、总纲和本任务单；只读 `src/combat/camps.js` 的 `checkStrongholdClear`/`spawnCampChest`、`src/economy/crates.js` 的箱子生成/拾取、`src/crew/work.js`/`src/crew/captain.js` 的岸上拾取、`src/render/scene.js` 和 `src/render/islands.js` 的箱子绘制顺序；测试 `tests/cases/camp.cjs`。不要读生成页面/历史。

## 目标

海盗岛清剿成功时产生的奖励宝箱目前飘在岛边水面，需要开船靠近收取。改为：

- `checkStrongholdClear` 的奖励宝箱生成在**岛上的可到达陆地/岸边**，不再生成在水面；仍保留现有两箱的档位/奖励规则，不改战利品表。
- 船长或船员在岛上走到宝箱附近即可直接收取；收取方式沿用现有自动结算/掉落表现，不需要开船去海上追箱子。保留原有箱子拾取反馈（资源/装备/道具照常入账）。
- 箱子必须在岛屿地形/建筑之上可见，不能被岛或建筑遮住；位置不压住营地中心/建筑，也不能生成在 `insideIsland` 之外。建议保持清剿后位置稳定，不持续漂移。
- 不改变建筑被拆毁时产生的海盗宝箱、随机海面补给箱、沉船/事件宝箱的规则；不要把普通海上补给箱全部搬到岸上。

## 非目标

- 不改奖励数量/档位/掉率、装备库存、资源数值、任务或清剿判定。
- 不新增宝箱存档字段；若为岸上拾取而新增标记，只做当前会话内的视觉/位置标记，旧档照常可读。
- 不加入新的交互按键或 UI 面板。

## 验收

- 清剿成功后两只奖励宝箱都在 `insideIsland` 为真的位置；船长/船员在岸上靠近即可收取，战利品按原规则入账，宝箱不会被地形遮挡。
- 无需把船开进箱子位置；重复调用 `checkStrongholdClear` 不会重复刷箱。
- 建筑拆毁宝箱、随机海面箱子、旧档和其它营地逻辑不回归；三视口正常，无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp migration
node scripts/build.mjs --check
```

在 `camp.cjs` 补真实清剿→箱子位置→岸上靠近收取→奖励入账断言；至少覆盖一只箱子被 captain/crew 收取。不要只做静态代码检查。

## 交付报告

只写：分支/提交、改动文件、测试结果、遗留风险。
