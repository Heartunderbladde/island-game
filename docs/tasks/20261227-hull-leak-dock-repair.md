# P6：堵漏不回耐久 + 停靠岸边自动木材修船

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/economy/items.js`、`src/world/navigation.js`、`src/core/loop.js`、`src/ui/hud.js`、`src/ui/upgrade-panel.js`、`src/input/keyboard.js`、`src/input/touch.js`、`src/economy/cargo.js`（只读）、`src/combat/skills.js`；测试 `hull-repair.cjs`、`upgrade-cards.cjs`、`controls.cjs`、`items.cjs`、`mobile-controls.cjs`；新建/重写 `hull-repair-dock.cjs`。不要读旧任务单、生成页面或历史。

## 现状

主船 `repairHull`/`useFixkit`（按 3、HUD 修理按钮、升级面板木材修复）同时堵漏并回复船体耐久，`hullRepairQuote` 按缺口报价。用户要求取消“堵漏/修船立即回血”，改为只能在岸边停靠时自动用木材回血。

## 目标

- 手动修理（按 3、HUD/移动菜单、升级面板的修理入口、修理包）只处理漏水：有漏水时消耗修理包优先，否则木材，清除 `boat.leak`，**不加任何船体 HP**；无漏水时不可/不扣材料。消耗/补漏规则、无修理包时用木材的现有优先级保留。
- 新增自动靠岸修复：仅 `state.docked`（真实停靠岛屿）且 `boat.hp < maxHp()` 时，每 1 秒自动消耗 1 木材恢复 2 耐久（不超过最大耐久；不消耗修理包）；无木、满血、离岸/未停靠、沉船/战斗冻结时停止。不得在海上、仅靠近岸边、停靠面板关闭但未停靠等状态触发；不改货船/驻守建筑维修。
- UI 文案/按钮：HUD/移动菜单/升级面板的“修理”明确为堵漏（当前漏水/无漏水/缺料状态正确），升级面板可显示靠岸自动修船说明；不要留下点击后回血的旧按钮/提示。自动修复进度/消耗可用简短状态文字提示，不刷屏、不改变三态音频/存档。
- 不改变漏水概率/掉血速度、船体升级、最大耐久、修理包/道具栏、修理消耗价格/木材比例（除新自动修复独立按 1 木=2 耐久）、旧档或其它资源。

## 验收

- 海上漏水用修理包/木材只清 leak，HP 完全不变；无漏水按 3/按钮不扣料。停靠后每秒 1 木 +2 HP，满血/无木/离岸停止；读档/切面板/移动端正常；升级、船长、货船维修不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs hull-repair-dock hull-repair upgrade-cards controls items mobile-controls
node scripts/build.mjs --check
```

新增/重写测试：真实触发漏水后按 3/点击按钮，断言 HP 不变且 leak 清除；真实停靠并推进时间检查木材/HP/满血停止；离岸/无木/未停靠不触发；UI 文本不误导。不要只检查 quote 函数。

## 交付报告

只写：分支/提交、改动文件、堵漏/自动修复规则、UI、测试结果、遗留风险。
