<p align="center">
  <img src="docs/flags/gb.svg" height="14" alt="United Kingdom flag"> <a href="README.md">English</a> &nbsp;·&nbsp; <img src="docs/flags/py.svg" height="14" alt="Paraguay flag"> <a href="README.es.md">Español</a> &nbsp;·&nbsp; <img src="docs/flags/de.svg" height="14" alt="Germany flag"> <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <img src="docs/flags/jp.svg" height="14" alt="Japan flag"> <b>日本語</b> &nbsp;·&nbsp; <img src="docs/flags/cn.svg" height="14" alt="China flag"> <a href="README.zh.md">中文</a> &nbsp;·&nbsp; <img src="docs/flags/ru.svg" height="14" alt="Russia flag"> <a href="README.ru.md">Русский</a>
</p>

<h1 align="center"><img src="docs/icon.png" width="72" height="72" alt=""><br>B-Side</h1>

<p align="center"><b>エージェントと開発しながら、自分の音楽コレクションを Orca で聴いて管理できます。</b><br>
Windows PC でも OneDrive でも Dropbox でも、同期歌詞と 3 つのスキン、どのエージェントでも操れる DJ 付き。<br>再生は無料プレーヤーの AIMP が担当します。</p>

<p align="center">
  <img src="docs/hero.webp" width="100%" alt="サイドバーに B-Side を表示したエディターのウィンドウ。デモ曲を同期歌詞つきで再生し、CD スキンが 2 枚のジャケットの色に変わり、続いてレコード、カセットに切り替わる。どのロゴも回転している">
</p>

<p align="center">
  <a href="https://github.com/icacerescai/b-side/releases/latest"><img alt="最新バージョン" src="https://img.shields.io/github/v/release/icacerescai/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icacerescai/b-side"><img alt="Orca のプラグインカタログに掲載" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT ライセンス" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### コレクション全体を、キーひとつで

自分のフォルダーにあるアーティスト、アルバム、曲、ジャンルを、ジャケットと各ファイルから読んだフォーマット（FLAC · 24&nbsp;ビット · 96&nbsp;kHz）とともに表示。`/` か `Ctrl+K` を押して入力すれば、`rio` で *Río* が見つかります。シャッフルボタンでコレクション全体をランダムに再生できます。フォルダーが複数あれば、メニュー **⋯** から 1 つだけをシャッフルできます。

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="幅を広げたパネル。デモアルバムのグリッドの横に、同期歌詞つきの再生画面"></p>

### 曲に合わせて進む歌詞

同期歌詞が 1 行ずつ光り、A− と A+ で大きさを変えられます。歌詞はファイルのタグか、曲の横に置いた`.lrc` から読み込みます。

### 3 つのスキンと、音楽に合わせて動くロゴ

CD は深い黒の上にジャケットごとの色をまとい、レコードは革と落ち着いた金、カセットは 80 年代のテープデッキをピクセルで。ロゴを押してスキンを選びます。ロゴも一緒に動きます。ディスクが回り、一時停止でトーンアームが上がり、リールは再生中だけ回ります。

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="同じパネルを CD、レコード、カセットの各スキンで表示"></p>

### OneDrive や Dropbox を、ダウンロードせずに

どちらもパネルから読み取り専用でつなげます。個人用 OneDrive は、どの端末でも Microsoft のページでコードを承認するだけ。Dropbox はブラウザーで Dropbox 自身のページからサインインします。選んだフォルダーのアルバムはジャケット、アーティスト画像、歌詞とともにライブラリに加わり、すぐに検索できます。AIMP は各曲をストリーミング再生し、ディスクには保存しません。

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="コードで OneDrive をつなぐ画面、接続済みの Dropbox フォルダー、クラウドの曲を再生中のライブラリ"></p>

### どのエージェントでも DJ に

B-Side の設定で **Agent skill** をオンにすれば、Claude や Codex などのエージェントに「このアルバムをかけて」「ゆっくりした曲でプレイリストを作って」「音量を下げて」「今何が流れてる？」と頼めます。検索、再生、キュー追加、スキップ、音量調整をこの PC の B-Side を通じて行い、ファイルやアカウントは一切変更しません。

### ローカルで、プライベート

B-Side は音楽フォルダーを読むだけで、ファイルを変更しません。アカウント不要、トラッキングなし。ネットワークを使うのは、バージョンごとに 1 回の GitHub からの自前ヘルパー（0.5&nbsp;MB、SHA-256 で検証、オフにも可）のダウンロード、接続した場合だけの OneDrive と Dropbox、クラウドの曲の再生中に行う Microsoft への接続確認、そして 127.0.0.1 だけで動くエージェント用 DJ です。
[何を読み、書き、ダウンロードするか](docs/guide.ja.md#privacy)。

## インストール

Orca の中のターミナルで：

```powershell
orca plugin install icacerescai/b-side
```

Orca が B-Side に許可される内容を表示し、`--approve <コード>` を付けた同じコマンドを出力するので、それを実行します。あとは右のサイドバーで **B-Side** を開き、音楽フォルダーを選ぶだけです。アイコンは 2 つに分かれたレコードです。下部バーにボタンはありません。

**必要なもの：** Windows 10 または 11、[Orca](https://github.com/stablyai/orca) 1.4.276 以降、AIMP（無料）。AIMP は [Microsoft Store 版](https://apps.microsoft.com/detail/9PCLLLH15SMT)（4.60）か [aimp.ru 版](https://www.aimp.ru)（5.40.2731、64 ビットでテスト済み）で、後者は Program Files にインストールするか `%LOCALAPPDATA%\Programs\AIMP` に展開します。AIMP がまだなら `install.ps1` が Store 版を準備します：[インストールの詳細](docs/guide.ja.md#install)。

AIMP が応答しなくなると、B-Side はそれを知らせ、応答があるまで曲を送りません。AIMP を勝手に終了することはありません。

## もっと知る

[フォルダーを選ぶ](docs/guide.ja.md#library-folders) ·
[できることすべて](docs/guide.ja.md#features) ·
[トラブルシューティング](docs/guide.ja.md#troubleshooting) ·
[プライバシー](docs/guide.ja.md#privacy) ·
[アップデート](docs/guide.ja.md#update) ·
[クラウドにある音楽](docs/guide.ja.md#two-ways-to-use-it) ·
[OneDrive に接続](docs/guide.ja.md#onedrive) ·
[Dropbox に接続](docs/guide.ja.md#dropbox) ·
[エージェント用 DJ](docs/guide.ja.md#dj) ·
[しくみ](docs/guide.ja.md#how-it-works) ·
[ヘルパーを確認する](docs/guide.ja.md#verify-helper) ·
[開発](docs/guide.ja.md#develop)

オープンソース（MIT）です。アイデアや協力を歓迎します：[貢献の方法](CONTRIBUTING.md)。

---

<sub>[MIT](LICENSE)。AIMP や Orca とは関係のない、独立したプロジェクトです。画像とデモ音楽は B-Side のために作ったもので、架空のアーティスト、オリジナルの合成音楽、生成したジャケットを使っています。[クレジット](docs/guide.ja.md#credits)。</sub>
