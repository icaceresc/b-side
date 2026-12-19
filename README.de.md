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
  <a href="https://github.com/icacerescai/b-side/releases/latest"><img alt="Neueste Version" src="https://img.shields.io/github/v/release/icacerescai/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icacerescai/b-side"><img alt="Im Plugin-Katalog von Orca" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT-Lizenz" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### Deine ganze Sammlung, einen Tastendruck entfernt

Interpreten, Alben, Titel und Genres aus deinen eigenen Ordnern, mit Covern und dem aus jeder
Datei gelesenen Format (FLAC · 24&nbsp;Bit · 96&nbsp;kHz). Drück `/` oder `Strg+K` und tippe: `rio` findet *Río*. Der
Zufallsknopf spielt die ganze Sammlung in zufälliger Reihenfolge; bei mehreren Ordnern mischt das Menü
**⋯** auch nur einen.

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="Das verbreiterte Panel: ein Raster von Demo-Alben neben der Wiedergabe mit synchronisiertem Songtext"></p>

### Songtexte, die dem Lied folgen

Synchronisierte Songtexte leuchten Zeile für Zeile auf; A− und A+ ändern ihre Größe. Sie kommen
aus den Tags deiner Dateien oder aus einer `.lrc` neben dem Titel.

### Drei Skins und ein Logo, das mitspielt

CD trägt die Farben jedes Covers auf tiefem Schwarz, Vinyl ist Leder und dezentes Gold, Kassette ein Tapedeck
der 80er in Pixeln. Drück aufs Logo, um einen zu wählen. Das Logo spielt mit: die Scheibe dreht sich, der
Tonarm hebt sich bei Pause, die Spulen drehen sich nur, solange Musik läuft.

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="Dasselbe Panel in den Skins CD, Vinyl und Kassette"></p>

### Dein OneDrive oder deine Dropbox, ohne Download

Verbinde eines von beiden im Panel, nur lesend: dein persönliches OneDrive mit einem Code, den du auf
Microsofts Seite von jedem Gerät aus bestätigst, Dropbox auf seiner eigenen Seite in deinem Browser. Die Alben
aus den gewählten Ordnern kommen mit Covern, Künstlerbildern und Songtexten in die Mediathek und sind sofort
durchsuchbar. AIMP streamt jeden Titel, ohne ihn auf der Platte zu speichern.

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="OneDrive mit einem Code verbinden, ein verbundener Dropbox-Ordner und die Mediathek, die einen Titel aus der Cloud spielt"></p>

### Ein DJ, den jeder Agent bedienen kann

Schalte **Agent skill** in B-Sides Einstellungen ein und bitte Claude, Codex oder einen anderen Agenten,
*dieses Album aufzulegen*, *eine Playlist mit ruhigen Songs zu machen*, *leiser zu stellen* oder zu sagen, *was
läuft*. Er sucht, spielt, reiht ein, springt und regelt die Lautstärke über B-Side, nur auf diesem PC, und ändert
nie deine Dateien oder Konten.

### Lokal und privat

B-Side liest nur deine Musikordner und verändert nie deine Dateien. Kein Konto, kein Tracking. Das Netzwerk
nutzt es, um einmal pro Version seinen eigenen Helfer von GitHub zu laden (0,5&nbsp;MB, per SHA-256 geprüft,
abschaltbar); für OneDrive oder Dropbox, nur wenn du sie verbindest; für eine Verbindungsprüfung bei Microsoft,
solange ein Titel aus der Cloud läuft; und für den DJ der Agenten, nur auf 127.0.0.1.
[Was es liest, schreibt und herunterlädt](docs/guide.de.md#privacy).

## Installation

In einem Terminal in Orca:

```powershell
orca plugin install icacerescai/b-side
```

Orca zeigt, was B-Side darf, und gibt denselben Befehl mit `--approve <Code>` aus: führe ihn aus.
Öffne dann **B-Side** in der rechten Seitenleiste und wähle deine Musikordner. Das Symbol ist eine
Schallplatte in zwei Hälften; in der unteren Leiste gibt es keinen Knopf.

**Voraussetzungen:** Windows 10 oder 11, [Orca](https://github.com/stablyai/orca) 1.4.276 oder neuer und AIMP
(kostenlos): [aus dem Microsoft Store](https://apps.microsoft.com/detail/9PCLLLH15SMT) (4.60) oder [von aimp.ru](https://www.aimp.ru) (getestet mit 5.40.2731,
64 Bit), unter „Programme“ installiert oder nach `%LOCALAPPDATA%\Programs\AIMP` entpackt. Noch kein AIMP?
`install.ps1` richtet die Store-Version für dich ein: [Installation im Detail](docs/guide.de.md#install).

Reagiert AIMP nicht mehr, sagt B-Side das und schickt ihm keine Musik, bis es antwortet. Es beendet AIMP nie.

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
