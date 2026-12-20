# 海岛小船 · 交接说明（Kimi Code 版，最新）

- 项目文件：`C:\Users\1\island-game\index.html`（单文件 HTML/Canvas 游戏，无构建、双击即玩）
- 仓库：https://github.com/Heartunderbladde/island-game （分支 `main`，tag 管理可回退版本）
- 在线试玩（GitHub Pages，main 根目录自动部署）：**https://heartunderbladde.github.io/island-game/**
- 当前最新 tag：**v2.3**（`main` 与 tag 均已推送）
- 日期：2026-12-20
- 历史：Kimi 初版 → DeepSeek 接手（装备/货船武装/宝箱分级/美术，见其 HANDOFF 旧版已不保留）→ Kimi 继续（本版）

## 版本线

- `v1.0`：Kimi 早期版（日历/天气/海怪四族/战利品/手动瞄准炮）。备份文件 `index.before-deepseek-20261220.html`（已被 .gitignore 忽略，仅供参考）。
- `v2.0`：DeepSeek 接手版 + Kimi 追加（初始2人+留守/滚轮缩放/昼夜渐变/火把开关/海盗放弃/建造动画）。
- `v2.1`：**修复"船上0人死局"**——见下。

## v2.3 内容
- 建筑等级体系：5种生产建筑按人口解锁（伐木5/石材10/纤维15/牧场20/蒸馏25），铁匠铺30/船坞35/武器铺40人口解锁；建筑可升4级（L1→L2×2、→L3×4、→L4×6造价，速率=基础间隔÷等级，外观随等级放大+烟囱+满级金光+等级星）；停靠面板已建建筑行内升级按钮。

## v2.2 内容
- 白天≈夜晚2倍（isNight 阈值 0.72）；开局资源全给（20木/10石/10纤/15食/15水）；留守船员消耗减半（consume 用 eff=activeCrew()-0.5 累加器）；HUD 最近岛屿方向+距离（navInfo）；右键/中键拖动平移视角（pan，松手缓回船位）。

## v2.1 修复内容（用户报障）

现象：玩家开局 2 人 + 1 人驻守，被雷劈死 1 人后船上 0 人，永久卡死。
根因：`activeCrew() = crewCount() - totalGarrison()` 可减到 0；雷劈与货船沉没两条减员路径都没保底。
修复：
- 新增 `crewDied(n)`（所有减员走这里）+ `rescueCaptain()`：`activeCrew() < 1` 时自动从任意岛屿撤回 1 名驻守并弹横幅。
- `spawnCrew()` 开头、`load()` 末尾都调用 `rescueCaptain()`——**旧死局存档加载时自动自愈**。
- 验证脚本输出：减员前 `crew=2 active=1 garrison=1` → 减员后 `crew=1 active=1 garrison=0`。

## 工作方式约定（重要）

- **测试**：用 Node + DOM 桩跑端到端逻辑测试（此前各轮 `test.js` 模式：提取 `<script>` → 注入桩 `document/requestAnimationFrame/localStorage` → eval 脚本+测试尾声 → 驱动 raf 帧）。随机性断言要设容差或固定状态（曾踩坑：货船靠港浮点、消耗类资源断言、野兽随机骚扰干扰采集断言）。
- **提交**：每完成一轮可独立回退的改动 → `git commit` + `git tag vX.Y` + `git push origin main vX.Y`。远程：https://github.com/Heartunderbladde/island-game （本机 credential helper 有凭据，直接可 push）。
- **浏览器验证**：内置浏览器工具可开 `http://localhost:8137/index.html`（本地静态服务器，`python/node http.server` 或后台 node 一行）截图验证渲染；也可用文件双击打开。

## 系统现状速查（都在 index.html 单文件里）

- 资源/建造：5 种基础资源无上限；建筑（伐木/石材/纤维/牧场/蒸馏）已放开每岛上限；船坞→货船航线（造价含炮材，自动开炮/耗木修漏水/沉没通报）。
- 船员：初始 2 人，第 1 人**留守船上**（aboard 标记，操船/免野兽/不参与采集探索）；人数上限 100（5/20 级两档高价）。雷暴可致死（按前一档价格重招）。
- 战斗：手动鼠标瞄准开炮（空格/左键）；敌弹可走位躲避；海盗三档体型且**追 70 秒自动放弃**；四种命名海怪按海域刷新掉专属战利品，集齐 4 件唤醒最终 Boss「深渊之主」（1200 血）。
- 装备：按 G 打开装备面板；剑/火枪/护甲 5 档稀有度带发光粒子；铁匠铺/武器铺三档锻造；宝箱分基础/中级/高级（掉率与稀有度上限不同）。
- 时间：日历（第 X 天跨天总结+升级奖励）+ 昼夜渐变 + 天气（晴/顺风/逆风/雨/雷暴）+ 夜间火把（HUD「🌙出工」开关，开启时全队每 15 秒耗 1 木）。
- 视图：滚轮缩放 0.5×~2.5×（viewScale/viewW()/viewH()，渲染层统一 ctx.scale）。
- 音效：SFX 合成音全套 + Boss 战循环低音；`SFX.files` 预留真实音频替换位。

## 注意事项 / 坑

- `goal` 等 `let` 声明的变量若被 `load()` 引用，声明必须在使用之前（TDZ 教训）。
- 大岛屿上船员走路时间长，测试里采集断言要么传送到目标点、要么拉长窗口并屏蔽野兽（hp=0 + respawnT=999）。
- 断言资源总量时要排除自然消耗（吃/喝）与拾取掉落物的干扰。
- 货船靠港判定必须用 `d > stop + 0.5`（浮点卡死教训）。
