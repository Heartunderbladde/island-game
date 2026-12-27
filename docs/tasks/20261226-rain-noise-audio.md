# P2：雨天切换指定视频雨声白噪音

- 日期：2026-12-27
- 来源：用户指定 Bilibili 视频 `BV1MSwWeyEjB`（海上狂风暴雨/咆哮海浪/甲板大雨/雨夜白噪音）。仅使用用户提供的音频，保留来源记录。
- 读取范围：`src/audio/media.json`、`src/audio/media.js`、`src/audio/playback.js`、`scripts/build.mjs`、`audio/CREDITS.md`、现有 `audio/` 文件；测试 `ocean-sound.cjs`、`audio-media.cjs`、`rain-light.cjs`；新增/扩展 `rain-audio.cjs`。不要读旧任务单、生成页面或历史。

## 现状

`rainAmbience` 槽位为空；`waves` 已接入上一视频的海浪循环。现有 `media.js` 在雨天会同时保留海浪与雨声槽位，但用户要求雨天**停掉海浪白噪音，改成暴雨/雨声**，转晴恢复海浪。8 小时整段不适合单文件内嵌。

## 目标

- 从视频截取干净雨声循环（建议 2–5 分钟，首尾交叉淡化，必要时降噪/统一响度），放本地 `audio/`，填 `rainAmbience`；保留来源/处理方式到 `audio/CREDITS.md`。不改已有 `waves` 文件或其它槽位。
- 修改 `SFX.media` 的天气混音：下雨/雷暴时雨声淡入，并**停用/淡出海浪白噪音**；转晴/雷暴结束后海浪淡入恢复；任一方文件缺失时保留现有回退，不产生叠加或报错。遵循现有音频开关（雨声走音效、海浪走音乐）和首次手势，不改音量/静音规则；BGM 禁用另见 P3。
- 不改雨面粒子、天气数值、雷击、存档、游戏逻辑、其它音效/歌单；不热链、不嵌入 8 小时整段，素材公开使用授权由用户确认，保留来源记录。

## 验收

- 雨天只听到雨声槽位（不叠海浪），雨停/雷暴结束后海浪恢复；静音/切后台/首次手势/缺文件回退正常；雨声循环无明显接缝。
- 离线构建内嵌成功、文件体积可接受，来源记录完整；现有海浪/雨面/音频开关和游戏逻辑不回归。

## 测试命令

```powershell
node scripts/build.mjs
node tests/game.cjs rain-audio ocean-sound audio-media rain-particles
node scripts/build.mjs --offline --check
```

新增/扩展 `rain-audio`：真实切换天气、检查雨声槽位与海浪槽位的播放/静音/交接、缺文件回退、静音/后台状态；不要只检查 manifest 有路径。

## 交付报告

只写：分支/提交、改动文件、提取/裁剪/响度、天气切换与余量、来源、测试结果、遗留风险。
