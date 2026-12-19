<p align="center"><a href="guide.md">English</a> &nbsp;·&nbsp; <a href="guide.es.md">Español</a> &nbsp;·&nbsp; <a href="guide.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="guide.ja.md">日本語</a> &nbsp;·&nbsp; <b>中文</b> &nbsp;·&nbsp; <a href="guide.ru.md">Русский</a></p>

# B-Side 指南

[← 返回 README](../README.zh.md)

<a id="features"></a>

## 你能得到什么

- **音乐库**：根据文件标签整理出艺术家、专辑、歌曲和流派；缺少标签时用文件夹名和文件名代替（`Artist\Album\01 Title.flac`）。专辑可以按艺术家、标题或年份排序；歌曲列表即使有一万首也能流畅滚动。
- **艺术家和专辑页面**：按专辑封面或艺术家图片着色。专辑页面显示从文件读取的格式（编码、采样率、位深）、碟片和时长，并标出有歌词或仅在云端的歌曲。
- **播放**：在专辑页面播放整张专辑，在艺术家页面播放该艺术家的专辑，或点一首歌，从它一直播放到专辑结尾。歌曲或专辑的菜单（**⋯**）里有 **下一首播放**、**添加到队列**、**前往专辑** 和 **前往艺术家**。如果 AIMP
  没有打开，播放时会启动它。
- **全部随机播放**：音乐库各分区旁边的随机按钮会以随机顺序播放整个收藏。如果有多个文件夹（在这台电脑上或在云端），音乐库菜单（**⋯**）还可以只随机播放其中一个。超过 5000 首的音乐库会随机播放其中 5000 首。
- **搜索**：即时搜索艺术家、专辑和歌曲。不区分大小写和重音（`rios` 能找到 *Ríos de Ámbar y Sal*），也能找到日文或中文名称中的词。在面板任何地方按 `/` 或 `Ctrl+K` 都能回到搜索。
- **正在播放**：封面、标题、艺术家和专辑（各自打开它在音乐库中的页面），一行显示的格式（`FLAC | 16 位 | 44.1 kHz | 738 kbps | 立体声`），还有全部控制：播放/暂停、上一首、下一首、跳转（拖动进度条或用 ←/→）、音量、静音、随机和循环。`空格键` 切换播放和暂停。
- **歌词**：来自文件标签（FLAC `LYRICS`/`UNSYNCEDLYRICS`、MP3 `USLT`/`SYLT`）或歌曲旁边的 `.lrc`，只要歌曲有歌词，就显示在正在播放页面上。同步歌词跟随歌曲滚动并高亮当前行；点一行即可跳到那里。标题旁的圆形
  **歌词** 按钮在每个皮肤中都可以显示或隐藏歌词；歌曲没有歌词时，它会说明原因。角落里的 A− 和 A+ 可分四档调整字号，B-Side 会记住。
- **为侧边栏而做**：窄的时候像手机应用一样使用，有正在播放、音乐库和搜索三个标签页以及迷你播放器；把侧边栏拉宽后，音乐库或搜索在左边，正在播放在右边。
- **封面配色**（CD 皮肤）：以中性黑为底，正在播放的封面配色会为从标签栏到迷你播放器的每个表面着色，在浅色和深色下文字都保持可读（WCAG AA）。专辑页面采用该专辑自己封面的颜色。
- **清晰的状态**：选择文件夹、扫描中、AIMP 已关闭（带 *打开 AIMP* 按钮）、AIMP 无响应、离线。
- **你的语言**：通过角落的国旗选择 English、Español、Deutsch、日本語、中文 或 Русский。默认使用 Orca 的语言，并记住你的选择；浅色和深色主题跟随 Orca。

<a id="skins"></a>

### 皮肤

点击左上角的标志选择皮肤，B-Side 会记住你的选择。每个皮肤都会重塑整个面板（正在播放、音乐库、搜索、歌词、迷你播放器和格式行），支持 Orca 的浅色和深色主题，文字保持 WCAG AA 对比度。

- **CD**（默认）：中性黑底上的 Manrope 字体；正在播放的封面配色为每个表面着色，几乎单色的封面保持近乎黑色，只有低调的强调色。
- **黑胶**：皮革、胡桃木与古金色的聆听室，参照电子管功放。Cormorant 与 EB Garamond、小型大写字母，深色标签栏以细金线标出当前标签，深色旋钮带香槟色圆环。
- **磁带**：像素风的 80 年代磁带机。VT323 与 Press Start 2P 字体，深紫底配随身听按键般的青色描边，品红只作小点缀，还有 LED 进度条。

标志随 AIMP 一起动：CD 在固定的高光下流转虹彩；黑胶以 33⅓ 转速旋转，唱臂落下，暂停时抬起；磁带的卷轴转动。动画只在播放音乐且面板可见时运行，关闭 Windows 的“动画效果”后会停止（标志仍会用光晕、指示灯或落在唱片上的唱臂表示正在播放）。


<a id="requirements"></a>

## 系统要求

- Windows 10 或 11
- [Git](https://git-scm.com/download/win)（仅在第 2 步运行 `install.ps1` 时需要）
- [Orca](https://github.com/stablyai/orca) 1.4.276 或更高版本
- AIMP（免费），任选其一：
  - Microsoft Store 版（4.60）：安装脚本会为你按用户安装，无需管理员权限
  - [aimp.ru](https://www.aimp.ru) 版（已用 5.40.2731 64 位测试）：安装在 Program Files 中，或无需管理员权限解压到 `%LOCALAPPDATA%\Programs\AIMP`

<a id="install"></a>

## 安装

在 Orca 内的终端里运行（那里有 `orca` 命令）。已经装好 AIMP 的话，第 1 步就够了；还没有 AIMP 或是新电脑，只运行第 2 步即可两样都完成。

**1. 安装插件**

```powershell
orca plugin install icacerescai/b-side
```

B-Side 会在你的电脑上运行代码：一个由 Orca 启动、用来读取音乐库并和 AIMP 通信的小 worker（*trusted worker*）。所以第一次安装时 Orca 会先停下，列出插件将获得的权限（只有它自己的存储空间、设置和机密），并打印出末尾带
`--approve <代码>` 的同一条命令。运行这条命令即可批准并安装。

**2. 准备 AIMP**

```powershell
git clone https://github.com/icacerescai/b-side.git
cd b-side
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Windows 默认会阻止脚本，`-ExecutionPolicy Bypass` 只对这一次运行生效。`install.ps1` 会在缺少 Microsoft Store 版 AIMP
时安装它，修复该版本无法保存设置的问题，并在 My Clouds 中开启串流。如果你使用 aimp.ru 版 AIMP，请跳过这一步：脚本会另外安装 Store 版。它也会替你完成第 1 步：从
GitHub 安装或更新插件，并在 Orca 要求批准时打印批准命令，所以在新电脑上只运行这个脚本就够了。脚本可以放心重复运行。选项：

- `-SkipSettings`: 安装 AIMP 并修复设置保存问题，但不改动 AIMP 的设置。
- `-SkipPlugin`: 只准备 AIMP，不安装插件。

然后在 Orca 右侧边栏打开 **B-Side**，选择你的音乐文件夹。它的图标是一张分成两半的唱片；B-Side 在 Orca 底部栏中没有按钮。

<a id="library-folders"></a>

## 选择你的音乐文件夹

第一次使用时，面板会询问你的音乐在哪里。它会列出这台电脑上有音乐的文件夹：Windows 的音乐文件夹，以及每个
OneDrive 的音乐文件夹（*Music*、*Música*、*Musik*、*音楽*…），每个都附带其中较大的子文件夹和歌曲数量。选择一个或多个，或者粘贴另一个文件夹的路径，然后点击 **使用这些文件夹**。B-Side 最多读取 16 个文件夹。

你随时可以更改：在面板中（音乐库选项里的 **更改文件夹**），或在 Orca 的
**Settings › Plugins › B-Side › Library folders** 中每行填写一个文件夹。这个设置留空时，B-Side 使用 Windows
的音乐文件夹。

索引在后台进行，期间你可以照常浏览。在一个 428 个 FLAC 文件的收藏上，第一次扫描用了大约 2 秒；之后面板会用保存的索引立即打开，以后的扫描只重新读取有变化的文件。

<a id="update"></a>

## 更新

```powershell
orca plugin update icacerescai.b-side
```

如果你在 2026 年 12 月 19 日之前安装了 B-Side，它在 Orca 中的名称是 `icaceresc.b-side`，来自其 GitHub 账号以前的名字（运行 `orca plugin list` 可查看你的是哪一个）。请在本指南的命令中使用这个名称：它会继续工作，设置也都保留。但对 Orca 来说，新名称是另一个插件，所以从目录安装的版本不会再收到新版本。要迁移，先运行 `orca plugin uninstall icaceresc.b-side`，再运行 `orca plugin install icacerescai/b-side`。Orca 会删除旧安装的设置和登录，因此你需要重新选择文件夹并重新连接云盘；你的音乐不受影响。

只有新版本申请更多权限时，Orca 才会再次请你批准（2.0 为了它的设置请求过一次，2.3.1 为了 **Native helper** 设置请求过一次）。Orca 会列出这项变化，并打印末尾带 `--approve <代码>` 的同一条命令；运行它即可。在你批准之前，现有版本会照常工作。如果你使用 `install.ps1`，在它的克隆里运行 `git pull` 获取最新版本；再次运行脚本也会更新插件。

<a id="aimp-setting"></a>

## B-Side 如何在 AIMP 中播放

AIMP 的 Remote API 能控制播放，但不能载入文件，所以 B-Side 像文件资源管理器那样把歌曲交给 AIMP。当你播放一张专辑或一首歌时，B-Side 请 AIMP 打开第一首歌；AIMP 清空它的 **Default** 播放列表，加入这首歌并播放。随后 B-Side 再加入专辑的其余歌曲。**添加到队列** 把歌曲加到 AIMP 正在播放的列表末尾，**下一首播放** 把它们放在当前歌曲之后（如果 AIMP 正在播放它自己的播放列表，则放在末尾）。如果没有在播放，两者都会直接播放这些歌曲。

这依赖 AIMP 的一项设置，B-Side 从不更改它：**选项 › 播放列表 › 文件添加 › 从外部应用程序打开文件 ›
默认动作**，保持 AIMP 的默认值 **添加到空播放列表 "Default"**（英文界面：*Preferences › Playlist ›
File adding › Open files from external applications › Default action: Add to empty playlist "Default"*）。如果选了其他值，AIMP 仍会播放这首歌，但每次都会放进一个新的播放列表标签页（*创建新播放列表*），或加到已经打开的播放列表里（*添加到当前播放列表*），专辑的其余歌曲会加到那个列表的末尾。

从某首歌开始播放时，B-Side 会载入整张专辑或整个列表，在 AIMP 静音时（并暂时关闭随机播放）用“下一首”
把 AIMP 移到你选的歌曲，所以“上一首”可以回到它之前的歌曲。大约需要两秒，之后静音和随机播放会恢复原样。

<a id="two-ways-to-use-it"></a>

## 云端的音乐

2026 年 11 月用一个包含 324 首 FLAC 曲目（8.1 GB）的 OneDrive 收藏测试过。B-Side 可以自己登录你的 [OneDrive](#onedrive) 或 [Dropbox](#dropbox) 并从那里串流播放。它也支持以下三种存放音乐的方式：

**在这台电脑上：全部功能。** 把音乐放在这台电脑的文件夹里（或放在设为 *始终保留在此设备上* 的 OneDrive 中）。磁盘上的文件可以使用全部功能：标签、封面、歌词和艺术家图片。按下面的结构存放，B-Side 就能找到它需要的文件：

```text
Music\
  Artist\
    artist.jpg            艺术家图片
    Album\
      cover.jpg           专辑封面，仅当文件标签里没有时才需要
      01 Title.flac
      01 Title.lrc        歌词，仅当文件标签里没有时才需要
```

**OneDrive 按需文件。** 把 B-Side 指向 OneDrive 音乐文件夹，并让它保持 *仅在云端*。B-Side 按文件夹名和文件名列出这些文件，从不打开仅在云端的文件，因为那样会下载它：测试中 324 首曲目不到一秒就进入了音乐库，没有下载任何东西。封面、歌词和艺术家图片只对保留在这台电脑上的文件显示。播放一首歌时，AIMP 打开它，OneDrive 会把整首下载下来并保留，直到你在文件资源管理器中对它选择 **释放空间**。面板会标出仅在 OneDrive 中的歌曲和专辑。

**私有云：串流，无需同步。** AIMP 通过内置的 **私有云**（My Clouds）直接从 OneDrive（或 Google Drive、Dropbox 等）播放，不需要 OneDrive 应用。你在 AIMP 里选择曲目，B-Side 的正在播放标签页负责显示和控制。工作电脑就用这种方式：参见[在工作电脑上](#work-pc)。

| | 这台电脑上 | 按需文件 | 私有云 |
|---|---|---|---|
| 在 B-Side 中浏览和搜索 | ✓ | ✓ 按文件夹名和文件名 | 在 AIMP 的私有云标签页中 |
| 播放、暂停、下一首、跳转、音量 | ✓ | ✓ | ✓ |
| 封面及其配色 | ✓ | 保留在这台电脑上的封面 | ✓ 来自 AIMP |
| 格式（编码、kHz、kbps） | ✓ 含位深 | ✓ 播放后 | ✓ 不含位深 |
| 歌词和艺术家图片 | ✓ | 保留在这台电脑上的文件 | — |
| 开始播放前 | 立即 | OneDrive 下载这首歌 | 6 到 10 秒（实测） |
| 磁盘 | 你的文件 | 播放过的歌会一直保留，直到你释放空间 | AIMP 的缓存，退出时清空 |

<a id="onedrive"></a>

## 在 B-Side 中连接 OneDrive

B-Side 可以自己以只读方式登录你的个人 OneDrive，并把你选择的文件夹加入音乐库：无需下载即可浏览和搜索每张专辑，带封面、艺人图片和歌词，并从你选的曲目开始在 AIMP 中播放。

1. **音乐库 › ⋯ › OneDrive › 连接 OneDrive**(首次运行界面上：**或连接你的 OneDrive**)。
2. B-Side 显示一个代码。在这台电脑、手机或其他设备上打开 **microsoft.com/link**，输入代码并用个人 Microsoft 账户登录。Microsoft 会询问是否允许 B-Side *读取你的文件* 并 *保持此访问权限*：点击接受。B-Side 从不接触你的密码。
3. 回到 B-Side，**选择文件夹**：打开 OneDrive 直到音乐文件夹，勾选它并按 **使用此文件夹**。B-Side 会列出其内容(几百首只需几秒)，专辑以云标记加入音乐库。随后它只一次从文件开头的几个字节读取每首曲目的标签（不读音频）。每 15 分钟或按 **立即同步** 时检查更改。

**播放。** B-Side 把专辑（或你的列表）放进 AIMP 正在使用的播放列表，连同你所选曲目之前的曲目，因此"上一首"可以回到它们：它先打开自己几秒钟的静音文件（`B-Side.wav`）开始一个新列表，加入链接，并在静音状态下（不到一秒）跳到你选的曲目。AIMP 通过 OneDrive 的下载链接串流每首歌，不往磁盘写入任何内容，也不需要 My Clouds（2026 年 11 月在 324 首 FLAC 的收藏上测得：2 到 8 秒出声，"下一首"约 2 秒，除 B-Side 的小图片和歌词外磁盘不变）。一个链接大约有效一小时，所以 B-Side 每次交给 AIMP 约 40 分钟的音乐，并在播放最后几首时追加下一部分；长时间暂停后它会更新链接，AIMP 仍停在原处。这需要 B-Side 在 Orca 中运行，插件启用期间它一直在运行。如果你也从 AIMP 的 My Clouds 播放这些文件，B-Side 会识别它们并显示歌词和艺人照片。

**已经在音乐库文件夹里？** 如果这个 OneDrive 文件夹同时也是你的音乐库文件夹之一（这台电脑上 OneDrive 应用的副本），B-Side 只显示一次这个收藏：专辑的所有曲目都在电脑上时从电脑读取，否则从 OneDrive。

**B-Side 保存什么，保存在哪里。**

- 登录：刷新令牌保存在 Orca 的加密插件机密中(由 Windows 针对你的账户保护)，并用只有 B-Side 工作进程读取的密钥 (`%LOCALAPPDATA%\B-Side\onedrive.key`) 加封。有效期约一小时的访问令牌只在内存中。两者都不会写入文件、日志或面板。
- 你选择的文件夹(名称和 ID)保存在 B-Side 的 Orca 存储中；其文件列表(名称、大小、日期和标签)在 `%LOCALAPPDATA%\B-Side\cloud\index.json`；下载的封面、艺人图片和歌词在 `%LOCALAPPDATA%\B-Side\cloud\files`。
- 交给 AIMP 的播放列表在 `%LOCALAPPDATA%\B-Side\queue`，AIMP 开始播放后(或下次启动时)删除。AIMP 会在自己的播放列表中保存这些地址；下载链接约一小时后失效。

**权限及撤销方法。** *Files.Read*(读取你的文件：B-Side 从不在 OneDrive 中写入、移动或删除任何内容)和 *offline_access*(无需每小时询问即可保持访问)。在 OneDrive 页面按 **断开连接** 会退出登录，并从这台电脑删除 B-Side 保存的以上内容；AIMP 存在它自己播放列表里的链接不由 B-Side 删除，它们在约一小时内失效。若要在 Microsoft 账户中一并移除 B-Side 的访问权限，请打开 **account.live.com/consent/Manage**。仅支持个人 Microsoft 账户。

<a id="dropbox"></a>

## 在 B-Side 中连接 Dropbox

B-Side 可以自行登录你的 Dropbox（只读），并像 OneDrive 一样把你选的文件夹加入音乐库：无需下载即可浏览和搜索每张专辑，带封面、艺人照片和歌词，并从你选的曲目开始在 AIMP 中播放。

1. **音乐库 › ⋯ › Dropbox › 连接 Dropbox**。
2. 浏览器会打开 Dropbox 自己的页面。在那里登录并点击 **允许**；B-Side 会自动知道（登录期间它在 `127.0.0.1:47731` 上监听，以接收 Dropbox 的回复）。B-Side 从不看到你的密码。
3. 回到 B-Side，**选择文件夹**：在 Dropbox 中打开到你的音乐文件夹，勾选并点击 **使用此文件夹**。B-Side 列出其内容，并只一次从文件开头的几个字节读取每首曲目的标签（不读音频）；每 15 分钟检查一次变化，或在你点击 **立即同步** 时检查。

**播放**与 OneDrive 相同：AIMP 通过 Dropbox 交给 B-Side 的短时有效链接串流每首曲目，不向磁盘写入任何内容；你收听时 B-Side 会更新这些链接。

**B-Side 保存什么，保存在哪里。** 登录信息：Orca 加密的插件密钥中的刷新令牌，用只有 B-Side 的 worker 能读取的密钥（`%LOCALAPPDATA%\B-Side\dropbox.key`）封存；访问令牌只在内存中。你选的文件夹在 B-Side 的 Orca 存储中；其文件列表以及下载的封面、艺人照片和歌词在 `%LOCALAPPDATA%\B-Side\cloud-dropbox`。

**权限与撤销方法。** 全部只读：*account_info.read*（连接的是哪个账号，避免另一个账号与上一个的音乐库混在一起）、*files.metadata.read*（列出你的文件夹和文件）、*files.content.read*（读取你播放的文件）。B-Side 从不写入、移动或删除你 Dropbox 中的任何内容。Dropbox 页面上的 **断开连接** 会退出登录，并从这台电脑删除上述登录信息和 B-Side 保存的内容。若还要在你的 Dropbox 账号中移除 B-Side 的访问权限，请打开 **dropbox.com/account/connected_apps**。

<a id="my-clouds"></a>

## 从私有云串流

1. 在 B-Side 面板中点击 **打开 AIMP**。
2. 在 AIMP 中打开 **私有云** 标签页，右键点击左栏的 **All**，选择 **添加存储**。
3. 服务：**OneDrive**（或其他）› **获取标记**。AIMP 的登录窗口是一个旧浏览器：输入你的邮箱，选择 **使用密码**（通行密钥或在手机上批准在这里都不起作用），然后输入身份验证器应用或短信中的验证码。允许访问 › **OK**。如果电脑上有工作或学校账户，请先阅读[工作或学校电脑](#work-account)。
4. 在左侧树中把音乐文件夹一直展开到某张专辑：私有云只列出所选文件夹里的曲目，不包括子文件夹。双击一首歌。

安装脚本会开启串流访问，所以曲目边下载边播放。AIMP 会把播放过的每首歌保留在缓存中（`%TEMP%\MyCloudsCache`，测试中每首 23 到 46 MB），并在退出时清空。如果 Microsoft 返回 *Too Many Requests*，等半小时后再点击 **获取标记**。

<a id="work-pc"></a>

### 在工作电脑上

1. 从 Microsoft Store 安装 AIMP，再安装 B-Side（`orca plugin install icacerescai/b-side`）。
2. 可选：运行 `install.ps1`（[安装](#install)），它会开启私有云的串流访问。
3. 按上面的步骤在私有云中添加你的个人 OneDrive，使用你的 **个人** 账户。
4. 在 AIMP 的私有云标签页中播放，在 B-Side 中控制和查看。

如果公司屏蔽了 AIMP 的登录或个人 OneDrive，就把想听的专辑复制到这台电脑的某个文件夹（或 U 盘）里，再在 B-Side 中添加它：在那里所有功能都可用，包括歌词。如果 B-Side 辅助程序的下载被屏蔽，请关闭 **Settings › Plugins › B-Side › Native helper**。B-Side 通过 AIMP 播放：不允许使用 AIMP 的地方，它就无法播放。

<a id="work-account"></a>

> **⚠ 工作或学校电脑：请用你的个人账户登录私有云。**
>
> 如果 Windows 登录了工作或学校账户，**获取标记** 打开的 Microsoft 登录页面可能会自动选用该账户，
> 这样私有云就会从你的工作 OneDrive 串流。在 AIMP › **私有云** › **添加存储** › **OneDrive** ›
> **获取标记** 中，选择 **使用其他帐户**，用你的个人 Microsoft 账户登录；如果 Microsoft 询问账户类型，
> 选择 **个人帐户**。当 Windows 有工作或学校账户时，安装脚本会提醒你。
>
> - **检查**：在私有云中打开这个存储。你应该看到个人 OneDrive 的文件夹（你的音乐）。如果看到工作文件，
>   或一个陌生的空 OneDrive，说明用的是工作账户。
> - **修正**：右键点击该存储 › **编辑存储** › **获取标记**，用个人账户重新登录。或者右键 › **移除存储**
>   （勾选 **删除本地缓存** 可同时删除它的缓存文件），然后重新添加。

<a id="sound-quality"></a>

## 音质

B-Side 从不碰音频本身：解码和播放都由 AIMP 完成。安装脚本会关闭 AIMP 的音效（淡入淡出、标准化、防削波和抖动）。增强效果由 AIMP 自己保存，请在它的音效窗口里检查。要让 CD 音质的文件不经重采样送到耳机，把设备在 Windows 中的格式设为相同的采样率：
**设置 › 系统 › 声音 › 你的设备 › 输出设置 › 格式：16 位，44100 Hz**。其他声音仍会和音乐一起播放。

想让 AIMP 独占设备？在 AIMP 的 **首选项 › 播放 › 设备** 中选择 *WASAPI Exclusive*。AIMP 播放时，该设备上的通知和通话将没有声音。

<a id="dj"></a>

## 智能体 DJ

你在 Orca 中使用的任何智能体（Claude Code、Codex 等）都能播放你的音乐：让它*放一张专辑*、*做一个慢歌歌单*、*把这张专辑加到最后*、*切到下一首*、*调小音量*，或者问*正在放什么*。

1. **设置 › Plugins › B-Side › Agent skill**：打开。B-Side 会把 `b-side` 技能写入 `~/.claude/skills` 和 `~/.agents/skills`（仅在这些文件夹存在时）；关闭后会删除。
2. 开启一个新的智能体会话并提出请求。

智能体在这台电脑上向 B-Side 发送小请求：`now_playing`、`control`（播放、暂停、下一首、上一首、停止、随机、重复）、`set_volume`、`search_library`、`play`（一张专辑、一位艺人、一首歌、按你顺序的歌曲列表，或与名称最匹配的结果）、`enqueue` 和 `play_collection`（随机播放整个收藏或其中一个文件夹）。B-Side 只在 `127.0.0.1:47729` 上应答，拒绝网页和其他主机，只读取音乐库、从不改动你的文件，也没有任何账号或设置相关的工具。关闭 **Agent DJ** 即可关停。同样的工具也通过 MCP（`contributes.mcpServers`）提供，供 Orca 为智能体开启 MCP 服务器时使用。

不用技能，直接在终端里：

```powershell
Invoke-RestMethod -Method Post -ContentType 'application/json; charset=utf-8' -Uri 'http://127.0.0.1:47729/dj/play' -Body '{"query":"Chrome Coastline"}'
```

B-Side 在 Orca 底部栏中没有按钮；命令面板里有 **B-Side: Play or pause**、**Next track** 和 **Previous track**。

<a id="how-it-works"></a>

## 工作原理

```text
Orca 面板 ──plugin.request──▶ B-Side worker (Node) ──stdin/stdout──▶ 辅助程序 (原生，Rust) ──▶ AIMP
正在播放 · 音乐库 · 搜索      音乐库索引、标签、                   Remote API：状态、控制、封面
                              搜索、播放队列                       Shell 动词：打开、添加到播放列表
                                    │                              列出文件夹、缩略图
                                    ▼
                       %LOCALAPPDATA%\B-Side\cache
                       library.json · 缩略图 · 播放队列
```

- **音乐库**：辅助程序只根据目录信息（名称、大小、日期和 Windows 属性）列出你的文件夹，所以列出时不会打开任何文件。worker 以只读方式读取本地文件的标签，整理出艺术家、专辑、歌曲和流派，并把索引保存在
  `%LOCALAPPDATA%\B-Side\cache\library.json`；封面和艺术家图片在它旁边生成小缩略图。重启 Orca 后会立即用保存的索引响应，并在后台刷新。面板只收到名称和不透明的 ID，从不收到文件路径。
- **播放**：辅助程序像文件资源管理器一样，通过 AIMP 自己的文件关联打开歌曲（*打开*，专辑其余歌曲则用 AIMP 的
  *添加到播放列表*，来源是 `%LOCALAPPDATA%\B-Side\queue` 中的一个简短 `.m3u8` 列表，B-Side 会在 10 分钟后删除它）。其他一切（状态、播放/暂停、跳转、音量、封面）都通过 AIMP 官方的 Remote API（窗口消息和共享内存
  `AIMP2_RemoteInfo`）。所有命令都在允许列表内。
- **辅助程序** 是一个小型原生程序（`bside-helper-x64.exe`，或 `-arm64.exe`，约 0.5 MB），由
  `native/helper` 中的 Rust 代码构建：不需要安装任何东西，只占用几 MB 内存，响应只需不到一秒。仓库中不包含任何程序：首次使用时，B-Side 从它自己这个版本的 GitHub 发布中下载适合你电脑的那一个，并且只有当它的 SHA-256 与该版本代码中固定的值一致时才运行（[验证辅助程序](#verify-helper)）。在此之前（下载中、离线、下载或校验失败），或者它无法启动时，例如被杀毒软件或工作电脑的策略拦截，B-Side 会改用同一个用 PowerShell 写的辅助程序（`native/aimp-helper.ps1`），并在日志（`orca plugin logs icacerescai.b-side`）中说明；后者会把它的 C# 部分只编译一次，放进缓存文件夹。
- Orca 以 *trusted worker* 方式运行 worker：一个拥有你的用户账户在这台电脑上权限的 Node 进程，所以 Orca 会请你批准。在 Orca 自身的权限中，它只申请自己的存储空间（你的语言和你上次停留在面板的位置）、自己的设置（音乐文件夹）和自己的机密（你连接的云盘的登录信息）：不用终端或工作区。

<a id="privacy"></a>

## 隐私

- 以只读方式读取你选择的文件夹：文件夹列表，以及电脑上文件的标签、内嵌封面、歌词和图片。仅在云端的文件从不打开。它也读取 AIMP 报告的当前歌曲信息：标题、艺术家、专辑、年份、格式和封面。
- 从不写入、移动或删除你的音乐文件。它只写入 `%LOCALAPPDATA%\B-Side`（索引、缩略图和播放队列，下载到
  `helper\<版本>` 的原生辅助程序，以及 PowerShell 辅助程序运行时生成的构建），以及它自己的 Orca 存储、设置和机密。文件夹路径只留在这台电脑上，从不发送。
- 除非你在 B-Side 中连接 OneDrive 或 Dropbox，否则不会触碰你的云盘账户或其登录；连接时你在 Microsoft 或 Dropbox 自己的页面上登录，B-Side 只读取你选择的文件夹（[OneDrive](#onedrive)、[Dropbox](#dropbox)）。OneDrive 应用和 My Clouds 各自登录。
- 没有在 B-Side 中连接云盘时，只在两件事上使用网络。每个版本一次，通过 HTTPS 从
  `https://github.com/icacerescai/b-side/releases/download/v<version>/bside-helper-<x64|arm64>.exe`
  下载它的原生辅助程序（约 0.5 MB；GitHub 从它自己的下载服务器提供），除了这个请求不发送任何内容；下载失败时，会在之后的某次启动时重试，依次等待 10 分钟、1 小时、6 小时和一天。要关闭它，在 **设置 › Plugins › B-Side ›
  Native helper** 中关掉：B-Side 就会一直使用 PowerShell 辅助程序，从不下载。另外，播放从云端串流的歌曲时，每 30 秒（检查失败后每 5 秒）打开并关闭一次到 `graph.microsoft.com:443` 的 TCP 连接来检查联网，不发送任何内容。电脑上的文件不需要别的。只在 127.0.0.1 上为 DJ 监听（[智能体 DJ](#dj)）。
- 仅当在 B-Side 中连接了 OneDrive 时，它还会与 Microsoft 通信：用 `login.microsoftonline.com` 登录，用 `graph.microsoft.com` 列出所选文件夹(只读)，用 OneDrive 的下载服务器获取小巧的封面、艺人图片和歌词、每首曲目开头的几个字节（标签）以及 AIMP 通过链接播放的曲目。保存的内容和撤销方法：[在 B-Side 中连接 OneDrive](#onedrive)。
- 只有在 B-Side 中连接了 Dropbox 时，它才会与 Dropbox 通信：`www.dropbox.com` 用于登录，`api.dropboxapi.com` 用于列出所选文件夹（只读），Dropbox 的下载服务器用于小封面、艺人照片和歌词、每首曲目开头的几个字节（标签）以及 AIMP 通过链接播放的曲目。登录期间它在 `127.0.0.1:47731` 上监听，以接收 Dropbox 的回复。它保存什么以及如何撤销：[在 B-Side 中连接 Dropbox](#dropbox)。
- 仅在你打开 **Agent skill** 时（默认关闭），它会把技能文件 `SKILL.md` 写入 `~/.claude/skills/b-side` 和 `~/.agents/skills/b-side`（仅在这些文件夹存在时），关闭该设置时删除（[智能体 DJ](#dj)）。

<a id="limitations"></a>

## 限制

- 已用 Microsoft Store 版 AIMP 4.60 和 aimp.ru 版 AIMP 5.40.2731（64 位）测试。两者都在电脑上时，B-Side 使用正在运行的那个；都没有运行时，依次使用 Program Files 中的、`%LOCALAPPDATA%\Programs\AIMP` 中的，最后是 Store 版。
- 播放依赖 AIMP 对其他应用打开的文件的 **默认动作** 保持默认值（[B-Side 如何在 AIMP 中播放](#aimp-setting)）。
- **下一首播放** 会让当前歌曲从同一位置重新开始，中间有短暂停顿，因为
  AIMP 只能把歌曲加到末尾。
- B-Side 不显示 AIMP 的播放列表。正在播放页面的格式来自 AIMP 的报告，如果文件在你的音乐库中还会加上位深；专辑页面显示从文件中读取的格式。
- 从私有云串流的歌曲不在音乐库中（AIMP 不对外提供它的云端文件列表），也不显示歌词和艺术家图片。
- 最多 16 个音乐文件夹。仅支持本机的 Orca。
- 在有工作或学校账户的电脑上，私有云可能会用该账户登录：参见[工作或学校电脑](#work-account)。
- 连接 OneDrive 仅支持个人 Microsoft 账户。OneDrive 或 Dropbox 列表在 B-Side 于 Orca 中运行时会持续播放；关闭 Orca 后，AIMP 还会再播放约 40 分钟。

<a id="troubleshooting"></a>

## 恢复与卸载

- **音乐库是空的或不是最新的**：检查文件夹（**更改文件夹**，或 Orca 的
  **Settings › Plugins › B-Side › Library folders**），然后点击 **重新扫描**。
- **每播放一首歌，AIMP 就多一个播放列表标签页**：把 AIMP 的 **默认动作** 改回 **添加到空播放列表 "Default"**
  （[B-Side 如何在 AIMP 中播放](#aimp-setting)）。
- **AIMP 关闭后忘记了设置**（Microsoft Store 版）：在仓库的克隆里（[安装](#install)第 2 步）运行 `powershell -ExecutionPolicy Bypass -File .\install.ps1 -SkipSettings -SkipPlugin`。
- **面板显示 AIMP 没有响应**：AIMP 已经 8 秒没有应答。请在任务管理器中结束它，然后重新打开。在它应答之前，B-Side 不会向它发送音乐，也从不替你关闭它。
- **AIMP 开着，面板却显示已关闭**：重启 AIMP，面板会自动重新连接。
- **杀毒软件拦截 `bside-helper-x64.exe`**：B-Side 仍会通过 PowerShell 辅助程序继续工作（日志会显示
  `using the powershell helper`）。你可以[验证该文件确实来自 B-Side](#verify-helper)，并在杀毒软件中允许它；下次启动 Orca 时 B-Side 会改用它（如果杀毒软件删除了它，会重新下载）。在不希望运行下载程序的电脑上，在 Orca 的
  **设置 › Plugins › B-Side** 中关掉 **Native helper**。
- **撤销安装脚本对 AIMP 的修改**：AIMP 原来的设置保存在同一位置的 `AIMP.ini.b-side.bak`。
- **卸载**：运行 `orca plugin uninstall icacerescai.b-side`（如果是用 `-Dev` 加载的，运行
  `orca plugin dev unload <路径>\b-side`）；如不再需要 AIMP，在 Windows 设置 › 应用 中卸载它，如果克隆过仓库，再删除克隆的文件夹。如果也想删除索引，删除 `%LOCALAPPDATA%\B-Side`。

<a id="verify-helper"></a>

## 验证辅助程序

原生辅助程序不是在你的电脑上构建的，也不在仓库里：GitHub Actions 根据本仓库中的代码（`native/helper`，配合
`native/build.mjs`）构建它，对它运行所有测试，并为它签发一份[构建来源证明](https://docs.github.com/actions/security-for-github-actions/using-artifact-attestations)。每个发布版本都附带这些构建 `bside-helper-x64.exe` 和 `bside-helper-arm64.exe`，并在 `SHA256SUMS` 中列出它们的
SHA-256；同样的 SHA-256 固定在该版本的代码中（`src/native-helper.mjs`）。首次使用时，B-Side 只从它自己这个版本的发布中下载适合你电脑的构建，保存到 `%LOCALAPPDATA%\B-Side\helper\<版本>`，并且只有当它的 SHA-256 与固定值一致时才运行；不一致的文件会被删除、从不运行，日志会说明原因。B-Side 的新版本会下载它自己的构建并删除旧的。它没有使用代码签名证书签名，所以 Windows 不会显示发布者。

- **比对校验和**：与发布版本 `SHA256SUMS` 中的校验和比对：

  ```powershell
  Get-ChildItem "$env:LOCALAPPDATA\B-Side\helper" -Recurse -Filter bside-helper-*.exe | Get-FileHash
  ```

- **检查它是在哪里构建的**：用 [GitHub CLI](https://cli.github.com)，对该文件或发布版本中的文件运行：

  ```powershell
  gh attestation verify "$env:LOCALAPPDATA\B-Side\helper\<版本>\bside-helper-x64.exe" --repo icacerescai/b-side
  ```

  如果较早的版本在这个名称下没有证明，请使用 `--repo icaceresc/b-side`，即构建时的账号名。

  它会给出构建该文件的工作流和提交。在克隆中，`node native/verify.mjs` 会对下载的辅助程序（或用 `--dir <文件夹>`
  对发布版本中的文件）做同样的检查，校验固定的 SHA-256，并确认该提交中的辅助程序代码与你的副本相同。
- **自己构建**：安装 [Rust](https://rustup.rs) 和 Visual Studio 的 C++ 生成工具（arm64 还需要 ARM64 工具），然后运行
  `node native/build.mjs x64`。rustup 会获取发布版本所用的 Rust 版本（`native/helper/rust-toolchain.toml`）。构建是确定性的：编译器和链接器版本与 GitHub 的 runner 相同，得到的字节完全一致；版本不同，得到的是同一个程序。在 `native/bin`（Git 忽略该文件夹）中有构建的克隆会使用它，不下载任何东西。
- **从不下载**：在 **设置 › Plugins › B-Side** 中关掉 **Native helper**；B-Side 会使用 PowerShell 辅助程序，它是 `native/aimp-helper.ps1` 中的纯文本。

<a id="develop"></a>

## 开发

一切都在仓库根目录运行：

```powershell
orca plugin test .        # 单元测试 (node:test)
orca plugin validate .
orca plugin dev watch . --check --shot .orca/shots
powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dev    # 加载这个文件夹，而不是 GitHub 上的版本
```

只有辅助程序会接触 AIMP：`native/helper`（Rust），用 `node native/build.mjs` 构建到 `native/bin`（Git 忽略该文件夹；那里有构建时用它代替下载），以及它的
PowerShell 孪生版 `native/aimp-helper.ps1`；原生版无法启动时，worker 通过一个传给
`powershell.exe -EncodedCommand` 的小加载器启动后者。两者通过 stdin/stdout 使用相同的 JSON 行通信，
`test/helper-parity.test.mjs` 会检查它们的回答是否一致；在 `native/helper` 中运行 `cargo test` 会执行 Rust 测试，
`node scripts/measure-helper.mjs --helper native` 会测量内存、启动时间和 CPU。音乐库在 `src/library/`，播放在
`src/playback.mjs`，面板在 `panel/`。GitHub Actions 会在 Windows 上运行 CI 工作流（[`.github/workflows/ci.yml`](../.github/workflows/ci.yml)）。

Orca 插件页面的图标、封面和截图由 `python docs/make-assets.py` 生成（需要 Pillow，以及 Chrome 或
Edge）：它用合成的演示音乐库渲染真实的面板，所以面板有改动时请重新运行。

<a id="credits"></a>

## 致谢与许可证

- B-Side：[MIT 许可证](../LICENSE)。
- [AIMP](https://www.aimp.ru)（作者 Artem Izmaylov）和 My Clouds 是独立的产品，不包含在本仓库中。这是一个独立项目，不是 AIMP 或 Orca 的官方项目。
- 国旗图标：[lipis/flag-icons](https://github.com/lipis/flag-icons)，[MIT 许可证](../panel/flags/LICENSE)。
- 皮肤字体：[Manrope](https://github.com/sharanda/manrope), [EB Garamond](https://github.com/octaviopardo/EBGaramond12), [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans)、[Press Start 2P](https://github.com/codeman38/PressStart2P) 和 [VT323](https://github.com/phoikoi/VT323)，[SIL Open Font License 1.1](../panel/fonts/)，随插件附带。
