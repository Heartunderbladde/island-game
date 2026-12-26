# 建筑形态与挪动、铁匠铺入口、海燕号速度、M 键海图（2026-12-26）

> 前置：先完成并合并 `codex/20261226-chart-trail-dolphin` 批次；本批从交接时最新 `origin/main` 开分支，不与它并行写同一工作树。

- 分支：`codex/20261226-building-forms-move`。
- 顺序：P1→P5，每任务单独 commit；P6 全量回归、合并、推送 `main`。
- 关键口径：
  - 实验室/生产建筑按现有 1–4 级设计形态；房屋已有四阶段不动。
  - 铁匠铺/武器铺当前没有建筑等级字段，本计划按其现有**三档锻造品质（普通/精品/大师）**设计三套形态，不凭空新增建筑升级系统；若用户实际要 1–4 级铁匠铺升级，需在交接前另行说明。
  - 挪动只限非资源点建筑、同一岛内、免费即时；资源点建筑（伐木/石材/捕鱼/蒸馏/纤维）和船坞不挪。
  - 海燕号是第一艘货船的名字；速度任务先复现再修，不因船名/首船索引做特例。
  - 货船改为批量运输：取货岛目标物资库存达到 100 件后才装货出航，单航次目标物资上限 100 件；旧档已有部分货物可先完成当前航次，后续新航次按新规则。

## 任务

| 顺序 | 用户编号 | 任务单 | 交付 |
| --- | --- | --- | --- |
| P1 | 1 | [20261226-lab-forms-animation.md](20261226-lab-forms-animation.md) | 实验室四阶段形态 + 建造/升级动画 |
| P2 | 2、4 | [20261226-production-smithy-forms.md](20261226-production-smithy-forms.md) | 生产建筑四阶段形态、工坊品质形态；铁匠铺无研究可直接建造 |
| P3 | 3 | [20261226-building-relocation.md](20261226-building-relocation.md) | 非资源点建筑岛内挪动与合法落位 |
| P4 | 5 | [20261226-sea-swallow-speed.md](20261226-sea-swallow-speed.md) | 海燕号/货船移速异常修复；目标物资满 100 件才出航 |
| P5 | 6 | [20261226-map-m-key.md](20261226-map-m-key.md) | 按 M 展开/收起大地图 |
| P6 | 收尾 | 本文件下方 | 全量回归、合并 main、推送、确认 Pages |

## 边界

- P1 只改实验室外观和施工演出；不改研究规则/速度/价格/科技树、建筑血量等级、存档键。
- P2 只改生产建筑/工坊外观和铁匠铺建造入口；不改产量、配方、间隔、成本、科技解锁、锻造品质条件与装备数值。铁匠铺无需任何研究即可建造，但仍保留 30 人口和材料成本。
- P3 只加岛内重新摆放：不搬资源点建筑/船坞，不跨岛，不消耗资源/时间，不改建筑等级/血量/产出/研究进度/岗位职责；落位必须在主岛完整陆地内，建筑占地不能一半在海里，不压其它建筑/资源点/码头/洞穴/营地。
- P4 只修货船速度异常并改批量运输（目标物资满 100 件才装货出航、单航次目标物资上限 100 件）；不改货船血量、航线、战斗、装卸结算规则、主船航速/升级，不引入首船/海燕号特例。旧档未满 100 的在途货物可先完成该航次。
- P5 只加 M 快捷键；不改变大图内容、观测、小地图一键航行、其它按键和世界暂停规则。
- 三视口、触屏、旧档、离线单文件、`island-boat-save-v5` 均需回归；不提交生成截图或无关 WIP。

## 省 token 的执行约定

1. 一个工作树一个写入者；从最新 main 开分支，不携带/丢弃其它 WIP。
2. 只读 `AGENTS.md`、总纲、当前任务单和列出的文件；不读旧任务单、旧 handoff、`docs/history`、无关临时文件。
3. 不默认读 `index.html`、`dist/`、`ui-audit/`、`screenshots/`；先 `rg` 定位再读片段，不贴整段 base64/完整日志。视觉改前读 `DESIGN.md`。
4. 每任务跑任务单列出的新/相关 case + `node scripts/build.mjs --check`；全量回归只在 P6 跑一次。新增测试要真实操作 UI/状态。
5. 失败要修复；只有真实阻塞才停下报告；不请求人工批准。完成后保留分支并合并 main，不 force push、不自动 tag。

## P6：收尾

1. 确认工作区干净、分支包含 P1-P5 且接上最新 `origin/main`；有变化先 rebase 并适配。
2. 运行：

```powershell
node scripts/build.mjs
node tests/game.cjs
node scripts/build.mjs --check
```

全量 case × 3 视口通过后才能合并。
3. 合并并推送：

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only codex/20261226-building-forms-move
git push origin main
```

不 force push；失败时保留分支并报告。
4. 确认 `origin/main` 与 GitHub Pages 已更新；报告只写：分支/提交、改动文件、形态/挪动/速度/快捷键结果、测试结果、线上状态、遗留风险。

## 交接提示词

```text
先读 AGENTS.md 和 docs/tasks/20261226-building-forms-move-batch.md。
从最新 origin/main 开 codex/20261226-building-forms-move，按顺序连续完成 P1-P5，每任务单独 commit，不等确认；P6 跑全量回归、合并并推送 main。
只读 AGENTS.md、总纲、当前任务单和列出的文件；不要读旧任务单、index.html、dist、docs/history 或无关临时文件。
```
