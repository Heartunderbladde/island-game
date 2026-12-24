# 浏览器回归测试

入口是 `tests/game.cjs`。它负责浏览器启动、每页初始化、错误监听和三个视口循环；具体功能测试在 `tests/cases/`，按功能拆分。

## 运行

在仓库根目录：

```powershell
node tests/game.cjs                         # 全部 case
node tests/game.cjs tutorial-gather crew-land   # 指定 case
node --check tests/cases/camp.cjs           # 改完 case 后做语法检查
```

首次使用（dev 依赖，不进入运行时）：

```powershell
npm install --no-save --package-lock=false playwright-core
```

每个 case 默认在 1280×720、2048×1152、390×844 三个视口各跑一次，每页独立浏览器上下文。测试使用本机 Chrome，失败时 runner 以非零码退出。

离线/零外链回归：

```powershell
node scripts/build.mjs --offline
$env:GAME_FILE = "dist/island-game.html"
node tests/game.cjs tutorial-gather crew-land guardians
Remove-Item Env:GAME_FILE
```

`$env:CAPTURE="1"` 时 `shot("name")` 会把截图写到 `ui-audit/name-<width>.png`。

## 新增一个 case

在 `tests/cases/<name>.cjs` 新建文件即可，runner 自动发现，不需要修改中央清单。测试名就是文件名（不含 `.cjs`）。

```js
// tests/cases/<name>.cjs
module.exports = async (ctx) => {
  const { p, run, dock, shot, width } = ctx;
  await dock();
  await run(() => {
    // 这里在页面内运行；window.check 已注入
    check(tutorial.active, "tutorial active");
  });
  await shot("feature-state");
};
```

需要特殊准备时，在模块上导出可选属性：

- `module.exports.setup = "tutorial"`：只调用 `closePrologue()`，不关闭教程（给教程 case 使用）。
- `module.exports.setup = "none"`：不执行默认页面准备（给需要原始终局状态的 case 使用）。
- `module.exports.seed = "75"`：替换默认地图种子 `123456`。
- 默认（不设置 `setup`）会关闭序章并暂停教程，绝大多数普通功能测试使用默认。

case 函数可解构的 `ctx`：

| 字段 | 说明 |
| --- | --- |
| `p` | Playwright Page；同一视口内可 `p.locator`/`p.mouse`/`p.touchscreen`/`p.keyboard` |
| `run(fn)` | 在页面内执行函数（`p.evaluate`） |
| `dock()` | 在 Node 侧把船移到最近的 tutorial 岛并停靠 |
| `shot(name)` | 更新截图（仅 `CAPTURE=1`） |
| `pointAtEnemy(i)` | 按当前视口点击接舷/洞穴战第 i 个敌人 |
| `width` / `height` | 当前视口尺寸 |
| `test` | 当前测试名；共享实现（如 `preview.cjs`）用它区分 |
| `file` | 当前页面文件 URL |
| `errors` | 当前页面错误数组（runner 会在结束后检查） |
| `browser` / `path` | Playwright Browser 与 Node `path` |

页面内常用的既有全局包括 `$`、`check`、`state`、`islands`、`boat`、`crew`、`tutorial`、`boarding`、`save()`、`load()`、`toggleDock()`、`updateTutorial()`、`spawnCrew()` 等；需要什么读对应 `src/` 文件，不要复制一套页面内辅助实现。

## 组织约定

- 一个 case 只测一个功能/场景；命名用短横线小写，例如 `tutorial-gather.cjs`。
- 共享 Node 辅助文件放在 `tests/cases/_*.cjs`（runner 会忽略以下划线开头的文件）或 `tests/lib/`。
- 共享 alias 直接 `module.exports = require("./其它case.cjs")`；`preview.cjs` 就是这样复用 `guardians.cjs` 的实现，靠 `test` 参数区分预览入口。
- `tests/game.cjs` 只放公共 runner，不要把功能断言塞回 runner。
- 有运行错误时先看 `ctx.p` 的页面异常；不要靠静默 try/catch 掩盖页面/控制台错误。
- 全量回归通过、`node scripts/build.mjs --check` 通过后才算集成完成。
