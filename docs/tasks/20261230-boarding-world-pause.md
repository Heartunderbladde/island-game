# P1：接舷战期间外部世界暂停（海怪等不能趁接舷打船）

- 日期：2026-12-30
- 实现：Codex
- 读取范围：`src/core/loop.js`（`boarding` 早退、world update 顺序）、`src/combat/boarding.js`（`startBoarding`/`updateBoarding`/`endBoarding`、atSea）、`src/combat/monsters.js`（`updateMonster`/怪物对船判定，只读）、`src/world/navigation.js`（船/自动航行）、`src/combat/pirates.js`/`skills.js`、`src/render/scene.js`/`scene` 绘制入口；测试 `boarding.cjs`、`guardian-legacy.cjs`、`cave*.cjs`、`controls.cjs`、`migration.cjs`；新增 `boarding-world-pause.cjs`。不要读旧任务单、生成页面或历史。

## 现状（用户 debug）

海上普通接舷战斗进行时，外部的海怪/世界时间仍在推进，海怪还能攻击船体；用户要求接舷时外部时间静止。

## 目标

- 当 `boarding` 活动（普通海上接舷，以及既有洞穴/守卫接舷）时，**只推进接舷自身**：战斗/结果倒计时、接舷角色动画/弹道/指令/UI、必要 SFX；外部世界全部暂停：主角船移动/自动航行、世界时间/日期、食物水消耗、天气、海盗/海怪/货船 AI、海怪技能/弹道/区域/风暴、船体耐久与资源、船员/驻守/建筑/生产、事件/海豹/引导/研究/污染等。接舷结束（含结果 UI 关闭）后从暂停处继续，不补算时间/tick、不重复调用；不能暂停接舷自身导致卡死。
- 普通 `boarding` 与 `boarding.cave`/caveRun 统一门控，放在现有 `over`/`partyDialog` 之后、世界更新之前；不改变洞穴战斗、守卫结算、海盗接舷胜负/奖励/受伤、输入/退出流程、存档键、BGM/演出。接舷期间海怪不能对船体造成伤害/判定/技能命中；海怪状态/位置/冷却保持原值；海盗/其它外部对象保持；接舷结束后怪物不会因暂停期间时间积累而瞬间爆发。
- 需要保留必要的渲染/镜头/静态世界（drawBoarding）和 UI；测试用真实普通海上接舷+存在海怪的场景确认外时停。不得用全局 `paused` 让接舷自身也不动。旧档/三视口/触屏/离线。

## 验收

- 触发普通接舷且有海怪/海盗/时间/资源变化：接舷期间上述外部值不变、海怪不伤船；接舷战斗/结果仍正常；结束后外部从原值继续且无时间跳跃；洞穴/守卫接舷不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs boarding-world-pause pirates boss-balance combat-casualties guardian-legacy cave controls migration
node scripts/build.mjs --check
```

新增 `boarding-world-pause`：真实构造接舷+海怪/计时，推进几秒比较 world 与 boarding 值，结束后恢复；不要只断言 `loop` 里有 `if(boarding)return`。

## 交付报告

只写：分支/提交、改动文件、暂停范围/接舷自身/恢复/测试结果、遗留风险。
