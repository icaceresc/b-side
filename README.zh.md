<p align="center">
  <img src="docs/flags/gb.svg" height="14" alt="United Kingdom flag"> <a href="README.md">English</a> &nbsp;·&nbsp; <img src="docs/flags/py.svg" height="14" alt="Paraguay flag"> <a href="README.es.md">Español</a> &nbsp;·&nbsp; <img src="docs/flags/de.svg" height="14" alt="Germany flag"> <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <img src="docs/flags/jp.svg" height="14" alt="Japan flag"> <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <img src="docs/flags/cn.svg" height="14" alt="China flag"> <b>中文</b> &nbsp;·&nbsp; <img src="docs/flags/ru.svg" height="14" alt="Russia flag"> <a href="README.ru.md">Русский</a>
</p>

<h1 align="center"><img src="docs/icon.png" width="72" height="72" alt=""><br>B-Side</h1>

<p align="center"><b>一边和智能体一起开发，一边在 Orca 里收听和管理你自己的音乐收藏。</b><br>
音乐在 Windows 电脑、OneDrive 或 Dropbox 里都行，带同步歌词、三种皮肤，以及任何智能体都能操控的 DJ。<br>播放由免费播放器 AIMP 完成。</p>

<p align="center">
  <img src="docs/hero.webp" width="100%" alt="一个编辑器窗口，侧边栏里是 B-Side，正在播放带同步歌词的演示曲目：CD 皮肤先后换上两张封面的颜色，接着是黑胶和磁带，每套皮肤的标志都在转动">
</p>

<p align="center">
  <a href="https://github.com/icaceresc/b-side/releases/latest"><img alt="最新版本" src="https://img.shields.io/github/v/release/icaceresc/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icaceresc.b-side"><img alt="已收录于 Orca 插件目录" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### 整个收藏，一键可达

来自你自己文件夹的艺术家、专辑、曲目和流派，带封面，以及从每个文件读取的格式（FLAC · 24&nbsp;位 · 96&nbsp;kHz）。按 `/` 或 `Ctrl+K` 输入即可搜索：输入 `rio` 就能找到 *Río*。

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="拉宽的面板：演示专辑网格，旁边是带同步歌词的正在播放"></p>

### 跟着歌曲走的歌词

同步歌词逐行亮起；用 A− 和 A+ 调整字号。歌词来自文件标签，或曲目旁边的 `.lrc` 文件。

### 三套皮肤，和一个跟着音乐动的标志

CD 在深黑底色上披上每张封面的颜色，黑胶是皮革与低调的金色，磁带是像素风的 80 年代卡座。点一下标志即可选择皮肤。标志也会随音乐而动：唱片旋转，暂停时唱臂抬起，磁带轮只在播放时转动。

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="同一个面板的 CD、黑胶和磁带三套皮肤"></p>

### 你的 OneDrive，无需下载

在面板里连接你的个人 OneDrive：在任何设备上打开 Microsoft 的页面批准一个代码即可。其中的专辑会带着封面、艺人照片和歌词加入音乐库，立即可搜索，并在 AIMP 中串流播放：不往磁盘写入任何内容。只读。Dropbox（2.7 新增）的用法相同，在 Dropbox 自己的页面上登录。

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="用代码连接 OneDrive、已连接的文件夹，以及正在播放 OneDrive 曲目的音乐库"></p>

### 任何智能体都能当的 DJ

在 B-Side 设置中打开 **Agent skill**，然后让 Claude、Codex 或其他智能体*放那张专辑*、*做一个慢歌歌单*、*调小音量*，或者问*正在放什么*。它只在这台电脑上通过 B-Side 搜索、播放、加入队列、切歌和调节音量，从不改动你的文件或账号。

### 本地、私密

B-Side 只读取你的音乐文件夹，从不改动你的文件。无需账号，没有跟踪。它的联网用途：从 GitHub 下载一次它自己的0.5&nbsp;MB 辅助程序（经 SHA-256 校验，可关闭）；仅在你连接时访问 OneDrive 或 Dropbox；以及只在 127.0.0.1 上运行的智能体 DJ。
[它读取、写入和下载什么](docs/guide.zh.md#privacy)。

## 安装

在 Orca 内的终端中运行：

```powershell
orca plugin install icaceresc/b-side
```

Orca 会列出 B-Side 可以做的事，并打印末尾带 `--approve <代码>` 的同一条命令：运行它。然后在右侧边栏打开**B-Side**，选择你的音乐文件夹。

**需要：** Windows 10 或 11、[Orca](https://github.com/stablyai/orca) 1.4.276 或更高版本，以及[Microsoft Store 中的 AIMP](https://apps.microsoft.com/detail/9PCLLLH15SMT)（免费）。还没有 AIMP？`install.ps1` 会帮你装好：[安装详情](docs/guide.zh.md#install)。

## 了解更多

[选择文件夹](docs/guide.zh.md#library-folders) ·
[全部功能](docs/guide.zh.md#features) ·
[故障排除](docs/guide.zh.md#troubleshooting) ·
[隐私](docs/guide.zh.md#privacy) ·
[更新](docs/guide.zh.md#update) ·
[云端的音乐](docs/guide.zh.md#two-ways-to-use-it) ·
[连接 OneDrive](docs/guide.zh.md#onedrive) ·
[连接 Dropbox](docs/guide.zh.md#dropbox) ·
[智能体 DJ](docs/guide.zh.md#dj) ·
[工作原理](docs/guide.zh.md#how-it-works) ·
[验证辅助程序](docs/guide.zh.md#verify-helper) ·
[开发](docs/guide.zh.md#develop)

开源（MIT）：欢迎提出想法和参与贡献，参见[如何贡献](CONTRIBUTING.md)。

---

<sub>[MIT](LICENSE)。独立项目，与 AIMP 和 Orca 均无关联。图片和演示音乐为 B-Side 专门制作：虚构的艺术家、原创合成音乐和生成的封面。[致谢](docs/guide.zh.md#credits)。</sub>
