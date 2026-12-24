# 架构与改动地图

> 默认先读 `AGENTS.md`。本文件只在需要跨模块理解或不确定该改哪个文件时读。

## 1. 运行形态

- 游戏是一个可离线运行的单文件 HTML5 Canvas 应用；`main` 根目录的 `index.html` 是 GitHub Pages 发布物。
- 逻辑视野 480×270（高分辨率倍率绘制）；世界数据、Canvas 绘制和 DOM 面板共用一套全局游戏状态。
- 开发源码按领域拆在 `src/`，共几十个经典脚本文件；`scripts/build.mjs` 按 `src/scripts.txt` 顺序拼接后填入 `src/index.template.html`，并内联 `src/styles.css`。没有打包器、没有运行时依赖。
- `src/core/bootstrap.js` 在声明和读档依赖就绪后启动；`src/core/loop.js` 负责每帧 `update`/`render`。**`src/scripts.txt` 的顺序是初始化顺序，不能按目录名随意重排。**

## 2. 目录与职责

| 目录 | 主要模块（节选） | 什么时候改 |
| --- | --- | --- |
| `src/core/` | `runtime.js`、`state.js`、`stats.js`、`bootstrap.js`、`loop.js` | 全局状态/配置、数值公式、每帧循环、启动顺序 |
| `src/save/` | `persistence.js` | 存档字段、旧档迁移、跨版本兼容 |
| `src/economy/` | `buildings.js`、`sites.js`、`goals.js`、`items.js`、`equipment.js`、`cargo.js`、`crates.js`、`calendar.js` | 建筑、资源点、采集目标、物品、装备、货船、箱子、日历 |
| `src/world/` | `terrain.js`、`islands.js`、`docking.js`、`navigation.js`、`events.js`、`caves.js`、`quests.js`、`weather.js`、`camps.js` | 地图/岛屿、停靠、航行、事件、洞穴、任务、天气、海盗据点 |
| `src/crew/` | `captain.js`、`work.js`、`garrison.js`、`maintenance.js`、`equipment.js` | 船长操控、船员工作/寻路、驻守岗位与维护、配装 |
| `src/combat/` | `monsters.js`、`pirates.js`、`raids.js`、`boarding.js`、`guardian-caves.js`、`targeting.js`、`land.js`、`loot.js`、`skills.js`、`island-boss.js` | 海怪/海盗、接舷/洞穴战、目标队列、陆战、掉落与战斗技能 |
| `src/render/` | `scene.js`、`islands.js`、`ship.js`、`crew.js`、`production.js`、`effects.js`、`sea.js` | Canvas 场景、角色、建筑、船只、生产动画、特效；不要在这里放玩法状态 |
| `src/ui/` | `hud.js`、`dock.js`、`tech.js`、`gear.js`、`upgrade-panel.js`、`panels.js`、`tutorial.js`、`journal.js`、`minimap.js`、`lab-guide.js` | DOM 面板、教程、日志、地图 UI、触控按钮状态 |
| `src/input/` | `keyboard.js`、`touch.js`、`cannon.js` | 键盘/鼠标/触屏输入和炮击瞄准 |
| `src/audio/` | `playback.js` | Web Audio 音乐/音效、BGM 切换和授权兜底 |
| `src/dev/` | `cheats.js` | 开发档外挂；不要污染正常存档 |

同一数据（例如 `state`、`islands`、`boat`、`crew`）是全局对象；没有模块私有状态隔离。跨文件调用是正常约定，用清晰命名和现有辅助函数，不要复制一套平行实现。

## 3. 常见需求落点

| 需求 | 首选源码 | 相关回归 case |
| --- | --- | --- |
| 新手教程/引导/教程面板 | `src/ui/tutorial.js`、`src/crew/work.js` | `tutorial-gather`、`crew-land` |
| 建造/资源点/采集目标 | `src/economy/buildings.js`、`sites.js`、`goals.js`、`src/ui/dock.js`、`src/ui/upgrade-panel.js` | `gather-goals`、`startres`、`buildingsort`、`farm` |
| 船员/船长/上下船/驻守 | `src/crew/captain.js`、`work.js`、`garrison.js`、`maintenance.js`、`src/render/crew.js` | `crew-land`、`production`、`patrol`、`maintenance`、`captain-swing` |
| 海怪/海盗/接舷/洞穴 Boss | `src/combat/*.js`、`src/render/boarding.js` | `guardians`、`guardian-legacy`、`cannon12`、`journal`、`orders` |
| 任务/日志/事件 | `src/world/quests.js`、`src/world/events.js`、`src/ui/journal.js` | `journal`、`bgm` |
| 面板/按钮/HUD/移动端布局 | `src/ui/*.js`、`src/styles.css`、`src/render/scene.js` | `controls`、`buildingsort`、`roster` |
| 存档字段/旧档兼容 | `src/save/persistence.js`、`src/core/state.js` | `migration`、`guardian-legacy`、`farm` |
| 新增资源/敌人/建筑种类 | 对应 domain 的定义文件，优先追加到既有表结构 | 对应功能和旧档 case |

更细的初始化和系统关系在源码附近有中文头注释；通过 `rg "符号名" src tests` 定位，而不是读全部模块。

## 4. 构建与发布

- 开发源：`src/**`。
- 入口模板：`src/index.template.html`，样式：`src/styles.css`。
- 模块清单：`src/scripts.txt`。支持 `#` 注释行；列表顺序就是脚本执行顺序，所有模块共享全局作用域。新文件必须加入清单，且放在所依赖声明之后。
- 输出：根 `index.html`（提交并部署）与 `dist/`（被 `.gitignore` 忽略，离线/模拟用）。
- `/index.html` 是发布物，不要作为源码直接修改。提交源码时同步重建并提交根 `index.html`（`node scripts/build.mjs --check` 会校验）。
- 只要改资源文件/UI 模板/任何 `src/*.js`，都先重建再跑测试；否则测试测到旧产物。

## 5. 测试

- 入口：`node tests/game.cjs [case ...]`，自动发现 `tests/cases/*.cjs`；每个 case 在 1280×720、2048×1152、390×844 三个独立页面/浏览器上下文运行。
- 新增测试：在 `tests/cases/` 新建一个 `.cjs`，遵循 `tests/README.md` 的 case 接口和约定；不要改中央清单。
- 默认页面准备、浏览器启动、错误监听和通用 helper 在 `tests/game.cjs`；case 内只写该功能的行为检查。
- 常规开发只跑相关 case；集成前跑全部。
- 离线/依赖检查：`$env:GAME_FILE="dist/island-game.html"` 运行同一 runner；`--check` 校验模块清单与已提交页面。

## 6. 必须保持的约束

- 离线可玩、无外部运行时依赖/外链素材，根入口保持单文件发布。
- 不破坏旧存档；读档迁移必须在 `src/save/persistence.js` 兼容处理。
- 共享全局作用域：新增顶层名称先确认不冲突；不要重排既有模块顺序。
- 画面约束看 `DESIGN.md`；无需新增的主题/页面框架不要自创。
- 发布版本通过 `main` 上的 `index.html` 提供；页面行为以真实浏览器回归为准。
- 历史背景在 `docs/history/`，不是默认上下文；需要时按文件定点查。
