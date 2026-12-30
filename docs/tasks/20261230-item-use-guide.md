# P4：道具 1/2/3 首次解锁的使用引导

- 日期：2026-12-30
- 实现：Codex
- 读取范围：`src/core/stats.js`（`addItem`/`state.items`）、`src/economy/items.js`（`useMedkit`/`useKeg`/`useFixkit`）、`src/economy/loot.js`/`crates.js`、`src/economy/buildings.js`（诊所/火药坊道具产出）、`src/world/cave-run.js`（道具奖励）、`src/input/keyboard.js`（1/2/3键）、`src/ui/hud.js`、`src/ui/tutorial.js`（引导队列/样式）、`src/index.template.html`、`src/styles.css`、`src/core/state.js`、`src/save/persistence.js`；测试 `items.cjs`、`hud.cjs`、`tutorial`、`cave*`、`controls.cjs`、`migration.cjs`；新增 `item-use-guide.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 道具首次**获得/解锁**时各给一次简短使用引导（不是只有教程或每次打开 HUD 都弹）：
  - 1 药包 `medkit`：按 `1` 或点 HUD 药包，消耗 1 个，立即治疗/恢复当前船员（按现有 `useMedkit` 实际效果描述，不夸大）。
  - 2 炸药 `keg`：按 `2` 或点 HUD 炸药，消耗 1 个，对船附近敌人造成伤害（说明实际范围/效果，不写不存在的功能）。
  - 3 修理工具/修理包 `fixkit`：按 `3` 或点 HUD 堵漏，船体漏水时优先消耗 1 个修理包堵漏（无修理包时现有木材规则，不能写错）。
  - 每项只出现一次（独立 seen 标记）、不重复/不提前解锁提示；不在未拥有时误触发；不自动使用道具、不改道具效果/消耗/数量/产出/键位。可用现有教程卡片/引导面板样式/小弹窗，含图标、键位、用途、关闭/知道了；不阻塞正常游戏，若首次获得发生在接舷/洞穴/事件/战斗中应排队到安全时再出现，不叠 tutorial/其它引导。
- 覆盖所有首次获得路径（空投/拾取/宝箱/洞穴/配方产出/事件/旧档）；旧档已有道具不能因为升级后突然把所有旧玩家弹一遍（迁移按已有道具标记已读，或采用等价的首次新获得语义），新获得仍可引导；保存/读档不重复/丢失；新状态字段旧档兼容。
- UI/提示在390/触屏/低动态可读，不挡HUD操作、不把玩家困在引导里；三视口/旧档/离线。

## 验收

- 真实获得三种道具（可分别用掉落/产出/洞穴）：各首次出现对应 1/2/3 引导、内容正确、可关闭、不重复；旧档已有不重复弹、未获得不误弹；不自动消耗；队列/战斗/事件/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs item-use-guide hull-repair cave-medkit tutorial-gather cave controls migration
node scripts/build.mjs --check
```

新增 `item-use-guide`：真实首次获得三种道具/关闭/重载/旧档/队列；不要只查 state 有 seen 字段。

## 交付报告

只写：分支/提交、改动文件、触发/三项内容/一次性/旧档/排队、测试结果、遗留风险。
