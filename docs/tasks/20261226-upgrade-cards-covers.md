# P3：升级界面紧凑卡片与船体/船帆/工具/船炮封面

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`DESIGN.md`、`src/ui/upgrade-panel.js`、`src/ui/upgrades.js`、`src/ui/cards.js`、`src/ui/dock.js`（P1 人口摘要/房屋 info）、`src/render/ship.js`、`src/render/pixel-icons.js`、`src/index.template.html`、`src/styles.css`、`asset-library/README.md` 与 `asset-library/ui/DD0193/catalog.md`、`asset-library/ships/D-003.2/catalog.md`；测试 `controls.cjs`、`ship-gear-ui.cjs`、`ship-art.cjs`、`building-cards.cjs`；新增 `upgrade-cards.cjs`。不要读旧任务单、生成页面或历史。

## 现状

升级界面顶部是长人口/住房段落，船体/船帆/工具/船炮是纯文字卡片，无封面；所有说明、外观、耐久、价格、目标/升级按钮都挤在一起。P1 已把住房规则放进房屋 information，升级界面仍需自己的紧凑布局。

## 目标

- 升级卡改为与建筑/研究一致的紧凑布局（使用共享 card 组件/样式，P5 再统一翻面详情）：
  - 每张船体/船帆/工具/船炮卡有**封面图**、名称/Lv、状态徽标、资源消耗 chips、主要操作、目标按钮、右上角 `i` 详情；当前等级效果、下一级效果、外观阶段名、解锁条件/失败原因、教程提示等进入 `i`。
  - 保留船体耐久/修船按钮、漏水/满级、安装船炮的新手提示；安装/升级/目标、研究锁定、最大等级、资源不足等状态与按钮逻辑不变。
  - 顶部人口/住房长段改为紧凑摘要，完整规则回到房屋 information（P1）；里程碑/遗物/潮汐密钥只保留紧凑 chip/状态，长效果说明进详情或收进已有共享详情，不能丢失信息。
- 封面图：为船体、船帆、工具、船炮设计/接入同风格像素封面（透明背景、同一图框、当前/下一形态可辨识）；优先复用游戏内已有绘制/像素图标，素材库中已确认授权且风格合适的像素图标可拉取，**未确认授权的原包/矢量图不入公开仓库**；不要直接把矢量船只预览当像素素材。封面按类型/等级缓存，不每帧重画。
- 保留 `U`/Esc 开关、`goalButton`、`buy`、修船、教程、人口里程碑、蓝图/研究入口、重新开局等现有入口与行为；不改升级数值、价格、解锁、主船渲染、存档。

## 验收

- 升级界面明显紧凑：每卡有封面、等级、消耗、主操作、目标、`i`；船体/船帆/工具/船炮在 1280/2048/390 可读且互不挤压；长说明可查，不丢失。
- 人口/住房摘要在升级界面与房屋 info 一致；修船、安装、升级、锁定/缺料、教程提示、蓝图、重新开局正常；素材来源与授权合规。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs upgrade-cards controls ship-gear-ui ship-art building-cards
node scripts/build.mjs --check
```

新增 `upgrade-cards`：真实打开升级界面，检查四类封面/等级/成本/按钮/i、修船和安装/升级状态与 390 触屏；点击详情查看完整效果，再返回操作。不要只查 DOM 类或图片 src 字符串。

## 交付报告

只写：分支/提交、改动文件、封面来源、卡片/面板精简、测试结果、遗留风险。
