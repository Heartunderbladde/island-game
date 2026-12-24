# 海岛小船 · Codex 接管

## 2026-12-24 岛上巡逻、建筑维修与主船修复

- `src/crew/garrison.js` 按可用生产工位分配人员。巡逻员全岛索敌，登岛海盗触发全员增援。驻守者沿用原有战斗状态，设备、岛屿和情报面板显示实际分工。
- `src/crew/maintenance.js` 每岛一次安排一名驻守者取料、搬运和维修，优先选择材料够用且耐久比例最低的建筑。实际结算在完工时进行，先扣库存再扣主船。读档按耐久重新派工，不用保存途中状态。
- `src/economy/items.js` 统一木材和修理包操作。主船不再脱战回血。升级船体后按 `maxHp()` 回满并堵漏，移除船甲后也会检查耐久上限。
- 运行 `node tests/game.cjs patrol maintenance hull-repair` 检查岗位变动、自动清敌、巡逻路线、材料扣除、维修中断和主船修复。

## 2026-12-24 挥砍、捕鱼场、驻守动画与研发修复

- 船长刀剑攻击使用前方扇区，一次出手只结算一次。刀光持续 0.26 秒。空手和火枪保持原判定。
- 捕鱼场沿用存档键 `ranch`。资源点分布类型和数量保持不变，读档时按旧坐标匹配建筑，再迁到水边。生产建筑使用真实驻守人员轮岗，动画集中在 `src/render/production.js`，原生产计时和运输规则不变。
- 首项研究「框架营造」跟随实验室的人口门槛，蓝图和进阶引导显示缺少的数量。测试命令为 `node tests/game.cjs captain-swing production research farm migration`。

## 2026-12-24 新手教程与采集目标

- 七步教程改为靠岛、停靠、建房、采回 3 木材、采回 3 石料、设置船炮采集目标并安装、出航射靶。教程存档版本为 4，保留已完成的采集步骤。正常回船和集结时交付的材料都计入进度。
- `src/economy/goals.js` 管理单个采集目标。船只升级沿用原键，建筑按类型和升级前等级共享材料清单。测试可运行 `node tests/game.cjs tutorial-gather gather-goals`。

## 2026-12-24 开发基线

- `codex/takeover` 从 `eed5d18` 接管。已移植海盗据点、资源点和农场，合入陆兽音乐判定、船炮与道具、七步教程、开局补给、建筑分组和普通洞穴。旧的两个未提交工作区保留原状。
- 从 `src/` 修改代码，按 README 构建并运行浏览器回归。发布页仍是根目录 `index.html`，完整离线版由 `node scripts/build.mjs --offline` 生成。仅在开发与测试时需要 Node。首次拆分前后根页面的 Git 对象均为 `8b05cc3a8a2bd2c9810fb36d7c1d3a75b637a38e`。
- 存档仍用原键。新增字段在 `src/save/persistence.js` 兼容旧值。初始化顺序集中在 `src/core/bootstrap.js`。事件、建筑、里程碑等声明完成后才读档，避免恢复到一半遇到未初始化变量。测试默认使用独立浏览器上下文。
- 航海任务以 `state.questsDone` 记录已结算进度，守卫击杀和岛主击杀在 `state.stats` 累计。读档与日志截断均不会重复领取。科技研究门槛照旧，建造实验室门槛为 10 人。全员按原有岗位索引分配装备。接舷和洞穴共用 `src/combat/targeting.js`。
- 默认页和离线版采用两只海域守卫（巨章、利维坦）和两座守卫洞穴（海蛇、巨蟹）。`BOSS_PREVIEW` 只隔离旧预览的存档和地图种子。四枚密钥沿用原 ID，旧档已击败的守卫直接封印。选队与洞穴战暂停外部世界，45 秒内需清掉守卫和两名随从，全队倒下或超时只减速 10 秒，可立即重试。
- 读档后、生成资源点前安放洞口。优先选没有普通洞穴的岛，空岛不足时保留普通洞口与原探索状态。任务按实际岛址指路。`node tests/game.cjs guardians guardian-legacy` 覆盖默认入口和旧档，种子 75 可复现同岛双洞口。
- 本次只交付工作分支，不自动打标签或发布 main。以下是历史记录，旧版开发、提交与部署说明仅供追溯。

### 接管提交与验收

| 范围 | 提交 | 主要模块 |
| --- | --- | --- |
| 黑帆据点、资源点、农场、陆兽音乐 | `bcc3e39`、`5fd3dd2`、`79fb816` | `world/camps`、`combat/camps`、`economy/sites`、`audio/playback` |
| 船炮与消耗品、教程、开局、建筑、洞穴 | `af54afe`、`02bb0a6`、`7bfff48`、`738c1b7`、`a8c5bb7` | `core/stats`、`ui/gear`、`ui/tutorial`、`core/state`、`ui/dock`、`world/caves` |
| 开发源码与发布构建 | `333c775` | `src/scripts.txt`、`scripts/build.mjs`、`tests/game.cjs` |
| 日志、配装、接舷、洞穴预览 | `b3d7f75`、`86b1504`、`8eb9543`、`eff964b` | `world/quests`、`crew/equipment`、`combat/boarding`、`combat/guardian-caves` |

浏览器测试使用 Chrome 独立上下文，桌面 1280×720、2048×1152，触控模拟 390×844。部分场景直接注入测试资源、战斗对象和旧档字段来验证边界，未进行全流程长时间平衡测试。音频仅验证战斗触发逻辑与本地打包。截图位于 `ui-audit/`。

## 历史交接记录（截至 v4.7.1）

- 项目文件：`C:\Users\1\island-game\index.html`（单文件 HTML/Canvas 游戏，无构建、双击即玩）
- 仓库：https://github.com/Heartunderbladde/island-game （分支 `main`，tag 管理可回退版本）
- 在线试玩（GitHub Pages，main 根目录自动部署）：**https://heartunderbladde.github.io/island-game/**
- 下一阶段设计：`DESIGN_EVENTS.md`（事件导演 / 潮讯 / 里程碑激励 / 挑战与机遇事件，v2.8–v3.0）
- 当前最新 tag：**v4.7.1**（`main` 与 tag 均已推送）
- 日期：2026-12-23
- 历史：Kimi 初版 → DeepSeek 接手（装备/货船武装/宝箱分级/美术）→ Kimi 继续（v2.1–v2.4）→ DeepSeek 修复与平衡（v2.5–v2.6）→ Kimi Code（v2.7、v3.3 UI、v3.5–v3.10）

## v4.7.1 资源造价标签去掉「缺 N」后缀
- 用户反馈：建造房屋等资源不够时，不需要在后面写缺多少，只要红色的 `当前/需求` 即可，其它都一样不要标注缺多少
- 仅改 `reqChips(cost)`（`index.html:3089`）一个函数：不足分支由 `'缺 ' + (need - cur)` 改为不输出后缀（`' ✓'` 只在充足时输出，同时去掉不足时尾部多余空格）。统一作用于居民房屋/全部建筑建造、废墟修复、船只建造、铁匠/武器铺、船升级与蓝图研究造价标签。红色 `.chip.bad`（字色 `rgb(255,143,143)`）与充足绿色 `.chip.ok` 的 `✓`、样式完全不变；人口标签 `popChip`、研究失败原因文字 `researchBlockReason`、饥饿缺水警告等非资源标签均未动
- 实测真实浏览器（PC `desktop-1920` 非触屏 6/6 PASS、iPhone 12 Pro 触屏 6/6 PASS）：木材 `state.res.wood=5`（需 18）时房屋卡芯片为 `chip bad`、文本严格为「木材 5 / 18」、不含「缺」，充足石/纤仍为「石料 10 / 6 ✓」「纤维 20 / 8 ✓」；整个停靠面板与蓝图面板均匹配不到 `\d+\s*缺\s*\d+`；红绿样式色值区分正常
- 提交为基于 v4.7.0（`6c0b4c4`）的单提交，tag `v4.7.1`，通过 `.api-push.js` 推送并防缓存核对远端 main 与 tag

## v4.7.0 合入小地图一键前往并修复「悬停还是炮管 / 无法一键去岛」
- **根因**：「小地图一键前往（自动航行）」此前只在 `feat/autopilot-chests-telescope` 分支（HEAD `54ad296`，提交 `0e0b125` + `54ad296`），从未合入 `main` 与线上 Pages。main 上 `#mapWrap` 为 `pointer-events:none` 且无小地图点击处理，鼠标放小地图上等同于放在海面上：主画布炮管/准星响应、左键点击朝海面开炮。即便在分支内，小地图光标也是 `cursor:crosshair`（瞄准准星视觉），岛屿图标仅 3×3 逻辑像素、吸附容差仅 10 CSS px，靠岸目标只沿船侧一个方位尝试 margin 22–64，全不合法时直接用最后的坏点，容易卡岸重规划 3 次后放弃
- **分支整合（未动原分支与工作树）**：将 `0e0b125` 与 `54ad296` 依次 `git cherry-pick` 到 `main`（v4.6.0 `f38cf23`）。冲突仅：① `renderTechPanel` 滚动保存两边重复实现（保留 HEAD `prevTechScroll`）；② `layoutLabGuidePanel` 取 HEAD v4.4.1 避让布局并把 `intelPanel` 加入 `openEls`，同时 `renderLabGuideUI` 的 `modalId` 列表也加入 `intelPanel`；③ HANDOFF 顶部段落保留双方内容。`54ad296` 只在 HANDOFF 冲突，index 自动合并。发布前 `git reset --soft f38cf23` 连同本修复与文档压成**单个提交、父提交 `f38cf23`** 以便 `.api-push.js` 推送
- **合并衔接核对**：键盘块保持 v4.4.1 `!e.repeat` 包 `E/U/G/T`、v4.6.0 `captainNameModalOpen` 早退与 `isEditableInputTarget`，分支新增方向键/WASD `cancelAutoNav(true)` 位于这些保护之后；`intelPanel` 有 `.panel` 与 `.closeX#intelClose`，被 `panelManager` 自动管理（拖拽、置顶、进 Esc 栈），并在 `closeSingleEscPanel` 增加显式 `intelPanel → closeIntelPanel()` 分支保证 `intelOpen` 标志同步复位（否则 `autoNavPaused` 会卡住后续航线）；`labGuideVisible` 保持 `!intelOpen` 让位
- **小地图一键前往专项修复（本窗口追加）**：
  - CSS `#mapWrap #minimap` 光标 `crosshair` 改为 `pointer` 手型；显式 `#mapNorth,#mapCaption,#mapLegend{pointer-events:none}` 防止角标拦截；`#mapCaption` 文案改为「点岛前往」；`mini.title` 默认说明一键前往操作
  - 新增 `clearMiniAim()` 在 `mini` 的 `pointerenter/pointermove/pointerdown` 调用：`mouse.inside=false; aimActiveT=0; aimFireT=0` 并在拖拽视角时结束 `pan.dragging`，彻底杜绝悬停小地图出现炮管/准星
  - 新增 `miniHover` 与 `findMiniIslandAt`：鼠标悬停实时计算最近岛，画金色高亮圆环与岛名标签（画布内夹紧避免出界/顶角遮挡），`mini.title` 同步显示「点击自动前往『岛名』」；离开小地图清空 hover
  - 点击 `pointerdown`：保留左键/触屏、防止穿透开炮与新手教程拦截提示；吸附容差由 10px 提至 **18 CSS px**，并直接把已识别到的 `miniHover.isl` 作为 `fixedIsland` 传给 `setAutoNavDestination`，点岛必去该岛而不是误落邻近海域
  - `resolveAutoNavTarget` 岛屿靠岸目标兜底：先沿船侧方位试 `[22,30,38,48,60,72]` 外距，找不到可通行水面时绕岛 **24 个方位 × 4 个外距** 取离船最近的可通行靠岸点，`arriveR` 由 26 调为 **30**（保留原船速/航速/碰撞/寻路物理不变）
- **实测（真实浏览器，桌面非触屏模式 1280×720 精确 iframe 22/22、2048×1152 精确 iframe 22/22、手机 390×844 iPhone 预设 5/5，共 49/49 PASS；改标签夹紧后终版 1280 复测再 22/22 PASS；所有 `__errs=[]`）**：
  - 小地图 `pointer-events:auto`、`cursor:pointer`；鼠标从已激活瞄准（`aimActiveT=0.45`）移入小地图后 `mouse.inside=false, aimActiveT=0, aimFireT=0`；含左上角 N、右上角「点岛前往」在内的 5 个采样点 `elementFromPoint` 全部命中 `#minimap`
  - **全部 17 座岛逐个按其小地图像素坐标真实命中点击，17/17 精确锁定对应 `islIdx` 与名称且零炮弹生成**；跟随窗口模式同样锁定目标岛；点提示条可取消；新手教程期间点击不建航线不开炮
  - **全地图 17/17 座岛可达性模拟**（统一外海起点，A* 路径 + 原 `updateBoat` 物理跑模拟）：**17/17 全部自然到达阈值，落点最小距离 28–30px（≤arriveR 30），终点不在任何岛陆地内、无卡死**
  - 望远镜 `researchBlockReason` 无实验室拦截、真实 `startResearch` 精确扣 50木/40石/30纤并完成研究；情报面板被拖拽管理器接管可拖动、内部「前往」按钮关面板并设对应岛航线、与停靠面板重叠时 Esc 只关 intelPanel 且 `intelOpen=false` 不同步残留、不离岸
  - v4.6.0 船长命名弹窗与标签替换仍正常；v4.2 生产解锁顺序、主船放大 L/W 数组、遗物下调数值（7%/+1/8%/8/5%）全部保留；旧档缺 `telescope`/`captainName` 读档正常；非 QoL 的 20 个战斗/移动/研究/集结保护函数源码对比 v4.6.0 **0 改动**
  - 截图 `ui-audit/autonav-fix-pc-1280.png`、`ui-audit/autonav-fix-mobile-390.png` 已目视检查：航线虚线、小地图航线与岛名高亮、「点岛前往」角标与「自动航行 → 目标岛（点此取消）」提示条清晰。另保留分支自带的 10 张 `qol-*.png` 与 3 张 `relic-*.png`。临时测试服务器/脚本已清理，`.srv.js` 保持未跟踪；下方保留原 QoL 分支交接小节供追溯

## v4.6.0 新手教程右键/中键拖拽介绍 + 船长命名弹窗
- **需求来源**：用户要求在新手教程里加入「中键和右键可以拖拽屏幕」的功能介绍，并在完成所有新手教程后给一个文本输入框让玩家给船长取名字、把船长替换为取的名字。本窗口直接在 `main`（v4.5.0 `2c48870`）上实现，无外部依赖、不新增存档键
- **教程内拖拽介绍（保持 6 步与索引 0..5 不变，避免旧档迁移风险）**：
  - 第 1 步（`step=0`，进度标识仍为 `1/6`）`TUTORIAL_TEXT[0]` 改为「用 WASD / 方向键把船开到最近的小岛；按住鼠标右键或中键拖动可临时平移屏幕，松手后缓回船位」；手机 `mobileTips[0]` 同步提示电脑端右键/中键操作
  - 复用现有 `pan` 平移实现（canvas `mousedown` 非左键即右键/中键设 `pan.dragging=true`、window `mousemove` 用 `movementX/Y` 改 `pan.x/y`、松手回正）：在 mousemove 拖拽时设运行时 `tutorial.panTried=true`（不写入存档），`updateTutorialUI` sig 加入 `panTried`，第 1 步进度行实时显示「可按住右键或中键试拖屏幕 · 开船靠近小岛继续」或「✓ 已体验右键/中键拖拽平移（松手后缓回船位）」；试拖不是强制卡步条件，直接开船靠岛照常推进 2/6
- **船长命名**：
  - 新增 `state.captainName`（默认 `''`，空串表示默认「船长」）与 `state.captainNamePrompted`（默认 false），两者写入原 `save()` JSON 并在 `load()` 恢复（旧档缺字段安全初始化且不自动弹窗）；不新增 localStorage 存档键
  - 弹窗 DOM `#captainNameBackdrop` / `#captainNamePanel`（非 `.panel` 类，不进 `panelManager` 拖拽/Esc 栈），fixed 居中 `z-index:1900/1901`，输入框 `maxlength=12`、移动端字号 16px（防 iOS 聚焦缩放）；按钮「确认名字」（`#captainNameOk`）与「以后再说」（`#captainNameLater`），输入框回车确认、Esc 或窗口 Esc 关闭弹窗
  - `finishTutorial(skipped)` 末尾在 `!state.captainNamePrompted` 时调用 `openCaptainNameModal(false)`：自然完成与跳过都会弹一次；打开时调用 `resetInputState()` 防按住方向键继续走船、清除 `pan.dragging`、延迟自动聚焦并选中输入框；关闭时 blur 输入框并保存、重绘装备面板
  - 键盘隔离：全局 window keydown 最前面增加 `if(captainNameModalOpen){ Esc 则关命名框; return; }`，输入框自身 keydown 也 `stopPropagation()` 并处理 Enter/Esc；加上 v4.4.1 `isEditableInputTarget` 保护，打字 WASD/空格/方向键/E/U 均不影响船或面板，Esc 也不会穿透触发 `closeTopLayerByEsc` 关掉底层其它面板
  - 清洗与显示：`sanitizeCaptainName` 先去除 `<...>` 标签再去残余尖括号与控制字符、`trim`、截断 12 字；`captainDisplayName()` 返回 `state.captainName || '船长'`；`drawBoat` 船下 `worldLabel` 改用 `captainDisplayName()` 替换原「船长」；`renderGearPanel` 首行 `<b>` 与 `<option value="0">` 改用 `escapeCaptainHtml(captainDisplayName())` 并加入 `gearSig`，船长行尾新增小按钮 `data-renamecap`（点击 `openCaptainNameModal(true)` 预填当前名字随时重改）

### 实测与验收（真实浏览器，47/47 断言全过，所有 `__errs=[]`）
- PC **1280×720 非 mobileMode 精确视口 `part=tut` 30/30 PASS**：第 1 步 `1/6` 文本含右键/中键与拖动平移介绍；真实 DOM `MouseEvent` 右键和中键 `mousedown(button 2/1)`+`mousemove(movementX/Y)`+`mouseup` 使 `pan.x/y` 改变、松手 `pan.dragging=false`、`boat.x/y` 不变、`panTried=true` 且进度行变「已体验」、步数仍 `1/6`；完整走完 6 步（靠近岛→真实 E 停靠→未建房堆材料不跳步→真实点击建造首座居民房屋→石料木齐备→升级面板真实点击 `button[data-k="cannon"]` 装炮→E 集结登船自动离岸刷教练浮标→命中浮标）后 `tutorial.done=true` 且命名框弹出、输入框自动聚焦；弹窗内空格不开炮、WASD/方向键不进 `keys`、聚焦与非聚焦 Esc 均只关命名框而底层 `upPanel` 保持打开；标签清洗、Enter 确认更新为「林潮生」、劫持检测 `drawBoat` 的 `worldLabel` 确认绘制「林潮生」且不再绘制「船长」、装备面板 `<b>` 与 `<option value="0">` 均为「林潮生」、点真实「改名」按钮改「阿潮」并即时刷新、写入正常存档 JSON
- **刷新与旧档 `part=reload` 8/8 PASS**：真实页面刷新后从存档恢复「阿潮」、画面标签仍是「阿潮」且不重复弹窗；旧档无 `captainName`/`captainNamePrompted` 回退「船长」且不弹框；旧 `version` 缺失的 5 步存档 `step=4` 正确映射到 6 步索引 5 不越界；`version:2` 6 步旧档 `step=3` 原样保留；跳过教程也弹一次适配文案的命名框，点「以后再说」关闭并保留默认「船长」
- 手机 **390×844（iPhone 12 Pro 预设自动 `mobileMode=true`）`part=mob` 7/7 PASS**：手机文案提示适配；完成教程弹出命名框完整落在视口内（矩形 `19.5,311.9` 到 `370.9,532.1`），输入框字号 16px、遮罩拦截底层触点；点确认设为「小海船长」并写入存档。另用浏览器工具原生 `page.element.fill` 填入「海风」+ `page.element.press_key Enter` 真实键盘确认：弹窗关闭，画面船下标签实拍变为「海风」
- 弹窗关闭后操作恢复 `part=post` **2/2 PASS**（W 键正常移动、空格/`fireCannon` 正常生成炮弹）；25 个受保护函数源码对比 v4.5.0 **0 改动**
- 验收截图随提交保存在 `ui-audit/`：`captain-tutorial-pan-1280.png`（PC 1/6 视角拖拽介绍卡）、`captain-name-modal-mobile-390.png`（手机命名弹窗）、`captain-named-gear-1280.png`（装备面板自定义名「林潮生」与改名按钮）；三张均已目视检查清晰可读。临时测试服务器与脚本已清理，`.srv.js` 保持未跟踪

## v4.5.0 浮层面板可拖拽 + Esc 单层关闭栈整合
- **纯整合分支**：`feat/draggable-panels-esc-stack`（基点 v4.4.0 `7836964`）的单提交 `e622c75` 以 `git cherry-pick` 合入 `main`（v4.4.1 `eca89c3`），初始生成 `88df24f` 后连同本节文档 `--amend` 为单个 `v4.5.0` 提交（父提交仍为 `eca89c3`，满足 `.api-push.js` 单提交快进推送）。冲突仅键盘块一处：保留 v4.4.1 的 `if(!e.repeat)` 包 `E/U/G/T` 与 `isEditableInputTarget`/`resetInputState`，Esc 采用分支的 `e.preventDefault(); if(!e.repeat) closeTopLayerByEsc()`。未移动或覆盖另一窗口的分支/工作树；QoL 分支 `feat/autopilot-chests-telescope`（岛屿情报/自动航行等）尚未合入当前 main，本次未夹带。分支 3 张 `ui-audit/uipanels-*.png` 保留
- **功能结构（`index.html`）**：
  - 新增 `panelManager`（`panelManager.init()`）统一管理 `.panel` 与 `#mMenuPanel`：`dockPanel/eventPanel/upPanel/gearPanel/lorePanel/techPanel/prologuePanel` 加 `.uiDraggable`，拖拽手柄选择器 `h3, .evHead, [data-drag-handle]`（事件卡为 `.evHead`）；排除 `hud/tutorialPanel/labGuidePanel` 不拖拽不进 Esc，`mMenuPanel` 进 Esc 栈但不拖拽；`eventPanel` 可拖拽可置顶但列入 `PANEL_ESC_EXCLUDE` 保持事件交互语义
  - 拖拽：pointerdown 记录起点（排除 button/a/input/select/textarea/label/.closeX），移动超过 3px 才 `applyFixedPos`（inline `!important` 覆盖手机端 `left:50%!important/transform:...!important` 居中规则）并 `setPointerCapture`；pointerup/pointercancel/lostpointercapture 结束；双击标题栏 `resetPosition` 清内联定位并删除该面板已存坐标
  - 位置持久化：独立 `localStorage` 键 `island-panel-pos-v1`，分 `desktop`/`mobile` 两个 mode 键存储，不写游戏存档；打开面板经 MutationObserver `syncItem` 调 `restorePosition` + `bringToFront`；`clampPos` 横向严格限制 `8..vw-w-8`，纵向按标题手柄高度保证手柄完整留在屏幕内可抓回（正文可向下延伸）；window resize/orientationchange 调 `clampVisible`
  - 置顶与 z：按下任意位置 `bringToFront` 递增 `zTop`（超 900 归一化），`syncGuideZ()` 令 `labGuidePanel` 始终在最高面板之上（v4.4.1 的 `pointer-events:none` 不变）；`updateDockPanel/renderUpPanel/renderGearPanel/renderTechPanel` 非 force 刷新在 `_uiPointerDown` 按住期间跳过避免拖动/点击中断
  - Esc 栈与单关：`escCandidates()` 按计算样式 z-index 再按 `_uiTopSeq` 排序，`closeTopLayerByEsc()` 只关最后一个；`closeSingleEscPanel` 分别同步 `upOpen/gearOpen/techOpen/loreOpen`、停靠面板 `dockInteractT=3` 不离岸（Tab 可重开）、序章走 `closePrologue()`、手机菜单走 `closeMobileMenu()`；`dockClose` 从 `closePanels()` 改为 `closeSingleEscPanel(dockPanel)`（其余 `upClose/gearClose/techClose/loreClose` 原本就调自身 toggle 只关自己）；原 `closePanels()` 全关保留给 `startRally`（E 起航集结）等流程
- **合并后验收（真实浏览器，全部 `__errs=[]`，保护函数源码对比 `eca89c3` 为 0 改动）**：
  - PC **1280×720** 与 **2048×1152**（iframe 内精确 `innerWidth/innerHeight` 断言通过）各 **67/67 PASS**：7 面板各自标题拖拽精确位移、localStorage 独立键记录、极端拖拽后横向不越界且标题手柄完整在视口内、双击标题复位清缓存、PointerType=touch 在 PC 也生效、关闭按钮按下移动不启动拖拽、`upClose/gearClose` 只关自己、内容 `scrollTop` 正常、序章拖拽后继续翻页且 Esc 关序章进入正常状态、点击靠下面板置顶后 Esc 先关它且不离岸、Tab 重开停靠面板、repeat Esc 不连关、5 面板重叠按层序每次 Esc 精确只关 1 个（顺序 `up→lore→gear→tech→dock`）、真实 `trader` 事件卡 `.evHead` 拖拽与置顶后 Esc 不关事件卡、真实 `.evChoice` 点击执行事件、真实键盘 E 触发集结一次性关掉 dock+up+lore 并自动登船离岸、旧档缺 `labGuide` 正常读档
  - **真实刷新重载** **4/4 PASS**：刷新后 `upPanel` 精确恢复拖拽坐标 `(380,253)`，注入 `left:99999,top:-5000` 脏数据自动钳回 `(472,8)`；**交叉回归** **7/7 PASS**：两首 BGM MP3 Range 206/100B、labGuide 在置顶面板之上且 `pointer-events:none`、与拖拽管理器共存 60 次更新+15 帧不抢手动 `scrollTop`（15→15.2px 亚像素差）、`tutorialPanel` 不进 Esc 栈、`fireCannon` 正常生成炮弹
  - 手机 **390×844**（iPhone 12 Pro 预设自动 `mobileMode=true`）**15/15 PASS**：touch 拖拽 dock/up 精确移动、手柄 `touch-action:none`、mobile 模式位置独立存储、极端拖拽左缘钳在 8px、真实点击 `mMenuBtn` 开菜单后 Esc 只关菜单不离岸、菜单点升级开 upPanel 后触摸拖动与 Esc 单关、按住建造按钮不拖面板且点击正常建成房屋、labGuide 不进 Esc 栈
  - 真实浏览器工具输入验证：`pointerdown` 实测落在标题 `H3`（`clientX=500, clientY=284`）并驱动面板拖拽、松开后 `isDragging` 类正确移除；真实滚轮 `page.visual.scroll` 使 `upPanel.scrollTop` 从 0 增至 80 且面板坐标不动。已目视检查分支 3 张截图（1280 重叠 dock 置顶、390 重叠日志置顶）及合并后实拍截图，文字与关闭按钮清晰可读。临时测试服务器/脚本已清理，`.srv.js` 保持未跟踪

## v4.4.1 整合进阶教程滚动/焦点、配给厨房研究反馈与 Alt+Tab 卡键修复
- **纯整合分支**：`fix/tech-focus-scroll-kitchen-input`（基点 `320b30b`，已被 `7836964` 取代的旧主船提交）的两个提交 `f8f41e6`（主修复+3张截图）与 `91d62c0`（修正蓝图建筑卡 `hasTech(bd.tech)` 传科技 ID 字符串，原分支首版误传科技对象导致恒 false）以 `git cherry-pick` 合入 `main`（v4.4.0 `7836964`）。冲突仅在键盘处理块：HEAD 是 E 单独 `!e.repeat`，分支把 E/U/G/T 统一包进 `if(!e.repeat)`，取分支版本并保留 HEAD 的 Tab/Esc/Space/1/2/3 逻辑。cherry-pick 过程中曾产生中间提交 `5d29e53`/`d3a97aa`，已 `git reset --soft 7836964` 合并为**单个提交、父提交 `7836964`**，满足 `.api-push.js` 单提交快进推送要求。未移动或覆盖另一窗口的分支与工作树；分支自带 3 张 `ui-audit/techbugs-*.png` 保留
- **根因与修复 1（教程每帧抢滚动/遮挡）**：原 `applyLabGuideFocus` 每帧先调 `clearLabGuideFocus()` 把 `labGuideFocusKey` 清空，导致后面的 `labGuideFocusKey !== key` 恒成立，每帧 `scrollTop` 拉回目标卡；`!el` 也清 key；`dockPanel`/`techPanel` 重建 `innerHTML` 丢 `scrollTop`；提示卡本体挡点击。修复：只移除 class 不清 focusKey（目标暂缺时保留 key），仅 `updateLabGuide` 步骤变化 `changed` 时重置 focusKey 与运行时 `labGuideDismissedStep`；两个面板 innerHTML 重绘前后保存/恢复 `scrollTop`；`#labGuidePanel{pointer-events:none}`、内部 button `pointer-events:auto`；`layoutLabGuidePanel` 在 PC/手机都在候选位中避开打开面板与 HUD/海图；新增 `#labGuideClose`（关闭当前步提示，运行时记忆不写档，步骤推进自动恢复）与原「跳过」并存。开局 6 步教程 `tutorialFocusKey` 原本就不每帧重置，实测确认同样不抢手动滚动
- **根因与修复 2（配给厨房 `fieldKitchen` 远航配给路径无反馈）**：参数未改（科技 pop20、木45/食物30/纤20、25s；建筑厨房 pop20、`tech:'fieldKitchen'`、木45/石20/纤20）。原 `startResearch` 对人口/实验室/已有研究/缺料静默 return，按钮 disabled 无原因，蓝图建筑卡未区分科技是否已研究。新增 `researchBlockReason(id)` 返回具体原因，`startResearch` 返回 boolean 且失败 banner 提示「⚠ 无法研究「名称」：原因」+ 重绘；`renderTechPanel` 在研究按钮旁渲染可见 `.techReason` 文字与 title；蓝图建筑卡用 `hasTech(bd.tech)` 显示「已研究「远航配给」」或「需先研究科技「远航配给」」；`updateDockPanel` 厨房卡显示红字「需先研究「远航配给」」与禁用按钮 title
- **根因与修复 3（Alt+Tab 卡方向键）**：keydown 只写 `keys[e.code]=true`，切走收不到 keyup，船还保留残余 `vx/vy`。新增 `resetInputState()`（清空 `keys`、`joyX/joyY=0`、`resetTouchControls()`、`boat.vx=boat.vy=0`），绑定 window `blur`、`pagehide` 和 document `visibilitychange`（`document.hidden`）；新增 `isEditableInputTarget` 跳过 INPUT/TEXTAREA/SELECT/contentEditable，方向键恢复后正常
- **合并后实测（真实浏览器，全部 `__errs=[]`）**：
  - 受保护函数源码对比 `7836964`：`maxSpeed/maxHp/crewDmg/crewSpd/gatherTime/upCost/buy/updateBoat/collideIslands/damageBoat/fireCannon/cannonDmg/cannonCd/drawShip/drawMini/updateRaiders/updateRaiderBuildingAttack/buildingMaxHp/damageBuilding/updateCrew` 等 **0 改动**；`BOAT_HULL_L/W` 22×14→56×28 不变
  - PC **1280×720** A 组（滚动/穿透/布局/进阶完成/跳过/旧档）**26/26 PASS**；B 组（配给厨房全路径+Alt+Tab）**36/36 PASS**
  - PC **2048×1152**（iframe 内 `innerWidth=2048, innerHeight=1152` 断言通过）A 组 **26/26 PASS**、B 组（含真实键盘 Tab 开关面板不离岸、真实 E 键停靠与 E 集结自动离岸）**38/38 PASS**
  - 关键实测数字：首次聚焦后 `dockPanel.scrollTop` 为 917.6，手动设 0 后同步 120 次更新+真实 35 帧 rAF 均保持 0；`techPanel` 首次聚焦 276、手动 0 后 120 次+35 帧保持 0，手动 90.4 保持 0 且重绘后仍 90.4；开局教程高亮滚动 536 后手动 0 保持 0。提示卡文字区 `elementFromPoint` 落到下层画布 `game`；PC/手机提示卡矩形均不重叠打开面板
  - 配给厨房路径逐项验证：无实验室原因「需先建方舟实验室」、缺料「材料不足：食物」、进行中「已有研究：框架营造」、人口10「需人口 20（当前 10）」；满足条件真实点击按钮精确扣 **45木/30食物/20纤**，跑满研究后 `hasTech('fieldKitchen')=true`，蓝图厨房卡变为「已研究「远航配给」」，停靠面板真实点击建成厨房精确扣 **45木/20石/20纤**；未研究时点禁用建造/研究按钮均无效果
  - Alt+Tab：方向键 5 帧位移 +23.85px，分别触发 `blur`/`pagehide`/`visibilitychange(hidden)` 后 `keys` 清空、`vx=vy=0`、再跑 10–15 帧坐标变化 <0.01；恢复后方向键与 keyup 正常；`input` 按键不写入 `keys`；`repeat` U 不切换、首次 U 正常切换、Esc 正常关面板
  - 手机触屏 **390×844 8/8 PASS**（iPhone 12 Pro 预设自动检测 `mobileMode=true`、提示卡在视口内且穿透、与蓝图面板不重叠、研究原因字号 ≥11px、切后台摇杆/触点清零、触屏↔键鼠切换正常）
  - 视觉检查：1280×720（提示卡不挡蓝图面板且高亮金框清晰）、2048×1152、390×844 截图可读，分支 3 张原图已查看核对。临时测试服务器/脚本已清理，`.srv.js` 保持未跟踪

## v4.4.0 主船放大与船长入舱整合 + E 键号角集结登船
- **分支整合**：`feat/boat-size-captain-inside` 的 `0b3e7fc` 经 `git cherry-pick` 无冲突合入（原 cherry-pick 提交 `320b30b`，后连同本节集结功能与文档 `--amend` 合并为单个 `v4.4.0` 提交，父提交为 `1302d09` 以便 API 快进推送）。分支自带 10 张 `ui-audit/boatsize-*.png` 验收图一并保留；分支未移动或覆盖其它工作树
- **主船尺寸与船长入舱**：新增 `BOAT_HULL_L=[22,27,32,37,42,47,52,56]`、`BOAT_HULL_W=[14,16,18,20,22,24,26,28]`（旧 L=`12+hl*3` 即15–36、W=`6+min(hl,6)` 即7–12），统一 `boatHullDims/boatBayMetrics/boatHullPoly/drawBoatCockpitBay/drawBoatHelmRail`；8 级船体与 8 级船帆阶段外观适配更大尺寸重排；船长画在驾驶舱内舵机横杆前、屏幕直立；`drawShip` 货船与建筑绘制不变
- **E 键号角集结（替代原 `toggleDock` 停靠分支直接 `undock()` 瞬收）**：`toggleDock` 停靠时若 `crew` 无 `explore` 船员则调用 `startRally()`，仍保留洞穴探索船员拦截警告；`startRally` 关闭面板、播放 `SFX.rallyHorn()`（C4→E4→G4 铜管双振荡器合成号角，走 sfxGain、受 `pref.sfx` 控制），在岸上落点 `crewLanding` 立起木杆红旗（`flagT` 0.34s 升起+展开+摆动），并用 `worldLabel('集结')` 在旗上方弹出两个字（0.28s 放大回弹、1.6s 渐隐）
- **小跑与扬尘**：岸上船员进入 `st='rally'`，冲刺速度 `crewSpd()*3.5`（基础约 126px/s，为普通 36 的 3.5 倍），先经 `moveTo(...,o)` 寻路到岸上落点再经连续直线末段上船；最短可见时间 0.32s、4.5s 超时兜底保证不卡死；携带 `c.carry` 上船时用 `gainRes` 交付不丢货。移动时每 0.055s 生成脚下圆形灰尘（`rgba(214,217,220,…)` 圆+细描边，0.46s 渐隐扩散）；`drawCrew` 给 `rally` 用 13Hz 快迈腿频率，战斗汉字标签只对 fight/flee 显示故跑步小人头顶无汉字；船员登船设 `aboard=true` 自动隐藏岸上模型，全部登船且 `rally.t>=0.32` 后调用原 `undock()` 自动起航。重复按 E / 长按 `e.repeat` 不重复吹号角（`!e.repeat` + `rally.active` 守卫）；上岸面板/背景刷新保留。手机端集结时右下按钮显示「登船中」并隐藏「岛屿」键。运行时 `rally` 不进存档，旧档兼容
- **开发中发现并修复**：① 初版扬尘误加 `c.reachedLanding` 条件，只有最后上岸短段冒灰，已改为全程移动即扬尘；② 初版 2.7×（97px/s）在跨岛 400px 外船员需 4.5s，提升为 3.5×（126px/s）后常规 1–2 秒、极端 350–430px 也约 2–3.2 秒
- **验收（当前整合后代码真实浏览器）**：
  - 18 个受保护函数源码与 `1302d09` 比对 **0 变化**（maxSpeed/maxHp/crewDmg/crewSpd/gatherTime/upCost/buy/updateBoat/collideIslands/damageBoat/fireCannon/cannonDmg/cannonCd/drawShip/drawMini/islandShorePoint/insideIsland/moveOnLand）
  - PC **1280×720** 与 **2048×1152** 各 21 项共 **42/42 PASS**：L/W 精确且逐级递增、Lv1 明显大于旧15×7；真实 canvas 变换矩阵逐矩形角点检测，Lv8 船长全 72 角度×2 手臂动作共 **16,704/16,704 角点 100% 在船体轮廓内**（含望远镜），Lv7 全过，所有矩形水平竖直（屏幕直立），最大船长包围盒面积/船壳面积仅 **0.173**（<25% 不盖船）；8 级船体和 8 级船帆像素哈希各 **8/8 不同**；漏水蓝点与炮口火光差分 true，真实 `fireCannon` 生成 speed110 炮弹与正常冷却。集结两轮：实测平均冲刺 **125–126px/s**（正常36），单帧最大位移 **2.10px** 无瞬移，耗时 **0.97s/2.08s/2.32s/2.55s**（>0.32 非瞬完且 <4.2），携带货物交付差额精确相等，浅灰圆灰尘 107–331 个，除旗上「集结」外中文船员标签 **0**，号角只响一次（6 振荡器），全部登船后自动 `undock`、旗帜随后淡出、船立即可航行；洞穴探索船员正确拦截且不吹号角、4.5s 超时兜底与二次集结计时重置均通过
  - 手机 **390×844 6/6 PASS**（停靠→关面板→点起航→「登船中」→自动离岸）；教程/劳动力/海盗回归 **4/4 PASS**（40s 采集搬运岛木减少、先房后炮 6 步与 E 集结联动完成、海盗正常追击移动）；v4.1.0 实验室教程、v4.2 解锁顺序、v4.3 两首 CC BY MP3 默认源全部保留；所有套件 `__errs` 均为 `[]`
  - 新鲜实拍已目视检查：1280×720 Lv1 初始船、2048×1152 Lv8 旗舰倾斜航行（船长坐姿在舱内、圣帆/侧翼/标签/阴影清晰）、1280×720 集结中段特写（多名船员分散小跑、浅灰圆灰尘尾迹、红旗、金色「集结」无遮挡、底部进度提示、小人头顶无字）。临时测试脚本与服务器已清理，`.srv.js` 保持未跟踪
## 遗物作用说明补全（用户疑惑「海妖之心」背包不能装备，后续提交）
- 澄清事实：海妖之心是 `RELICS.heart` 被动遗物（自动生效，`cannonCd` 乘 `1 - 0.07*heart`，上限2件，每件船炮冷却 -7%，装船炮后打怪/Boss 都受益），不是 G 背包装备也不是 Boss 密钥（潮汐密钥 `trophies` 才是解锁深渊之主用途）。所有效果数值未改。
- UI 说明改动：新增 `relicEffectSummary` 与 `relicGainText`；U 面板「🏺 遗物（被动宝物 · 拿到即自动生效）」区逐行列出中文合计效果（如 `船炮冷却共 -7%（炮击射速更快，需装有船炮）`），并说明无需 G 装备且区分下方潮汐密钥；G 装备面板顶部加一行提示说明遗物自动生效去 U 看；所有获得遗物的飘字/toast/事件文案改为 `relicGainText`（附名称+效果+自动生效）。
- CDP 真实浏览器 5/5 通过（实测 `cannonCd` 1.6→1.488 自动生效、U/G 文案、手机 390 布局、0 报错），截图 `ui-audit/relic-heart-u-panel-1280.png`、`relic-note-g-panel-1280.png`、`relic-heart-u-panel-mobile.png`。

## 自动航行 / 箱子资源成长 / 望远镜岛屿情报（feat/autopilot-chests-telescope，基于 320b30b）
- **分支与范围**：只在本任务工作树 `C:\Users\1\island-game-qol`、分支 `feat/autopilot-chests-telescope` 修改，未合并 main、未打 tag；保留 v4.3.0 BGM 文件与 `SFX.updateBgm` 驱动、v4.2 生产解锁顺序、船体外观/物理数值。

### 1. 小地图点击自动航行
- **映射**：抽出 `miniView()` 与 `drawMini()` 完全共用（`miniFollow=false` 全图 16000×12000；`miniFollow=true` 2400×1800 窗口），按 `minimap.getBoundingClientRect()` 比例反算世界坐标。监听 `#minimap` `pointerdown`（鼠标左键与触屏通用，`preventDefault`+`stopPropagation`），CSS 给 `#minimap` `pointer-events:auto; cursor:crosshair; touch-action:none`；`#mapWrap` 仍 `pointer-events:none`，`#mapMode` 按钮正常优先点击不触发航线。
- **目标解析**：点中/接近岛屿（半径 `max(o.R, 屏幕10px换算距离)`）取 `islandShorePoint(o, boat.x, boat.y, margin)`（margin 22→64 尝试）保证 `pointBoatClear(tx,ty,12)` 的水面靠岸点，`arriveR=26`；点海面时落点经 `pointBoatClear(...,14)` 校验并就近螺旋修正，不进陆地。纯水面目标 `arriveR=20`。
- **寻路**：200px 网格（80×60=4800 格）一次性惰性生成可通行位图（边距22px），8 向 A*（禁斜穿死角，二叉堆，找不到完全路径时退到最接近目标可达节点），再用 `lineBoatClear`（间隔14px采样）做窗口10点的视线拉直。转向、航速、风力、平滑加减速、`collideIslands` 全部复用原 `updateBoat`：仅在没有手动输入且未暂停时向当前 `wps[wpIdx]` 注入单位方向 `(ix,iy)`。
- **停止与取消**：到达阈值后清空 `autoNav` 并把 `boat.vx/vy` 降至 25% 自动停稳（岛屿提示按 E 停靠但不自动停靠）。`WASD`/方向键 `keydown`、摇杆 `joyX/Y`（阈值0.12）、点提示条 `#autoNavChip` 立即取消。卡住检测：4 秒目标距离未拉近 8px 则重算路径，最多 3 次重规划仍受阻则清零速度可靠停止并提示。
- **不绕过逻辑**：停靠时点图只设航线（提示按 E 起航），`toggleDock` 正常起航后立即生效，绝不自动离港；`upOpen/gearOpen/techOpen/loreOpen/intelOpen`、`tutorial.active`、`state.labGuide.active`、`boarding/over/!story.seen` 时暂停驱动（保留航线，关界面自动继续）；`tutorial.active` 时点击小地图只提示先用摇杆不启动航线；Esc 保持原有 `closePanels` 语义不绑定取消航线。桌面与小地图绘制剩余路径虚线、目标圆环小旗（跟随窗超界时贴边指示）。

### 2. 箱子资源倍率
- `crateResourceMul()`：`g = clamp(threatGrowth(),0,1)`，倍率 `m = 1 + 0.5g + 0.5g²`（平滑二次、封顶 2.0，无指数爆炸）。`spawnCrate` 中 `total = max(baseTotal, round(baseTotal * m))` 仍走原循环抽取 5 种资源（类型分布与原高档保底逻辑不变），`gearChance/relicChance/itemChance/sgearChance` 数值与掷骰顺序相对独立不改；刷新间隔 `crateT`、数量上限 `<3`、寿命全部不动。自然海箱与事件/海盗/Boss 箱共用 `spawnCrate` 统一适用（进度越高所有漂流补给都更丰厚）。

### 3. 望远镜科技与远程岛屿情报
- `TECHS.telescope`：人口 28、费用 `{wood:50, stone:40, fiber:30}`、研究 30 秒（位于人口25与人口30之间），`blueprintList` 人口稳定排序使原 10 项科技相对顺序完全不变。沿用 `startResearch` 实验室 `labPower()>0` 校验与扣费、`updateResearch` 完成写 `research-telescope` 日志与存档；旧档无此键默认未研究。
- 入口：研究后 `updateHUD` 显示 HUD `#btnIntel`（桌面/手机 statusRow 均可见）与手机菜单 `#mIntelMenu[data-mmenu="intel"]`（`mobilePanelAction('intel')` 走原菜单互斥流程）；未研究隐藏且 `toggleIntelPanel` 拦截提示。只读 `#intelPanel`：列出每座岛名、当前停靠/码头标签、驻守人数、在岗/战斗人数、待运 `stock`（整数明细+运输倒计时）、建筑总数/在用/废墟及各类等级摘要、废墟类型与是否可先修（海盗未清提示先清敌）、野兽/登岛海盗/Boss 血量/洞穴冷却、交战状态标签；每 0.5 秒由主循环 `renderIntelPanel(false)` 按签名刷新并保留 `scrollTop`；支持全部/驻守岛/有警报筛选（默认排序：当前停靠→警报→驻守）与「🧭 设为航线前往」联动 `setAutoNavToIsland`。
- 面板兼容：`closePanels`(Esc)、`×`、手机 `#mBackdrop`、`mobileCloseModals`、`mobileModalOpen`、`syncMobileCloseX`、`refreshEventPanel` 均已纳入；与 U/G/T/日志互斥；打开期间 `labGuideVisible()` 返回 false 让进阶教程暂时让位、关闭后自动恢复；桌面 z-index 37（高于 banner30/labGuide36），手机 z-index 56（高于 labGuide55）；`renderTechPanel` 同步保留滚动位置避免玩家下滑找人口28科技时被资源变化拉回顶部。

### 测试
- CDP 驱动真实 Chrome **41 项断言全部通过，0 FAIL**，页面异常 `[]`、资源加载失败 `[]`：桌面 1280×720 与 2048×1152、手机 390×844 与横屏 844×390；真实鼠标/触摸点地图两种模式、点击 `mapMode` 不误触、跨岛绕行（实测 55–87s 模拟到达、距目标 25–26px、0 次上岸）、手动键/摇杆/提示条取消、停靠记航线 E 起航生效、三类暂停与恢复、箱子各 400 个统计（基础箱早期均值 8.49、中期比值 1.41、后期比值 2.00，最低件数不降低，拾取入账=loot 总和且浮字一致）、研究门槛/扣费/写日志/蓝图顺序、情报远程读取与 14→77→91 实时自动刷新、滚动保留、筛选、Esc/×/互斥/背景关闭、科技存档与旧档兼容。
- 截图：`ui-audit/qol-autopilot-1280.png`、`qol-intel-1280.png`、`qol-tech-telescope-1280.png`、`qol-intel-2048.png`、`qol-mobile-intel-390.png`、`qol-mobile-autopilot-390.png`、`qol-mobile-intel-landscape.png`（已人工逐张检查无遮挡、汉字清晰）。临时测试脚本已删除。


## v4.3.0 正版授权原声日常/战斗 BGM（CC BY 4.0 原样使用）
- 用户原希望从 B 站扒《原神》蒙德日常与战斗原曲直接发布；因公开 GitHub/Pages 分发受版权保护音频不可授权，明确说明后由用户在选项中选择“找可再分发的正版授权曲”。最终从 incompetech 官方选择两首 **CC BY 4.0** 曲目并原字节下载（未剪辑/转码，官方 Content-Length 与字节数一致，MP3 320kbps 44.1kHz 立体声）：
  - 日常 `audio/mondstadt-daily.mp3` = **Pippin the Hunchback**（ISRC `USUAN1400005`，3:13，Guitar/Lute/Flute/Drums，官方标注 Loopable）：7,732,382 字节，SHA-256 `9cec8fe9f934f2e50f8137484e2456691e26fee31815ff851df8a9660f94f539`
  - 战斗 `audio/mondstadt-combat.mp3` = **Five Armies**（ISRC `USUAN1100875`，2:36，弦乐/圆号/小号/木管/打击乐管弦战曲）：6,235,982 字节，SHA-256 `f56746c90756db04675a80ebd29e22253177a6fcc16f56602da62af9eae8d733`
- CC BY 4.0 要求已落实：新建 `audio/CREDITS.md`（作者、ISRC、官方详情页与 MP3 直链、许可证链接 `https://creativecommons.org/licenses/by/4.0/`、完整英文署名块、文件大小与 SHA-256、未修改声明）；游戏内 `renderLore()` 在 `#worldAppendix` 末尾加入音乐署名卡，`#prologueAppendix` 仍为日志最后一项；README 技术说明同步更新
- 播放接入 `SFX`：`devAudio` 默认源改为 `audio/mondstadt-daily.mp3`（`loop=true`、`devBgmVol=0.45`），监听 `error` 一次性回退旧 `audio/dev-bgm.mp3`（旧文件保留不删）。重写 `combatBgm(on, instant)` 驱动懒创建的 `cbAudio`（`audio/mondstadt-combat.mp3`，loop），目标音量 `clamp(cbTargetGain/3.2*0.68,0,0.68)` 每帧平滑逼近，脱战按线性速率淡出（约0.5秒）再 `pause()` 归零；复用原 `updateBgm` 的 `prox>0.02` 交叉淡化、日常压音、Boss 岛优先、音乐偏好关闭即时双停、切后台/沉船硬暂停。原 Web Audio 合成器函数（`scheduleCombatStep`/`cbBus` 等）保留不删但默认不再启动，`cbTimer` 防御性清理
- 实测（本地支持 HTTP Range 的临时服务器 + 真实浏览器 `page.element.click` 用户手势）：手势前 5/5 与播放阶段 **8/8 全 PASS**，错误监听 `[]`。206 字节范围请求与字节数正确；元数据时长实测日常 **193.19s**、战斗 **155.79s** 与官方一致；日常实播 `paused=false, loop=true, vol=0.45`；远战 prox0.15 时战斗曲播放 `vol=0.102` 且日常压至 `0.356`（`cbTimer===null` 未启合成器）；近战 prox1 战斗升到 `0.68`、日常降到 `0` 且日常播放时间连续不重置；脱战1.8s后战斗曲 `paused=true`、日常回到 `0.45` 持续播放；关闭音乐双停、开启只恢复日常；Boss 优先立即暂停日常并令战斗曲淡出意愿归零。日志截图确认署名卡可读且序章仍最后。临时测试文件已清理

## v4.2.0 基础生产解锁顺序整合（含与 BGM 共同主线兼容）
- 分支 `feat/production-unlock-order` 提交 `f480ef9` 先经本窗口 `git cherry-pick` 无冲突合入为 `4d3c027`；整合期间另一 BGM 窗口把 `4d3c027` 与 BGM 分支合并为 `aed3dc2` 推到远端 main（本窗口本地 main 同步到该共同基线），本窗口未回退或覆盖 BGM/教程等其它分支工作，只在 `aed3dc2` 上补同人口蓝图排序修正、文档和当前基线回归后推送
- 最终顺序：`house 2 → ranch 牧场 5 + distillery 蒸馏厂 5（同时）→ lumber 伐木场 10 → quarry 石材厂 15 → laboratory 实验室仍 15 → fiberworks 纤维厂 20`；kitchen 20（fieldKitchen）、collector 25（rainCapture）、clinic 30（medicine）、beacon 100（lighthouse）及 `TECHS` 人口门槛全部不变；所有造价/产出/容量不变
- 蓝图同人口排序小修：`blueprintList()` 原比较器对同人口的两个 building 也返回 `-1`，导致 5 人口出现蒸馏厂排在牧场前、15 人口实验室排在石材厂前；改为 `pop` 差后按 `building` 优先、同类型返回 `0` 稳定保持 BUILDINGS 顺序（房屋→牧场→蒸馏厂→伐木→石材→实验室→纤维）
- 里程碑：`5` 发牧场+蒸馏厂合计造价（木130/石80/纤60）、`10` 伐木场（木30/石15）、`15` 石材厂（木45/石25）、`20` 纤维厂（木50/石35/纤20）、`25` 凝水集雨研究成本（石45/纤30/水25）；旗色/关联事件字符串保持分支值，沿用 `ev.claims` 防重。旧档已领5/10/15在20人口读档只补未领20一次（木+50），重载/再检查不再加，进度与 `claims` 保留
- 当前共同基线真实浏览器回归：PC **1280×720** 与 **2048×1152**（精确 iframe 内宽内高）各 29 项，合计 **58/58 PASS**；手机触屏 **390×844 9/9 PASS**，运行错误监听全部 `[]`。覆盖各档解锁/锁卡/真实 DOM 点击建造扣费、直接 `build` 不能绕过伐木10人口门、厨房与集雨站研究门、蓝图排序、5–25里程碑礼包与重复发放防护、旧 `ev.claims` 补领一次、6步先房后炮完整完成（首造物房屋、装炮前拦截、不建伐木场）及首岛两只野兽延迟刷出、v4.1.0 实验室进阶教程完成、手机浮窗/固定右上×/菜单蓝图/点海开炮/双指缩放。BGM `audio/dev-bgm.mp3` HEAD 200、`SFX.init` 后 `devAudio` 与 `updateBgm` 正常共存。截图核对1280×720、2048×1152、390×844建造列表与手机蓝图；分支自带两张截图保留在 `ui-audit/production-unlock-order-pop5*.png`。临时测试脚本已清理

## 日常小海怪/海盗战斗 BGM（蒙德管弦风格原创 9/8 曲，同分支后续提交）
- 调研参考：蒙德野外战斗曲《Photon of Fluctuation》为 B 小调 9/8（滑步吉格律动）；《Rhythm from Ancient Times》C 小调 130 BPM；蒙德整体为德式古典管弦+长笛/短笛/圆号/竖琴/铃鼓，调式含 Mixolydian/Lydian 明亮色彩，战斗音乐强调平滑切入与渐进叠层（来源见会话 WebSearch：MuseScore 9/8 谱、SongBPM/Musicstax、Di Zeng 原神音乐分析）。
- 为避免版权风险未照搬原曲旋律或音频，使用 Web Audio 实时合成**原创旋律** `MOND_BGM`：B 小调 9/8、附点四分音符 112 BPM（八分 0.1786s）、32 小节循环 51.43s；和声 Bm–G–D–F#7 等，第 17 小节用 E/D（II 级大和弦）带 G# 形成 Lydian 桥段；乐句终止小节用 2+2+2+3 交拍。
- 四级渐进 `SFX.cbLevel`：每次进入战斗固定 Lv1（拨弦低音+铃鼓+稀疏长笛引子），此后结合交战时长 `cbElapsed` 与威胁值 `combatThreat()` 按间隔（2.5s/4s）逐级升 Lv2（弓弦持续低音+琶音+长笛/小提琴主旋律）、Lv3（圆号长音+定音鼓+弦乐断奏+和弦三度/六度旋律和声）、Lv4（铜管强奏加倍+铜管重音和弦+镲片），减员后延迟 10s 缓慢回落。
- 音色函数 `cbPluck/cbBowed/cbBrass/cbLead/cbDrum/cbTimp` 全部走独立 `cbBus`（避开 SFX 2600Hz 低通，直连压缩器 `comp`），带延迟混响与立体声声像；lookahead 调度器每 35ms 预排 0.16s 音符，按 288 个八分位置循环。`SFX.updateBgm(dt)` 统一仲裁：Boss 岛（原 `bossMusic`）> 日常战斗曲 > 日常 MP3。
- **海盗接近渐入（后续提交追加）**：`combatProximity()` 按最近未撤退海盗与主船距离在 1000px（0）→260px（1）间做 smoothstep；非海盗贴身威胁（海怪、接舷、敌方炮弹、近处交战船员/野兽/海盗）给高接近度。战斗曲启动时总线从 0 以 τ=0.5s 淡入，之后按 `3.2*prox` 节流更新 `setTargetAtTime`（τ=0.42s，避免每帧堆 AudioParam 事件）；日常 MP3 在非 Boss 战期间保持 `play()` 不暂停、音量设为 `0.4*max(0, 1 - prox/0.72)`，prox≥0.72 自然静音、退远再慢慢升回 0.4，进度全程连续。脱战/远出 1000px 时战斗曲以 τ=0.22s 淡出并停调度器。CDP 实测 9/9 通过：880px 增益 0.21/MP3 0.36 → 600px 增益 1.75/MP3 0.089 → 200px 增益 3.14/MP3 0 → 1300px 增益 0/MP3 0.4，海怪出现总线 0.68(120ms)→3.02(1.4s)。
- 实测（CDP Chrome + OfflineAudioContext 按真实压缩器/主音量链渲染）：四级 RMS 0.0406 / 0.0682 / 0.0755 / 0.0805 严格递增，峰值 <0.89 不削波，日常 MP3 音量0.4 时基准 RMS 0.0964；15/15 实时断言通过（乐谱网格、引子从 Lv1 开始、2→3→4 不跳级、海怪触发、音乐开关、Boss 岛优先、脱战淡出并续播 MP3、运行错误 `[]`）。

## 非战斗发展阶段自定义循环 BGM（feat/development-bgm）
- 用户提供音频 `12月23日.mp3` 复制为 `audio/dev-bgm.mp3`（8,061,855 字节），随仓库一起部署，HTML 用相对路径 `audio/dev-bgm.mp3` 加载。
- `SFX.devAudio`（`<audio loop>`，音量 0.4）+ `SFX.updateBgm()` 在主循环与每次用户输入 `SFX.init()` 中驱动；`isBgmCombat()` 在怪物（`monster`）、未撤退海盗船（`pirates`）、接舷战（`boarding`）、敌方炮弹（`pballs`）或 Boss 弹幕（`bossShots`）、驻守/船员 `fight`、登岛海盗（`isRaider`）、追人的陆兽、停靠/交战 Boss 时判为战斗。
- 非战斗循环播放；进入战斗暂停，脱离战斗后从原 `currentTime` 继续；Boss 岛沿用原有 `bossMusic` 不与日常 BGM 叠音；`over`（沉船）、页面隐藏（`visibilitychange`）和 `pref.music=false`（HUD 音频按钮切到「仅音效/全静音」）都会暂停；首次播放受浏览器自动播放策略限制，首次点击/按键/触屏后自动解锁。
- 实测（CDP Chrome + HTTP Range 206 音频流）：音频时长 335.91s、loop=true、音量 0.4；23/23 断言通过（未手势先静默、真实点击解锁播放、海盗/海怪/船员交战/登岛海盗/接舷/敌弹六种战斗暂停与续播、Boss 岛切换、音频开关、沉船停止、播至末尾无缝循环、运行错误 `[]`）。

## 新手教程卡片位置与视觉重做（独立分支待整合）
- 参考 GitHub：Unciv `TutorialTaskTable`（居中浮动卡、按周围组件占位自适应宽高：https://github.com/yairm210/Unciv/blob/master/core/src/com/unciv/ui/screens/worldscreen/TutorialTaskTable.kt ）、OpenMRS onboarding（target/title/content/placement 结构：https://github.com/openmrs/openmrs-esm-user-onboarding ）、step-progress-indicator（分段进度：https://github.com/SandroMaglione/step-progress-indicator ）
- 桌面改为水平居中大卡，实时避开HUD/海图/banner/eventPanel，取消top位移过渡、横幅出现立即避让；标题+键帽（WASD/E/建造/石料或木材/U/空格/Tab）+步骤徽章+一句任务+进度+6段条
- 移动端改为底部中央位于摇杆与情境按钮上方，摇杆键帽和触屏原文案保留；教程期间只收起移动端非必要剧情横幅避免小屏三重叠，完成/跳过即恢复
- 不改教程步骤、成本、时长、存档字段和迁移逻辑；14项布局/键帽/进度/避让/移动端/跳过断言通过
- 真实浏览器1280、2048、390×844、844×390检查与无重叠截图：`ui-audit/tutorial-card-1280.png`、`tutorial-house-step-1280.png`、`tutorial-card-2048.png`、`tutorial-mobile-both.png`
- 追加采料步优化（不改变单优先级规则与20木/25石目标）：木材/石料两行始终同时高亮，顺序标签放在资源名旁不被卡片遮挡；按列表从上到下引导先木材后石料，初始“1 先点 / 2 后点”，第一种达标后“✓ 已够 / 2 现在点”，键帽“木→石→对应下一步”。只有两项都达标才进装炮；离开步骤标签清理
- 追加10项双高亮/标签切换/单材料不跳步断言通过；浏览器两阶段截图 `ui-audit/tutorial-dual-resource-highlight.png`、`tutorial-dual-resource-phase2.png`
- 手机装炮步细化：第5步（step=4）先提示点右上「☰ 菜单」，菜单按钮高亮；菜单展开后记录 `tutorial.menuOpened`（入存档），教程卡暂时隐藏避免遮挡菜单并高亮菜单内「⚓ 升级」；关掉菜单未装炮则教程卡恢复并提示「菜单→升级」。第4步且停靠面板等模态打开时点菜单会直接收起面板再展开菜单（只关面板不解除 `state.docked`），非教程状态模态互斥规则不变。进升级面板后高亮船炮卡，买炮后进入起航试射；桌面端仍无需开菜单直接买炮推进
- 手机端教程卡 z-index 调为55（高于移动端面板50，低于菜单60），避免被停靠面板盖住。CDP 真实 Chrome 19项断言全过、运行错误 `[]`；截图 `ui-audit/tutorial-mobile-step4-prompt.png`、`tutorial-mobile-menu-open.png`、`tutorial-mobile-menu-upgrade.png`、`tutorial-mobile-menu-landscape.png`
## v4.1.1 首岛教程野兽延迟生成与野兽正常 AI 修复
- 基线实测确认根因：`updateBeasts` 首行 `if(tutorial.active) return` 在教程未完成时冻结全地图野兽，首岛两只 10 秒实测位移 `[0.0,0.0]`；去掉后正常期野兽又被船员快速击杀，且存在直线贴地被海湾挡住、被打后 `aggro` 不变仍 `false` 等问题。按用户方案：**不把冻结的活靶子摆在首岛上，而是教程期间把首岛（`tutorialTargetIsland`）最初两只普通野兽放进运行时 `o.deferredBeasts` 队列**，从 `o.beasts` 移除，故不绘制、不可被炮击或 AI 选为目标；教程完成或跳过后 `flushDeferredTutorialBeasts` 放到岛内合法陆地并满血入列，只生成一次。教程中途刷新重开仍在待生成队列，不重复
- 去掉全局教程冻结，其它岛的野兽在教程期间也照常移动索敌；保留野兽血量、伤害、成长系数、追击/警戒半径原数值（`speed 24*(1+.15g)`、`aggro 85+25g`）不变
- 正常 AI 修复：追击与游荡改用 `moveTo` 陆地寻路并设 `beastUnit` 使路径重算阈值16px；取消跨水 `crossing` 防越水后被陆地检查瞬移；游荡改在自身25–85px可达邻域选点、停顿≤0.2s；目标过滤 `hp>0`、非 raider 不追水上/船边目标并对当前目标0.65分数粘滞防摇摆；不再远距离强改船员 fight 造成瞬时脱战乒乓（只在近身≤reach+8且不持货时触发近战）
- 受击反击：`crewHitEnemy` 新增可选攻击者参数并设置 `aggro=true, provokeT=10, target=src`；船炮命中非 raider 野兽存活时也置 `aggro` 与 `provokeT`，激怒期间搜索半径至少190
- 实测（真实浏览器）：专项 **12/12 PASS**、错误监听 `[]`——教程中首岛 `activeN:0,defN:2`，10秒队列不刷出；其它岛野兽教程中位移27.5并进入aggro；跳过立即刷出2只且仅一次、均在陆地；重载仍恰好2只待生成不重复；生成后野兽主动追咬（累计路径33.6、最小距离2.8、船员掉血）；船员近战与船炮受击激怒均 true；8座岛各20秒纯游荡平均累计路径686.9、最大单帧位移0.70、0帧离岛；v4.1.0 实验室进阶教程回归正常。1280 桌面截图确认教程期首岛无站桩野兽、教程后“野兽2/2”并可见野兽与血条。临时测试服务器/脚本已清理

## v4.1.0 首次解锁研究所后的进阶教程
- 触发条件：`crewCount() >= BUILDINGS.laboratory.unlock`（人口15）。存档内新增 `state.labGuide={unlocked,active,done,skipped,step(0..2),houseUpgraded}`，随 `SAVE_KEY` 原字段保存，不新增存档键；`load()` 对旧档缺字段给默认锁定且对数值 step 做0–2截断。解锁 `unlocked` 锁存，之后人口损失掉到15以下也不藏回；解锁前 `#labGuidePanel` 始终 `display:none`
- 流程：0/3 建「方舟实验室」（真实 `build` / 面板按钮检测 `hasActiveLab`，若已建自动进下一步）→ 1/3 研究「框架营造」（必须项：房屋升级受 `hasTech('carpentry')` 门槛，已有科技自动跳过，研究中显示秒数）→ 2/3 房屋升1级（`upgradeBuilding` 成功扣费后给 house 置 `houseUpgraded=true`；若全部房屋已满级自动视为完成）。支持「跳过」，完成后 toast 提示并写档不再弹
- 旧档迁移：若已有活跃实验室且已有 Lv>1 房屋，判定已实际做过而静默 `done` 不打扰；其余已达15人口的旧档按当前进度从对应步开始。主新手教程 `tutorial.active` 或序章未结束时延后卡片展示，状态逻辑仍可推进
- 显示与高亮：独立 `#labGuidePanel`，高亮当前建造/研究/房屋升级按钮并滚动到面板可见区域（移动端按0.36锚点避免被底部教程卡盖住）；文案随 dockPanel/techPanel 是否打开动态变化。手机上面板未开时卡片在左上，面板打开且下方空间充足时自动移到浮窗下方、摇杆右侧空白处，进度无裁切；移动端浮窗关闭 × 在 `syncMobileCloseX` 中按 `position:absolute; top=scrollTop+2; left=clientWidth-44` 跟随滚动保持在右上角内（面板有 translate transform，不能用 position:fixed），切回PC清除行内样式
- 真实浏览器验收：PC 1280 与手机 390×844 各 **22/22 PASS**，错误监听均为 `[]`。覆盖人口2/14及刷新后完全不显示、缺 labGuide 旧档迁移、15人口解锁弹出、解锁后人口掉13仍保持、真实面板点击建实验室精确扣60木/50石/30纤维、真实研究完成框架营造、真实升级房屋升Lv且容量6→8、完成后刷新不重弹、跳过与已研究自动跳步。截图核对手机建实验室/蓝图研究/房屋升级浮窗与 PC 步骤布局。临时测试脚本已清理，`.srv.js` 保持未跟踪

## v4.0.1 手游 UI 减负：情境停靠、点海开炮与紧凑浮窗
- 按用户反馈推翻 v4.0.0 的整排按钮与底部通栏抽屉：删除 `#mFire` 单独开炮键、`#mobileActions` 11键网格和常驻 `#mobileTopTools`；平时海面仅有紧凑 HUD、小海图、左下摇杆和右上 `#mMenuBtn`「☰ 菜单」
- 情境键 `#mobileContext`：未停靠且 `nearIsl` 时只显示金色「停靠」；停靠时显示「岛屿」「起航」；开阔海面只剩摇杆和菜单。关面板（× / Esc / 点 `#mBackdrop` 背景）不解除停靠
- 点海面直接开炮：轻点判定 `!p.moved && ≤450ms && 位移≤20px`，无单独开炮键；`handleTouchTap` 先查修复气泡，未装炮不射，有炮则 `fireCannon` 朝点击世界坐标发射；拖动仍只瞄准松手不射；双指捏合缩放/平移与 `multiGesture` 防误射保持。菜单内升级/装备/蓝图/日志/药/炸药/修理/火把/音频/玩法/切换键鼠共12项
- 浮窗面板：`#dockPanel/#upPanel/#gearPanel/#techPanel/#lorePanel` 改居中圆角小卡（`min(90vw,480px)`、高≤`min(68dvh,520px)`），配半透明背景 `#mBackdrop` 点击关闭；升级卡包进 `.upCardsWrap` 放在标题后第一位，人口与里程碑压缩短句后置，横屏2×2四卡一屏看完（横屏宽≤560px、高≤70dvh）；PC `renderUpPanel` 内容/结构顺序不变
- 教程触屏文案同步情境停靠、菜单→升级、点海面打教练靶；装炮步高亮 `#mMenuBtn` 或菜单内升级按钮；停靠高亮 `#mIsland`
- 真实浏览器 TouchEvent/PointerEvent + elementFromPoint 验收：390×844 竖屏 **29/29 PASS**、844×390 横屏 **29/29 PASS**、1280 桌面 **5/5 PASS**，运行错误均为 `[]`。实测确认开阔海面可见按钮仅 `["mMenuBtn"]`、靠近岛为 `["mDock","mMenuBtn"]`、轻点炮弹方向向量与目标精确一致、摇杆位移23–25.9、捏合1→2倍零射击、升级浮窗竖屏351×520/横屏560×273且四卡在首屏、×/Esc/背景关闭不离岸。截图核对开阔海面、靠岸停靠、竖屏与横屏升级小浮窗。临时测试脚本已删除，`.srv.js` 保持未跟踪原样

## v4.0.0 移动端触屏与手游 UI 全面适配
- 新增 viewport meta（禁用双指页面缩放、viewport-fit=cover），检测移动 UA / iPad 触屏、`(pointer:coarse)` 与 `(hover:none)` 自动进入 `.mobile-ui`；桌面默认 PC 原布局。手动切换键：PC 右下角固定 `#btnInputMode`，手游右下 `#mInput`（键鼠）；偏好存独立 `localStorage` 键 `island_input_mode`（pc/touch），覆盖自动识别且不写游戏存档。窗口发生真实 touchstart 时若仍为 PC 模式自动切触屏
- 手游控件：左下 `#touchStick` PointerEvent 虚拟摇杆（模拟幅度、阈值0.12，键盘优先，`updateBoat` 仅在无键盘输入时用 joyX/Y，保留原速度/风力公式）；右下 `#mobileActions`（开炮、停靠/起航、岛屿、升级、装备、蓝图、日志、药/炸/修、键鼠）；右侧火把/音频/玩法。按钮复用原 toggle/fire/use 函数，未做逻辑分叉
- 触屏瞄准与开炮：`updateMouseFromClient` 统一鼠标/触屏坐标；canvas 非 passive TouchEvent 处理单指拖动瞄准（完整准星，松手不射）、轻点(<350ms且位移≤18px)直接开炮并先检查 `repairPromptAt` 修复气泡；`#mFire` 在最近2.5秒触摸瞄准点与145内最近敌人/船头方向之间选择。捏合 `multiGesture` 标记直到所有手指抬起才清零，双指缩放0.5–2.5并以双指中点保持世界锚点、支持双指平移（pan±400与4秒zoomHold沿用原镜头机制），捏合抬手零误射；touchcancel 不触发轻点
- 手游 UI：紧凑 HUD（隐藏 actionRow/popGrowth/actInfo 等冗余标签）、小地图缩小；面板改为底部可滚抽屉（72dvh，日志80dvh），事件卡顶部居中抽屉，序章居中卡片并在 `.prologue-open` 时隐藏触控层/禁摇杆；教程6步文案与高亮目标适配触屏（mIsland/mUp/面板卡片）；隐藏键位 panelHint、适配安全区与横屏紧凑高度；面板内部 `touch-action:pan-y`
- 实测（真实 Chromium TouchEvent/PointerEvent 序列 + elementFromPoint 命中检查 + 视觉包装页截图）：390×844 竖屏 **44/44 PASS**、844×390 横屏 **44/44 PASS**、1280 桌面 **10/10 PASS**，运行错误监听均为 `[]`。验证自动/手动模式与偏好跨重载覆盖、摇杆移动dx=43.5且松开归零不开炮、单指轻点开炮且准星0.8s后消失、开炮按钮射击、拖动瞄准不连发、双指1→2→1倍缩放且捏合抬手零射击、按钮中心无遮挡、停靠→×关闭→岛屿重开→Esc关闭均不离岸→起航、药包/触屏教程文案/切PC后WASD与滚轮正常。截图核对390×844序章/主界面/升级抽屉/停靠抽屉、844×390序章/主界面/停靠抽屉及2048×1152 PC（图例与右下切换键无重叠）
- 测试工具说明：内置浏览器在移动模拟 DPR/fit 缩放下 `page.element.click` 坐标有偏移，坐标点击验收改用页面内 `elementFromPoint` 与真实 Touch/Pointer 事件序列，视觉检查用临时同源包装页触发面板；临时测试服务器/脚本均已删除，未跟踪 `.srv.js` 保持原样

## v3.39 遗物数值下调与海盗时间成长略增
- 遗物每件：搬运+2→+1、船员移速+15%→+8%、船耐久+15→+8、航速+10%→+5%、炮冷却-15%→-7%；满叠总效果变为搬运+2、移速+16%、船耐久+24、航速+10%、炮冷却-14%，描述与面板提示同步
- `threatGrowth`天数权重0.40→0.48（人口0.13、发展0.11、科技0.15、装备0.13，总权重1），海盗成长系数HP×(1+1.7g)、伤害×(1+0.85g)、速度×(1+0.30g)
- 纯时间g第60天由0.40升至0.48；实测战船第1/30/60天HP 16/22/29、伤害4/4.8/5.63、速度20/21.41/22.88
- 数值断言通过；真实浏览器满遗物显示耐久`40/64`（原40/85），U面板五种遗物与数量可读

## v3.38.1 船长回到甲板中央
- 视觉整合把船长偏移设在船外左下`(-L/2-2,W/2+2)`，看起来像站在船旁；改为甲板内`-L*0.08,0`、缩放`PERSON_SCALE*0.8`，位置随船体角旋转，人物保持直立，标签与炮位不变
- 真实浏览器1280×720验证0°/90°、2048×1152验证180°：船长均位于船体中部，船头方向正常且人物不倒立；JS语法通过

## v3.38 房屋与船体/船帆阶段外观整合
- cherry-pick `22eee18`为`c0542d2`（无冲突），同时合入10张`ui-audit`阶段对照图。数值函数（MAX_UP/容量/成本/HP/研究门槛）零diff
- 房屋外观：Lv1营地木棚（缩放0.72）→Lv2木屋（1.0）→Lv3石基木楼（1.14）→Lv4潮汐庄园（1.28、塔楼与灯火地标）；血条偏移按高度适配，废墟/修复提示不受影响
- 船体形态名：旧木汽船/加固修补艇/尾楼艇/铁甲加固艇/金边铁甲舰/撞角战舰/旧世工程舰/方舟旗舰；船帆：旧亚麻帆/拼接补缀帆/潮汐条纹帆/双层副帆/青金风帆/辉煌多层帆/星辉符文帆/方舟圣帆。U面板和房屋面板显示形态名与下一形态
- 40项断言通过：四房屋与船体/船帆各8级绘制指纹全部不同，实际升级到满级，成本不变，旋转0/±90/180船长标签与参数正常，旧档按等级与耐久恢复，血条/修复提示兼容；1280×720和2048×1152实时截图房屋阶段、满级旗舰/圣帆、U形态名与人口成本均清晰

## v3.37 人口动态出生成本/全人口消耗整合 + 工具12级与船帆调整
- 人口提交`3cd11c3`经cherry-pick合入为`27f5be2`（教程早已在main），解决HANDOFF双方段落冲突；`growthCost(pop)`食物`4+max(0,pop-1)`、水`3+max(0,pop-1)`：人口2/3/10/100为5/4、6/5、13/12、103/102
- 全人口消耗按`crewCount()`，每人口50秒1食物/36秒1水，主船/驻守/货船均计入；累计器保留小数，资源0不负值，缺粮/缺水暂停出生并保留progress，饥饿/口渴仍按原减速
- 工具`MAX_UP=12`，统一表`TOOL_GATHER_BONUS=[0,0,3,6,9,12,16,20,24,28,32,36,40]`；Lv1/4/6/8/12分别0/9/16/24/40%。武器伤害保留`1+floor((tools-1)/2)`，Lv12=6
- 工具Lv1–4可资源升级，Lv5起需要旧世工程（按钮“需研究”且禁止buy绕过），研究后可到12。工具Lv5+成本从Lv4平滑递增；engineering文案、V4_ROADMAP同步
- 船帆每级15%→20%，Lv8加成+140%，基础航速Lv8=96（原82），研究/成本/上限不变
- 30项合并断言通过：各档成本扣费、缺资源暂停、全人口消耗7食10水/60s、饥饿缺水、工具各档与UI、门槛、旧Lv8兼容、船帆；全新上下文初始20木教程实测175.5秒完成（最低食物7/水8），初始26木171.8秒，无需初始补给
- 真实浏览器：人口3面板显示6/5与30秒速率1.8/2.5，U显示人口成本与工具+0%→+3%、船帆+0%→+20%；1280×720与2048×1152截图可读

## v3.36.1 整合“先房后炮”6步教程
- cherry-pick `feat/tutorial-house-first` 的`b782085`无冲突；合并提交`6876421`。6步：靠岛→停靠→建房→材料→船炮→起航打教练靶
- `tutorial.version=2`；无version的旧5步在active且step≥2时+1，范围0–5，完成/跳过档不重排。建房前额外拒绝`buy('cannon')`（仅教程内），保证第一个造物必为房屋
- 全流程模拟：房屋后容量2→6、人口增长正常；真实采集石25/木20耗时109.9秒，加安装与试射估算124.9秒<3分钟；炮弹命中靶后无缝完成不清进度；跳过可用
- 旧5步0/1/2/3/4映射0/1/3/4/5，越界clamp到5，资源/人口/科技不变。真实浏览器完成跳过序章→E停靠→点建房→U买炮→起航教练靶→hover后真实点击命中→完成；重载不重置
- 1280×720看到3/6、4/6、6/6与教练靶；2048×1152蓝图锁卡与HUD可读；另一教程工作树/分支未修改

## v3.36 按天倒序航海日志系统
- `state.journal={entries,seq}`写原SAVE_KEY；字段`key/day/seq/type/title/text`。当天日志键`day-N`去重，事件键`research-ID/trophy-ID/final-boss`去重；上限400条按序号保留最新
- 新档在序章继续/跳过后才建第1天；跨天`dayRollover`补当天。自动保存的序章未完成档重开也不会提前建；旧档无日志从当前day开始，不伪造过去
- 记录四守卫密钥（名称/别名/封印）、重要研究完成（名称/描述）、击败深渊之主；重载不重复
- UI主列表按`day`降序、`seq`降序，同日真正最新在上；`STORY_ACTS`和七条世界设定移至附录，面板绝对最后固定`PROLOGUE`三句；重开`scrollTop=0`
- 20项专项断言+序章未完成重开边界全部通过；真实浏览器走完跳过→第1、2、3天→重开，DOM顺序为第3→第2→第1天、无重复，滚动到底最后一项为序章；1280×720与2048×1152截图可读

## v3.35 拆房速度、全岛接敌与船员AI修复
- 根因：拆房沿用低额 raiderDmg 与1.15s间隔，基线实测Lv1单人90.9秒、双人44.9秒；主船仅响应220px内且`b.aggro=true`的非持货非fight状态，守卫同样220px；fight分支距目标>range+24立即脱战；持货员战斗结束未安全续运；shore重选目标错误用`return`提前结束整轮`updateCrew`
- 建筑HP仍160+80/级，废墟/50%修复/clamp不变；拆房独立`buildDmg=7+2*船型tier+3*growth`，间隔`max(0.8,1-0.1g)`秒。实测低成长：1人Lv1=22.05s、2人=11.05s、4人=5.05s、Lv2双人=17.05s、战船单人=17.05s；高成长galleon：Lv1=9.95s、Lv2=15.35s。非demolisher防守清空后也继续拆，全灭停止掉血
- 主船与驻守对存活登岛海盗全岛警报，不受220px、aggro或是否拆房限制；玩家离岸只有驻守响应。保留战斗/采集/等待/返回/待命/持货，船长/探索/倒地/重伤按例外。持货保留，战后回船交付再复工
- 修复fight对 raider 的超距立即脱战；海盗寻路/拆房也用连续路径，不触发`moveOnLand`随机点；增加船员与驻守移动卡死看门狗，无路时按原速连续跨水道，不瞬移
- 20项全矩阵断言通过：>220px全5人接战、离岸驻守2/2、aggro=false新登岛0.05s响应、货物战后交付、战后复工、三趟正常采集、状态边界/血条/废墟/教程；真实浏览器1280×720和2048×1152观察到船员与海盗交战、“死战”、伤害数字和建筑耐久下降，布局可读

## v3.34 修复船员采集随机瞬移与整队重置
- 根因：`moveTo(...,land)`在船员从水上船位起步时触发`moveOnLand`的“当前位置非陆地→sampleOn随机岛内”兜底；交付后从船位再出发，所以每趟重复。`newShoreTarget`原先只选随机岸点，抵达后才选资源类型
- 新增`crewLanding`固定岸上落点与`landRoute`轻量网格路径：船位→岸上落点→对应资源节点→岸上落点→船位交付，逐段按原速度；可达走陆路，水道分隔不同陆块时按原速度连续涉水。`moveOnLand`对野兽/海盗原兜底保留
- 采集资源类型和节点在出发前确定；耗尽换资源或拾取、夜间停工/火把、战斗撤退/受伤回船均保留原规则与速度。撤退也经岸上落点连续回船
- 新增`syncMainCrewRoster`：驻守/撤回、货船增撤、角色切换、保底与人口变化只增删对应船员，不再清空重建全队；新增驻守从固定营地走入工位；新人口从船位正常走入
- 基线v3.33同场景最大单帧跳变约200–330世界像素；修复后0.05s步长普通采集最大1.8，撤退最大3.24，5轮随机全量+最终16项断言全部通过：至少3趟、内水岛/跨水道/撤退/增删引用/数值不变/旧档/教程第一炮/停靠开关
- 真实浏览器1280×720与2048×1152间隔截图确认船员从岸边向资源区连续移动，无脚本中断；采集时间、步速、产量与船炮成本与v3.33完全一致

## v3.33 P0-D 长线经济、成长与最终Boss重做
- 中后期建筑/工坊/货船/高阶升级与锻造提价；教程第一门炮仍20木25石。随机装备无科技封顶稀有，旧世工程开放史诗，方舟解析开放传说；已有装备不降档
- 敌成长同时读天数/人口/发展/科技/实际装备。满成长旗舰HP30→78、伤害6→10.8、护盾18、速度+28%、钩索射程+50；护盾脱战恢复，破甲炮将10点炮击实际3→7
- 登岛海盗满成长生命倍率2.6、伤害1.6、火枪固定护甲7；协同接舷科技开放抗伤（+14HP/+2防/吸引敌人）和输出（+20%攻击）分工，保留真实掩护/战死
- 四海守卫密钥仅一次，首杀后永久封印，不再刷新/重复高级箱；旧档按战利品自动封印，地图绿勾+图例。四钥后必须人口80完成方舟解析才唤醒最终Boss，研究完成自动触发；旧已唤醒/胜利档保留
- 深渊之主1800HP，100/70/35%三阶段，远程/近战/船炮分别倍率和单次上限；换阶段召唤、风暴、优先打远程水柱、近战增强，画面显示阶段；原胜利/继续游戏保留
- 模拟：最终Boss低/中/高全远程159.5/82.3/68.4秒，高装混合35.2秒；四人后期登岛海盗全远程3.6秒、混合1.4秒；不再数秒融化且混合队有明确价值
- 77项联合回归通过（含人口/科技/废墟/停靠/教程/旧档/封印/护甲/装备/模拟）；真实浏览器1280×720与2048×1152检查四封印、深渊1800、人口与面板
## 人口成本与全人口消耗平衡（独立分支待整合）
- `growthCost(pop)`：食物`4+max(0,pop-1)`、水`3+max(0,pop-1)`；人口2/3/10/100分别5/4、6/5、13/12、103/102，周期仍30秒，UI与pay/toast统一函数
- 消耗改为`crewCount()`全部人口（主船/驻守/货船），每人口50秒1食物、36秒1水；保留eatAcc/drinkAcc累计与资源为0不负值、饥饿缺水减速
- HUD人口/出生title、停靠人口卡与U面板同步显示当前成本和人口消耗，加入动态总速率说明；README与路线图同步
- 17项专项断言通过：2/3/10/100成本、真实扣费与toast/UI一致、缺粮/缺水暂停、旧growthT保留、全人口消耗、为0不负值与饥饿减速；另含新平衡教程时长与资源曲线
- 多地图种子真实函数六步全流程128.9–159.9s（最长159.9s），食物/水最低值均>0且未饥饿；真实浏览器完整路径通过，浏览器采料148.0s、人口最终6，无需初始补给调整
- 浏览器实测人口2→3扣5/4、3→4扣6/5，面板随后显示7/6；总人口6、active仅3时30秒仍扣3食物5水；1280/2048面板文字清晰，运行错误监听未触发

## v3.32.2 海盗拆建筑、耐久与废墟修复整合
- cherry-pick `feat/raid-building-repair` 的`c39d159`，停靠开关提交不重复应用；建筑卡冲突保留双方：耐久/废墟/修复与房屋容量、实验室、诊所、科技门槛共存
- 登岛海盗可真实移动拆建筑；耐久/等级/废墟写原存档。废墟停产且房屋不提供容量，清敌后按基础+升级累计投入50%修复并恢复原等级满耐久
- 面板和场景气泡两个修复入口；气泡点击拦截开炮。废墟实验室不提供研究效率，科技面板隐藏气泡；短时瞄准行为保留
- 58项联合断言通过，含真实拆毁、50%累计成本、停产/容量、双入口、存档、气泡不发炮及人口/科技/停靠/教程第一炮；真实浏览器完成气泡修复伐木场、面板修复房屋2/6、Esc/Tab、1280/2048画面
- P0-D工作区改动继续隔离保存，不包含于本tag；另一工作树/分支不修改

## v3.32.1 合并停靠面板独立开关
- cherry-pick `fix/dock-panel-toggle` 的 `2cdf79f`；与v3.32蓝图按钮绑定冲突已手工保留双方，合并提交`d75fb94`
- 停靠后HUD显示“🏝岛屿”；Esc/×仅关闭面板，岛屿按钮或Tab可重开且不离岸；提示同步显示Tab/E，重复E起航/停靠正常
- 47项联合回归覆盖人口/住房/科技/存档、Esc/×/按钮/Tab/E与教程第一炮成本；真实浏览器完成全流程，1280×720与2048×1152 HUD和按钮可读
- P0-D未提交战斗改动仍保留在工作区，不属于本修复tag

## v3.32 P0-C 人口蓝图、实验室与科技研究
- HUD/U/停靠均可进入`T 方舟蓝图`；未达人口门槛只显示黑卡“锁+人口X解锁”，不出现名称、图标、效果、材料或研究时间；原建筑/工坊/船坞同步隐藏
- 人口15可建实验室；研究消耗材料+时间、一次一项，实验室数量/等级提高速度，进度/在研/已研究可回看；Esc与面板互斥、事件暂停/教程兼容
- 科技人口15/20/25/30/35/40/50/60/80/100：房屋升级、配给厨房、集雨水站、诊所救治、高阶船体/帆/工具、破甲、真实掩护、守卫图鉴、方舟解析、灯塔建筑
- 新增`V4_ROADMAP.md`完整记录P0与P1母港/危险圈/岗位/疾病/持续内容；旧档人口自动揭示，已有建筑/高阶升级保留，已唤醒或胜利旧档自动保留方舟解析
- 40项人口/科技断言通过：锁卡反泄露、揭示、无实验室/单项目/计时/扣费、房屋/厨房/诊所/高阶升级、100人口节点、研究保存和旧档；真实浏览器完成建造实验室→研究框架营造，1280与2048面板可读

## v3.31 P0-B 房屋容量与自然人口增长
- 移除“升级船员=直接买人口”；`state.up.crew`仅保留为当前人口以兼容存档，`MAX_UP/UP_INFO`不再含crew，旧buy调用安全无效
- 新档2人口/基础营地2容量；新建筑居民房屋造价木18石6纤维8，每座+4容量，升级每级再+2，无需驻守；全部岛合计，总上限100
- 有空位且补给足够时计时30秒出生1人；出生食物成本为4+max(0,当前人口-1)、水为3+max(0,当前人口-1)，缺资源暂停保留进度，满员停止清零；HUD显示人口/容量、船上/驻守及原因或进度
- 新人口追加船员池，不重置采集/战斗；可正常驻守与生产；事件加人和真实战死沿用统一人口；教程结束提示第一间房屋
- 旧档按原人口生成遗产船舱，容量至少等于原人口；`housing:{legacy,growthT}`写入原SAVE_KEY，不换存档键
- 18项专项断言通过：满员/缺粮/缺水、出生扣费、追加船员、驻守生产、100上限、旧档37人迁移、进度恢复、面板与旧buy；真实浏览器开局停靠建房2/6、资源和增长状态可见，后台rAF降频不作为计时依据

## v3.30 高清像素画布、清晰中文与精细人物
- 主画布由480×270提升至**960×540**，小地图由120×90提升至**240×180**，均为2倍绘制精度/4倍实际像素；`VW/VH/viewScale`逻辑不变，鼠标映射、滚轮指针缩放、世界坐标与碰撞不变
- CSS画布在非整数屏幕倍率下正常重采样，避免中文和细线被最近邻放大成粗糙像素块；几何图形、人物和建筑仍保持像素风
- `canvasFont/worldLabel`统一中文无衬线字体与深色描边；原4px驻守、船名、海盗、海怪、战斗状态等汉字提升至6–7逻辑像素，Boss/教程7–8，接舷标题10/结果14；炮击冷却提示同步放大并在屏幕边缘收拢
- 船员、驻守工人、登岛海盗、船长和接舷人物统一`PERSON_SCALE=1.3`，增加半逻辑像素精度的面部高光、嘴部和服饰细节；人物动画、血条、装备、船长直立与船体旋转隔离保留
- 驻守营地移除重复的简化像素人，保留真实`garrisonCrew`工作/战斗人物；面板基础字号14–18px，次文字/弱文字对比提高，小地图宽度18%、图例12px起、“你”8逻辑像素带描边
- 鼠标移动瞄准时仅短暂显示纯黑小圆点；左键/空格开炮后0.45秒显示半径8的小标靶，冷却/锁定文字由13px原生DOM `aimHud`显示并在边缘换向，停止0.5秒后全部消失，命中X独立保留
- 额外修正人物陆地移动：`sampleOn`兜底扫描真实陆地，`moveOnLand`防止船员/野兽/驻守进入环礁内水；船坞和营地使用固定世界坐标，船坞坐标随旧存档兼容保存
- dev新增`?nostory=1`仅用于跳过序章的测试入口，不影响新档正常序章和存档
- **552项综合断言通过**：13项高清渲染/中文/人物/坐标检查、全部17岛随机陆地采样与无瓣叶兜底、内水移动、船坞/营地固定、黑点/左键标靶/原生中文提示及0.5秒恢复；JS语法和diff检查通过
- 真实浏览器1280：海上船长、建筑岛、多名船员采集、驻守标签、小地图、3v3接舷战均清晰，E停靠/Esc关闭正常；2048×1152同源真实游戏视口检查升级、装备、事件、驻守岛布局，无横向滚动或文字截断。浏览器自定义设备接口未接受参数，2048采用临时同源iframe实际视口验收并整体缩放截图，测试文件未入库

## v3.29.1 黑色小圆点指针与点击短时标靶
- 画布隐藏系统指针，平时在鼠标位置绘制 `#050505` 半径2的小圆点；鼠标移出画布、打开升级/装备/航海日志时不绘制，UI使用正常系统指针
- `mousemove` 只更新位置，不再激活大标靶；左键按下或实际开炮激活完整标靶0.45秒，空格操作保留；超时自动恢复小圆点
- 完整标靶的锁定/超程/冷却提示保留，命中X、伤害浮字、血条、炮弹与命中音效不受影响
- 5项指针状态/绘制断言及35项综合回归通过：两条靠岸路线持续锁敌/开火、岸边受伤、3人登岛、实际撤离清理、18秒兜底、新旧档序章、五幕/日志、开炮0.5秒恢复、面板隐藏；JS语法与diff检查通过
- 真实浏览器1280序章/三屏继续/日志/刷新不重复序章通过；同源错误捕获无console异常。后台标签页会暂停rAF，占位HUD不作为读档失败依据

## v3.29 海盗靠岸AI、短时准星与《大融冰》
- 靠岸两条路线不再跳过战斗：`pirateSupportFire` 在接近/登岛/撤离时持续选主船或货船、开火，海上目标可用技能；允许炮击停靠主船，低血自动撤离
- 登岸接近18秒超时：近岸直接部署、远岸撤离；撤离采用向海外escape向量、碰撞几乎不动则转90°、16秒或距离700清理，不再岸边木桩
- 准星由 `aimActiveT` 控制：鼠标移动0.6s、实际开炮0.45s，停止后隐藏，面板打开隐藏；命中X/伤害/血条反馈独立保留
- 《大融冰》新档三屏序章（继续/跳过），`storySeen` 写正常存档，旧档缺字段默认seen；HUD航海日志含大融冰、岛与船、黑帆、守卫、密钥方舟、深渊之主、新岸及五幕条目
- 五幕标题：余潮/黑帆/深潮/旧世/新岸，actInfo HUD与转场toast，不改幕资格；海图图例加入潮汐守卫/方舟之心
- 四战利品ID/名称不变，展示增加涡潮/冰潮/暗潮/甲潮之钥；唤醒与最终胜利文本改方舟灯塔/新岸，机制不变；黑帆、商船、海图事件增加氛围句
- 修复空lorePanel初始未display:none形成中央黑条；README新增背景故事与游戏目标
- 14项AI/准星/序章/真实存档恢复/日志/幕标题断言；真实浏览器新档序章、跳过、日志滚动、保留存档不重复序章、1280画面无常驻准星/黑条，2048序章截图可读

## v3.28 海图重做、真实驻守与海陆统一炮击
- 海图常驻图例：金菱形四海霸主、白边红冠深渊领主、箭头你、圆点海盗、方框宝箱；玩家大号带朝向箭头+脉冲圈+“你”；全图/跟随按钮，跟随2400×1800世界窗口以船为中心滚动，远处Boss边缘指示
- 驻守旧档计数自动转 `o.garrisonCrew` 健康实体，重新分配装备idx；离岸野兽/Boss基础攻击/海盗登岸均会选驻守目标，真实战死同步 `o.garrison/state.up.crew/crewLost` 并toast；船长保底不变
- 驻守战斗：自动迎战、武器/护甲/工具伤害、同敌近战掩护后原地休整，无船可回；工作/战斗/休整图形、血条与面板在岗/战斗数；离岸每帧持续战斗
- 生产只计 `st=work&&hp>0` 人员，基础每人份额不变，工具/搬运成长额外加成；全员战斗/休整/死亡时采集与建筑暂停，至少1名健康在岗即恢复，20秒回船库存保留
- 自然海盗35%概率选择驻守岛，船实际靠近放2/3/4人并警告，离岸不再免战；海上船只、登岛队与驻守均保持敌对
- 船炮统一检测海上船只/海怪与所有岛野兽/Boss/登岛海盗，未停靠可炮击岛上目标，beastDeath使用命中岛；dev自动瞄准纳入全岛敌人，不误伤己方
- 射击UI：大号黑底高对比准星、锁定红色/超程灰、冷却环与x.x秒、空格/左键提示；命中X、8格火花/白闪/大伤害浮字，击杀20粒子+大爆炸，未命中水花+s_splash，强化命中音效
- 11项核心回归：地图切换、旧档转换、健康/战斗生产、离岸死亡、驻守岛登岸、未停靠炮击岛敌/无误伤/海上目标/dev瞄准；真实浏览器1280/2048图例、跟随、准星、离岸驻守战斗可见

## v3.27 3分钟内无缝新手教程
- 新档自动启用，旧档缺字段默认done；正常SAVE_KEY不变，存档新增 `tutorial:{step,done,skipped,target}`，步骤0–4只前进，已靠岛/停靠/资源/船炮条件自动跳步
- 五步：靠近岛→E停靠→石料优先+25石/20木→U买船炮→E起航命中教练浮标；完成/跳过只清引导，不重置船岛资源船员时间升级存档
- 教程卡：深蓝金边、x/5、单句指令、资源/命中进度、小跳过；U/G打开时隐藏避免遮挡；目标岛金色圆环、石料行/船炮卡脉冲高亮、木材不足额外提示
- 教练靶只在第5步出海生成，75射程内、金圈/小地图/屏边指示；坐标存档，刷新恢复同一个不重复；炮弹命中一次完成，无攻击/掉落/图鉴/奖励
- 教程激活暂停自然海盗/海怪/陆兽/事件袭击，timer保持至少60s（事件15s），结束不立即刷怪；原300秒自然延迟保留，世界时间/采集/动画照常
- **未采用经济加速或免费补给**：Node正常帧率真实采集15石耗时71秒，加航行/买炮/试射预计约2分钟，<3分钟
- 17项状态/存档/刷新/跳过/命中/暂停/旧档/采集断言；真实页面完成石料优先点击与一趟采集、买炮、去cleardata刷新恢复5/5与靶子、悬停实弹命中后回自由游戏；2048布局与跳过通过（后台rAF降频，墙钟等待不作时长依据）

## v3.26 海盗与陆兽平滑成长及造型成长
- `threatGrowth`：60%天数(day1–60 smoothstep)+25%人口(2–40)+15%船体/船帆/工具/船炮发展，连续0–1；day1=0、中期实测0.394、day60满发展=1，逐日最大变化1.53%，无突然翻倍
- 普通陆兽：HP4→7、伤害3→4.5、追速24→27.6、索敌85→110、记忆140→170、攻击距离4→6、体型1→1.25、重生60→40s；当前/maxHP同步，已有伤害不被成长回血抹掉；fight状态不再骨折进injured
- 自然海盗船：HP最高+90%、伤害+50%、速度/尺寸+12%；船型概率随g平滑从前期快艇/战船为主到后期旗舰25%，炮火使用成长后dmg；接舷仍3v3/5v5，敌人HP倍率0.75→1.25、攻击倍率0.25→1.20
- 登岛队人数仍2/3/4：前期HP倍率0.55、伤害0.55，后期升至1.30/1.20；模拟后前期4人口30/30可胜，避免初版4/30的过强体验
- 造型：陆兽随g放大并依次长牙/角/背刺、动作加快，阴影/血条/攻击范围同步；海盗船随实际size增长并加红帆/装甲/尖刺/精锐标签；登岛人加金肩章/精锐帽饰，接舷小人同步精锐装饰
- 不改四只海域Boss及其技能冲撞、普通小海怪平A/基础奖励、自然海盗海怪300秒延迟、专属巢穴和接舷独立演出
- 模拟：前期3人口陆兽20/20胜、4人口登岛30/30胜、接舷3v3多轮3–7/30胜；Boss/普通小海怪JSON前后一致；真实浏览器day60精锐旗舰、大型陆兽、4人登岛与真实减员可见

## v3.25 战斗到底、实际掩护撤退与真实减员
- 移除 `updateCrew` 低血45%自动flee；无掩护继续 fight、不自动回血。敌人死亡/脱离后低血才允许回船疗伤，rest回血保持
- `tryCoveredRetreat`：另一船员必须 hp>0、st=fight、target=同一敌人且进入近战范围；仅旁观/攻击其他敌人/远距同目标均不算。成功则撤退者flee、掩护者保持fight，敌人 `coverTarget/coverT=6` 实际换仇恨
- 可见反馈：掩护/换手浮字与横幅，人物血条上“⚔死战 / 🛡掩护 / ↩撤退”；掩护者不能借同一个人轮流全部跑掉
- 普通野兽、岛屿Boss近战与范围技能、登岛海盗致命伤统一 `killCrewInCombat` 真实减员+统计+保存；船长保底，闪电等非战斗down路径不变
- 接舷3v3/5v5与最后幸存 morale 兜底保留；倒下的普通船员结算真实减员，船长不减，横幅显示战死数；演出与船体伤害不变
- 14项专项断言：无掩护死战/旁观无效/异敌无效/远距无效/实际接手/仇恨转移/结束恢复/野兽与Boss致死/5v5与接舷减员

## v3.24.2 开局海盗与海怪刷新延后
- 自然海盗首次延迟150→**300秒（5分钟）**，后续间隔48–84→**90–150秒**；自然海怪首次100→**300秒**，后续100–170→**150–240秒**
- 海盗船/海怪移动速度、战斗数值不变；事件/dev显式召唤不受自然计时器阻塞，巢穴Boss仍可主动发现，海怪踪迹事件保留
- 逐0.1秒驱动真实更新函数：两类袭击299.9秒前均为0，300秒后出现；后续间隔断言通过，自然海怪仍只从普通池生成

## v3.24.1 船长转向时头朝下热修
- 根因：船长绘制位于船体 `ctx.rotate` 的局部坐标内，船体转向90/180度时人物也侧转/倒立
- 船体仍按WASD正常旋转；结束后按船角旋转甲板偏移得到船长屏幕位置，再以**无旋转局部坐标**绘制人物，帽子/头/身体始终直立且脚下跟随甲板
- 保留非法船角兜底与Canvas save/restore平衡；dev 新增 `?angle=180` 等角度测试
- 回归：0/90/180/-90/NaN角度人物均不继承船体旋转、Canvas状态平衡、WASD四方向运动；真实浏览器180°船体反向而船长直立

## v3.24 海盗登岛劫掠与真实战死
- 主船停靠后，未撤退海盗船不再丢失目标/原地停住：`updateShoreRaid` 以65%船速持续驶向同一岛真实岸点，距岸28内放人后撤离；自然海盗刷新在停靠时也可选择主船附近
- 登岛人数：快艇2/战船3/旗舰4；HP10/14/18、伤害3/4/4、追速24+tier×2、攻击1s；落点在本岛陆地，复用船员战斗/武器/护甲/撤退、船炮与火药桶目标体系
- 人形 `drawRaider`：黑帽红衣、刀剑动作、血条与☠标记；船员220范围自动支援；海盗全岛索敌；死亡独立掉道具/25%装备，不像野兽60秒重生，全部击退有提示
- **仅登岛海盗**致命攻击调用真实减员：移除船员、`crewDied(1)`、crewLost统计、保存/HUD/面板更新；船长保底；普通野兽仍down/rest，海上接舷仍不永久减员；登岛海盗不触发骨折
- 停靠面板分开统计野兽与“☠ 登岛海盗 N”；建筑/驻守生产仍把存活海盗视为威胁
- 回归17项：船移动/未抵岸不放人/三档人数/陆地落点/自动反击/独立死亡不重生/真实战死与统计/普通野兽规则/整场22秒胜负/人数坐标一致；真实浏览器战船放3人并撤离、岛上伤害与剩余人数可见
- dev：`?raid=sloop|brig|galleon&warp=0` 生成近岸测试海盗（禁海上钩索便于停靠），按E停靠观察

## v3.23 按 game-ui manifest 的航海日志 UI 精修
- 新增 `DESIGN.md` 锁定“航海日志+黄铜船用仪表”：固定深海/黄铜/航线蓝调色板、中文字体、禁紫蓝渐变/发光/嵌套圆角卡、无外部素材；遵循 render→screenshot→critique 三轮循环，未引入外部框架
- CSS：面板直角切角/实色偏移阴影、卡片改分隔线+左色条、按钮改深色黄铜/航线蓝、禁用对比提升、装备稀有度取消DOM发光投影、事件/里程碑/船员行统一扁平层级
- 完整 select 深色样式与 option；button/select/资源行 `focus-visible`；滚动条方形航海风；panel h3 sticky，关闭按钮z-index提升
- HUD 加“物资/航行/操作”标签；navInfo 从HUD移到小地图下方，减少一行；小地图加 `N ↑` 与“航海图”，第二轮修复caption/nav重叠后移至地图右上
- 停靠面板新增 × 和 Esc 提示；资源行 role=button/tabindex/aria-label，可用Enter/Space切换且阻止开炮；升级/装备标题统一快捷键提示；装备分配使用 `.gearAssign` 窄屏换行
- 保留所有ID/data-*/U/G/E/Space与UI滚轮隔离；11项断言覆盖关闭、键盘、Esc、模板、导航、滚轮、禁渐变/外部资源
- 真实浏览器三轮审查：1280 HUD/停靠/事件/升级/装备，2048停靠+事件/升级，长成本换行无重叠；截图 `ui-audit/v323-{dock,event,gear}-1280.png`、`v323-{dock,upgrade}-2048.png`

## v3.22 四方向风与动态顺逆风
- 天气 `tailwind/headwind` 移除，改 `windN/windE/windS/windW`；箭头表示风吹去方向，地图上为北、右为东、下为南、左为西；天气轮换只含四方向风/晴/雨/雷暴
- `windSpeedMul(dx,dy)` 用航向与风向单位向量点积：完全顺风×1.25、完全逆风×0.75、侧风×1，斜风按夹角连续变化；主船按输入航向即时计算、货船航线也接入，基础 maxSpeed 与风向解耦
- HUD 显示“北/东/南/西风 + 方向箭头”，航行中按实际速度显示顺风/逆风/侧风与效率百分比，停船显示待航；起风横幅说明顺逆方向
- 新增38条随风向移动的海面流线动画，雨天/雷暴与采集效率规则不变，无外部资源
- 回归：四方向、侧风、斜风点积、风天不减产、实际东西航程差、无风等距、HUD125/75/侧风、天气表无旧类型；真实浏览器东风箭头与水平流线正常
- dev：`?wind=N|E|S|W` 固定风向测试（weatherT=999）

## v3.21 野兽攻击性、Esc 停靠面板与起航转向强化
- 普通野兽索敌14→85、追速18→24；已仇恨后追击记忆140，撤退 `flee` 状态也可被继续追击，超过140才放弃；伤员/倒地/回船仍不重复选中，伤害与骨折概率不变
- Esc 现在同时隐藏升级、装备和停靠面板；只关UI、不解除停靠，周期重绘不会重新弹出，仍可按E起航；help 增加 Esc 提示
- 船向在 v3.18.2 坐标修复基础上再次强化：有WASD/方向键输入时直接以输入方向为目标（不等速度>4），低速起步/岸线附近也立即转向，松开才跟随惯性速度；转向响应12、角度归一化
- `drawBoat` 增加有限数渲染兜底，任何非法 angle 都不会传给 Canvas；NaN自恢复保留
- 回归12项：Esc只关UI/可E起航、60像素主动发现/24追击/撤退记忆/140脱战/伤员保护、起步首帧转向/后续收敛/非法渲染；真实浏览器 Esc 关停靠面板后按E起航成功

## v3.20 全建筑精细化与两倍占地
- 五种生产建筑、铁匠铺、武器铺从约14×9像素升级为约32–40像素独立像素场景；等级缩放调整为每级+12%，等级星/烟雾/满级高亮框同步放大
- 伐木场：开放锯木棚、锯台/锯片、原木堆、树桩斧头与木屑；采石场：分层矿坑、木吊架/滑轮/吊桶、轨道矿车与石块
- 纤维厂：编织棚、晾晒架/飘动纤维束、织机与纤维篮；牧场：红谷仓、围栏、干草、饲料槽与牛羊；蒸馏厂：铜釜/炉火、冷凝罐、完整管线、阀门与水滴
- 铁匠铺：石炉/烟囱/火焰、铁砧锻锤、淬火桶与火花；武器铺：蓝钢屋顶、交叉火枪招牌、射击靶、武器架与弹药箱；默认建筑同步放大
- 船坞20→44像素长：独立铺板/钉孔、桥桩、系船柱/绳索、货箱、吊货木架与信号旗
- 新建筑 `buildingPlot` 在岛内找空地，优先间距>54，避免放大后重叠；旧档坐标与产出不变；烟雾相位不再依赖屏幕bx
- 渲染回归：七类建筑每类40–65个独立绘制部件、位置无关动画、陆地地基与间距、船坞>50部件；真实浏览器1280正常/全岛缩放检查；dev `?showcase=1&warp=0` 展示全部建筑

## v3.19 接舷战败重伤与驻守物资回船
- 接舷战败新增船体重创：战船30%、旗舰40%、黑帆旗舰45%最大耐久（钢板减伤仍生效），35%概率漏水；走统一 `damageBoat`，可正常沉船，仍无永久船员减员；`damageBoat` 返回实际扣量用于横幅
- 驻守人工采集与生产建筑仍先进入本岛 `stock`，每20秒整批等量转入主船 `state.res`，清空当批岛库、不重复发放；toast显示岛名与分项，船边浮字显示总量；靠岸仍立即收回未发出库存
- 建筑因此直接提高每批回船产量；停靠面板说明改为“每20秒运回主船”
- 回归：三档战败比例/沉船/胜利无伤/无减员、人工7秒采集/20秒运输、空库不重复、伐木场增益、靠岸收回；真实浏览器战船战败耐久-12、椰风岛驻守运输木材+1水+1并进入主船HUD

## v3.18.2 靠岸后船向永久异常热修
- 根因：有机海岸版 `islandShorePoint` 返回值丢失 `cx/cy`，靠岸执行 `atan2(sp.y-sp.cy,sp.x-sp.cx)` 得到 NaN；之后 `angDiff/ctx.rotate` 持续使用 NaN，船向无法再随移动恢复
- 岸点统一补 `cx=o.x/cy=o.y`，同步修复主船靠岸、新货船、货船返港与码头朝向；`updateBoat` 对既有非法 angle 自恢复（有速度取速度方向，否则归0）
- 回归：全部17岛岸点中心、连续6次靠岸/起航、WASD四方向角度收敛、NaN自恢复、货船与码头；真实浏览器靠岸再起航显示正常

## v3.18.1 商队交换负数资源热修
- 根因：`evChoice` 已对 `ch.cost` 执行 `pay`，岛民商队 `apply` 又按 give 扣第二次；资源只够单笔时第二次扣成负数
- 商队 apply 只发放 get 奖励，扣费统一由事件入口执行；`pay` 增加原子校验，不足返回 false 且不做部分扣款，足够返回 true
- 旧档兼容：载入资源统一 `Math.max(0,value)`，已经负数的存档恢复为0，天数/船体/其它进度保留，可重新采集
- 回归覆盖所有随机报价恰好够/充足/不足、无部分扣款、按钮禁用、旧档清零；真实浏览器食物10换木材18→食物0、木材正确+18
- dev 新增 `?trade=1` 直接打开岛民商队测试卡（仅 dev）

## v3.18 鼠标指针中心缩放
- 画布滚轮记录指针归一化位置与其世界坐标，改 `viewScale` 后重算 `pan/cam`，让指针下的岛屿/海面在缩放前后保持原位（整数相机误差≤0.5世界像素）；中心缩放不产生额外偏移
- 缩放后同步 `mouse.wx/wy`，瞄准不跳；世界边缘继续 clamp，平移仍限制±400；UI 面板不触发地图缩放规则不变
- 指针缩放构图保持4秒后沿用现有缓回船位；右键/中键拖动会取消保持并保持原1.2秒回中行为
- 底部 help 增加“滚轮 指针缩放”；Node 9项覆盖放大/缩小/中心/UI/边缘/瞄准/构图保持，真实浏览器滚轮实测

## v3.17 固定船长形象
- 复用现有第1名 `aboard` 留守船员为“船长”，不新增人口、不改存档和既有战斗规则；仍不参与采集/探索/驻守，仅船长时不能派去驻守或随货船出海
- `drawBoat` 在航行与停靠时始终绘制船长：深蓝金边制服、白衬衣/白胡须、双角金边船长帽、望远镜眺望动画与“船长”标签；`drawCrew` 跳过 aboard，避免停靠重复人物
- 装备面板第1人和装备下拉框改名“船长”；升级说明改为“船长固定留守主船”
- Node 9项回归：身份/人口/停靠坐标/出海可见/不重复绘制/UI命名/驻守限制；真实浏览器航行与停靠均可见，其他船员下船后船长留甲板

## v3.16.1 UI 滚轮与地图缩放隔离
- 全局 wheel 处理器仅在 `event.target === canvas` 时调整 `viewScale`；升级、装备、停靠、事件、HUD、dev 等 UI 区域滚轮不再缩放地图，面板保留原生滚动
- Node 捕获真实事件处理器验证 6 个 UI 区域均不缩放、画布上下滚轮缩放正常；真实浏览器升级面板可滚动到底部且地图比例不变

## v3.16 接舷战独立甲板演出与难度（第三批第 5 项）
- 规模：战船 3 名海盗、旗舰/事件旗舰 5 名；己方按船上实际人数最多5人，支持真实 3v3 与 5v5，沿用船员武器/护甲/攻击冷却
- 独立近景：双甲板+木板+跳板；1.4s 搭板期无伤，随后分散站位、寻敌移动、近战突刺、火枪弹线、伤害数字、血条、受击闪白、倒地；队形分离避免叠点；胜负停留1.6s再结算，45s超时按余血
- 难度：海盗 HP 战船20/旗舰26/黑帆30，攻击4/5/5，近战冷却0.86s（黑帆0.78），每第3人为远程；不再2格静态秒结算
- 士气撤退：最后一名己方且人数劣势时撤回，幸存者至少保留1战斗HP；失败抢少量资源+10s挂彩，胜利原奖励保留；全程不 crewDied、不永久减员
- 当前海盗接舷时暂停炮击与70s撤退计时；海盗已沉/被移除会清理 boarding/tether；其他敌船仍可行动
- 最终164断言+真实浏览器：移动/弹线/伤害/近战/倒地/结果停留/3v3/5v5/旧档恢复通过；无装备3v3与5v5均0/30胜，稀有装备+工具满级5v5 30/30胜，平均12–13s；1280×800与2048×1152画面通过
- dev：`?board=brig|galleon&crew=3|5` 直接生成接舷战，`&event=1` 测黑帆属性；仅 dev 可见

## v3.15 近场 Boss 规则与海面宝箱降权（第三批第 1–4 项）
- 自然海怪刷新仍为两种普通怪为主；第4天后、主船附近的自然刷新有 22% 变为至多一只近场 Boss，全局单实体、不重复生成，两天最多一次；其余巢穴与战利品关系不变
- 近场 Boss 使用金色姓名/地图点与明确横幅；“海怪踪迹”事件修正为召唤未击败的近场 Boss（原 v3.14 会错招普通怪）
- 礁鲨/盲鳗仅平A，无技能/弹幕/宝箱/战利品，基础奖励木材+4、纤维+2、食物+3；Boss 继续双高级箱与四战利品唤醒
- 自然海面宝箱权重从 76%/20%/4% 调整为 **90%/9.5%/0.5%**；独立 `rollSeaCrateTier`，Boss/事件/海图等指定高级箱不经过此权重
- 回归：十二轮近场 Boss 不重复、自然冷却、普通怪平A与奖励、四战利品唤醒、十万次宝箱分布精确 90000/9500/500；dev `?monster=roaming` 可测近场遭遇

## v3.14 海域 Boss 专属化与冲撞（第二批第 1 项）
- 随机池改为普通礁鲨/盲鳗（HP10/12，仅平A，击杀给基础资源、无宝箱/战利品）；四只具名 Boss 改为固定海域巢穴，420 范围唤醒，小地图金色十字标记，击杀后 3 天重生
- Boss 强度：HP 96/108/92/116、伤害 12/13/11/13、速度 36/38/46/32；半血狂暴（移速×1.15、技能冷却×0.8、普攻间隔 1.7s）；货船炮弹对 Boss ×0.45，巨蟹重壳实际减伤×0.45（主船炮不受货船减伤）
- 通用冲撞：1.25s 直线预警（长340/宽48）→ 260+/s 冲 1.05s；主船/货船各只命中一次，主船伤害 dmg+4、30% 漏水并击退；离开路线可躲；原有四 Boss 各 3 技能保留
- Node 实测：预警期无伤、侧移无伤、路线内命中、普通怪无技能/无箱、四战利品唤醒正常；单货船 0/5 胜（四 Boss 均约 29–43s 沉没）；满升级无船装主船主动躲预警 10/10 通关（约22–35s）
- 浏览器实测：金色巢穴标记、Boss 金色身份、技能范围与受伤反馈正常；dev `?monster=kraken|leviathan|serpent|crab|shark|eel` 可指定；修复 `?cleardata=1` 在读档后才清键导致旧状态仍驻留的问题

## v3.13 驻守小人离岛动画
- 每岛最多显示 8 个驻守小人；75% 选择资源点/建筑/工坊/洞穴作为工位，位置带抖动分散；26/s 行走，到点劳作 3–7s 后换位
- 离岛也持续更新和绘制；增减驻守同步数量，产出仍只按 `o.garrison` 计算；Node 验证 5 人全移动、分散、全在陆地、产出不变

## v3.12 岛屿面积 1/4 与精细度
- 主半径 400–850→200–425（面积≈1/4），近岛 160–200；内容按面积密度缩放但树下限14、野兽2–4，不按1/4砍空
- COAST_K 72→96，增加岩石分层与长条/半岛噪声；月牙湾/潟湖/水道通航回归通过，近岛岸边98、五资源齐全
- 旧档岛屿恢复改为 `slice(0,islands.length)`，数量漂移不清空整档；落水建筑继续迁移（岛中心逐一相等未保留，见当批决策记录）

## v3.11 漏水可沉船
- 主船漏水取消 1 HP 保底，扣到 0 进入正常 `breach()`；3HP 漏水 6 秒触发沉船回归通过

## v3.10 野兽威胁提升（原 v3.4 队列）
- 骨折：普通兽咬中 13%、岛上巨兽 22% → `injured` 30s 不能移动/工作（清搬运/目标）；全局冷却 7s；受伤不被选中；恢复不压血量（`max(现有, min(10, maxHp))`）；最终 Boss 与巨浪不变
- 低血撤退：`hp<=5` → 45% maxHp 撤退回船；rest 到 62% maxHp 再出工
- 数值：普通兽 HP 3→4（生成/重生/血条上限同步）、咬伤 2→3、攻击间隔 1.0→0.9s、援手半径 85→60
- 船坞面板船员行显示「🦴 伤员 Ns」倒计时
- 模拟：无装备 1v1 胜 82.7%/骨折 17%/均掉血 8.5；2v1 全胜；不 crewDied、总人数不变、药包可治

## v3.9 船用装备系统
- 3 类：船载火炮（伤害+atk、冷却×cdMul）/加强钢板（耐久+hp、平减伤 def，至少1）/特制帆（航速×spdMul），5 档稀有度
- 独立体系：`state.shipGear`（上限12）+ `state.shipEquip` 三槽位；掉落独立概率不挤占船员装备（宝箱 10/30/55%、洞穴 30%、远洋商船新增购买项，事件默认项索引→3）
- 挂点：maxHp/cannonDmg/cannonCd/maxSpeed/damageBoat；G 面板船体装备槽+装备库卡片；存档含校验
- dev：`?sgear=N`、`CHEAT.sgear(n)`

## v3.8 有机海岸：月牙湾/环礁可通航
- 岛形从圆/椭圆瓣叶改为**极坐标有机海岸**：COAST_K=72 半径采样 + 2~5 阶谐波噪声（seededRandom(mapSeed^idx) 独立流）
- 陆地 = rIn<d<rOut 环带：实心岛 rIn=0；月牙湾中心是湾水（湾口开向大海）；环礁环带 + ~48° 水道
- 碰撞（collideIslands）/停靠点（islandShorePoint）/insideIsland/sampleOn/渲染统一海岸函数；湾口水道 rIn>=rOut 无碰撞
- **兼容性**：makeIslands rnd 序列与 makeIsland 不变 → 旧种子 17 岛中心逐一相等（回归测试实证）；落水树/资源/洞穴/野兽自动移回陆地；旧档湾水里建筑 load 迁移拉回岸边
- dev 新增 `?warpbay=N` 传进湾心；实测：船停在月牙湾水面上（四周见岸）、E 停靠下船采集正常

## v3.7 音效整体重做（用户反馈刺耳）
- 主链：音效/音乐双通道 → 低通 2600Hz → 压缩限幅 → 总音量；反馈延迟轻混响（湿声 12%）
- tone 默认正弦+软起音+指数衰减；noise() 白噪声+滤波扫频（炮/雷/拆除）；全部 20 音效去方波锯齿
- Boss 音乐：锯齿 → 三角低音+正弦泛音、放慢（320/260ms）、低通 460Hz、走音乐通道
- HUD 音频三态开关 🔊→🔈(仅音效)→🔇，localStorage 记忆（island-boat-audio，不进存档）

## v3.6 海盗齐射/钩索/接舷战（BOSS_PIRATE_DESIGN.md 第 7 节第 2 批）
- 齐射：sloop 双发 / brig 集炮（3 发）/ galleon 重炮（5 发），210 射程门控 + 弹幕 4s 寿命（**修复：此前无射程无寿命，出生即全图狙击**）
- 钩索：brig/galleon 预警 1s → 命中建 tether（减速×0.35 + 40/s 拖拽），**拖拽跟踪活目标、钩住时海盗锚定不风筝**、时长按距离缩放 min(5, d/40+1)；d≤45 触发接舷
- 接舷战：**出海时 crew 数组为空（抽象船员）**，登船队按 activeCrew() 生成 ≤5 人（装备读 state.equip[idx]）；海盗 brig 2 / galleon 3 / 事件旗舰 4 人（HP 12/16/18，攻 2-3/0.7s）；30s 超时按总血判
- 结算：胜→海盗 1 血撤退+宝箱；负→偷 ≤10% 木/食/水（上限 30）；挂彩→crewSlowT 6-10s 效率下降；**不 crewDied、不永久减员**
- 船上无人（全驻守/全上货船）→ 直接抢劫离开，不进入假战斗（真实浏览器实测复盘发现）
- 接舷中锁船锁炮；Node 桩测试 14 断言全过 + 真实浏览器全流程遥测验证（hook→tether→board 5v3→end-win）
- dev 新增：`?pirate=N&pkind=galleon` 立即刷海盗、`?debug=1` 标题遥测（dev-only）

## v3.5 Boss 技能引擎（BOSS_PIRATE_DESIGN.md 第 7 节第 1 批）
- 技能引擎：预警区 zones / 冲击环 rings / 漩涡 vortexes / 弹幕 shots / Boss 临时风暴 bossStormT（不改正常天气、不触发闪电）+ boatStatus slow/root/tether
- 四海怪各 3 技能：kraken（冲击环+缠绕 root+墨汁弹幕）、leviathan（突进+水柱+风暴）、serpent（暗流牵引+毒浪+潜水突进）、crab（重壳减伤+拍击+漩涡）
- 岛屿 Boss：巨兽 slamGround/warcry（crewSlowT）/callBeasts；深渊之主 3 阶段（abyssRing/Jets/Storm）
- monsterSkills 接入 updateMonster 主循环（后续 fix commit f87d14b）

## v3.3.7 dev 外挂完善（用户授权测试外挂）
- dev 存档独立键 island-boat-save-dev，不污染正式档；`?cleardata=1` 清档
- 无限资源（每帧锁满，消耗不掉）、无限连射（冷却 0+自动开火）、一击必杀、god/speed/aim/up/crew/day/cannon/trophy/monster/boss/warp
- 隐藏 dev 面板：~（Backquote）呼出，复选框开关，普通玩家不可见、不存档
- 注意：本机 GitHub 直连 push 常断线，用 `.api-push.js`（API 重建 blob/tree/commit，sha 与本地一致后 PATCH refs；用法 `node .api-push.js <tag>`，已验证 commit sha 匹配）

## 版本线

- `v1.0`：Kimi 早期版（日历/天气/海怪四族/战利品/手动瞄准炮）。备份文件 `index.before-deepseek-20261220.html`（已被 .gitignore 忽略，仅供参考）。
- `v2.0`：DeepSeek 接手版 + Kimi 追加（初始2人+留守/滚轮缩放/昼夜渐变/火把开关/海盗放弃/建造动画）。
- `v2.1`：**修复"船上0人死局"**——见下。

## v3.3.6 船坞真实修复（用户反馈：船坞没法正常使用）
- 根因链：周期 0.4s 整块 innerHTML 重建导致下拉在选择中被重置/关闭、按钮 mousedown~mouseup 间被替换点击丢失；开航按钮 id 拼接成 btnRoute-（无序号）索引 NaN 静默返回；下拉恢复按空 id 串值
- 修复：#dockPanel 统一事件委托 + 渲染签名（内容没变不重建）+ 交互宽限（pointerdown/change 后 3 秒不重建）+ 航线下拉/按钮 data-route/data-shipdest/shipr1/shipr2 属性化（按 data 恢复选择值）
- 真实浏览器鼠标全流程验证：停靠→滚动到船坞→建船坞→造货船→选航线→开航→海燕号进入「运输中」；DOM 浮字层正常
## v2.7 内容（Kimi Code）
- 首个岛贴近出生点：新增近岛生成/兜底逻辑，最近岛岸边距离实测 107–183（目标 ≤500，硬上限 1000）；保留最近岛五种资源必全的 `near0` 兜底逻辑。
- 建造面板完整显示解锁条件：所有人口解锁建筑（伐木场/石材厂/纤维厂/牧场/蒸馏厂/铁匠铺/武器铺/船坞）都显示“人口 当前/所需 + 材料 当前/所需”，不足标红、满足标绿；按钮在人口和材料都满足时才可用。

## v3.3.2 镜头抖动小修
- 根因：cam.x/y 为小数，岛体与建筑/树/资源点各自 Math.round 取整，±1px 交替错开放大后抖动
- 修复：主循环 clamp 后统一取整渲染相机，所有绘制共享同一整数基准；烟雾相位改用世界坐标
- 验证：300 帧平滑移动建筑相对岛体偏移恒定（样本=[10]），1x/缩放/拖动/世界边缘/鼠标瞄准复测通过
## v3.3.1 闪电热修（用户反馈一场雷暴劈死两人太离谱）
- 落雷间隔 7s → 10-14s；进入雷暴首劈延迟 4-8s
- 每次落雷 28% 命中船员，其余劈空（海面/沙滩视觉+音效，不扣血）
- 命中后致死率 20% → 2%；单场雷暴最多劈死 1 人，达到上限后只击倒
- 非致死走 击倒→回船→injured/rest 恢复；船员≥1 保底与天气频率不变
- 雷暴横幅改为「多数闪电会劈空，可按 E 起航避开岛上落雷」
- 2000 场模拟：至少死1人概率 3.6%、单场最大死亡 1、命中率 27.1%
## v3.3 UI 可读性重排（设计稿 UI_REDESIGN.md）
- 修复停靠面板建筑名竖排（.row span:first-child 误伤 → 专用 .resName）
- 面板体系：CSS tokens（深蓝+金色）、中文无衬线 UI 字体、卡片/分区标题/需求 chips「现有X/需Y ✓ 缺N」
- 停靠面板分节（资源区/工作状态/驻守/已建建筑/生产建筑/工坊/船坞），锁定建筑完整显示人口+材料
- 事件卡 440px 整行选项卡（消耗/获得/风险分行+默认badge+倒计时文字）；U/G 打开时隐藏事件卡
- 升级面板 600px 卡片化 + 里程碑高亮条 + 目标 ◎ 图标按钮 + × 关闭；装备面板船员两行卡
- HUD chips 三行分组（资源/状态/操作）；banner 可换行 max-width 72%
- **DOM 浮字层 #floatLayer**（世界坐标→屏幕映射，canvas 5px 小字 → 14-19px 可读字体+暗底描边，约2.6s 上升淡出）
- **dev 测试外挂**：?dev=1&god=1&speed=6&res=1&up=1&crew=N&day=N&cannon=1&aim=1（URL 驱动，普通玩家不可见，不存档不写平衡）
- 修复：近海漂浮海盗无目标永不撤退导致事件导演永久暂停（无目标同样计时撤退）
- after 截图：ui-audit/after-{hud,dock,upgrade,gear,event}.png（2048×1152 实测）

## v3.0 事件导演与解锁激励（本阶段，Kimi 实现，设计稿 DESIGN_EVENTS.md）

三批全部完成：
- **v2.8**（2636efe）：事件系统（ev 数据模型+存档+旧档自愈）、幕（5/10/15/25/40）、每日潮讯（5 种，按幕抽取+资格+连续惩罚）、事件导演（节拍/暂停/权重/冷却/上限/历史）、事件卡 UI（右侧小地图下）、自动事件、HUD 潮讯、升级面板下一里程碑、人口里程碑 8 档（开埠礼从建筑造价常量推导+8 档船旗+事件解锁提示+旧档补领一条汇总）、E1 漂流者/E2 渔汛/E3 岛民商队/E4 老水手/E5 搁浅渔船。
- **v2.9**（771657e）：E6 漂流瓶海图（120s 金色标记高级箱）、E7 黑帆索贡（迎战/交贡→1天海盗和平/避战）、E8 海怪踪迹、挑战窗口（day>=4+幕II、day>=6 首战保底黑帆索贡、窗口逾期2天强制、间隔幕II-III 4-6天/幕IV-V 3-5天、窗口开放权重×1.5）、事件海盗标记+普通刷新暂停+事件旗舰额外标记箱。
- **v3.0**（本 commit）：E9 远洋商船（装备箱/遗物）、E10 黑帆舰队（迎战编队/交贡→2天和平/避战）、事件旗舰追加遗物掉落、60天潮讯模拟与全幕挑战占比模拟（幕II 10.7%/III 28.5%/IV 45.5%/V 55.7%）。

红线遵守：事件家族权重/潮讯只读幕/天数/潮讯/历史/冷却/战斗状态，**不读 state.res 与差额**（有专门对比测试：全 0 vs 全 9999 同随机数结果一致）；前 4 天绝无挑战、首战公平、超时默认安全选项、不扣负数、船员保底沿用 crewDied；单文件无外部依赖。
新增音效：s_event/s_eventGood/s_eventBad/s_cheer。

## v2.6 内容（DeepSeek 平衡调整）
- 首个海盗出现时间从开局约 40 秒推迟到约 150 秒（第 2 天中午；`DAY_LEN=120` 秒），开局有更充足的采集、升级和造炮时间；后续海盗刷新间隔仍为 48–84 秒，追 70 秒放弃的规则不变。
- 实现：新增 `FIRST_PIRATE_DELAY = 150`，仅用于 `pirateT` 的初始值，不改变后续刷新逻辑。

## v2.5 内容（DeepSeek 接手修复）
- 修复“重新开局”只换地图不换素材：重开前禁用 `beforeunload` 触发的自动保存，再清空 `SAVE_KEY` 与 `MAP_SEED_KEY` 并刷新。资源、船员、天数、装备、建筑、地图都会回到全新档；重新开局会生成新地图，沉船重开保留当前地图但清空进度。
- 食物/水消耗规则现按全部人口每 50s 1 食物、每 36s 1 水执行，不再按活动船员或留守折算。
- 船员步速从 26 提升到 36（岛屿变大后的赶路补偿）。
- 顺手修复读档 TDZ：`day/dayTime` 提前声明，读档现在会继续恢复天数、统计、火把开关等后续字段。
- 验证：Node 语法检查 + Edge 无头实际点击重新开局、沉船、普通刷新、60 秒消耗与步速测试均通过。

## v2.4 内容
- 前 5 级船员升级降价（2→3 等），开局到 5 人口更顺滑。

## v2.3 内容
- 建筑等级体系：5种生产建筑按人口解锁（伐木5/石材10/纤维15/牧场20/蒸馏25），铁匠铺30/船坞35/武器铺40人口解锁；建筑可升4级（L1→L2×2、→L3×4、→L4×6造价，速率=基础间隔÷等级，外观随等级放大+烟囱+满级金光+等级星）；停靠面板已建建筑行内升级按钮。

## v2.2 内容
- 白天≈夜晚2倍（isNight 阈值 0.72）；开局资源全给（20木/10石/10纤/15食/15水）；全部人口按 50s/36s 累加器持续消耗（consume 用 crewCount()）；HUD 最近岛屿方向+距离（navInfo）；右键/中键拖动平移视角（pan，松手缓回船位）。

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
- 船员：初始 2 人，第 1 人为**船长**（aboard 标记，固定显示在主船甲板，操船/免野兽/不参与采集探索驻守）；人数上限 100（5/20 级两档高价）。雷暴可致死（按前一档价格重招）。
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
