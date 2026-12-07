<p align="center">
  <img src="docs/flags/gb.svg" height="14" alt="United Kingdom flag"> <a href="README.md">English</a> &nbsp;·&nbsp; <img src="docs/flags/py.svg" height="14" alt="Paraguay flag"> <a href="README.es.md">Español</a> &nbsp;·&nbsp; <img src="docs/flags/de.svg" height="14" alt="Germany flag"> <b>Deutsch</b> &nbsp;·&nbsp; <img src="docs/flags/jp.svg" height="14" alt="Japan flag"> <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <img src="docs/flags/cn.svg" height="14" alt="China flag"> <a href="README.zh.md">中文</a> &nbsp;·&nbsp; <img src="docs/flags/ru.svg" height="14" alt="Russia flag"> <a href="README.ru.md">Русский</a>
</p>

<h1 align="center"><img src="docs/icon.png" width="72" height="72" alt=""><br>B-Side</h1>

<p align="center"><b>Hör und verwalte deine eigene Musiksammlung in Orca, während du mit Agenten entwickelst.</b><br>
Auf deinem Windows-PC, in deinem OneDrive oder in deiner Dropbox, mit synchronen Songtexten, drei Skins und einem DJ, den jeder Agent bedienen kann.<br>Abgespielt wird sie von AIMP, einem kostenlosen Player.</p>

<p align="center">
  <img src="docs/hero.webp" width="100%" alt="Ein Editorfenster mit B-Side in der Seitenleiste, das einen Demo-Titel mit synchronisiertem Songtext spielt: der Skin CD nimmt die Farben zweier Cover an, dann folgen Vinyl und Kassette, jeweils mit drehendem Logo">
</p>

<p align="center">
  <a href="https://github.com/icaceresc/b-side/releases/latest"><img alt="Neueste Version" src="https://img.shields.io/github/v/release/icaceresc/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icaceresc.b-side"><img alt="Im Plugin-Katalog von Orca" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT-Lizenz" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### Deine ganze Sammlung, einen Tastendruck entfernt

Interpreten, Alben, Titel und Genres aus deinen eigenen Ordnern, mit Covern und dem aus jeder
Datei gelesenen Format (FLAC · 24&nbsp;Bit · 96&nbsp;kHz). Drück `/` oder `Strg+K` und tippe: `rio` findet *Río*.

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="Das verbreiterte Panel: ein Raster von Demo-Alben neben der Wiedergabe mit synchronisiertem Songtext"></p>

### Songtexte, die dem Lied folgen

Synchronisierte Songtexte leuchten Zeile für Zeile auf; A− und A+ ändern ihre Größe. Sie kommen
aus den Tags deiner Dateien oder aus einer `.lrc` neben dem Titel.

### Drei Skins und ein Logo, das mitspielt

CD trägt die Farben jedes Covers auf tiefem Schwarz, Vinyl ist Leder und dezentes Gold, Kassette ein Tapedeck
der 80er in Pixeln. Drück aufs Logo, um einen zu wählen. Das Logo spielt mit: die Scheibe dreht sich, der
Tonarm hebt sich bei Pause, die Spulen drehen sich nur, solange Musik läuft.

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="Dasselbe Panel in den Skins CD, Vinyl und Kassette"></p>

### Dein OneDrive, ohne Download

Verbinde dein persönliches OneDrive im Panel mit einem Code, den du auf Microsofts Seite bestätigst,
von jedem Gerät aus. Seine Alben kommen mit Covern, Künstlerbildern und Songtexten in die Bibliothek,
sofort durchsuchbar, und laufen in AIMP als Stream: nichts wird auf die Platte geschrieben. Nur lesend. Dropbox (neu in 2.7) funktioniert genauso, die Anmeldung läuft auf Dropboxs eigener Seite.

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="OneDrive mit einem Code verbinden, der verbundene Ordner und die Bibliothek, die einen Titel aus OneDrive spielt"></p>

### Ein DJ, den jeder Agent bedienen kann

Schalte **Agent skill** in B-Sides Einstellungen ein und bitte Claude, Codex oder einen anderen Agenten,
*dieses Album aufzulegen*, *eine Playlist mit ruhigen Songs zu machen*, *leiser zu stellen* oder zu sagen, *was
läuft*. Er sucht, spielt, reiht ein, springt und regelt die Lautstärke über B-Side, nur auf diesem PC, und ändert
nie deine Dateien oder Konten.

### Lokal und privat

B-Side liest nur deine Musikordner und verändert nie deine Dateien. Kein Konto, kein Tracking. Das Netzwerk
nutzt es für einen einmaligen Download seines eigenen Helfers von GitHub (0,5&nbsp;MB, per SHA-256 geprüft,
abschaltbar), für OneDrive oder Dropbox nur, wenn du sie verbindest, und für den DJ der Agenten nur auf 127.0.0.1.
[Was es liest, schreibt und herunterlädt](docs/guide.de.md#privacy).

## Installation

In einem Terminal in Orca:

```powershell
orca plugin install icaceresc/b-side
```

Orca zeigt, was B-Side darf, und gibt denselben Befehl mit `--approve <Code>` aus: führe ihn aus.
Öffne dann **B-Side** in der rechten Seitenleiste und wähle deine Musikordner.

**Voraussetzungen:** Windows 10 oder 11, [Orca](https://github.com/stablyai/orca) 1.4.276 oder
neuer und [AIMP aus dem Microsoft Store](https://apps.microsoft.com/detail/9PCLLLH15SMT) (kostenlos). Noch kein AIMP? `install.ps1` richtet
es für dich ein: [Installation im Detail](docs/guide.de.md#install).

## Mehr erfahren

[Ordner wählen](docs/guide.de.md#library-folders) ·
[Alles, was es kann](docs/guide.de.md#features) ·
[Problemlösung](docs/guide.de.md#troubleshooting) ·
[Datenschutz](docs/guide.de.md#privacy) ·
[Aktualisieren](docs/guide.de.md#update) ·
[Deine Musik in der Cloud](docs/guide.de.md#two-ways-to-use-it) ·
[OneDrive verbinden](docs/guide.de.md#onedrive) ·
[Dropbox verbinden](docs/guide.de.md#dropbox) ·
[Der DJ für Agenten](docs/guide.de.md#dj) ·
[So funktioniert es](docs/guide.de.md#how-it-works) ·
[Den Helfer prüfen](docs/guide.de.md#verify-helper) ·
[Entwickeln](docs/guide.de.md#develop)

Open Source (MIT): Ideen und Hilfe sind willkommen, siehe [Mitmachen](CONTRIBUTING.md).

---

<sub>[MIT](LICENSE). Ein unabhängiges Projekt, weder mit AIMP noch mit Orca verbunden. Die Bilder und die Demo-Musik
sind für B-Side gemacht: erfundene Interpreten, originale synthetische Musik und generierte Cover. [Danksagung](docs/guide.de.md#credits).</sub>
