# N2：捕鱼场/驻守引导文案跟随新面板 + 黄色焦点边框动画

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/ui/tutorial.js`（garrisonGuide/tutorialFocus）、`src/styles.css`（tutorialFocus/引导面板）、`src/ui/dock.js`、`src/input/keyboard.js`、`src/index.template.html`；测试 `garrison-guide.cjs`、`garrison-ui.cjs`、`tab-nav.cjs`、`tutorial-gather.cjs`、`controls.cjs`；新增 `garrison-fishing-guide.cjs`。不要读旧任务单、生成页面或历史。

## 现状

新 Tab/建筑/驻守 UI 已落地，但捕鱼场与驻守引导文字仍可能引用旧“岛屿”按钮/旧位置，导致玩家找不到该点哪里或指向不存在的目标；黄色焦点只有静态 `outline`，甚至只剩一圈边框，不够醒目（当前背景脉冲也不算边框动画）。

## 目标

- 引导文案彻底跟随新面板信息：使用真实建筑名“捕鱼场”（不是“捕渔场”/旧称）、`建筑`/`驻守`板块名和当前快捷键 `B`/`H`，对应实际按钮 `留1人驻守`、`撤回1人`、`驻守管理` 与建筑卡；不得再提“岛屿按钮/岛屿面板”或旧 id/旧顶部按钮。面板未打开时文案/Target 指向功能栏的对应板块/快捷键，打开后指向真实建筑卡/驻守按钮；停靠、施工中、无槽位、生产到岗、巡逻等各步骤的文字与实际状态一致，不再卡在错位指导。
- 黄色焦点边框改为明显**动画边框**：对高亮目标绘制循环呼吸/脉冲的亮金边（outline/box-shadow/border 动画，而不是只给背景变色），位置不跳动、不改变布局、不遮挡文本；引导步骤切换、面板关闭、跳过/完成后立即移除并停止动画；支持 `prefers-reduced-motion` 时静态高亮；触屏/280-390 可读。
- 不改教程目标条件、建筑/驻守规则、资源、Tab 结构、快捷键业务、存档；不恢复夜间出工控制；只修文字/目标/焦点视觉与对应测试。
- 若上一份 P4 已经有部分文案/背景脉冲实现，按本任务验收补全/替换；不要回退其它 P4 新引导。

## 验收

- 捕鱼场/驻守引导在停靠、面板关/开、步骤推进、移动端都显示正确新的板块/按钮文案并指向真实目标；找不到“岛屿按钮”旧文案。高亮目标有明显边框动画，步骤结束后无残留 class/动画；减少动态效果时静态；不产生布局位移。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs garrison-fishing-guide garrison-guide garrison-ui tab-nav tutorial-gather controls
node scripts/build.mjs --check
```

新增 `garrison-fishing-guide`：真实走捕鱼场建造和驻守步骤，逐步读取文案、target 高亮/点击可达性、边框 computed animation 与减少动态效果，验证无旧“岛屿面板”文案、结束无残留；不要只断言字符串包含“建筑”。

## 交付报告

只写：分支/提交、改动文件、步骤文案/target、焦点动画、测试结果、遗留风险。
