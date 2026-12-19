# Contributing to B-Side

Thanks for helping. B-Side is a plugin for [Orca](https://github.com/stablyai/orca) that plays your
own music in AIMP on Windows. Issues, ideas and pull requests are welcome; issues labelled
[good first issue](https://github.com/icacerescai/b-side/labels/good%20first%20issue) are a good start.

## Run it

You need Windows 10 or 11, Orca 1.4.276 or later, Node.js 22 and AIMP, from the Microsoft Store or from
[aimp.ru](https://www.aimp.ru) ([Requirements](docs/guide.md#requirements)).

```powershell
git clone https://github.com/icacerescai/b-side
cd b-side
node --test                       # unit tests (no AIMP needed)
orca plugin validate . --json     # the manifest, as Orca checks it
orca plugin dev load . --json     # load it into Orca (it prints the --approve command)
```

Try it on invented music, never on someone's collection: `python docs/demo/make-demo.py` writes a
small demo library to `demo-library/` (needs numpy, Pillow and soundfile). The guide's
[Develop](docs/guide.md#develop) section explains the layout: `worker.mjs` and `src/` (the worker,
library, playback, OneDrive and Dropbox, and the agents' DJ), `panel/` (the sidebar panel), `native/` (the AIMP
helper in Rust).

## Pull requests

- One change per pull request, with a test when it changes behaviour (`test/*.test.mjs`).
- `node --test`, `orca plugin validate .` and `node scripts/size-budget.mjs` pass; CI runs them too.
- No binaries in the tree (the native helper is built by CI and attached to releases), no new
  dependencies without an issue first, and no real music, covers or names in images: use the demo
  library and `docs/make-assets.py`.
- B-Side only reads music: nothing may write, move or delete a music file, and nothing may send
  data anywhere but the services the person connects.
- The six READMEs come from `docs/make-readme.py`; the guides (`docs/guide*.md`) keep the same
  anchors in every language. English is fine: someone will translate.

## Report a bug

Open an issue with what you did, what happened and what you expected, your Windows, Orca, AIMP and
B-Side versions, and the lines of `orca plugin logs icacerescai.b-side` around it. B-Side's logs hold
no tokens, but read them first and remove folder or file names you would rather not share.

By contributing you agree that your work is released under the [MIT License](LICENSE).
