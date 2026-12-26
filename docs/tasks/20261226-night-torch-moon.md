# P1：船员夜间手持火把与月光优化

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/economy/calendar.js`、`src/render/scene.js`、`src/render/sea.js`、`src/render/crew.js`、`src/render/production.js`、`src/render/defenders.js`、`src/crew/work.js`、`src/ui/hud.js`；测试 `daylight.cjs`、`crew-land.cjs`、`production.cjs`；新增 `night-light.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`drawCrew` 只在 `st==='gather'` 时画一小团火把光，没有手持火把；夜间基本是统一的深蓝暗幕，`sceneDaylight` 没有月相/月光方向和冷色高光。玩家看不到船员在赶路/出工/岛上作业时真正举着火把。

## 目标

- 夜间出工或行走的普通船员必须手持可见的小火把和火光（右手/空手位置，不能挡住脸、武器、资源包），主船队船员、驻守/生产小人共用同一火把图层；夜间战斗/持武器时仍优先显示武器，围火休息、候船、上船后不举。是否显示仍受现有 `torchMode`、`isNight()`、木材>0 与现有工作状态门控；**不改变木材计时和消耗**。
- 在现有昼夜光照上加月光：按天数/`dayTime` 得到确定性月位/月相，晴朗夜有冷蓝方向光、月光下的轮廓高光/长影、海面银色反光带和浅色浪尖；阴雨/云层遮住月光。保持俯视像素海图，不新增天空/月盘/外链素材；夜间仍能看清但明显暗于白天，火堆/窗户暖光与月光层次分开。
- 不改变夜间工作规则、夜长、天气、资源、战斗数值、火把木材消耗；火把/月光不能造成明显性能回归。

## 验收

- 开启火把、有木材的夜晚，出工与行走船员手上有火把、火光跟随；关火把、缺木材、休息/围火/上船不显示；白天不显示。驻守/生产小人夜间出工同样可见。现有围火和挖矿动作不遮挡。
- 晴朗夜月色/海面反光可见，阴雨夜转为柔和漫射；月亮方向与白天日光方向有合理区别；三视口帧率与新 case 稳定，无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs night-light daylight crew-land production
node scripts/build.mjs --check
```

新增 `night-light`：推进到夜晚，分别覆盖火把开/关、木材有/无、行走/采集/围火/战斗与驻守生产小人；并检查月光在晴天/阴雨下的差异与方向。不要只断言一个颜色常量。

## 交付报告

只写：分支/提交、改动文件、火把显示门控、月光实现方式、测试结果、遗留风险。
