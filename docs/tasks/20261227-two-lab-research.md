# P3：两座实验室 = 双倍研究速度

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/economy/buildings.js`（`labPower`/研究循环/建筑状态）、`src/ui/tech.js`、`src/render/buildings.js`（研究进度条只读）、`src/save/persistence.js`；测试 `research.cjs`、`research-cards.cjs`、`lab-bar.cjs`、`production.cjs`；新增/扩展 `research-speed.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`labPower()` 目前对所有有效实验室求和：Lv1 每座 +1（Lv2 起每级额外 +0.35），研究进度按 `dt * labPower()` 增长，因此两座 Lv1 已应约为 2×。需确认没有被建造状态、跨岛、UI 刷新或额外倍率抵消，并让玩家看得见。

## 目标

- 明确并验证线性叠加规则：**1 座 Lv1 = 1×，2 座 Lv1 = 2×**；两座可位于同岛或不同岛，只计 `buildingIsActive` 的实验室；升级等级附加效率保留现有规则，不额外乘 2、不设隐藏上限。若现有公式/刷新/施工状态导致第二座没计入，修到符合该规则。
- 科技面板显示当前总研究倍率（如 `研究速度 ×2.00`）和已有剩余时间/进度；升级/建成第二座、毁坏/读档后立即刷新。计算仍以 `state.tech.progress` 和 `labPower` 为唯一来源，不新增存档字段。
- 不改研究成本/时间、科技解锁/前置/人口、一次一项、进度存档、实验室建造/等级/血量或岛面进度条；不改 `researchBlockReason` 的费用/条件。

## 验收

- 同 growth 的单/双 Lv1 实验室推进相同真实时间，进度增量严格约 2 倍；跨岛/读档/毁坏一座后倍率正确；UI 显示正确，原有研究回归通过。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs research-speed research research-cards lab-bar production migration
node scripts/build.mjs --check
```

新增 `research-speed`：真实启动研究，在受控时间下比较一座/两座 Lv1 的进度、跨岛、升级等级与毁坏状态；读取真实科技面板倍率；不要只断言 `labPower()===2`。

## 交付报告

只写：分支/提交、改动文件、倍率规则/UI、测试结果、遗留风险。
