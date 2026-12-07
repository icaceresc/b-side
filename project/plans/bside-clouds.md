# B-Side: Dropbox and Google Drive (phase 2 of JP-BSIDE-LAUNCH)

status: active
commits: authorized

Objective: after the launch (2.5.0), add Dropbox and Google Drive as clouds with the OneDrive
pattern (src/cloud/): B-Side's own app, PKCE without a secret, read only, the sign-in sealed in
`secrets:own`, the chosen folders listed into the library, playback streamed in AIMP. Same
authority as the launch (branches, PRs, review by another agent family, merge, tag, release,
update of the owner's install with CI green). Anything that costs money or needs the owner
(registrations, accounts, domain, forms, approvals) goes to the coordinator with `ask`, with exact
short steps, cost and time; nothing is paid without his OK.

Owner's choices (coordinator, 2026-11-28):

- Dropbox: an app in Dropbox's App Console (PKCE, no secret; `files.content.read` plus the minimum
  metadata scope); the App key is not secret. The owner has no Dropbox account: he creates a free
  one with demo albums, or a test account.
- Google Drive: tested with the owner's Google account in testing mode (the sign-in expires every 7
  days): say so in the README and the guide, and the panel shows a reconnect notice. The owner wants
  Google to verify what is needed.

## Night pass (JP-BSIDE-NIGHT, 2026-11-29)

Branch `icaceresc/bside-clouds` (from main at 2.5.2), pushed, not merged, not released. Research
and design with sources: project/clouds-research.md. Routing: this Worker Claude Code
`claude-sonnet-5-5`; Google research by a Codex worker (`gpt-6.2-sol`, high, read only), key claims
re-checked at Google's pages by this Worker. No account was created, used or asked for.

## Steps

- [x] Dropbox: implemented, reviewed by Codex, tested live, released as 2.7.0 (PR #40, tag v2.7.0, installed; the catalog holds 2.7.0 as under-review: update).
- [x] Google: research from Google's own sources what verification needs today: project/clouds-research.md
      (scopes, 7-day Testing expiry, 100-user caps, branding with home page, privacy policy and a
      Search Console verified domain, restricted-scope review and CASA; Google publishes no CASA price).
- [x] Google: `drive.file` + Picker from the evidence available without an account: Orca's panel CSP
      (`frame-src 'none'`, `script-src 'self'`, Orca commit 16552ad) and Google ("can no longer be
      displayed within an embedded webview") rule out Picker in the panel; the native Picker in the
      system browser with a loopback callback fits; Google documents `drive.file` grants per file
      only, so folder contents are unproven.
- [ ] Google: live test of a picked folder's contents with the owner's Google account (steps in
      project/clouds-research.md, about 20 minutes, free), when the owner allows it.
- [x] Dropbox: design (own app, Full Dropbox read scopes, PKCE with loopback, sealed refresh token in
      `secrets:own`, provider adapter over src/cloud/, 4-hour temporary links): project/clouds-research.md.
- [x] "My whole collection, shuffled": `library.collection` (src/library/collection.mjs),
      `player.playCollection`, DJ tool `play_collection`, agent skill (old text hash in PAST_SKILLS),
      panel shuffle button and per-folder items in the library menu, i18n x6, guide x6, CHANGELOG
      (Unreleased); `node --test` 253 pass, 0 fail, 7 skipped; `orca plugin validate .` ok.
- [x] Shuffle: independent review (Codex `gpt-6.2-sol` high, read only, 5 rounds): important findings
      fixed in 17af7a6, 32bdad9, 5d69026, ffa4e69 (folders by opaque id in `library.status`
      `shuffleFolders`, OneDrive folders with their synced PC copy via `twinFolders`/`twinAlias`
      and oneCopy's record of dropped copies, 120 s panel wait, scrolling menu, no echoed paths);
      last answer on ffa4e69: no blocking or important finding. Known and accepted: a typed
      OneDrive virtual path does not include PC-kept copies (agents never see those paths);
      generated menu labels could equal a literal folder name; Graph retries can outlast the panel's
      120 s wait (requests run in order, so nothing plays out of order).
- [x] Shuffle: live check on the owner's AIMP (owner's OK 2026-11-29; coordinator stopped before
      relaying, so the Worker ran it through `orca plugin dev request`, AIMP muted): whole collection
      (642) and one folder (24) start on a random track and Next moves across artists; AIMP put back
      (paused, unmuted, volume 64, its shuffle on), dev copy unloaded, its data restored.
- [x] Shuffle with sound (owner present, coordinator relayed "unmute"): AIMP API and the DJ agree:
      playing, random first track (Queen, Brighton Rock), position advancing, Next across artists;
      AIMP left paused, unmuted, volume 64; dev copy unloaded; skill restored.
- [x] Shuffle bug seen once live (whole collection, Next about 3 s after the request returned: AIMP
      stopped with no track). Not reproduced in 8 more tries (Next at 0.5 to 3 s, after an album,
      after a fresh worker). Inference: the first time, AIMP read the tags of 641 files it had not
      seen, and a Next during that found the end of a one-track playlist. Fix: `appendLong` in
      src/playback.mjs adds a long local list in two steps (20 tracks, then the rest); test "a long
      list goes to AIMP in two steps"; live after the fix: Next at 0.5 s and 2 s play on.
- [x] The owner tried the shuffle button in the dev panel (coordinator, 2026-11-29: "Todo bien").
- [ ] Dev copies and the owner's install: a dev copy with Agent skill off removed the installed
      plugin's skill files (their hash is in PAST_SKILLS) and both compete for 127.0.0.1:47729;
      restored by restarting the installed plugin. Test copies now skip skill sync (patched in the
      scratch copy only) with `agentAccess` false in local.b-side's settings. Before 2.6.0 decide
      whether `syncSkill(off)` should leave alone a skill another install wrote (issue #33 family).
- [x] 2.6.0 (shuffle only): PR #38 from main, Codex review (3 rounds on the release branch: guard
      the second append against a playlist switch, checked right before insertFile, play() stops
      instead of stepping or reopening; last: no blocking or important finding; minor left: an
      interrupted collection reports the requested count, an unused .m3u8 waits for stale cleanup),
      CI green, merged aa2a1d1, tag v2.6.0 (tag CI 46256444957 green, pins ok), release with
      SHA256SUMS; catalog `status.json` lists 2.6.0; owner's install updated 2.5.2 -> 2.6.0 (enabled
      again after the test, approval re-given), one B-Side only, skill rewritten with
      `play_collection`, DJ lists 7 tools. Main merged back into this branch.
- [x] Volo material for the 1/12 announcement (C:\Users\isaia\OneDrive\Imágenes\Bots\Volo\b-side):
      phrase 4 (shuffle) in frases.md, `b-side-shuffle.png` (dev panel on the demo library, CD skin).
- [x] Ask the coordinator for the owner's decisions and actions (Dropbox account, Google test,
      domain, shuffle release), with options: sent 2026-11-29 (msg_ed11437eca0a); the coordinator
      left them with buttons on item #75.
- [x] Owner's answers (2026-11-29): shuffle tested live then 2.6.0; he creates a free Dropbox account
      with demo albums; Google test guided with him; home page and privacy policy on GitHub Pages.
- [x] Guided steps for the owner: project/guided-sessions.md; Google probe
      `scripts/drive-picker-probe.mjs`; demo albums generated in scratch (not in Git).
- [x] Home page and privacy policy (en, es) in `site/`, reviewed by Codex for truth against the code.
- [x] Published `site/` on GitHub Pages (owner's GO 2026-11-29): branch `gh-pages` (commit 1a7a96d,
      built from site/ at ed27002 plus docs/icon.png and docs/hero.webp), Pages source gh-pages /,
      https://icaceresc.github.io/b-side/ (index, privacy, es/, es/privacy: HTTP 200). Codex review
      of ed27002: no blocking or important finding (minor: name OneDrive's sign-in and download hosts).
      To update: rebuild gh-pages from site/ the same way.
- [x] DJ and Google Drive (decided by the Strategic Companion for the owner, 2026-11-29, reversible):
      option a, the DJ does not return Google Drive tracks to agents (no search, play or queue of
      Drive items through the DJ); the panel shows and plays them. Implement with Google Drive and
      say so in the privacy policy then.
- [ ] Guided sessions with the owner: Dropbox (his existing free Basic account, 2 GB; demo albums
      Halcyon Tapedeck, Ríos de Ámbar y Sal, Prism Larkspur into "B-Side demo"; app, App key),
      Google probe.
- [x] Dropbox app registered (computer use with the owner's OK; he confirmed the API terms): "B-Side
      Music Player", scoped access, Full Dropbox, development status (only his account), scopes
      account_info.read + files.metadata.read + files.content.read, redirect
      `http://127.0.0.1:47731/dropbox`, public clients (PKCE) on. App key `s8oc3bkmak7zfva` (public;
      the App secret was never read). Demo albums are in his Dropbox under "B-Side demo".
- [x] Dropbox adapter (e8afa43): src/cloud/dropbox.mjs (App key, PKCE back to
      127.0.0.1:47731/dropbox with state, refresh token sealed in secrets:own with dropbox.key,
      read-only API: list_folder, get_metadata, get_temporary_link), the library over a `drive` and
      a `provider` (src/cloud/library.mjs, OneDrive's requests unchanged), OneDrive and Dropbox as
      one cloud (src/cloud/clouds.mjs), the panel's cloud page for both, strings x6; status keeps
      the sign-in's reason (also fixed for OneDrive); test/dropbox.test.mjs; 259 tests pass.
- [x] Dropbox live test (2026-12-07, owner away with total autonomy; AIMP was closed, started and closed
      again by the Worker, muted): dev copy loaded with the installed one disabled, Connect Dropbox on
      the open session (Continue, Allow, no login asked), "B-Side demo" chosen: 3 albums, 7 tracks,
      covers, a cloud badge; played muted, AIMP API and the DJ agree (playing, position advances), Next
      and Previous work; disk after: about 124 KB under cloud-dropbox (cover, lrc, thumbnails, index)
      plus a 64 KB queue stub, no audio file. Dev copy unloaded, Dropbox disconnected, installed 2.6.0
      enabled (approval re-given), one B-Side, skill rewritten, DJ answers. Fixes 98b6ba2, 780f002
      (DJ `source` is `cloud`; tool and skill text name Dropbox; tests use their own queue folder; Codex
      medium review, no blocking finding). Seen, not changed: after a worker restart a playing cloud
      track loses its cover and lyrics until the next track (the cloud queue lives in memory, as for
      OneDrive); one "reading tags stopped (offline)" mid-sync, the next sync read the rest.
- [x] Independent review of the Dropbox adapter (Codex `gpt-6.2-sol` high, read only, 7 rounds):
      fixed in cf3933c (revoke after a restart, odd loopback requests, account root per sign-in, a
      disconnect keeps another cloud's queue, honest browser page, Dropbox wording, only B-Side's
      virtual roots), c64365e, 86dfff5, 2a71550, 20173c5 (sign-in lifecycle one at a time, grant
      writes and removals under one lock with the session and grant checked inside, renewal bound to
      its grant, Cancel answers the true state); last answer on 20173c5: no blocking or important
      finding. 265 tests pass.
- [ ] Release Dropbox (README, guide x6, privacy page: Dropbox no longer "in development",
      CHANGELOG, review, CI, tag, catalog, owner's install) once the live test passes.
- [ ] A provider adapter in src/cloud/ (only if cheap), then Dropbox, then Google Drive; tests;
      guide and README x6; independent review; release; owner's install updated.
