# P3：开局前两个游戏日不出现雷暴

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/world/weather.js`（`WEATHER_NEXT`/`updateWeather`）、`src/economy/calendar.js`（`day`）、`src/core/loop.js`、`src/save/persistence.js`；测试 `rain-light.cjs`、`daylight.cjs`、`bgm-off.cjs`、`controls.cjs`；新增 `storm-early-days.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- 开局第 1、2 个游戏日（`day <= 2`）的天气转移不生成 `storm`；`rain`/风/晴仍可，`weatherT`/随机流/天气时长逻辑保持原有，不额外消耗/大幅改写随机序列。第 3 天起恢复原 `WEATHER_NEXT` 概率/转移。
- 若旧档在 day<=2 已是 storm，读档/进入游戏时降级为安全天气（rain 或 sunny，保持可玩），不能继续闪电；Boss/技能自身的风暴/雷击不属于普通天气随机，不被本规则误改。
- 不改变天气对航行/雨声/海浪/BGM/雷电伤害（有雷暴时仍照常）的规则，不改日长/存档键、不新增天气类型；不写死永久关闭雷暴。现有关卡性/初始日期需保持 `day=1` 开局。

## 验收

- day=1/2 连续多次天气切换永远不出现 storm/闪电；rain/风/晴正常；day=3+ 仍能按原概率出现 storm 并正常劈雷；day<=2 旧档 storm 会安全降级；随机流/天气时长/存档不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs storm-early-days rain-light daylight bgm-off controls migration
node scripts/build.mjs --check
```

新增 `storm-early-days`：真实推进多轮 `updateWeather`（day1/2/3）、注入 storm/旧档状态，验证无雷暴窗口与恢复；不要只测一个 `if` 条件或始终取 sunny。

## 交付报告

只写：分支/提交、改动文件、day 1-2/day 3+ 行为、旧档、测试结果、遗留风险。
