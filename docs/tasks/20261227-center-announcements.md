# P3：潮讯/幕名改为居中黑底报幕

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/index.template.html`、`src/styles.css`、`src/ui/hud.js`、`src/ui/journal.js`、`src/world/events.js`、`src/economy/calendar.js`、`src/core/state.js`、`src/save/persistence.js`、`src/core/loop.js`；测试 `journal.cjs`、`migration.cjs`、`tab-nav.cjs`、`tutorial-gather.cjs`、`controls.cjs`；新增 `center-title.cjs`。不要读旧任务单、生成页面或历史。

## 现状

HUD 用静态标签显示“第一幕·余潮”和“黑帆的阴影”；幕变化走 `toast`，潮讯在 HUD/日历横幅中常驻。用户要求删除这类报幕，在第一次需要出现时改为画面正中的黑底大提示。

## 目标

- 删除顶部 HUD 的幕名/潮讯常驻条目、日历/事件横幅中的潮讯拼接和幕变化 toast；改为**中心报幕**：
  - 幕首次抵达（`evAct` 变化）显示幕名 + 副标题；新一天的 `rollOmen()` 选出潮讯时显示潮讯图标 + 名称（“黑帆的阴影”等）。同一幕/同一天只显示一次，持久保存已展示标记；读档/刷新不重复。
  - 中心提示黑底、大字号、居中（可加暗金边/淡化全屏暗幕），明显大于普通 toast，占据主要视线；内容清晰，不盖住/不依赖已有 HUD 状态。
  - 淡入后停留数秒再自动淡出；**完全显现后**鼠标左键/触屏点击可提前淡出，未完全显现的点击不提前关闭且不能点穿到开炮/移动 UI。关闭后不重复；排队时不叠两条。
  - 标题提示不得和教程/现有引导/首次板块引导同时抢占；教程/模态/战斗结算等期间排队，安全后再显示。不得暂停/阻塞战斗或改变游戏数值。
  - 旧档不补放历史幕/历史潮讯（标记当前为已见）；新档首次幕/当日新潮讯按上述规则显示。
- 保留普通战斗/操作/系统即时 `banner`（漏水、升级、事件选项等）原有行为；只替换被用户点名的幕名、潮讯这类常驻/报幕信息。移除 P2 已无用的 HUD 元素时不要留下空节点/更新错误。
- 不改 `OMENS`/`STORY_ACTS` 数据、事件权重/触发、潮讯日序、幕解锁或任何玩法；不新增外链素材。

## 验收

- 新游戏/旧档/读档/跨天后，幕与潮讯每条只居中弹出一次；黑底大提示淡入淡出正常，完全显现后左键/触屏可提前关，早点击不穿透；队列表述不叠、不与教程/首次引导冲突；普通即时提示仍工作。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs center-title tab-nav journal migration controls tutorial-gather
node scripts/build.mjs --check
```

新增 `center-title`：真实推进日期/切换幕，检查中心元素、淡入淡出、左键时序、不误开炮、刷新不重复、旧档补丁；同时确认普通 banner 不被误删。不要只断言 `omenInfo` 删除。

## 交付报告

只写：分支/提交、改动文件、触发/去重/输入规则、测试结果、遗留风险。
