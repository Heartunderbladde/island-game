# 海岛小船 · 当前交接

> 默认入口请看根目录 `AGENTS.md`；任务分工/低 token 流程看 `docs/agent-workflow.md`。
> 2026-12-24 之前的长交接、旧设计稿和旧数值记录已归档到 `docs/history/`，日常任务不需要读取。

## 当前状态

- 线上：<https://heartunderbladde.github.io/island-game/>（GitHub Pages，`main` 根目录 `index.html`）。
- 开发源在 `src/`，由 `scripts/build.mjs` 按 `src/scripts.txt` 的顺序生成根页面；无运行时依赖。
- 默认玩法已经是 2 个海域守卫（深海巨章、利维坦）+ 2 个洞穴守卫（幽灵海蛇、远古巨蟹）；四枚潮汐密钥、最终 Boss 与任务链沿用。
- 七步新手教程：靠岛 → 停靠 → 建居民房屋 → 采回 3 木材 → 采回 3 石料 → 设置船炮「◎ 目标」并安装 → 出航射靶。到达目标岛阶段有动态虚线指引。
- 船员系统包括全员配装、船长上岸操控、岗位驻守与维护、沿岸巡逻、主船修理；船员上下船的过渡不会在海上绘制人物。
- 常规存档键为 `island-boat-save-v5`；旧档字段迁移在 `src/save/persistence.js`。开发档/旧预览档使用独立键，不污染正式档。

## 开发命令

```powershell
node scripts/build.mjs
node scripts/build.mjs --check
node tests/game.cjs tutorial-gather
node tests/game.cjs
```

首次运行浏览器测试需要安装 `playwright-core`（dev 依赖，运行时不需要）：

```powershell
npm install --no-save --package-lock=false playwright-core
```

离线版：`node scripts/build.mjs --offline`，然后设置 `$env:GAME_FILE="dist/island-game.html"` 运行测试。测试 case 在 `tests/cases/`，用 `node tests/game.cjs <case>` 跑单个功能。

## 必守约束

- 只改 `src/`（以及模板/样式/测试/文档），不要手改生成的 `index.html`；提交前重建并跑 `--check`。
- 保持离线单文件使用方式，不引入 CDN/外网运行时资源。
- 不破坏旧档；新增字段/迁移同步处理 `src/save/persistence.js`。
- 模块共享全局作用域，新增顶层名称必须避免冲突；`src/scripts.txt` 的顺序不能随意调整，新模块放在依赖之后，`core/bootstrap.js`、`core/loop.js` 在末尾。
- UI/视觉改动阅读 `DESIGN.md`；避免新增无意义循环动画。
- 一个工作树只安排一个写入代理；并行任务使用独立分支/文件所有权。完整流程见 `docs/agent-workflow.md`。

## 已知未覆盖项

- 没有长时间全流程数值/平衡回归；现有测试以目标功能、旧档兼容、三视口和离线路径为主。
- 旧预览入口和独立预览存档作为兼容保留；默认版本不需要预览参数。
- 后续若继续优化代理上下文，可考虑将生成页面/截图彻底移出代码分支，或拆分 `src/world/events.js` 等较大模块；先按 `docs/agent-workflow.md` 的流程做小步任务。
