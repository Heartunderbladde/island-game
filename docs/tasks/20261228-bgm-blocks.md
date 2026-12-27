# P3：主/营火 BGM 区块与四个音频文件

- 日期：2026-12-28
- 实现：Codex
- 读取范围：`src/audio/media.js`、`src/audio/media.json`、`src/audio/playback.js`、`src/core/loop.js`、`src/crew/work.js`、`src/crew/captain.js`、`src/input/keyboard.js`、`src/ui/hud.js`、`src/index.template.html`、`src/styles.css`、`audio/CREDITS.md`、`tests/cases/audio-media.cjs`、`tests/cases/bgm-off.cjs`；新增 `bgm-blocks.cjs`。不要读旧任务单、生成页面或历史。

## 用户提供文件

复制（不改内容、不保留 WAV、不转码）到 `audio/`：

- `C:\Users\1\AppData\Local\Temp\A-Sea-Breeze.mp3`
- `C:\Users\1\AppData\Local\Temp\C-Afterglow.mp3`
- `C:\Users\1\Documents\Codex\2026-12-27\honoka-island-of-love-official-lyric\outputs\B-Chasing-Waves-Full.mp3`
- `C:\Users\1\Documents\Codex\2026-12-27\honoka-island-of-love-official-lyric\outputs\D-Wave-Call-Full.mp3`

## 目标

- `media.json` 保留现有 `ukulele` 作为**当前主 BGM 区块**，加入 `B-Chasing-Waves-Full.mp3`、`D-Wave-Call-Full.mp3`；新增 `campfire` 区块放 `A-Sea-Breeze.mp3`、`C-Afterglow.mp3`。文件名/数组保持数据驱动，后续只往列表加歌；不要硬编码两首歌或写死索引。
- 在 `src/audio/media.js` 把现有 `ukulele` 的洗牌队列泛化为多区块随机队列：每区块独立洗牌、曲末自动下一首、避免相邻重复；歌曲全部放完再重新洗牌；继续支持失败文件隔离/跳过。`slots` 可继续暴露给测试。
- 接通自动播放：用户第一次手势解锁后，音乐开启且游戏未结束/未隐藏标签页时，主 BGM 自动开始；无营火场景时循环主 BGM。船员在营火旁聚集（`state.docked` 且存在 `campSeat`/营火就座；不要仅因停靠就播）时，淡出主 BGM、播放 `campfire` 区块；离开营火/威胁驱散/起航后淡回主 BGM。任一时刻只能有一个 BGM 区块在播，不能叠播。
- 保留现有音乐/音效三态开关、`unlocked` 手势门槛、隐藏标签页/结束静音、海浪/雨声与既有环境音；音乐关闭只停音乐、不破坏音效；切回音乐恢复。旧 `LEGACY_BGM_ENABLED=false` 及旧 `mondstadt-*`/`dev-bgm` 继续禁用，不能被本轮开启。
- 音量需与海浪/雨声/SFX 平衡（主/营火 BGM 不要压过音效）；淡入淡出沿用现有 update 机制；不改战斗/资源/引导逻辑，不改旧 BGM/合成音。
- 四个 BGM 文件加入 `audio/CREDITS.md` 与必要构建说明；离线构建内嵌它们，检查体积/加载不报错；不引入外链/额外音乐。
- 更新 `audio-media.cjs`、`bgm-off.cjs` 中因新 BGM 自动播放而变化的断言：只允许新授权文件的正常播放，旧版权 BGM 请求/合成仍然为零；不要为了让旧测试通过而关掉新 BGM。新增 `bgm-blocks` 验证主/营火两个区块独立随机、互不叠播、无相邻重复、后续加歌自动进入队列。

## 验收

- 启动并点击后主 BGM 随机播放；船员围火时切换营火 BGM、离开恢复；两个区块各自洗牌且不叠播；旧 BGM 仍完全禁用；音乐开关/隐藏/结束正常；四个文件可加载，离线构建可播放；以后加歌只改配置。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs bgm-blocks audio-media bgm-off campfire-small crew-land controls migration
node scripts/build.mjs --check
```

新增 `bgm-blocks`：用真实 `SFX.media.slots`/假 Audio 记录主与营火区块的曲序、切换和停止；同时确认 `media.json` 含四个文件且旧 BGM 不播放。不要只测 `playUkulele()` 返回 true。

## 交付报告

只写：分支/提交、改动文件、两区块文件/触发/淡入淡出、旧 BGM 保持关闭、测试与离线结果、遗留风险。
