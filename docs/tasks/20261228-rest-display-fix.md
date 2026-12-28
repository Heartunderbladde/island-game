# P5：驻守休整实装吃鸡腿并删除“休整”浮字

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/render/crew.js`（`drawGWorker`/`drawCrew`/`drawRestMeal`）、`src/render/sailors.js`、`src/crew/work.js`、`src/crew/garrison.js`；测试 `crew-eat-campfire.cjs`、`crew-injured.cjs`、`campfire-small.cjs`、`sailor-look.cjs`；新增 `rest-display-fix.cjs`。不要读旧任务单、生成页面或历史。

## 现状/用户反馈

上一批主船员有鸡腿动画，但驻守船员 `drawGWorker` 仍在 `st==='rest'` 时绘制 `worldLabel('休整',...)`，且没有吃东西/血条动画；用户截图仍看到多个人物顶着“休整”。需修正为实际吃鸡腿 + 删除浮字，不是仅改文字。

## 目标

- 删除所有休整人物的“休整”画布浮字（尤其 `drawGWorker` 的 `worldLabel('休整',...)`）；保留其它状态（战伤/掩护/死战）和面板/岗位 UI 的“休整”文字。全仓画布浮字搜索无残留。
- 主船与驻守/ garrison 休整船员都实际使用鸡腿→咬一口→骨头循环动画；复用/抽出 `drawRestMeal` 到两条渲染路径，按现有时间/相位驱动，无新素材；驻守休整也要显示平滑回复血条（按现有回血速率，谁回血谁显示；满血隐藏规则一致），不能只看到浮字或只看到血条。
- 不改恢复速率/休整规则/战斗/驻守岗位/工作逻辑/存档；不误给战伤/外伤休息者画错动画；不要新增引导/提示。营地回满的 P2 规则（若当前分支已有）保持。
- 测试必须真实渲染驻守和主船人物，验证无“休整”文本、鸡腿/骨头阶段、血条随 HP 回复，移出视野/结束后不残留；与上批 `crew-eat-campfire` 合并/更新覆盖。

## 验收

- 主船与驻守休整者画面上都没有“休整”两字，实际可见鸡腿→骨头与血条回复；其它标签仍在；回血/休整/存档/三视口/触屏不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs rest-display-fix crew-eat-campfire crew-injured campfire-small sailor-look controls migration
node scripts/build.mjs --check
```

新增 `rest-display-fix`：真实渲染 garrison/主船休整帧，检查调用/像素无“休整”、鸡腿与骨头阶段、血条宽度随 HP 上升；不要只检查删掉一个字符串。

## 交付报告

只写：分支/提交、改动文件、浮字删除/驻守与主船鸡腿/血条、测试结果、遗留风险。
