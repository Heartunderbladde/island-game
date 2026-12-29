# P3：海豹拒绝不显示 0/3 次数

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/render/seal.js`（`#sealReject` 文案/按钮）、`src/world/seal.js`（`refusals`/拒绝 toast/`sealProgress`）、`src/ui/hud.js`（若有提示，只读）、`src/save/persistence.js`；测试 `seal-forms.cjs`、`seal-model.cjs`、`seal-milestones.cjs`、`seal-daily.cjs`、`controls.cjs`、`migration.cjs`；新增 `seal-refusal-hint.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 玩家可见的任何海豹拒绝提示都不显示次数：按钮从 `Q · 拒绝 0/3` 改为不带次数的 `Q · 拒绝`（图标/键位/功能保留）；拒绝后的 toast/banner/aria-label/title 不出现 `0/3`、`1/3`、`2/3`、连续拒绝次数或“再拒绝一次”等可推断进度的文案；可保留不含次数的“小海豹哭了/伤心地离开了”。成功喂食/抚摸重置计数、连续三次后永久不再来访的内部逻辑/旧档保存完全不变；最终“以后不会再来”仍按原行为，但不要在之前透露次数。
- 不改海豹三形态/喂食/抚摸/速度/奖励/数据字段；只隐藏玩家可见计数/渐进提示。旧档读入后也不显示历史次数。三视口/触屏/无障碍不回归。

## 验收

- 用真实按钮/键盘拒绝 1、2、3 次：按钮/提示中无任何 `n/3`/计数/进度点，前两次只提示伤心，第三次仍永久不来；喂食/抚摸重置后也不显示计数；旧档/触屏/读档正常。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs seal-refusal-hint seal-forms seal-model seal-milestones seal-daily controls migration
node scripts/build.mjs --check
```

新增 `seal-refusal-hint`：真实拒绝三次并检查可见 DOM/文本/aria 无次数、三次失效与重置；不要只查源码有“0/3”。

## 交付报告

只写：分支/提交、改动文件、隐藏的文案/内部计数保留/旧档、测试结果、遗留风险。
