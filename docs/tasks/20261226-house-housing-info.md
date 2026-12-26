# P1：人口/住房规则进入房屋 information

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/ui/dock.js`、`src/ui/cards.js`、`src/ui/upgrade-panel.js`、`src/core/stats.js`（`populationStatus`/`crewCount`/饮食常量）、`src/economy/buildings.js`（`houseCapacity`/`housingCap`）、`src/ui/hud.js`；测试 `building-cards.cjs`、`research-cards.cjs`、`controls.cjs`；新增 `house-housing-info.cjs`。不要读旧任务单、生成页面或历史。

## 现状

人口/住房规则正文目前直接长段显示在停靠面板「人口与住房」和升级界面顶部；房屋自己的 information 只写“提供容量/升级+2”，没有成长、食物水消耗、基础营地容量等完整说明。同一段规则多处重复。

## 目标

- 在房屋的 information 详情中加入完整人口/住房说明，使用**实时值**：
  - 当前人口/容量、增长状态、每 30 秒增长 1 人、下次出生所需食物/水（随人口各 +1）、基础营地容量 2；
  - 每人口每 50 秒吃 1 食物、每 36 秒喝 1 水，按全部人口核算，以及当前每 30 秒总耗；
  - 房屋提供人口容量、无需驻守、当前等级容量加成/当前阶段（与现有 `houseCapacity` 一致）。
- 把停靠面板和升级界面中这段长规则正文收敛为**简短状态摘要**（保留人口/容量/状态、下次出生等关键数值和进度条），完整解释以房屋 information 为准，不再两处重复长段。
- 人口与住房区块保留一个小 `i`/详情入口：有房屋时可打开对应房屋详情；没有房屋时也能查看基础营地容量/成长规则（不伪造房屋等级或加成）。复用现有共享信息弹层；P5 之后再统一变成翻面卡。
- 只改信息归属和文案展示；不改人口增长、食物/水消耗、住房容量、营地基础容量、房屋升级或资源逻辑。升级界面的长住房段先收敛为短摘要，后续 P3 可继续重排但信息不得丢失。

## 验收

- 房屋 information 能看到当前人口、成长、饮食消耗、基础容量和房屋容量/驻守规则；停靠/升级面板只保留紧凑摘要，仍能读关键数值，没有房屋时也能看到基础规则。
- 无重复长段；人口增长/吃饭掉水、房屋容量、升级教程、信息弹层刷新与关闭均不回归；三视口/触屏正常。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs house-housing-info building-cards research-cards controls
node scripts/build.mjs --check
```

新增 `house-housing-info`：构造不同人口/住房状态，打开房屋 information 与人口区块 info，检查动态数值、基础容量、紧凑摘要和无房屋回退；不要只查静态文案。

## 交付报告

只写：分支/提交、改动文件、信息归属/摘要、测试结果、遗留风险。
