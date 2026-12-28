# P1：自动巡航中打开管理面板不再暂停时间/航行（修正上批 P5）

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/core/loop.js`（`cruisePaused`/gearOpen/garrison 暂停分支、updateTime/updateAutoNav）、`src/world/navigation.js`（`autoNavPanelPaused`/`autoNavPaused`）、`src/input/keyboard.js`（Tab 面板开关）、`src/ui/upgrades.js`/`gear.js`/`tech.js`/`journal.js`/`intel.js`、`src/input/touch.js`；测试 `panel-pause-auto-nav.cjs`（改为新语义）、`sea-swallow-speed.cjs`、`minimap-auto-nav.cjs`、`controls.cjs`；新增 `auto-nav-panels-live.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户修正

上一批 P5 把自动巡航时的面板理解为“打开就冻结世界”；用户澄清相反：**自动巡航时应继续走时间、继续开船**，方便玩家边看装备/升级/蓝图/日志/情报/守军等面板边自动航行。现有 `loop.js` 仍对 `gearOpen`/`garrisonPanel.open` 提前 return，`autoNavPanelPaused` 仍会让部分面板冻结。

## 目标

- 自动巡航进行中，打开/浏览 **任意管理/阅读面板**（Tab 六栏：升级/装备/蓝图/日志/情报/守军、配装/驻军、装备卡片详情等）时：
  - 世界时间/日期昼夜、食物水消耗、天气、事件、船员/驻守行动、海豹/动画照常推进；
  - 自动航行照常按当前航线前进、到站/取消/重规划照常；
  - 面板可正常打开/滚动/点击/关闭，关闭后不补算暂停时长；不得出现“面板内时间冻结但船继续/反向”的半状态。
- 手动操船时现有面板暂停策略保持不变（gear/garrison 原有暂停保留或按现有测试），本任务只改自动巡航分支；真正的阻断式模态/船长命名/教程强制引导/移动端全屏菜单可保留暂停，但不得因为这些普通面板暂停自动航行。
- 不改自动航行目标/海图点击/到站/取消/手动接管规则、不新增面板、不改存档/事件数值；不能因提前 return 造成输入卡死/循环堆积/面板无法关闭。

## 验收

- 自动航行中逐面板打开/关闭，时间/资源/事件计时与航点坐标持续前进；gear/守军/升级/蓝图/日志/情报均覆盖；关闭后无时间跳跃；手动模式 gear/garrison 原暂停不回归。更新/保留旧 `panel-pause-auto-nav` 测试为新语义（不要留反向断言）。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs auto-nav-panels-live panel-pause-auto-nav sea-swallow-speed minimap-auto-nav controls migration
node scripts/build.mjs --check
```

新增 `auto-nav-panels-live`：真实开自动航行，逐面板检查 `state.stats.time`/船位置/航点/资源/事件计时继续走，关闭无补帧；不要只断言 `autoNavPaused()` 为 false。

## 交付报告

只写：分支/提交、改动文件、自动巡航时间/航行/面板/手动模式保留、测试结果、遗留风险。
