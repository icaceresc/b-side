# Phase 2 clouds: Google Drive research and Dropbox design

Written 2026-11-29 for project/plans/bside-clouds.md. No account was created, used or asked for;
nothing was paid or accepted. Labels: **fact** (checked at the source named), **inference**,
**recommendation**.

## Google Drive

### What Google requires (fact, Google's own pages, dates as each page shows them)

| Topic | What it says | Source |
|---|---|---|
| Scopes | `drive.file` is non-sensitive and recommended: per-file access to files the app creates, the user opens with it, or picks in Picker. `drive.readonly` and `drive.metadata.readonly` are **restricted**. | developers.google.com/workspace/drive/api/guides/api-specific-auth (2026-09-03) |
| Testing status | An External app in Testing takes up to 100 listed test users; Drive consent and its refresh token **expire 7 days** after consent. | support.google.com/cloud/answer/15549945; developers.google.com/identity/protocols/oauth2#expiration (2026-11-19) |
| Unverified in production | Requesting an unapproved sensitive or restricted scope shows the unverified-app screen and caps the project at **100 new users for its lifetime**. | support.google.com/cloud/answer/7454865; .../oauth2/production-readiness/overview (2026-05-22) |
| Branding (any public app) | App name, logo optional, support email, a public **home page** describing the app and its use of Google data, a **privacy policy** on the same domain, authorized domains **verified in Search Console** by an owner or editor of the project; terms of service link per the policy. | .../oauth2/production-readiness/brand-verification (2026-11-10); .../oauth2/policies (2026-08-05) |
| Restricted scopes | Restricted-scope review: justify why a narrower scope does not work, unlisted YouTube demo of the consent flow, and an annual security assessment (**CASA**) when Google assigns one (the guide ties it to restricted data reaching a third-party server; a desktop app talking to Drive directly may not need it: Google decides). Re-assessment every 12 months. | .../restricted-scope-verification (2026-11-10); support.google.com/cloud/answer/13465431 and /13463816 |
| CASA cost | Google charges nothing; the developer pays the authorized lab its fee. **Neither Google nor the App Defense Alliance publishes a price**; any figure would be a lab's quote. | support.google.com/cloud/answer/13463817; appdefensealliance.dev/casa/casa-tiering (2026-06-27) |
| Picker and folders | Picker can let the user select folders (`setSelectFolderEnabled`, native `allow_folder_selection=true`), and returns the picked ids. Google documents the `drive.file` grant **per file**: nothing documents that picking a folder grants its files, its subfolders or files added later. | .../picker/reference/picker.docsview.setselectfolderenabled (2025-06-20); .../picker/guides/desktop-mobile-picker (2026-10-12); api-specific-auth |
| Picker in an app | The web Picker needs an API key, a Web OAuth client and a registered JavaScript origin (loopback `http://127.0.0.1:port` is allowed). The native (desktop) Picker opens Google's page **in the system browser** (`trigger_onepick=true`, `drive.file` only) and "can no longer be displayed within an embedded webview". Google's OAuth policy blocks sign-in in embedded user agents (`disallowed_useragent`). | .../picker/guides/overview (2026-09-14); .../picker/guides/desktop-mobile-picker; .../oauth2/native-app (2026-11-19) |
| Desktop sign-in | Client type "Desktop app", PKCE (S256), loopback redirect `http://127.0.0.1:<port>`; the client secret is not confidential for a desktop app and is documented as optional in the code exchange and refresh. | .../oauth2/native-app (2026-11-19) |

### What Orca allows (fact, Orca's source)

`stablyai/orca` `src/shared/plugins/frames/plugin-panel-shell.ts` (commit 16552ad, 2026-11-11), the
CSP of every plugin panel: `script-src 'self' 'unsafe-inline'`, `connect-src 'self' data: blob:`,
`frame-src 'none'`, `form-action 'none'`; navigation and popups are fenced per guest. The
plugin-authoring skill says the same: "No network: requests outside the plugin's files fail".

### Verdict on `drive.file` + Picker

- **Picker cannot run inside B-Side's panel** (fact: it loads `apis.google.com` scripts and a
  `docs.google.com` frame, both refused by the CSP; Google itself refuses embedded webviews).
- **It can run in the system browser** (inference from the two facts above plus the OneDrive flow
  B-Side already has): the worker opens Google's native Picker URL with `shell.openExternal` on a
  press, and receives the picked ids and the code on a loopback callback (127.0.0.1), as a desktop
  app. No web page of B-Side's is needed.
- **Whether a picked folder gives its contents is not established**: Google documents per-file
  grants only. It needs a live test with the owner's Google account (steps below). If it does not,
  `drive.file` means picking tracks one by one, which does not serve "my collection".
- The real test was not run: it needs a Google Cloud project, an OAuth client and a signed-in
  account, which this mission may not create or use.

### Live test, when the owner allows it (about 20 minutes, free)

1. In the owner's Google account: a Cloud project, the Drive API and Picker API on, an OAuth client
   of type "Desktop app", consent screen External in Testing with the owner as test user.
2. A Drive folder `B-Side test` with one track and a subfolder with another.
3. A scratch script (not B-Side) opens the native Picker URL with `allow_folder_selection=true`, the
   owner picks only the folder, the loopback receives the code; exchange it with PKCE and **no
   secret**.
4. Check: `files.list` with `'<folder>' in parents`; `files.get` (`isAppAuthorized`) and
   `alt=media` for both tracks; add a third track and repeat; then pick one file alone as a control.
5. Revoke the grant at myaccount.google.com/permissions.

### Recommendation

1. Run the live test above. If a picked folder gives its tracks and subfolders, build Google Drive
   on `drive.file` + native Picker in the system browser: no restricted scope, no CASA; publishing
   needs only branding verification (home page, privacy policy, a verified domain).
2. If it does not, the choice is the owner's: (a) Testing mode only, with `drive.readonly` (100
   listed users, reconnect every 7 days, nothing to verify), or (b) production with `drive.readonly`:
   restricted-scope review, a demo video and possibly CASA paid to a lab (price unknown until a lab
   quotes). Option (a) fits a personal player today; (b) only if Google Drive users ask for it.
3. Either way B-Side needs a domain for the home page and privacy policy before leaving Testing
   (`icacerescai.github.io` with Search Console verification costs nothing; a custom domain costs
   its registration).

## Dropbox (design)

### Facts (Dropbox's own pages)

- OAuth guide (developers.dropbox.com/oauth-guide): PKCE is the flow for apps that cannot keep a
  secret ("Open source applications" is one of the listed cases); `token_access_type=offline` returns
  a refresh token; access types are **App Folder** (only `/Apps/<app>`) or **Full Dropbox** (what
  the scopes allow, everywhere).
- API spec (github.com/dropbox/dropbox-api-spec, `files.stone`): `files/list_folder` with
  `recursive: true` plus `list_folder/continue` and a cursor (a later sync reads only changes, like
  Graph delta); `files/get_temporary_link` gives a link "to stream content of a file" that
  **expires in four hours** (Graph's links last about one).
- Developer guide (dropbox.com/developers/reference/developer-guide): a new app is in
  **development status** and links only its owner's account; "Enable additional users" allows up to
  500 accounts; after 50 linked users the app has two weeks to get **production approval** (free,
  reviewed against the branding guidelines, an app icon needed).

### Design

| Part | Choice |
|---|---|
| App | B-Side's own app in the Dropbox App Console, **Full Dropbox** access (a collection lives anywhere; App Folder would make people move it), scopes `files.metadata.read` and `files.content.read` only (plus whatever basic scope the console insists on: to check when registering). The App key is public, like OneDrive's client id; no secret is shipped. |
| Sign-in | PKCE S256, `token_access_type=offline`. The panel's "Connect Dropbox" press opens dropbox.com/oauth2/authorize in the system browser (`shell.openExternal`); the redirect is a loopback page the worker serves once, on a port registered in the app (for example `http://127.0.0.1:47731/dropbox`), with a `state` check. Fallback when the port is taken: Dropbox's no-redirect mode, where the person pastes the code shown by Dropbox into the panel. |
| Secrets | Refresh token sealed with `vault.mjs` into `secrets:own` (key `dropbox.refreshToken`), access token in worker memory; Disconnect revokes (`auth/token/revoke`) and deletes both, as OneDrive does. |
| Library | A provider adapter beside Graph: `list(folder, cursor)`, `download(range)`, `streamLink(id)`. `src/cloud/library.mjs` keeps its records, tags from the first bytes (HTTP Range on a temporary link), sidecars and virtual paths, under a provider prefix: `\\b-side-dropbox\<folder id>\...`. Folder ids are Dropbox `id:` values. |
| Playback | AIMP gets `get_temporary_link` URLs; the 40-minute chunk renewal of 2.5 works unchanged (links last 4 h). |
| Privacy | Read only by scope and by code (only `list_folder`, `get_metadata`, `get_temporary_link`, `download`); guide and README name Dropbox's hosts in the network list. |
| Cost | Free for the owner and for users. |

What it needs from the owner: a Dropbox account (free Basic, 2 GB, enough for a demo album set) to
own the app and test it; registering the app (about 5 minutes); later, production approval when
50 people have linked it.

### Adapter cost (inference)

`library.mjs` calls Graph in 12 places through 5 methods (`get` for delta and children, `pages`,
`download`, `downloadUrl`, `range`);
an adapter is a few hundred lines with tests, then Dropbox is its second implementation. Google
Drive would be the third, once its scope is decided.
