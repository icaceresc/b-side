<p align="center">
  <img src="docs/flags/gb.svg" height="14" alt="United Kingdom flag"> <b>English</b> &nbsp;·&nbsp; <img src="docs/flags/py.svg" height="14" alt="Paraguay flag"> <a href="README.es.md">Español</a> &nbsp;·&nbsp; <img src="docs/flags/de.svg" height="14" alt="Germany flag"> <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <img src="docs/flags/jp.svg" height="14" alt="Japan flag"> <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <img src="docs/flags/cn.svg" height="14" alt="China flag"> <a href="README.zh.md">中文</a> &nbsp;·&nbsp; <img src="docs/flags/ru.svg" height="14" alt="Russia flag"> <a href="README.ru.md">Русский</a>
</p>

<h1 align="center"><img src="docs/icon.png" width="72" height="72" alt=""><br>B-Side</h1>

<p align="center"><b>Listen to and manage your own music collection from Orca while you build with agents.</b><br>
On your Windows PC, in your OneDrive or in your Dropbox, with synced lyrics, three skins and a DJ any agent can drive.<br>AIMP, a free player, does the playing.</p>

<p align="center">
  <img src="docs/hero.webp" width="100%" alt="An editor window with B-Side in its sidebar, playing a demo track with synced lyrics: the CD skin takes the colours of two covers, then Vinyl and Cassette, each with its logo turning">
</p>

<p align="center">
  <a href="https://github.com/icacerescai/b-side/releases/latest"><img alt="Latest version" src="https://img.shields.io/github/v/release/icacerescai/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icacerescai/b-side"><img alt="In Orca's plugin catalog" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### Your whole collection, a keystroke away

Artists, albums, tracks and genres from your own folders, with covers and the format read from
each file (FLAC · 24-bit · 96&nbsp;kHz). Press `/` or `Ctrl+K` and type: `rio` finds *Río*. The shuffle
button plays the whole collection in random order; with several folders, the **⋯** menu can
shuffle just one.

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="The panel dragged wide: a grid of demo albums beside Playing with synced lyrics"></p>

### Lyrics that follow the song

Synced lyrics light up line by line; A− and A+ set their size. They come from your files' tags
or a `.lrc` beside the track.

### Three skins, and a logo that plays along

CD wears the colours of every cover on a deep black, Vinyl is leather and quiet gold, Cassette is an 80s tape
deck in pixels. Press the logo to pick one. The logo plays along: the disc spins, the tonearm lifts when you
pause, the reels turn only while the music plays.

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="The same panel in the CD, Vinyl and Cassette skins"></p>

### Your OneDrive or Dropbox, without downloading it

Connect either one from the panel, read only: your personal OneDrive with a code you approve on
Microsoft's page from any device, Dropbox on its own page in your browser. The albums in the folders you
choose join the library with covers, artist pictures and lyrics, searchable at once. AIMP streams each
track without saving it to disk.

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="Connecting OneDrive with a code, a connected Dropbox folder, and the library playing a track from the cloud"></p>

### A DJ any agent can drive

Turn on **Agent skill** in B-Side's settings and ask Claude, Codex or any other agent to *put on that
album*, *make a playlist of slow songs*, *turn it down* or *what's playing?* It searches, plays, queues,
skips and sets the volume through B-Side on this PC only, and never changes your files or accounts.

### Local and private

B-Side only reads your music folders and never changes your files. No account, no tracking. Its
network use: a 0.5&nbsp;MB download of its own helper from GitHub, once per version (checked by SHA-256,
can be turned off); OneDrive or Dropbox, only if you connect one; a connection check with Microsoft
while a cloud track plays; and the agents' DJ, on 127.0.0.1 only.
[What it reads, writes and downloads](docs/guide.md#privacy).

## Install

In a terminal inside Orca:

```powershell
orca plugin install icacerescai/b-side
```

Orca lists what B-Side may do and prints the same command with `--approve <code>`: run it. Then open
**B-Side** in the right sidebar and pick your music folders. Its icon is a record in two halves; there is no
button in the bottom bar.

**Needs** Windows 10 or 11, [Orca](https://github.com/stablyai/orca) 1.4.276 or later and AIMP (free):
[from the Microsoft Store](https://apps.microsoft.com/detail/9PCLLLH15SMT) (4.60) or [from aimp.ru](https://www.aimp.ru) (tested with 5.40.2731, 64-bit),
installed in Program Files or unpacked in `%LOCALAPPDATA%\Programs\AIMP`. New to AIMP?
`install.ps1` sets up the Store edition for you: [Install in detail](docs/guide.md#install).

If AIMP stops responding, B-Side says so and sends it no music until it answers. It never closes AIMP.

## Learn more

[Choose your folders](docs/guide.md#library-folders) ·
[Everything it does](docs/guide.md#features) ·
[Troubleshooting](docs/guide.md#troubleshooting) ·
[Privacy](docs/guide.md#privacy) ·
[Update](docs/guide.md#update) ·
[Your music in the cloud](docs/guide.md#two-ways-to-use-it) ·
[Connect your OneDrive](docs/guide.md#onedrive) ·
[Connect your Dropbox](docs/guide.md#dropbox) ·
[The DJ for agents](docs/guide.md#dj) ·
[How it works](docs/guide.md#how-it-works) ·
[Check the helper](docs/guide.md#verify-helper) ·
[Develop](docs/guide.md#develop)

Open source (MIT): ideas and help are welcome, see [how to contribute](CONTRIBUTING.md).

---

<sub>[MIT](LICENSE). An independent project, not affiliated with AIMP or Orca. The images and the
demo music are made for B-Side: invented artists, original synthetic music and generated covers. [Credits](docs/guide.md#credits).</sub>
