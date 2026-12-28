# P5：自动巡航中打开装备等面板暂停世界时间

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/core/loop.js`（gearOpen/garrison 暂停分支、updateTime/updateAutoNav 顺序）、`src/world/navigation.js`（`autoNavPaused`）、`src/ui/upgrades.js`/`tech.js`/`journal.js`/`intel.js`/`panels.js`、`src/input/touch.js`；测试 `sea-swallow-speed.cjs`、`cave.cjs`、`controls.cjs`、`minimap-auto-nav.cjs`；新增 `panel-pause-auto-nav.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户反馈

自动航行时打开装备/其它管理面板，世界时间会继续走（只有 gear/garrison 返回暂停世界，升级/蓝图/日志/情报等仍跑 updateTime），玩家无法在自动巡航状态下真正暂停时间查看面板。

## 目标

- 统一“面板打开即暂停世界”的规则，至少在**自动巡航进行中**打开任意管理面板（装备/ garrison、升级、蓝图/科技、航海日志、情报/望远镜、其它配装/驻军面板）时：世界时间、日期/昼夜、食物/水消耗、天气、事件/船员行动/自动航行都不推进；只保留 UI 面板交互和必要渲染/输入。关闭最后面板后恢复自动巡航和原计时，不能突然补算暂停期间的时间。
- 手动操船时保留现有面板暂停策略（gear/garrison 已暂停；不要无故改变升级/科技等原有行为，除非统一 helper 已明确且测试通过）；本次重点是自动巡航时的行为与 `autoNavPaused()` 一致，不能出现“自动航行暂停但时间仍走”或“时间暂停但自动航行前进”的半暂停。
- 暂停不得跳过/破坏自动航行的状态机/航线/已到站判定/下一个面板关闭后的续航；不得锁死/重复暂停/把 `autoNavPaused` 变成永久；不改变保存/时间统计，不修改事件/资源/战斗规则。面板可正常打开/关闭、键盘/触屏操作，暂停期间不堆积防弹窗计时，不禁用面板按钮。
- 测试必须真实开启自动航行、逐类打开/关闭面板并检查 `state.stats.time`/`dayTime`/船/自动航行坐标/事件计时/资源无推进；gear 与 at least tech/blueprint/upgrade/journal/intel/garrison 各覆盖；关闭后自动航行继续且没有时间跳跃。

## 验收

- 自动航行期间打开任意面板时世界时间与自动航行均冻结；关闭后从原位置/时间/航向继续，无补帧、无永久暂停、无重复事件；手动模式原面板规则不回归；三视口/触屏/旧档/离线。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs panel-pause-auto-nav sea-swallow-speed minimap-auto-nav controls migration
node scripts/build.mjs --check
```

新增 `panel-pause-auto-nav`：真实开启自动航行、逐面板验证时间/位置/事件/资源冻结与关闭恢复；不要只断言 `autoNavPaused()` 返回 true。

## 交付报告

只写：分支/提交、改动文件、自动巡航/各面板/暂停范围/恢复、测试结果、遗留风险。
