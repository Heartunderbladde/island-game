# P7：食物/水基础生产周期 8 秒改 7 秒

- 日期：2026-12-25
- 实现：Codex
- 读取范围：先读 `AGENTS.md`、总纲和本任务单；只读 `src/economy/buildings.js` 的 `BUILDINGS`、相关生产/配方测试 `tests/cases/production.cjs`、`recipes.cjs`。不要读生成页面/历史。

## 范围（按当前代码的字面 8 秒档）

当前食物/水生产相关的基础周期：
- `ranch` 捕鱼场：10 秒；
- `kitchen` 配给厨房：7 秒；
- `distillery` 蒸馏厂：8 秒；
- `collector` 集雨水站：8 秒。

本任务只把**当前为 8 秒**的食物/水生产建筑改为 7 秒：`distillery`、`collector`。`kitchen` 已经是 7 秒，保持不变；`ranch` 的 10 秒不在本次 8→7 范围内，不要改。

- 只改 `interval` 数值及必要的测试断言；不改产出量、投入配方、升级等级效果、解锁条件、建筑成本、功能描述或其它资源生产建筑。
- 建筑界面/工人生产必须即时使用新周期；等级缩短周期的公式继续生效。

## 非目标

- 不改资源消耗、人口/食物/水规则、存档或其它建筑周期。
- 不新增/调整图标，不修改任务说明中的其它数值。

## 验收

- 蒸馏厂、集雨水站基础周期均为 7 秒；捕鱼场仍为 10 秒，配给厨房仍为 7 秒。
- 生产结算、配方消耗、等级加速和 UI 显示按新的 7 秒周期工作；其它资源建筑不变。
- 旧档可读，不新增存档字段。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs production recipes
node scripts/build.mjs --check
```

更新现有 `production`/`recipes` 断言（不要把 `ranch===10`、`kitchen===7` 改成无关数值）；补充或复用一条周期/产量断言，不写新的大 case。

## 交付报告

只写：分支/提交、改动文件、测试结果、遗留风险。
