# 低 token 任务管理与交付

> 目标不是“让仓库看起来模块化”，而是让后续代理在做具体改动时**默认需要读的上下文更少**、搜索范围更准、验收更快。

## 1. 哪些做法真的省 token

模块化本身只在“文件更小、边界更清楚”时省；如果只是把代码挪到更多小文件、文档反而变多，导航成本可能上升。真正有效的优先级是：

1. **默认入口短而权威**：代理先读 `AGENTS.md`（根目录），再读一份短任务单；不要求先读完整旧交接/聊天记录。
2. **历史与生成物离开默认路径**：
   - 旧的 122 KB `HANDOFF.md` 已归档到 `docs/history/HANDOFF.md`；现在只保留短 `HANDOFF.md`。
   - `index.html` 是约 600 KB 的构建产物，`dist/` 是 19 MB 级离线产物，均为生成物，不应作为源码上下文。
   - `.rgignore` 排除了 `index.html`、`dist/`、`node_modules/`、`ui-audit/`、`screenshots/`、`audio/`、`dev-cheat/` 和 `docs/history/`；常规搜索看不到它们，需要时显式指定。
3. **测试按功能拆分**：`tests/game.cjs` 原来是一个约 1,571 行的单文件；现在它是精简 runner，具体功能在 `tests/cases/*.cjs`。改教程只读/跑 `tutorial-gather` 和 `crew-land`，不需要把全部历史测试吞进上下文。
4. **任务单而不是聊天接力**：把目标、允许改的文件、验收、测试命令写进 `docs/tasks/<id>.md`（模板见 `docs/tasks/_TEMPLATE.md`），不要粘贴长对话/旧 handoff。
5. **一个写入者/一个工作树**：同一分支/工作树不要同时跑多个代理。并行代理会重复调查、互相覆盖、重复跑测试，是最容易被忽视的 token 浪费源。要并行就分分支、分文件和明确所有者，最后只有一个集成者。
6. **分层验证**：开发代理只跑相关 case；集成者跑全量测试和构建检查。不要让每个小任务代理都把全仓库和全部测试读一遍。
7. **短回报**：报告分支/提交、改动文件、测试结果、遗留风险即可；大日志/长 diff 放本地或 CI，不进对话。

## 2. 推荐任务流程

1. 负责人（或用户）写一份短任务单：
   - 目标与非目标；
   - 已知相关文件/符号（允许改的路径）；
   - 验收条件和测试命令；
   - 兼容/设计约束。
2. 一个代理在独立分支/工作树执行；开始只读：`AGENTS.md` → 任务单 → 目标源码 → 对应 `tests/cases/` 文件。
3. 搜索用 `rg "符号名" src tests`，不要读构建产物和历史归档。
4. 修改源码后：
   - `node scripts/build.mjs`
   - `node tests/game.cjs <相关 case>`
   - `node scripts/build.mjs --check`
5. 需要新增测试/改动边界时，按 `tests/README.md` 在 `tests/cases/` 新建/修改对应 case；不要往巨型中央文件追加。
6. 提交小而完整的 commit；集成者接最新 `main`、跑全量回归、合并、确认 GitHub Pages。
7. 任务完成后归档任务单（可移到 `docs/history/tasks/`），不要把它追加成新的大 `HANDOFF`。

## 3. 对新代理的启动提示词建议

```text
先读 AGENTS.md 和 docs/tasks/<task>.md；只读其中列出的源码/测试文件。
不要读 index.html、dist/、docs/history/ 或其它未列出的历史记录。
修改前先 rg 定位；改完运行 <指定测试> 和 node scripts/build.mjs --check。
完成只报告改动、测试和风险。
```

任务单越长，越应该拆成多个任务；代理的上下文预算应该花在目标代码，而不是反复复述背景。

## 4. 仍然可能消耗 token 的地方

- 要求代理通读 `README.md`（玩法/用户说明很长）；只查具体玩法时再读对应章节。
- 让代理修改 `src/world/events.js` 等较大单体文件时，仍需读较多代码；这类系统应尽量单独立项，避免和无关任务并行。
- 需要完整回归/离线/触屏验收时，全量测试输出应由集成者汇总成通过/失败摘要，不要整段贴回。
- 未来若继续扩大项目，可考虑：把 `tests/`、`ui-audit/`、生成页面移出代理默认搜索；进一步拆分 `events.js` 等最大模块；或使用 CI 在远端自动跑全量回归。当前已做的改动已覆盖收益最大的部分。

## 5. 当前基线（2026-12-24）

- 整理前：`HANDOFF.md` 122,674 B；`tests/game.cjs` 1,571 行；根 `index.html` 621,229 B（生成物）。
- 整理后：`AGENTS.md` 约 6.6 KB；新 `HANDOFF.md` 约 2.9 KB；`tests/game.cjs` 141 行 runner，具体测试拆为 `tests/cases/`（24 个 case，全量 72 次视口执行）；完整旧交接移到 `docs/history/HANDOFF.md`。
- 默认入口从“长 handoff/长测试文件/生成页面”改为“AGENTS + 短任务单 + 单个功能 case + 目标源码”。完整历史仍在 git 里，但不是默认上下文，`.rgignore` 也不把归档送进常规搜索。
- 源码已按 `src/core / save / economy / world / crew / combat / render / ui / input / audio / dev` 分域；构建顺序和改动地图见 `docs/architecture.md`。
- **没有为了追 token 而做全量 ES Module/TypeScript 迁移**：现有做法是经典脚本 + 共享全局 + 显式顺序，已有领域拆分；全量改造会让几乎所有文件都产生 import/export 改动，代理需要读更多跨文件接口，收益不确定。真正有效的是缩短默认入口、缩短任务单、拆分测试和历史归档，以及坚持单写入者和按需测试。

如果以后还要继续省 token，优先考虑：把全量回归放到 CI、用 CI 摘要替代本地完整日志、把 `ui-audit/` 截图等验证产物移出代理默认搜索，或单独对 `src/world/events.js` 这类较大单体做专项拆分。
