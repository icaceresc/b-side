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
- [ ] Shuffle: live check on AIMP (muted) and at 240 px; it replaces AIMP's playlist, so it waits for
      the owner's OK. Then, if the owner says so, release it alone (it touches no cloud code).
- [x] Ask the coordinator for the owner's decisions and actions (Dropbox account, Google test,
      domain, shuffle release), with options: sent 2026-11-29 (msg_ed11437eca0a); the coordinator
      left them with buttons on item #75.
- [ ] Act on the owner's answers to those four questions.
- [ ] A provider adapter in src/cloud/ (only if cheap), then Dropbox, then Google Drive; tests;
      guide and README x6; independent review; release; owner's install updated.
