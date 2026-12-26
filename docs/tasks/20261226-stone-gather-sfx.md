# P2：修改石料采集音效

- 日期：2026-12-26
- 实现：Codex
- 读取范围：`src/audio/playback.js`（`SFX.gather`）、`src/audio/media.js`（不新增槽位）、`src/crew/work.js`、`src/crew/garrison.js`；测试 `gather-sfx.cjs`、`audio-media.cjs`、`controls.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`SFX.gather('stone')` 目前使用约 1350→1120 Hz 的高频正弦加 1850 Hz bandpass 噪声，听起来像高频“叮/啸”，和石头砸击不自然，是用户反馈的问题。

## 目标

- 只重做 `stone` 音色：改成短促、低中频的石头敲击/碎石反馈（例如低音 triangle/sine 冲击 + 短噪声颗粒/低频 bandpass，整体更短、更沉、不刺耳）；保留当前随机变调、音效开关、160ms 全局限频、可见岛/驻守来源与其它四种资源音效不变。
- 不改采集数值/速度、触发时机、冷却、音量偏好、音效槽位、雨/海浪/海鸥接口或 BGM；不引入外部素材。
- 用现有合成器，不新增大量音频文件；如果确需第二层响应用已有 `noise` 完成。

## 验收

- 石料采集不再是高频长“叮”，而像石头敲击/碎砾；玩家能分辨石料与木/纤维/食物/水，连续采集不刺耳、不爆音。
- 静音/仅音效开关、限频、驻守与普通船员触发、其它音效与音频接口不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs gather-sfx audio-media controls
node scripts/build.mjs --check
```

更新/扩展 `gather-sfx`：音色参数或可记录的合成调用需能证明 stone 不再依赖原先的高频主音且仍会触发/限频；不要只改测试期望文字。

## 交付报告

只写：分支/提交、改动文件、石音色变化、触发/限频保持、测试结果、遗留风险。
