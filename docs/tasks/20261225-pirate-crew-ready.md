# P3：船员遇海盗时进入战备/战斗（不再继续采集）

- 日期：2026-12-25
- 实现：Codex
- 读取范围：先读 `AGENTS.md`、总纲和本任务单；只读 `src/crew/work.js` 的 `updateCrew`/`raiderAlertTarget`、`src/combat/camps.js` 的 `updateCampPirateGuard`/`provokeCampNearby`、`src/combat/land.js` 的 `hasActiveCampGuards`、`src/world/camps.js` 的守卫生成；测试 `tests/cases/camp.cjs`、`crew-land.cjs`、`patrol.cjs`。不要读生成页面/历史。

## 已知问题

`updateCrew` 的警报目标目前只检查 `isRaider`；海盗岛 `isCampPirate` 守军不会让全岛船员进入战斗，只有被贴身攻击的船员会在 `updateCampPirateGuard` 里被临时改成 `fight`，其它船员继续采集/闲逛。因此船员与海盗接战后不会进入战备状态，只会继续收集资源。

## 目标

- 当前岛出现敌对的 `isCampPirate` 守军或 `isRaider` 登岛海盗（进入战斗/警戒）时，**所有可行动船员**（非 hidden/aboard/down/injured/已撤离）应停止采集、待命和闲逛，进入现有战斗/战备状态，选择可攻击的敌对海盗目标并作战；不能只让被贴身命中的那个人还手。
- 有武器者沿用现有近战/远程攻击逻辑与射程；无武器者按现有空手规则。不要新增武器/技能或改变伤害。
- 已经背着资源的船员不要丢失资源：可以带着 carry 进入战斗，战后沿用现有 `finishCombat` 回船交付逻辑；但不得继续开始新的采集、拾取或闲逛。海盗威胁解除后恢复正常工作。
- 目标选择优先当前正在交战/最近的海盗单位；没有可达目标时保持战备/等待，不追入水面（配合 P1 的陆上约束）。
- 该逻辑应覆盖海盗岛守军以及后续 P4 的瞭望塔火枪手（如果它们使用同一 pirate 标记），不要只按 `campBuildings` 特判。
- 不改采集速度、资源产出、海盗数值、普通野兽/海怪 AI 或存档。不要把全体船员永久改状态；只在实际海盗威胁期间生效。

## 非目标

- 不改海盗守军自己的 AI、攻击、血量或刷新（除为警报目标暴露必要的字段）。
- 不新增 UI 面板、快捷键或“战备”存档字段；可复用现有 `fight`/待命状态。
- 不重写寻路系统；P1 负责海盗不穿内海，本任务只保证船员能响应和参战。

## 验收

- 海盗岛上多个船员正在采集/待命时，任一守军进入战斗后，所有可行动船员都离开采集并进入战斗；不会有人继续 `gather`。
- 船员能攻击海盗目标，目标死亡/全部清剿后恢复原先工作流程；携带资源不丢失。
- 被贴身的船员与其它船员均有响应；无海盗时现有采集/巡逻/生产不回归。
- 三视口无 console 错误；`camp`、`crew-land`、`patrol`、`production` 不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs camp crew-land patrol production
node scripts/build.mjs --check
```

在 `camp.cjs` 补真实场景：非船长船员处于 gather/wait，守军 aggro 后更新若干帧，断言所有可行动者进入 fight、停止采集，清剿后恢复；至少覆盖一个空闲船员和一个被直接攻击船员。不要只做静态检查。

## 交付报告

只写：分支/提交、改动文件、测试结果、遗留风险。
