# P1：六板块 Tab 功能栏、新插画与删除夜间出工

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/index.template.html`、`src/styles.css`、`src/ui/hud.js`、`src/ui/dock.js`、`src/ui/upgrade-panel.js`、`src/ui/tech.js`、`src/ui/gear.js`、`src/ui/journal.js`、`src/ui/cards.js`、`src/crew/garrison.js`、`src/input/keyboard.js`、`src/input/touch.js`、`src/crew/work.js`、`src/economy/calendar.js`、`src/core/state.js`、`src/save/persistence.js`；测试 `controls.cjs`、`garrison-ui.cjs`、`garrison-panel.cjs`、`upgrade-cards.cjs`、`gear-discard.cjs`、`research-cards.cjs`、`tutorial-gather.cjs`、`night-light.cjs`；新增 `tab-nav.cjs`。不要读旧任务单、生成页面或历史。

## 现状

顶部三行 HUD 同时承担资源、状态、操作；Tab 只在停靠时打开岛屿面板。用户要求把操作入口收成一个可开的底部六板块大图面板，并移除夜间出工。

## 目标

- 新增底部 `Tab` 功能栏（开合，不常驻）：六张“长方形大图 + 文字”卡片，风格与当前研究卡/木框统一：`驻守`、`建筑`、`升级`、`蓝图`、`装备`、`航海日志`。每张卡片有自绘像素插画、名称、快捷键；不得只放 emoji 或纯文字。至少新增：举盾船员（驻守）、戴黄色施工帽的船员（建筑）、底部带弯曲但整体向上的绿色箭头（升级）、交叉的长剑与火枪（装备）；蓝图/日志使用统一画风的像素书本/图纸插图。
- 快捷键：`Tab` 开合功能栏；`H` 驻守、`B` 建筑、`U` 升级、`T` 蓝图、`G` 装备、`L` 航海日志。U/T/G 沿用；已有面板内容不动。`Tab` 不再要求停靠；驻守/建筑在海上只能显示“先停靠”提示，升级/蓝图/装备/日志海上可开。
- 六个板块：`升级/蓝图/装备/航海日志` 打开现有面板；`建筑` 打开原 Tab 岛屿界面（继续含资源采集、已建/可建建筑、工坊/船坞，图九内容保留）；`驻守` 打开新页，包含当前岛的“留一人驻守/撤回一人/驻守管理”及信息入口，保留原规则/按钮可用状态。
- 原 Tab 岛屿界面继续保留但只做必要清理：删除“资源采集/点按切换…”帮助串（保留资源行与优先级操作）、删除图七 `dockStats`（船员/野兽/船炮行）、把驻守操作移到驻守页、移除工坊内重复的升级/蓝图快捷按钮；其余采集/建造/工坊/船坞功能不变。
- 移除顶部操作行的常驻显示：升级/蓝图/夜间出工/装备/航海日志/音频/道具入口不再挂在 HUD；必要的道具（1/2/3）、音频、情报入口收进功能栏的紧凑实用条，保证鼠标/触屏仍可操作。删除“夜间出工”功能：按钮/开关/火把耗木/夜间自动出工均移除，夜间按旧版“停工”处理；旧存档 `torchMode` 字段兼容但不再影响行为。
- 移动端也要能打开同一功能栏（菜单/功能按钮/触屏），无键盘也能进入六板块；390 不横向溢出、不盖住操纵杆。不得改研究/升级/装备/日志/建筑/驻守数值、交易、存档逻辑或自动开面板。
- 教程中仅做保持可达的必要入口适配（原 Tab/按钮改指新功能栏/卡片）；完整的快捷键导览与首次引导在 P4 实现。

## 验收

- Tab 与六个快捷键能开对应板块，海上/停靠/触屏/鼠标/旧档均无路径丢失；新卡片插画风格统一，建筑/驻守/升级/蓝图/装备/日志原功能不回归。夜间出工按钮/耗木消失，夜间不再自动出工；音频/道具/情报仍可达。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs tab-nav controls garrison-ui garrison-panel upgrade-cards gear-discard research-cards tutorial-gather night-light
node scripts/build.mjs --check
```

新增 `tab-nav`：真实点击/键盘/Tab 切换六个板块，检查画面与 DOM、可用/停靠限制、建筑页图九内容、驻守三按钮、实用条与 390 触屏；夜间推进验证停止出工。不要只测面板 id 存在。

## 交付报告

只写：分支/提交、改动文件、六个板块/快捷键/插画、建筑与驻守页、夜间出工移除、测试结果、遗留风险。
