# Changelog

## Unreleased

### Changed

- **B-Side's GitHub account is now `icacerescai`** (it was `icaceresc`), and so is its name in Orca:
  `icacerescai.b-side`. An install made before keeps working as `icaceresc.b-side`, with its settings;
  the guide's [Update](docs/guide.md#update) says how to move. `install.ps1` updates whichever you have
  and never installs a second one.

## 2.8.1

Nothing changes in how the plugin works.

### Changed

- **B-Side's new logo everywhere.** The README, Orca's plugin page and their images now show the record
  in two halves that the sidebar has had since 2.8.0.

### Fixed

- **The README and the guide say what 2.8 does**, in the six languages: AIMP can also come from aimp.ru,
  installed in Program Files or unpacked in `%LOCALAPPDATA%\Programs\AIMP` (tested with 5.40.2731,
  64-bit); OneDrive and Dropbox are described together, and so is shuffling the whole collection or one
  folder; what happens when AIMP does not respond; and where to find B-Side in Orca.

## 2.8.0

### Added

- **AIMP unpacked in your own folder.** With AIMP closed, B-Side now also finds the official build
  without installer in `%LOCALAPPDATA%\Programs\AIMP` and uses it before the Microsoft Store
  edition. A classic AIMP in Program Files still comes first.

### Changed

- **B-Side's own record as its sidebar icon**, instead of the play triangle.
- **No B-Side button in Orca's bottom bar.** The panel shows what plays, and the palette keeps
  **Play or pause**, **Next track** and **Previous track**. The plugin still starts with Orca.

### Fixed

- **A hung AIMP gets no more music.** B-Side took an AIMP that did not respond for a closed one:
  each press of play handed it another file, which starts another `AIMP.exe` that waits on the hung
  one, and the panel offered **Open AIMP**. After 8 s of silence the panel and the DJ now say AIMP is
  not responding, and nothing is handed to it until it answers. B-Side never closes AIMP. Why AIMP
  froze on 4.60 is not known.
- With AIMP closed, an album or list started at a track other than the first now plays, instead of
  failing with "AIMP is closed".
- A failure that repeats every second is logged once, so it no longer pushes everything else out of
  Orca's plugin log.

## 2.7.0

### Added

- **Connect your Dropbox**, read only, like OneDrive. **Library › ⋯ › Dropbox › Connect Dropbox**
  opens Dropbox's own page in your browser; press **Allow** there and B-Side notices by itself.
  Choose the folders that hold your music: their albums join the library with covers, artist
  pictures and lyrics, are searchable at once, and play in AIMP streamed, nothing written to disk.
  Shuffle, the DJ for agents and `play_collection` work with Dropbox folders too.
  Permissions: `account_info.read`, `files.metadata.read`, `files.content.read`. The sign-in is
  sealed in Orca's secrets and **Disconnect** deletes it and what B-Side kept. No new plugin
  permissions. Guide: [Connect your Dropbox](docs/guide.md#dropbox).

### Changed

- The DJ names a cloud track's source `cloud` (OneDrive or Dropbox) instead of `onedrive`.
- The privacy page and the six READMEs and guides describe Dropbox: what it reads, its read-only
  permissions, where the sign-in stays and how to disconnect.

## 2.6.0

### Added

- **Your whole collection, shuffled.** The shuffle button beside the library's sections plays
  everything in random order; the library menu (⋯) also shuffles one library or OneDrive folder.
  Agents get `play_collection`: everything or one folder (a library folder, a OneDrive folder or
  any folder inside one, by name), shuffled unless asked not to. A library over 5000 tracks plays
  a random 5000.

### Fixed

- **Next right after a long list starts.** A long list (an artist, a playlist, the whole
  collection) now reaches AIMP in two steps, the first 20 tracks at once, so a Next pressed while
  AIMP still reads hundreds of new files no longer finds the end of the playlist and stops.

## 2.5.2

### Changed

- **What B-Side is for, first.** The README (six languages) and the catalog description now open
  with it: listen to and manage your own music collection from Orca while you build with agents.
- **README badges a user can use:** the latest version, B-Side's page in Orca's plugin catalog and
  the licence. The CI and Windows badges are gone (Windows is still named right below).

## 2.5.1

### Fixed

- **The DJ keeps accents and Japanese or Chinese names.** Its answers now say they are UTF-8, so
  Windows PowerShell 5.1 no longer turned "ROSALÍA" into "ROSALÃA" (curl and Node were fine). It
  also reads a request PowerShell 5.1 sends as ISO-8859-1, and the agent skill now asks for
  `charset=utf-8`, which keeps Japanese and Chinese searches whole.

## 2.5.0

### Added

- **A DJ any agent can drive.** Turn on **Agent skill** in B-Side's settings and ask Claude Code,
  Codex or another agent to put on an album, make a playlist, queue an album, skip, pause, set the
  volume or say what is playing. The agent talks to B-Side on this PC only (`127.0.0.1:47729`):
  `now_playing`, `control`, `set_volume`, `search_library`, `play`, `enqueue`. Read only on the
  music, nothing about accounts or settings; web pages and other hosts are refused; **Agent DJ**
  off closes it. The same tools are declared as an MCP server for when Orca offers MCP servers to
  agents (its switch is still off in 1.4.280). Tested live with a Codex agent.
- **What plays, in the status bar** (press it to play or pause), and palette commands **B-Side:
  Play or pause**, **Next track** and **Previous track**. The worker now runs while the plugin is
  on, so agents always reach it.
- A contributing guide and issue templates.

### Fixed

- **OneDrive: one AIMP playlist, Previous, long lists.** Playing from OneDrive opened a new AIMP
  playlist tab every time; it now uses the same playlist as local music (B-Side starts it with a few
  seconds of its own silence, `B-Side.wav`). The tracks before the one you chose are in it, so
  Previous goes back to them. Lists longer than an hour no longer stop: links go to AIMP about 40
  minutes of music at a time and are renewed while it plays or pauses.
- **A collection connected through OneDrive and also in a library folder shows once**: each album
  from the PC when all its tracks are there, otherwise from OneDrive.
- **The panel is light at rest**: the progress bar no longer redraws every frame (measured in Orca:
  9.4 % to 0.4 % of a core with AIMP stopped, 14.7 % to 1.4 % playing).
- **CD is deep black**, with the cover as a hint of colour and in the accent.
- **A 240 px sidebar**: the five playback controls fit, symmetric (the repeat button was cut and
  the panel scrolled sideways).
- **Connect OneDrive** shows the sign-in code large, in every skin, with buttons that wrap.

### Changed

- Needs Orca 1.4.276 or later. The README has flags in its language bar and a OneDrive picture.

## 2.4.2

### Fixed

- **A OneDrive track shows its album's cover, in Playing and in the mini player.** AIMP has no
  cover for a track it streams, and the Playing view took only AIMP's: the big picture fell back to
  the artist's picture (a band photo instead of the album) and the mini player above the tabs showed
  its placeholder. B-Side now gives a library track from OneDrive its album's cover (the folder's
  `cover.jpg`, as the Library shows it); a local track keeps AIMP's cover, else its album's. The
  artist's picture stands in only when the album has none.
- **Genres for OneDrive albums.** OneDrive's change list leaves out its music tags for most files
  (none of 642 FLAC tracks here), so a OneDrive library had no genres (*Genres · 0*), no track
  lengths and only the numbers in the file names. After a sync B-Side now reads each new track's
  tags from the first bytes of the file (HTTP Range requests, at most 4 MB per file and 64 to
  200 KB for a FLAC, never the audio; FLAC, MP3 and M4A), once, and keeps them with the list in
  `index.json`: genres, numbers, lengths and the format fill in as it reads. A file that cannot be
  read is tried at three syncs, then left to its folder and file names.

## 2.4.1

### Fixed

- **OneDrive and the native helper's download work behind an antivirus or proxy that re-signs
  HTTPS.** Kaspersky Endpoint Security and similar tools replace every site's certificate with one
  signed by their own root, which Windows trusts but Node, under Orca's plugin worker, did not: the
  OneDrive sign-in said `Microsoft's sign-in service did not answer (network)` and the helper's
  download from GitHub failed with `fetch failed`. The worker now trusts the Windows certificate
  store as well as Node's own CAs (Node's `tls.getCACertificates('system')`, no new dependency); a
  Node that cannot read it keeps the old behaviour. The helper still runs only with its pinned
  SHA-256.

## 2.4.0

### Added

- **Connect OneDrive: your OneDrive collection in the library, without downloading it.** Library ›
  ⋯ › OneDrive signs B-Side in to your personal OneDrive with a code you approve at
  microsoft.com/link, from any device, read only (`Files.Read`). Choose the folders with
  your music: their albums join the library with covers, artist pictures and lyrics (only those
  small files are downloaded), searchable at once, and kept up to date with Graph's delta. An album
  plays in AIMP from the track you choose through OneDrive's download links, streamed with nothing
  written to disk and no need for My Clouds (2 to 8 s to sound, measured). Disconnect forgets
  the sign-in and everything B-Side kept. The guide's "Connect your OneDrive in B-Side" says what is
  kept where and how to revoke the access.

### Security

- The sign-in lives in Orca's encrypted plugin secrets (new capability `secrets:own`), sealed with
  a key only the worker reads; the access token stays in memory. Nothing B-Side logs, stores or
  shows can hold a token (tested), and the playing track's address is never sent to the panel.

## 2.3.3

### Fixed

- **A lyrics file or artist picture that is only in OneDrive is no longer downloaded.** While a
  track played, B-Side read the `.lrc` beside it and the `artist.jpg` around it without checking
  whether they were only in the cloud, so OneDrive downloaded them. It now checks first (on
  Windows a file whose data is not on the PC has no allocated blocks; for a small file the
  helper's folder listing gives its attributes) and skips them, as the guide always promised.

### Changed

- **Streaming from the cloud is tested, no longer beta.** The guide's "Your music in the cloud"
  compares the three ways to keep your music (on the PC, OneDrive Files On-Demand, AIMP's My
  Clouds) with figures measured on a 324-track FLAC collection: what B-Side shows in each, the
  time until a track plays and the disk it uses. It adds a short recipe for a work PC, how to sign
  My Clouds in (with a password and a code: AIMP's sign-in window is an old browser), and corrects
  the cache: AIMP keeps each streamed track in its cache until it closes.

## 2.3.2

### Fixed

- **Synced lyrics no longer spill over the controls in a short sidebar.** Their top and bottom room
  was a percentage of the box's width, so in a sidebar of little height the lyrics ran under the
  progress bar and the buttons; it is now measured on the box's own height.

### Changed

- **A shorter README that shows what B-Side is at a glance**, in six languages: a new animated hero
  (B-Side in an editor's sidebar, through its skins and a cover's colours, sharp on retina screens),
  four benefits, a one-command install and links to a guide. Everything else moved to
  `docs/guide.md` (and `docs/guide.<lang>.md`), with the same anchors in every language.
- **A new store page**: an icon with depth, a cover with the three skins fanned out, and five
  screenshots at 1600x1000.
- **A smaller plugin.** Images went from 14.6 MB to under 2 MB at the same visual quality (WebP
  sized for the width GitHub and Orca show them), and unused images were removed. Orca's
  Community catalog held 2.3.1 for review because of its size; the CI now keeps the tree within a
  budget (`scripts/size-budget.mjs`).

## 2.3.1

### Changed

- **The repository carries no executable.** The native helper (`bside-helper-x64.exe`,
  `bside-helper-arm64.exe`) is no longer committed in `native/bin`; each release attaches the CI's
  builds with their `SHA256SUMS`. On first use B-Side downloads the one for the PC from its own
  version's release, over HTTPS, into `%LOCALAPPDATA%\B-Side\helper\<version>`, and runs it only
  when its SHA-256 is the one pinned in that version's code (`src/native-helper.mjs`); any other
  file is deleted, never run, and the log says why. Meanwhile, offline, or when the download or
  its check fails, the PowerShell helper answers as before, and the next try waits for a later
  start (10 minutes, then 1 hour, 6 hours, a day). A new version downloads its own build and
  removes the old one. Orca's Community catalog lists no repository with binary files.
- **A Native helper setting** (on by default) in Settings › Plugins › B-Side: off, B-Side never
  downloads the helper and always uses the PowerShell one, for example on a work PC.
- The CI checks that its builds are the pinned ones (a release tag fails otherwise) and that the
  repository tracks no binary; `native/verify.mjs` checks the downloaded helper (or `--dir` with a
  release's files) against the pins and its build attestation.
- README in six languages: what is downloaded, from where, how it is checked and how to turn it
  off (How it works, Privacy, Check the helper).

## 2.3.0

### Added

- **Lyrics size.** A− and A+ in the corner of the lyrics set their size in four steps, in all three
  skins; B-Side remembers it, and the current line stays highlighted and in view.
- **A demo library** (`docs/demo/make-demo.py`): invented artists and albums, original synthetic
  music in FLAC (44.1 kHz/16 bits and 96 kHz/24 bits), generated covers and original lyrics. The
  README, the plugin page and the announcement video use it, so no real album appears anywhere.

### Changed

- The README opens with an animation of the three skins playing and pausing, and walks through the
  product: library, search, album pages, lyrics, colours, the two ways to use it, installing and the
  native helper, in six languages.
- B-Side is presented first for the music on your PC. Streaming from the cloud (OneDrive with
  AIMP's My Clouds) is marked **beta, in testing**; its setup guide is unchanged.
- In Vinyl, the current lyric is ivory with a fine gold rule, so it stands out from the others.

## 2.2.2

### Fixed

- The logo stops when you pause, in all three skins: the CD, the record and the cassette's reels
  kept turning while paused since 2.1.0 (a stylesheet rule reset the pause). Found by recording the
  logo in the owner's Orca; a test now guards it.

### Docs

- The README (six languages) and the plugin page describe the product as it is now: the three
  skins, the format line, the lyrics toggle and CD's cover colours; no more format badges.

## 2.2.1

### Changed

- **CD** sits on neutral black and greys of its own, not on Orca's theme tint: without a cover (or
  with AIMP closed) everything is black and grey. With a cover, its colours tint every surface as
  one piece: the tab bar, the mini-player, the header, search, selected rows, buttons, progress and
  focus, with smooth transitions. An album page follows its own cover; everything else follows the
  playing track. A nearly monochrome cover (black and chrome, black and white) stays nearly black
  with a discreet accent from its most vivid colour, instead of a lilac made up from a few pixels.
  Checked for WCAG AA on 42 real covers in Orca's dark and light themes.
- **Vinyl**: gold is an accent now, not a surface. Old gold, no bright yellow: a dark tolex tab bar
  with the tab in use marked in fine gold, a dark knob with a fine champagne ring and pointer, dark
  buttons with gold lettering and borders.
- **Cassette** is calmer: fuchsia is a dosed accent (the wordmark, the first format part, a soft
  title shadow); keys, tabs and fields are outlined in cyan on dark violet like a Walkman's
  controls. Text and titles use VT323, whose c and o never mix (Pixelify Sans stays for Cyrillic;
  OFL, embedded); Press Start 2P remains for the wordmark, tabs and labels.
- **Lyrics** is a round toggle beside the track's title in every skin, so the transport row keeps
  its five symmetric controls and the volume row stands alone, centred, with a fixed-width value.
- The header gives the logo room: it is centred with air above and below, never touching the
  header's edge or the line under it, in any view or skin.

## 2.2.0

### Changed

- **A native helper.** B-Side now talks to AIMP through a small native program
  (`native/bin/bside-helper-x64.exe`, or `-arm64.exe` on ARM PCs; about 0.5 MB, written in Rust)
  instead of Windows PowerShell. Measured on one PC: about 9 MB of memory instead of about 90,
  plus no console host beside it (7 MB); its first answer in about 20 ms instead of 1.1 s; and
  0.16 s of CPU in ten minutes of use instead of 2.8 s. It needs nothing installed. Everything
  else works as before.
- If the native helper cannot start, for example because an antivirus or a work PC's policy
  blocks it, B-Side uses the PowerShell helper as before and says so in its log
  (`orca plugin logs icaceresc.b-side`).
- Covers in WebP now get thumbnails in the library, with Windows' WebP codec (Windows 11 has it):
  Windows' own image codecs replace GDI+, which could not read WebP.

### Trust

- The helper is built from the code in `native/helper` by GitHub Actions, tested there on x64 and
  ARM64, and only then given a signed build provenance attestation. Each release lists the
  binaries' SHA-256 in `SHA256SUMS`. [Check the helper](README.md#verify-helper) explains how to
  compare the checksum, check the attestation with `gh attestation verify`, or build it yourself.

## 2.1.2

### Changed

- The format is one sober line instead of badges: `FLAC | 16 bits | 44.1 kHz | 738 kbps | Stereo`
  (or MP3, Mono…), with thin separators in each skin's type; what is unknown is left out. The bit
  depth of the playing track now comes from the library (AIMP does not report it). No more
  "CD quality" label.
- Bigger logos in the three skins; the Vinyl tonearm is easy to see on and off the record.
- Vinyl leans into the valve amplifier: black tolex, cream piping, a brushed gold control panel for
  the tabs, the sleeve in a walnut frame, a knurled gold play knob whose pointer turns up when it
  plays, lyrics on stitched leather.
- CD takes its accent from the cover, like its background: play button, progress, volume, the tab
  in use, focus and the current lyric. A cover without vivid colour (black and white, greys) gets a
  neutral accent of its own tone, never the old fixed orange; checked for WCAG AA on 41 real covers
  in Orca's light and dark themes.
- Lyrics have one control in every skin, at the end of the volume row, filled while they show.

### Fixed

- The play/pause icon sat 9 to 11 px above the middle of its button (a style meant for album pages
  reached it); it is centred both ways now.
- The CD lyrics box went from grey to violet; it takes the cover's tint now.
- Vinyl's small capitals no longer change what screen readers say ("Playing", not "playing").
- Long genre names no longer break mid-word in Vinyl and Cassette; Cassette's empty-state titles
  are easier to read; the genre icon and the notices take each skin's colours; loading
  placeholders take each skin's shape; a wrapped format line never starts with a separator.
- Opening the panel no longer flashes coral while the colours settle: nothing animates on the
  first paint, and the stylesheet's own accent is neutral.

## 2.1.1

### Fixed

- While the library loads, its placeholder grid no longer prints stray `">` characters between
  the placeholder cards (a markup slip from 2.0, visible on slow starts).

## 2.1.0

### Added

- **Skins.** Press the logo in the top-left corner and pick one; B-Side remembers it.
  - **CD** (the default): today's B-Side, refined. Manrope type, glass bars, the colours of the
    playing cover. The logo is a disc showing its reflective side, iridescence turning while
    AIMP plays.
  - **Vinyl**: a listening room in brass, walnut and ivory. Cormorant and EB Garamond, small
    capitals, gold hairlines, the cover framed like a print. The logo is a turntable: the record
    turns at 33⅓ and the tonearm lowers onto it when you press play, and lifts off on pause.
  - **Cassette**: 8-bit vaporwave. Pixel type (Pixelify Sans, Press Start 2P), neon on violet,
    hard pixel shadows, an LED progress meter. The logo is a pixel tape whose reels turn.
- Each skin restyles the whole panel (Playing, Library, Search, lyrics, the mini-player and the
  quality badges) in Orca's light and dark themes, with text that keeps WCAG AA contrast.
- The fonts are embedded (SIL Open Font License, licences in `panel/fonts/`); nothing is loaded
  from the network.

### Fixed

- The play icon is centred optically in its button.
- The *Offline* banner no longer shows while a file from your PC plays: it is only for tracks
  streamed from the cloud. B-Side now checks the connection only while a stream plays, and a single
  failed check (a Wi-Fi blip) no longer counts as offline; two in a row do.

### Notes

- Animations run only while AIMP plays and the panel is visible, and stop with *Reduce motion*
  (the logo still shows playing with a halo, a light or the tonearm on the record).

## 2.0.1

### Changed

- Playing from a track loads the whole album or list and starts at that track, as Symfonium does,
  so Previous reaches the tracks before it. AIMP cannot open a playlist at an entry, so B-Side
  opens the first track, adds the rest and moves AIMP to your track with Next while AIMP is muted
  (shuffle off for that moment), then puts mute and shuffle back; about two seconds. **Play next**
  keeps the tracks before the playing one too.
- Folder cards show a short name such as "Hi-Fi Collection · OneDrive"; the full path is only in
  the tooltip, so folder paths do not show on screen or in screenshots.

## 2.0.0

Your music library, inside Orca: browse, search and play your collection from the panel, with AIMP
playing in the background.

### Added

- Library: Artists, Albums, Tracks and Genres, with covers and artist pictures; artist and album
  pages take their colours from the cover. Instant search, accent- and case-insensitive (it finds
  "Rosalía" when you type "rosalia"), including Japanese and Chinese titles.
- Play an album, play from any track, or add tracks to play next or at the end; AIMP plays them.
- The panel is a small music app: **Playing** (cover, lyrics shown when the track has them,
  controls), **Library** and **Search**, with a mini-player; two panes when the sidebar is wide.
- Library folders: pick them in the panel the first time (B-Side suggests your Music folder and
  your OneDrive's music folders with how many tracks each holds) or set them in Orca's Settings ›
  Plugins › B-Side › Library folders. This uses Orca's plugin settings, a new permission, so the
  update from 1.2 asks for approval once.
- Files On-Demand: files that are only in OneDrive's cloud are listed from their folder and file
  names and never opened by B-Side, so nothing is downloaded just by browsing.

### Changed

- The index (tags, covers, lyrics markers) is read once and kept in `%LOCALAPPDATA%\B-Side\cache`;
  later starts are instant and rescans only read changed files. On a 428-FLAC collection the first
  scan takes about 2 s.
- The helper's compiled code is cached there too, so B-Side starts faster after Orca has put its
  worker to sleep.

### Notes

- Playing from B-Side opens the first track in AIMP (AIMP clears its *Default* playlist and plays
  it) and adds the rest after it. This follows AIMP's default action for files opened from other
  apps; see the README if you changed it.
- B-Side reads your music folders and never writes to them.

## 1.2.1

Fixes the panel's buttons, which did nothing in 1.2.0.

### Fixed

- Play/pause, previous and next did nothing. Orca's `plugin.request` refuses an input that holds
  `undefined` (`invalid_params`) before the worker sees it, and the panel sent
  `{ command, args: undefined }` for every command without arguments. Inputs now go as plain
  JSON; volume, shuffle, repeat and mute, which carry arguments, were never affected.
- The play/pause button no longer redraws its icon every second, which could swallow a click.
- Covers bigger than 700 KB were dropped: AIMP sends the cover re-encoded, often as a PNG of
  0.8 MB or more for a detailed cover. The helper now re-encodes those as JPEG (at most 1000 px).
- The helper starts from a small loader that reads `native/aimp-helper.ps1`, so it is no longer
  bound by Windows' command-line length.

### Changed

- Lyrics are easy to find: a labelled **Lyrics** button on the cover whenever a track plays,
  highlighted when the track has lyrics and dimmed, with the reason, when it has none.

## 1.2.0

Lyrics, the artist's picture and colours that come from the cover.

### Added

- Lyrics for files on your PC: from the tags (FLAC `LYRICS`/`UNSYNCEDLYRICS`, ID3 `USLT`/`SYLT`)
  or a `.lrc` beside the track. Synced lyrics light up the current line and follow the song;
  press a line to jump there. Press the lyrics button on the cover to switch views.
- The artist's picture (`artist.jpg` in the artist folder) beside the artist's name, and in
  place of the cover when a track has none; its colours then tint the panel.
- Colours from the cover: a palette (dominant and secondary colours) builds the background
  gradient and the accent, crossfading between tracks, with text contrast checked against WCAG
  AA in Orca's light and dark themes.
- Two ways to use it, in the README: a personal PC (local disk plus My Clouds) and a work PC
  (streaming only). `install.ps1` warns when Windows is signed in to a work or school account,
  so My Clouds is signed in with your personal Microsoft account.

### Notes

- Lyrics and the artist picture need files on this PC: AIMP's Remote API passes neither on, and
  streamed My Clouds tracks reach B-Side only as `cloud://` addresses. Streamed tracks keep their
  cover, details and colours.
- B-Side now reads, never writes, the playing local file's tags, a `.lrc` beside it and the
  pictures in its album and artist folders.

## 1.1.0

Installs the way Orca plugins do, and holds up better against a real AIMP.

### Added

- `orca plugin install icaceresc/b-side` works: the plugin now lives at the repository root, so
  Orca installs it from GitHub and `orca plugin update icaceresc.b-side` keeps it current.
- Mute: press the speaker icon; moving the volume slider unmutes. While muted the panel keeps
  showing the volume AIMP will return to.
- Orca plugin page: icon, cover and four screenshots (`docs/`), regenerated from the real panel
  with `python docs/make-assets.py`.
- CI on Windows: unit tests, a smoke test of the real helper, PowerShell parse check,
  PSScriptAnalyzer and a manifest check.
- `install.ps1 -SkipPlugin` (only prepare AIMP) and `-Dev` (load the local folder for
  development).

### Changed

- `install.ps1` installs or updates the plugin from GitHub instead of loading the clone as a
  development plugin, and prints Orca's approve command instead of approving for you.
- The panel fits Orca's default sidebar (240 x 600) without scrolling: the cover gives way to the
  controls, long titles clamp to two lines, and a narrow header keeps the AIMP status readable.

### Fixed

- `play` no longer restarts a playing track and `pause` no longer resumes a paused one (AIMP's own
  commands do both); the worker now goes by AIMP's state.
- AIMP closing during a request reports "AIMP is closed" instead of "AIMP did not answer".
- A helper that had worked and then stopped restarts on the next request instead of waiting 10 s.
- Bad command arguments (a volume that is not a number, a negative position) are refused by the
  worker with a clear message instead of reaching AIMP.
- An untitled track shows "Untitled" in the panel's language instead of always in Spanish, and
  every error message is localized.

## 1.0.0

First release: AIMP's now playing, real format, controls and states in Orca's sidebar, in six
languages.
