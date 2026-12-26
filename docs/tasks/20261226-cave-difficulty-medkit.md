# P2：洞穴难度小幅提升与洞内使用药包

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/world/cave-run.js`、`src/ui/cave-run.js`、`src/combat/boarding.js`、`src/combat/guardian-caves.js`、`src/economy/items.js`、`src/input/keyboard.js`、`src/input/touch.js`、`src/index.template.html`、`src/styles.css`、`src/ui/hud.js`；测试 `cave.cjs`、`guardians.cjs`、`boss-cave-entry.cjs`；新增 `cave-medkit.cjs`。不要读旧任务单、生成页面或历史。

## 现状

普通洞穴每层 40% 抽到野兽房，且最多两场；`CAVE_BEASTS` 数值较低。进入洞穴后键盘处理会在 `caveRun` 时提前返回，1 号药包没有洞穴入口/按钮；`useMedkit` 只治疗主船队，无法处理临时洞穴队或守卫洞穴的 `boarding.ours`。

## 目标

- 普通洞穴（不含守卫 Boss 战）难度小幅提升：
  - 野兽房概率从约 40% 提高到约 50%，仍保持最多两场野兽房，不改洞层数、终点巨熊 Boss 必出、宝箱/商人房和奖励/商店价格。
  - 洞穴普通怪数值小幅提高：蝙蝠 HP 10→11、蜥蜴 18→20、蜘蛛 12→14/攻击 2→3、巨熊 HP 70→78/攻击 5→6（HP 约 +10%；其它攻击/速度/射程不改），`caveEnemies` 的人数与成长公式不改。
  - 保持确定性随机：同 seed/同队伍的房间序列可复现；更新旧测试里固定概率/HP 的断言。
- 新增洞内使用 1 号药包：
  - 普通洞穴（`caveRun`）与守卫洞穴（`boarding.cave`）中都可按 `1` 或点可见按钮使用 1 个药包；洞穴内只治疗当前洞穴队伍**存活成员**至满血，不复活已倒下成员，不治疗主船队/外部船员，不改变守卫 Boss/普通洞规则。
  - 无药包或全队已满/无可治疗成员时不扣道具、不产生空使用；扣减要同步道具数量/按钮/存档，药包用完后按钮禁用；守卫洞穴结算后数量正确。普通船/接舷战不在本项范围。
  - 按钮/快捷键必须与选队/洞穴战输入共存，不误触普通攻击或商店；三视口触控可用。不要新增道具类型、商品或外链。

## 验收

- 多次洞穴探索中野兽房出现率/数值符合新目标，终点 Boss 与宝箱/商人仍按原分布；洞穴难度可感提升但并非不可完成。
- 受伤洞穴队伍按 1 或按钮后存活者回满、药包 -1、倒下的不复活；无药包/满血不扣；全队满血按钮禁用；守卫洞同样可用；外部主船队血量不变。普通洞穴/守卫洞/商店/结算/返回原有流程不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs cave-medkit cave guardians boss-cave-entry
node scripts/build.mjs --check
```

新增 `cave-medkit`：真实进入普通洞穴与守卫洞穴，受伤后按 1/点按钮，断言存活者满血、倒下者不变、药包数量和存档、无药/满血不扣；同时用固定随机序列验证房间概率与野兽新数值。不要只检查 `state.items.medkit`。

## 交付报告

只写：分支/提交、改动文件、概率/数值变化、洞内药包路径、测试结果、遗留风险。
