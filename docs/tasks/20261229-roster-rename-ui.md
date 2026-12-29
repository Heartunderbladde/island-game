# P1：船员名册头像/图标/去战力与改名弹窗

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/ui/gear.js`（`renderGearPanel`/`crewRows`/`renameSailorButton`/`bindSailorRename`/驻守名册）、`src/ui/tutorial.js`（`openCaptainNameModal`/`closeCaptainNameModal`/`captainNamePanel`）、`src/render/sailors.js`（`sailorLookFor`/`createSailorLook`）、`src/crew/equipment.js`（`crewAtk`/`crewDefense`/`crewMaxHp`，只读）、`src/index.template.html`、`src/styles.css`；测试 `crew-names.cjs`、`roster.cjs`、`controls.cjs`、`migration.cjs`；新增 `roster-ui.cjs`、`rename-modal.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- **名册重做**（G 装备面板“全员配装”，以及驻守名册共用样式/头像）：
  - 每行左侧是实际船员/船长的像素头像（来自 profile/look，和世界里的小人一致；不可统一通用剪影/emoji）；旁边是名字。
  - 数据改成紧凑图标+数字：攻击=交叉双刀/剑 UI + 数值；生命=红色爱心 UI + HP 数值；护甲=盾牌 UI + 数值。**删除可见“战力”及“随船 · 战力 N”显示**（战力函数/自动接舷选人/默认推荐仍保留；提示文案不再出现战力）；删除/替换“攻击/生命/护甲/武器：/护甲：”等多余汉字为剑/盾/装备图标 + 装备名/稀有度颜色或“空”。重要状态（接舷/随船/驻守）可保留为紧凑徽章，不堆长句。
  - 编辑名字用小型铅笔/编辑图标按钮（带 `title`/`aria-label` 改名）或同样紧凑的按钮；不要破坏头像/名字/数值布局。
- **船员改名弹窗**：不要原生 `<dialog>` 在左上角；改用和船长改名一致的居中遮罩+金边面板/标题/说明/输入框/确认-取消按钮样式（可复用/抽象同一套样式/组件），支持 Esc/取消/点遮罩、Enter 确认、自动聚焦；保留重名/船长名/空值/12 字清洗校验，保存后名册与驻守列表立即刷新。船长改名弹窗外观/行为不回归；gear/garrison 两个入口都用新弹窗。
- 不改数值、头像/外观生成、装备逻辑、接舷选人、旧档；键盘/触屏/360 窄屏可操作。头像/图标需有可访问标签；图标不需要外部图片。

## 验收

- 真实打开装备/驻守：头像与角色一致、名字/交叉双刀+攻击/红心+HP/盾+护甲可见；“战力”不出现；编辑图标能打开居中改名校验弹窗；改名保存/重复/取消/触屏/三视口/自动选人仍按旧逻辑；不再出现左上角原生日志。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs roster-ui rename-modal crew-names roster controls migration
node scripts/build.mjs --check
```

新增 `roster-ui`/`rename-modal`：真实检查头像/图标/HP/攻击/护甲、无可见战力、改名弹窗位置/样式/验证/保存/触屏、旧逻辑。不要只查 HTML 里有 img。

## 交付报告

只写：分支/提交、改动文件、头像/图标/去战力/改名弹窗/旧逻辑、测试结果、遗留风险。
