# AGENTS.md — 海岛小船开发与代理入口

这是本仓库的默认入口。开始任务前先读本文件，再读任务单（`docs/tasks/*.md` 或用户给出的简短任务说明），然后只读任务相关的源码和测试。

## 项目速览

- 离线单文件 HTML5 Canvas 游戏；线上地址 <https://heartunderbladde.github.io/island-game/>。
- 运行时无第三方依赖、无 CDN、无外链资源；根目录 `index.html` 是 `src/` 的构建产物，由 `main` 上的 GitHub Pages 发布。
- 源码按领域拆在 `src/`，由 `src/scripts.txt` 顺序拼进同一个全局作用域；不是 ES Module，也不打包第三方库。
- 浏览器回归在真实 Chrome 中跑 3 种视口：1280×720、2048×1152、390×844。Node 只在构建/测试时需要。
- 存档兼容是硬约束：正常存档键 `island-boat-save-v5`；读档迁移在 `src/save/persistence.js`。

## 默认不要读

以下文件对日常任务通常没有帮助，读了只会消耗上下文：

- `index.html`（生成物，约 600 KB+）；只改 `src/`，用构建命令重建它。
- `dist/`、`node_modules/`、`ui-audit/`、`screenshots/`、`dev-cheat/`、`audio/`（截图/产物/二进制）。
- `docs/history/`（完整旧 HANDOFF 和旧设计稿）；只有明确需要追溯历史时再定点打开。
- 完整 `HANDOFF.md`/`README.md` 不是默认必读：`README.md` 用于查玩法/操作，`HANDOFF.md` 只看当前状态摘要。
- `.rgignore` 已把生成物和历史目录排除在常规 `rg` 之外；确实需要查历史时用 `rg --no-ignore docs/history`。

需要玩法、数值、操作或用户可见行为时再查 `README.md`；需要跨模块架构判断时查 `docs/architecture.md`；做 UI/视觉改动前查 `DESIGN.md`。

## 常用命令

在仓库根目录执行（Node.js 18+）：

```powershell
node scripts/build.mjs                 # 从 src 重建根 index.html
node scripts/build.mjs --check         # 检查清单、语法、发布页与源码一致
node scripts/build.mjs --offline       # 生成 dist/island-game.html（内嵌音乐）
node scripts/build.mjs --offline --check
node tests/game.cjs tutorial-gather    # 只跑一个回归 case
node tests/game.cjs                    # 全部 case × 3 视口
```

测试首次使用需在本机安装 dev 依赖（不进入运行时）：

```powershell
npm install --no-save --package-lock=false playwright-core
```

离线版回归：

```powershell
$env:GAME_FILE = "dist/island-game.html"; node tests/game.cjs tutorial-gather crew-land
$env:CAPTURE = "1"; node tests/game.cjs controls   # 更新 ui-audit 截图
Remove-Item Env:GAME_FILE, Env:CAPTURE             # 跑完后清理
```

`tests/cases/` 下每个 `.cjs` 文件是一个可按名字运行的 case；`node tests/game.cjs` 会自动发现它们。新 case 直接新增文件，不需要改中央清单。详细规则见 `tests/README.md`。

## 源码地图与修改规则

完整地图和常见改动落点见 `docs/architecture.md`，这里只列最常用的目录：

| 目录 | 负责内容 |
| --- | --- |
| `src/core/` | 运行时/全局、state、数值 stats、bootstrap、主循环 loop |
| `src/save/` | 存档、读档迁移、兼容旧档 |
| `src/economy/` | 建筑、资源点、目标、物品、装备、货船、箱子、工坊 |
| `src/world/` | 地形/岛屿/停靠/航行/事件/天气/洞穴/任务 |
| `src/crew/` | 船长、船员工作与寻路、驻守岗位、维护、配装 |
| `src/combat/` | 海怪、海盗、接舷、洞穴守卫、目标队列、战斗结算 |
| `src/render/` | Canvas 场景和所有像素绘制 |
| `src/ui/` | HUD、岛屿/升级/装备/科技/情报/日志/教程面板 |
| `src/input/` | 键盘、鼠标、触控、船炮输入 |
| `src/audio/` | Web Audio 播控与合成 |
| `src/dev/` | 开发外挂（开发档独立，不污染正常存档） |

- 先搜索，再读目标文件：`rg "符号名" src tests`；不要凭印象重写整个系统。
- 全局作用域共享：顶层函数/常量名必须唯一；新模块用清晰前缀/领域名，避免与现有全局冲突。
- 新增源码：创建 `src/<domain>/<name>.js`，按依赖顺序把它加进 `src/scripts.txt`（支持 `#` 注释行）。现有模块的顺序不能随意调整；`core/bootstrap.js` 与 `core/loop.js` 在末尾。
- 新增/修改逻辑必须从 `src/` 改，最后运行构建；不要手改根 `index.html`。
- 改 UI 前读 `DESIGN.md` 的配色、字号、面板与动效约束；避免新增无意义循环动画。
- 改存档字段或旧档迁移时，同步更新 `src/save/persistence.js` 的兼容逻辑并跑 `migration`/相关旧档 case；不得破坏旧档。

## 测试与验收

- 改功能时先运行相关 case（例如教程 `tutorial-gather`、船员 `crew-land`、生产/驻守 `production`/`patrol`），再跑受影响的相邻 case。
- 合并到 main 前由集成者运行完整 `node tests/game.cjs`；只在目标 case 通过不代表全局通过。
- 至少检查：`node scripts/build.mjs --check`，以及涉及的离线/旧档/触屏路径。
- 测试用 `window.check`、`p.evaluate`、真实鼠标/触屏；不要只做静态断言。
- 报告改动时只写：分支/提交、改了哪些文件、测试结果、遗留风险；不要把完整日志或大段源码贴回对话。

## 协作规则（减少沟通与上下文成本）

- **一个工作树一个写入者**：不要在同一分支/同一工作树同时运行多个代理；并行改同一文件会覆盖、重复调查并浪费 token。需要并行时给每人独立分支/文件和明确所有权。
- 任务说明优先放到 `docs/tasks/`，用 `docs/tasks/_TEMPLATE.md`，只写目标、允许改的路径、验收标准和测试命令；不要把整段聊天记录或旧 handoff 塞给代理。
- 一个任务尽量限制在少数模块内；跨多个系统的改动拆成多个小任务/提交。
- 完成后不要把长日志追加进 `HANDOFF.md`。当前状态保持简短；历史已经归档在 `docs/history/`。
- 不自动打 tag、不改动无关工作树、不清理用户未提交的脏 WIP；合并前先接入最新 `origin/main`。

## 文档索引

- `README.md`：玩法、操作、用户可见行为。
- `docs/architecture.md`：模块边界、关键初始化、常见改动位置。
- `docs/agent-workflow.md`：低 token 任务管理、分工、验收与交付方式。
- `docs/tasks/`：任务单模板与当前任务说明。
- `docs/history/`：归档（完整旧 HANDOFF、旧设计稿），**不是默认上下文**。
- `DESIGN.md`：UI 视觉与交互规范。
- `V4_ROADMAP.md`：中长线设计路线。
