# P1：建筑展示按解锁先后排序（实验室在采石场前）

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/economy/buildings.js`、`src/ui/dock.js`、`src/ui/tech.js`、`src/ui/cards.js`（只读结构）、`src/economy/sites.js`（只读配置）；测试 `building-cards.cjs`、`research.cjs`、`research-cards.cjs`、`buildingsort.cjs`；新增/扩展排序断言。不要读旧任务单、生成页面或历史。

## 现状

建筑定义中 `quarry` 排在 `laboratory` 前面，但实验室人口 10 解锁、采石场 15 解锁；停靠面板的建造列表直接遍历 `BUILDINGS`，导致未先解锁的采石场卡在实验室上面。科技/蓝图面板已有按 pop 排序但需保证与建造列表一致。

## 目标

- 建立统一的建筑展示顺序：按 `BUILDINGS[type].unlock` 升序，解锁早的永远在上；人口相同的保持稳定原有次序（如 ranch/distillery）。
- 停靠面板建造预览/锁定卡（包括“人口 X 解锁”占位）和蓝图/研究面板的建筑卡都使用同一排序，实验室（10）必须在采石场（15）之前；未知卡/可建卡/已建建筑分组不混排。
- 不要直接改动 `BUILDINGS` 对象键顺序或其它依赖其键序的站点/存档/资源生成逻辑；只改展示排序。科技条目仍按现有 pop/kind 规则，别打乱研究顺序。
- 不改解锁、成本、生产、建造、科技条件或存档；旧档/地图不变化。

## 验收

- 新档和旧档、停靠面板与蓝图面板中实验室都排在采石场前；所有建筑按解锁人口递增，同人口顺序稳定。
- 既有建筑/研究/蓝图/建造/锁定卡测试不回归，三视口无 console 错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs building-cards research research-cards buildingsort
node scripts/build.mjs --check
```

新增/扩展排序断言：读取真实面板 DOM 的建造卡顺序，验证实验室 < 采石场、全部 unlock 单调、同 pop 稳定，并覆盖锁定卡和蓝图卡；不要只检查排序函数返回值。

## 交付报告

只写：分支/提交、改动文件、排序规则/两处列表、测试结果、遗留风险。
