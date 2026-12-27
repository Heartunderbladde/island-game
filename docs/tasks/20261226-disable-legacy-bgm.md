# P3：暂时关闭旧普通/战斗/Boss BGM

- 日期：2026-12-27
- 实现：Codex
- 读取范围：`src/audio/playback.js`、`src/core/loop.js`、`scripts/build.mjs`、`audio/CREDITS.md`（只读）、`src/index.template.html`（音频按钮、只读）；测试 `bgm.cjs`、`audio-media.cjs`、`controls.cjs`；新增/扩展 `bgm-off.cjs`。不要读旧任务单、生成页面或历史。

## 现状

现有每日 BGM `mondstadt-daily`、战斗 BGM `mondstadt-combat` 和 Boss 合成循环仍由 `SFX.updateBgm`、`combatBgm`、`bossMusic` 自动启动；用户会先提供新 BGM，暂时要游戏中完全没有旧 BGM。

## 目标

- 暂时停用所有旧 BGM 的启动与续播：普通探索/停靠、战斗/海盗、登岛 Boss、最终 Boss 都不能再推入/播放旧音乐；页面重载、`visibilitychange`、战斗结束、静音切换后也不能恢复旧 BGM。
- 保留旧 BGM 代码/文件作为以后替换/回退素材（不删除、不改其它音效）；使用明确开关/禁用入口，未来接入新 BGM 可直接替换。`pref.music` 继续控制海浪/尤克里里等非 BGM 音频，不新增设置项，不改静音按钮三态。
- 不改雨声、海浪、尤克里里、采集/战斗短音效、音频槽位、存档、天气/战斗逻辑；不改变 `SFX.media` 的循环/静音行为。不得用播放音量 0 但仍在后台预载/启动旧 BGM 的假禁用方式；旧 BGM 不应发出任何播放请求。
- 现有 `combatBgm`/`bossMusic` 的状态字段若被保留，需保证不会留下循环定时器或未清理事件。

## 验收

- 普通/战斗/海盗/Boss 过程中启用旧音乐开关也没有旧 BGM 播放；重载/切后台不恢复；雨声/海浪/尤克里里/短音效仍按各自规则工作。
- 音频三态开关、首次手势、旧档、离线版与全量回归不回归；无 console/资源加载错误。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs bgm-off bgm audio-media controls
node scripts/build.mjs --check
```

新增 `bgm-off`：在 daily/combat/boss 各状态断言没有旧 `Audio`/合成 BGM 启动，重复切背景/静音后仍不启动，同时验证海浪/雨声/短音效仍可调用；不要只断言某个布尔值。

## 交付报告

只写：分支/提交、改动文件、关闭范围/保留素材、测试结果、遗留风险。
