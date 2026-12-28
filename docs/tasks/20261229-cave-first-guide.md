# P4：第一次遇到洞穴时的小引导与说明

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/ui/tutorial.js`、`src/ui/lab-guide.js`、`src/ui/dock.js`、`src/ui/garrison.js`、`src/ui/minimap.js`、`src/ui/intel.js`、`src/world/quests.js`、`src/core/state.js`、`src/save/persistence.js`、`src/index.template.html`、`src/styles.css`；测试 `cave-world-actions.cjs`、`cave.cjs`、`garrison-guide.cjs`、`tutorial-*.cjs`、`migration.cjs`；新增 `cave-first-guide.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 新/旧存档首次进入**有洞穴（普通或守卫）的岛屿并停靠**、且洞穴入口可见时，给一个一次性的小型洞穴引导/说明（用现有引导面板风格/不阻塞游戏；含“知道了/关闭”，不新增主教程步骤、不强制定向点击）。每档只出现一次，关闭即标记已读并保存；旧档若从未记录也补一次，之后读档不重播；已被教程/引导占用时排队/延后，不能叠窗。
- 说明内容要覆盖当前洞穴 UI：
  - 火把图标：探索洞穴；选择队伍后派船员进入，有奖励/发现、冷却/已探索等状态。
  - 刀盾图标：挑战守卫；守卫星级、队伍选择、击败/封印后不可重复等。
  - 图标位于洞穴正上方（上一批世界入口），可点击/触屏打开对应队伍选择；说明与图标/实际规则一致，不新增或改动奖励/冷却/数值。
- 文案简洁中文，右侧/不挡船和图标；可关闭；不重复、不误触发（无洞穴的岛不弹，普通洞穴/守卫洞穴文案按实际显示，不出现按钮/图标例外）。若引导触发时发生战斗/事件/读档/切岛，延后或取消且不永久丢失“未读”。不要改海图/小地图/望远镜/教程既有步骤。

## 验收

- 新档首次停靠洞穴岛弹一次，关闭保存，重载/再停靠不弹；旧档未读补一次，不叠 tutorial/ garrison guide；无洞穴岛不弹；文案/图标/洞口入口对应；战斗/事件/移动/触屏/三视口不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs cave-first-guide cave-world-actions cave garrison-guide tutorial-gather controls migration
node scripts/build.mjs --check
```

新增 `cave-first-guide`：真实停靠洞穴岛、检查引导内容/图标/一次/关闭/重载/旧档/叠窗；不要只查 `state.caveGuideSeen`。

## 交付报告

只写：分支/提交、改动文件、触发/内容/持久化/旧档/排队、测试结果、遗留风险。
