# 新宿决战 · Shinjuku Showdown

**[开始游戏](https://zhanddedsef.github.io/shinjuku-showdown/)**　·　[下载离线版](https://github.com/Zhanddedsef/shinjuku-showdown/releases/latest/download/shinjuku-showdown.zip)　·　[游玩指南](docs/guide.md)　·　[实机演示](https://github.com/Zhanddedsef/shinjuku-showdown/releases/latest/download/gameplay.mp4)

[![五条悟与两面宿傩在新宿对峙，点击进入游戏](docs/images/title.png)](https://zhanddedsef.github.io/shinjuku-showdown/)

操控五条悟挑战两面宿傩。在新宿街头用苍把对手拉到身前，用赫将他击退，抓住两种术式融合的瞬间打出虚式「茈」。当宿傩的生命降至 32%，魔虚罗会从影中现身，逐步适应你的术式。

单人横版动作游戏，支持键鼠与横屏触控。可选入门、标准、特级三种难度，也可以先在自由训练中练习连招。

## 开始游玩

在线版打开后点「开始决战」。离线版解压后，用 Edge 或 Chrome 打开 `新宿决战.html`。图片、配乐、音效和 14 段日语语音均随游戏加载。第一次操作后开始播放声音，最佳用时保存在本机浏览器中。

| 操作 | 按键 |
| --- | --- |
| 移动、跳跃、下蹲 | A / D、空格、按住 S |
| 体术、无下限、瞬移 | 鼠标左键、按住右键、Shift |
| 苍、赫、虚式「茈」 | Q → W → V，增幅满槽时长按 V 可强化 |
| 反转术式、领域展开 | E、R |
| 暂停与设置、静音、全屏 | Esc、M、F |

| 领域对拼 | 魔虚罗参战 |
| --- | --- |
| ![无量空处与伏魔御厨子相抵](docs/images/domain-cancel.png) | ![魔虚罗现身后的双敌战斗](docs/images/ma-reveal.png) |
| 双方领域都已就绪时，按 R 对拼。冷却中要抓准三次按键时机，全部失误会被斩杀。 | 注意魔虚罗头顶的法轮。宿傩濒死时会发出红色空间斩，按住 S 蹲到红线消失。 |

游戏包含快速动作与闪光。可在「Esc → 战斗设置」中减少闪光和震屏，也可以单独关闭角色语音。

## 从源码构建

在项目根目录使用 Node.js 24 运行以下命令。生成单文件游戏和执行战斗测试只需 Node.js 自带模块。

```sh
node tools/build.cjs
npm test
```

安装开发依赖后，可检查浏览器操作、制作离线包和录制演示。

```sh
npm ci
npm run check
npm run package
```

- `npm run check` 在无头浏览器中验证键鼠、触控、声音、领域判定和完整战斗。默认使用 Windows 版 Edge，其他安装路径可通过环境变量 `EDGE_PATH` 指定。
- `npm run package` 在 `dist/` 生成玩家版 ZIP、含原始美术的源码 ZIP 和 SHA-256 校验文件。打包脚本会从源码包重新构建游戏并校验结果。
- `npm run art` 用 `art/` 的 PNG 重新生成 `assets/` 的 WebP 和动作帧坐标。常规构建直接使用已提供的 WebP。
- `npm run demo` 使用同一套战斗与渲染代码录制实机演示。需要可运行的 Edge 和 FFmpeg，可通过环境变量 `FFMPEG` 指定后者。

| 目录 | 内容 |
| --- | --- |
| `src/` | 120 Hz 战斗模拟、角色动作、画面、声音、界面与输入 |
| `art/`、`assets/`、`voices/` | 美术原图、运行时图片及日语短音频 |
| `tools/`、`tests/` | 构建、打包、实机录制和自动测试 |
| `docs/` | [完整操作指南](docs/guide.md)和游戏截图 |

## 素材说明

本项目为《咒术回战》非官方同人游戏。角色和场景参考漫画绘制，部分机制为游戏改编。背景音乐和战斗音效由 Web Audio 实时合成。日语语音来自第三方上传片段，部分招式使用其他场景的短句或笑声，未逐段核实官方音轨和再分发授权。详细信息见[美术制作记录](美术制作记录.md)和[语音来源](语音来源.md)。
