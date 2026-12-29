# P2：海豹三形态、独立交互、喂食/拒绝动画与三连拒绝

- 日期：2026-12-29
- 实现：Codex
- 读取范围：`src/world/seal.js`（交互/来访/进度/`interactSeal`/`sealNear`）、`src/render/seal.js`（形态/海豹按钮/动画）、`src/input/keyboard.js`（E 停靠与交互）、`src/input/touch.js`、`src/ui/hud.js`、`src/save/persistence.js`、`src/index.template.html`、`src/styles.css`、`README.md`；测试 `seal-model.cjs`、`seal-milestones.cjs`、`seal-slower.cjs`、`seal-daily.cjs`、`controls.cjs`、`migration.cjs`；新增 `seal-forms.cjs`。不要读旧任务单、生成页面或历史。

## 目标

- **解除 E 冲突**：`E` 只用于停靠/起航/登岛，不能再被海豹 `interactSeal` 截胡；海豹交互改为 UI 按钮/触屏（至少“喂食”“拒绝”两个按钮）+ 独立键 `R` 喂食、`Q` 拒绝（不变更其它键位）；靠近海豹时按 E 必须正常停靠/起航。按钮/键在不可交互/动画期间禁用或隐藏，避免双击。
- **三形态**：`state.seal.fed` 映射 0=略瘪（初始）、1=圆润、≥2=更胖（共三形态），每成功喂一次只升一档；有食物限制/原三次喂食遗物/每日抚摸/奖励/消耗规则不变。初始形态不能比现在更胖，喂后逐级圆起来；保存/读档保持形态，旧档按当前 fed 迁移。
- **喂食动画**：确认喂食后抛出小鱼→海豹接住→咀嚼/吞下→身体变圆一档→开心摇尾并在头顶冒爱心，再离开/回日常；不能用跳帧/瞬间切换代替过程；食物/奖励只结算一次，动画中被切后台/读档不重复结算。
- **拒绝**：新增“拒绝/赶走”交互；拒绝后海豹哭泣、掉泪并出现心碎/爱心碎裂动画后离开；连续拒绝计数 `state.seal.refusals` 每次 +1，成功喂食或抚摸/day 互动重置；达到 **3 次连续拒绝** 后设永久 `gone`，以后该档不再来访（保存）；不把单纯没喂/没靠近算拒绝。旧档默认 0，缺字段兼容。若已有遗物每日抚摸、仍可拒绝至三连拒绝。
- 只改海豹交互/表现/来访门控与相关提示；不改海豹速度/触发窗口/食物消耗数额/奖励（30 食物）/每日清晨夕阳/其它 NPC/事件/BGM。文案/README 的按键提示同步（E 停靠，R 喂食，Q 拒绝）。

## 验收

- 真实按 E 在海豹旁能停靠/起航不再喂食；按 R/按钮喂食食物扣一次、形态逐级变圆、抛鱼/接鱼/开心爱心动画可见；按 Q/按钮拒绝有哭泣/心碎动画，三次连续拒绝后永不再来、成功互动重置计数；三形态/旧档/每日抚摸/奖励/读档/触屏/三视口不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs seal-forms seal-model seal-milestones seal-slower seal-daily controls migration
node scripts/build.mjs --check
```

新增 `seal-forms`：真实键/按钮触发 E/R/Q，逐步断言形态、动画 phase/帧、拒绝计数、三连后不再生成、喂食重置、旧档；不要只调用 `interactSeal()` 或只看常量。

## 交付报告

只写：分支/提交、改动文件、E/R/Q 交互、三形态/动画、拒绝计数/永久不再来、测试结果、遗留风险。
