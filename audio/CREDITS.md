# 环境音与背景音乐署名

## 雨天环境音

- 用户指定来源为 rainasleep 的[海上狂风暴雨，咆哮的海浪，甲板上的大雨，深海雨夜白噪音助眠，雨声助眠](https://www.bilibili.com/video/BV1MSwWeyEjB/)（Bilibili BV1MSwWeyEjB，音轨 30280）。录音中自带海况声。此素材的授权独立于下方音乐，公开分发前需确认授权。
- `audio/rain-BV1MSwWeyEjB.ogg` 取 07:00–09:58，避开 10:00 处的音量突变。45 Hz 高通，首尾等功率交叉淡化 8 秒，增益 +5 dB。成品为 170 秒立体声 Ogg Opus，48 kHz，目标码率 80 kb/s，实测综合响度 −28.8 LUFS，真峰值 −16.6 dBTP。

## 海浪环境音

- 素材取自 [8小时整晚伴着海浪入睡，在圣朱利亚海滩上沉睡的海洋之声](https://www.bilibili.com/video/BV1hi4y187jn/)（Bilibili BV1hi4y187jn，音轨 30280）。此录音的授权独立于下方背景音乐，公开分发前需确认授权。
- 文件 `audio/waves-BV1hi4y187jn.ogg` 只选取 07:00–10:08。用 45 Hz 高通减轻低频风噪，首尾等功率交叉淡化 8 秒，增益 +5 dB。成品为 180 秒立体声 Ogg Opus，48 kHz，目标码率 80 kb/s，实测综合响度 −22.6 LUFS，真峰值 −3.4 dBTP。

## 当前背景音乐

以下六首 MP3 由用户提供，按原文件收录，未剪辑或转码。

- 日常航行（`ukulele`）使用 `B-Chasing-Waves-Full.mp3`、`D-Wave-Call-Full.mp3`、`E-Island-Hop-Full.mp3`、`F-Barefoot-Tide-Full.mp3`。
- 船员围坐营火（`campfire`）使用 `A-Sea-Breeze.mp3` 和 `C-Afterglow.mp3`。

加歌时将文件放入 `audio/`，把路径追加到 `src/audio/media.json` 对应列表。运行 `node scripts/build.mjs` 重建发布页，运行 `node scripts/build.mjs --offline` 将列表中的本地音频内嵌到离线版。

## 旧背景音乐署名与授权（已停用）

本目录中用于日常与战斗背景音乐的以下两个 MP3 文件，均来自作曲者 **Kevin MacLeod（incompetech.com）** 官方曲库，采用 **Creative Commons Attribution 4.0 International（CC BY 4.0）** 授权。

- 许可证全文：https://creativecommons.org/licenses/by/4.0/
- 官方授权说明页：https://incompetech.com/music/royalty-free/licenses/
- **文件完整性声明**：两个 MP3 均按官方直链原字节下载，**未对音频文件本身做任何剪辑、混音、变速或转码**（No changes were made to the audio files.）。游戏代码仅控制播放、循环、暂停与音量淡入淡出。

## 1. 日常背景音乐 → `audio/mondstadt-daily.mp3`

```
"Pippin the Hunchback" Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0 License
https://creativecommons.org/licenses/by/4.0/
```

- 官方详情页：https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400005&Search=Search
- 官方原始 MP3：https://incompetech.com/music/royalty-free/mp3-royaltyfree/Pippin%20the%20Hunchback.mp3
- ISRC：`USUAN1400005`
- 官方标注时长：`00:03:13`（约 193 秒）
- 官方配器：Guitar, Lute, Flute, Drums（官方描述：Understated medieval-type piece. Loopable.）
- 文件大小：`7,732,382` 字节
- SHA-256：`9cec8fe9f934f2e50f8137484e2456691e26fee31815ff851df8a9660f94f539`

## 2. 战斗背景音乐 → `audio/mondstadt-combat.mp3`

```
"Five Armies" Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0 License
https://creativecommons.org/licenses/by/4.0/
```

- 官方详情页：https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100875&Search=Search
- 官方原始 MP3：https://incompetech.com/music/royalty-free/mp3-royaltyfree/Five%20Armies.mp3
- ISRC：`USUAN1100875`
- 官方标注时长：`00:02:36`（约 156 秒）
- 官方配器：Cellos, French Horns, Trombones, Violins, Marimba, Trumpets, Percussion, Oboes, Clarinets, Flutes, Basses
- 文件大小：`6,235,982` 字节
- SHA-256：`f56746c90756db04675a80ebd29e22253177a6fcc16f56602da62af9eae8d733`

## 兼容说明

- 旧版日常和战斗音乐、`audio/dev-bgm.mp3` 及合成背景音乐均保持关闭。离线版只内嵌当前媒体清单中的文件。
