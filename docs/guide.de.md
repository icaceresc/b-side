<p align="center"><a href="guide.md">English</a> &nbsp;·&nbsp; <a href="guide.es.md">Español</a> &nbsp;·&nbsp; <b>Deutsch</b> &nbsp;·&nbsp; <a href="guide.ja.md">日本語</a> &nbsp;·&nbsp; <a href="guide.zh.md">中文</a> &nbsp;·&nbsp; <a href="guide.ru.md">Русский</a></p>

# B-Side: Anleitung

[← Zurück zur README](../README.de.md)

<a id="features"></a>

## Was du bekommst

- **Mediathek**: Interpreten, Alben, Titel und Genres aus den Tags deiner Dateien; fehlt ein Tag,
  springen Ordner- und Dateinamen ein (`Interpret\Album\01 Titel.flac`). Alben lassen sich nach
  Interpret, Titel oder Jahr sortieren; die Titelliste scrollt auch mit zehntausend Titeln flüssig.
- **Interpreten- und Albumseiten**: eingefärbt nach dem Albumcover oder dem Künstlerbild. Eine
  Albumseite zeigt das aus den Dateien gelesene Format (Codec, Abtastrate, Bittiefe), ihre Discs und Laufzeiten und markiert Titel mit Songtext oder nur in der Cloud.
- **Abspielen**: ein Album von seiner Seite, die Alben eines Interpreten von dessen Seite, oder
  tippe auf einen Titel, um ab dort bis zum Ende seines Albums zu spielen. Das Menü eines Titels oder
  Albums (**⋯**) bietet **Als Nächstes spielen**, **Zur Warteschlange**, **Zum Album** und
  **Zum Interpreten**. Ist AIMP geschlossen, startet es beim Abspielen.
- **Alles zufällig**: Der Zufallsknopf neben den Bereichen der Mediathek spielt deine ganze Sammlung in
  zufälliger Reihenfolge. Hast du mehrere Ordner, auf diesem PC oder in der Cloud, mischt das Menü der
  Mediathek (**⋯**) auch nur einen davon. Bei über 5000 Titeln laufen 5000 zufällig gewählte.
- **Suche**: sofort, über Interpreten, Alben und Titel. Groß- und Kleinschreibung sowie Akzente
  zählen nicht (`rios` findet *Ríos de Ámbar y Sal*), und Wörter in japanischen oder chinesischen Namen werden
  gefunden. `/` oder `Strg+K` bringt dich von überall im Panel dorthin.
- **Läuft**: Cover, Titel, Interpret und Album (jedes öffnet seine Seite in der Mediathek), das Format
  in einer Zeile (`FLAC | 16 Bit | 44.1 kHz | 738 kbps | Stereo`)
  und jede Steuerung: Wiedergabe/Pause, zurück, weiter, Spulen (Leiste ziehen oder ←/→), Lautstärke,
  Stummschalten, Zufall und Wiederholen. `Leertaste` startet oder pausiert.
- **Songtexte**: aus den Tags der Datei (FLAC `LYRICS`/`UNSYNCEDLYRICS`, MP3 `USLT`/`SYLT`) oder
  aus einer `.lrc` neben dem Titel, unter Läuft, sobald der Titel welche hat. Synchronisierte Songtexte
  folgen dem Lied, die aktuelle Zeile hervorgehoben; tippe auf eine Zeile, um dorthin zu springen. Der
  runde Knopf **Songtext** neben dem Titel zeigt oder verbirgt sie in jedem Skin; fehlt einer, sagt er, warum. A− und A+ in der Ecke ändern ihre Größe in vier Stufen;
  B-Side merkt sie sich.
- **Für die Seitenleiste gemacht**: schmal funktioniert es wie eine Handy-App, mit den Reitern Läuft,
  Mediathek und Suche und einem Mini-Player; ziehst du die Seitenleiste breiter, stehen Mediathek
  oder Suche links und Läuft rechts.
- **Cover-Farben** (Skin CD): auf neutralem Schwarz färbt die Palette des laufenden Covers jede
  Fläche ein, von der Reiterleiste bis zum Mini-Player, mit lesbarem Text (WCAG AA) in Hell und Dunkel.
  Eine Albumseite nimmt die Farben ihres eigenen Covers.
- **Klare Zustände**: Ordner wählen, Einlesen, AIMP geschlossen (mit einem Knopf *AIMP öffnen*), AIMP
  reagiert nicht, offline.
- **Deine Sprache**: English, Español, Deutsch, 日本語, 中文 oder Русский, über die Flagge in der Ecke.
  Es startet in Orcas Sprache und merkt sich deine Wahl; helles und dunkles Design folgen Orca.

<a id="skins"></a>

### Skins

Tippe auf das Logo oben links und wähle einen Skin; B-Side merkt ihn sich. Jeder gestaltet das ganze Panel neu (Wiedergabe, Bibliothek, Suche, Songtexte, Mini-Player und Formatzeile), in Orcas hellem und dunklem Design, mit Text in WCAG-AA-Kontrast.

- **CD** (Standard): Manrope auf neutralem Schwarz; die Farben des laufenden Covers färben jede Fläche ein, und ein fast einfarbiges Cover bleibt fast schwarz mit einem dezenten Akzent.
- **Vinyl**: ein Hörzimmer aus Leder, Nussbaum und Altgold, nach Art eines Röhrenverstärkers. Cormorant und EB Garamond, Kapitälchen, eine dunkle Reiterleiste mit dem aktiven Reiter in feinem Gold, ein dunkler Knopf mit Champagnerring.
- **Kassette**: ein Kassettendeck der 80er in Pixeln. VT323 und Press Start 2P, dunkles Violett mit cyanfarbenen Umrissen wie die Tasten eines Walkman, Fuchsia als kleiner Akzent, eine LED-Fortschrittsanzeige.

Das Logo spielt mit AIMP mit: Die CD dreht sich schillernd unter einem festen Glanzlicht; die Platte dreht sich mit 33⅓, der Tonarm senkt sich auf sie und hebt bei Pause ab; die Spulen der Kassette laufen. Animationen laufen nur, während Musik spielt und das Panel sichtbar ist, und stoppen, wenn die *Animationseffekte* von Windows aus sind (das Logo zeigt die Wiedergabe trotzdem mit einem Leuchten, einem Licht oder dem Tonarm auf der Platte).


<a id="requirements"></a>

## Voraussetzungen

- Windows 10 oder 11
- [Git](https://git-scm.com/download/win), nur für `install.ps1` (Schritt 2)
- [Orca](https://github.com/stablyai/orca) 1.4.276 oder neuer
- AIMP (kostenlos), eines von beiden:
  - aus dem Microsoft Store (4.60): das Installationsskript holt es für dich, pro Benutzer, ohne Adminrechte
  - von [aimp.ru](https://www.aimp.ru) (getestet mit 5.40.2731, 64 Bit): unter „Programme“ installiert oder ohne
    Adminrechte nach `%LOCALAPPDATA%\Programs\AIMP` entpackt

<a id="install"></a>

## Installation

In einem Terminal in Orca (dort gibt es den Befehl `orca`). Ist AIMP schon installiert, genügt Schritt 1; ohne AIMP
oder auf einem neuen PC erledigt Schritt 2 allein beides.

**1. Plugin installieren.**

```powershell
orca plugin install icacerescai/b-side
```

B-Side führt Code auf deinem PC aus: einen kleinen Worker, den Orca startet, um deine Mediathek zu
lesen und mit AIMP zu sprechen (ein *Trusted Worker*). Deshalb hält Orca beim ersten Mal an, zeigt,
was das Plugin bekäme (seinen eigenen Speicher, seine eigenen Einstellungen und Geheimnisse, sonst nichts), und
gibt denselben Befehl mit `--approve <Code>` am Ende aus. Führe diesen Befehl aus, um es
freizugeben und zu installieren.

**2. AIMP vorbereiten.**

```powershell
git clone https://github.com/icacerescai/b-side.git
cd b-side
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

`-ExecutionPolicy Bypass` gilt nur für diesen einen Aufruf, weil Windows Skripte standardmäßig
blockiert. `install.ps1` installiert die Microsoft-Store-Version von AIMP, falls sie fehlt, behebt
einen Einstellungsfehler dieser Version und schaltet Streaming in My Clouds ein. Nutzt du AIMP von
aimp.ru, überspring diesen Schritt: Das Skript würde die Store-Version zusätzlich installieren. Schritt 1 erledigt es gleich mit: Es
installiert oder aktualisiert das Plugin von GitHub und zeigt den Freigabebefehl an, wenn Orca
danach fragt; auf einem neuen PC reicht also dieses eine Skript. Es lässt sich gefahrlos erneut
ausführen. Optionen:

- `-SkipSettings`: AIMP installieren und den Einstellungsfehler beheben, AIMPs Einstellungen aber nicht anfassen.
- `-SkipPlugin`: nur AIMP vorbereiten, das Plugin nicht installieren.

Danach öffnest du **B-Side** in Orcas rechter Seitenleiste und wählst deine Musikordner. Das Symbol ist
eine Schallplatte in zwei Hälften; in Orcas unterer Leiste hat B-Side keinen Knopf.

<a id="library-folders"></a>

## Musikordner wählen

Beim ersten Mal fragt das Panel, wo deine Musik liegt. Es schlägt die Ordner mit Musik auf diesem
PC vor: den Windows-Ordner Musik und den Musikordner jedes OneDrive (*Music*, *Música*, *Musik*,
*音楽*…), jeweils mit ihren großen Unterordnern und der Zahl ihrer Titel. Wähle einen oder mehrere,
oder füge den Pfad eines anderen Ordners ein, und klicke auf **Diese Ordner verwenden**. B-Side liest
bis zu 16 Ordner.

Ändern kannst du sie jederzeit, im Panel (**Ordner ändern** in den Optionen der Mediathek) oder in
Orca unter **Settings › Plugins › B-Side › Library folders**, ein Ordner pro Zeile. Bleibt diese
Einstellung leer, nimmt B-Side den Windows-Ordner Musik.

Das Indizieren läuft im Hintergrund, du kannst währenddessen stöbern. Bei einer Sammlung aus 428
FLAC-Dateien dauerte das erste Einlesen etwa 2 Sekunden; danach öffnet das Panel sofort mit dem
gespeicherten Index, und spätere Durchläufe lesen nur geänderte Dateien neu.

<a id="update"></a>

## Aktualisieren

```powershell
orca plugin update icacerescai.b-side
```

Hast du B-Side vor dem 19. Dezember 2026 installiert, führt Orca es als `icaceresc.b-side`, nach dem
früheren Namen seines GitHub-Kontos (`orca plugin list` zeigt, welches du hast). Nimm in den Befehlen
dieser Anleitung diesen Namen: Es läuft weiter, mit deinen Einstellungen. Für Orca ist der neue Name
aber ein anderes Plugin, deshalb bekommt eine Installation aus dem Katalog keine neuen Versionen mehr.
Zum Umsteigen führe `orca plugin uninstall icaceresc.b-side` und dann
`orca plugin install icacerescai/b-side` aus. Orca löscht die Einstellungen und Anmeldungen der alten
Installation, du wählst also deine Ordner neu und verbindest deine Clouds wieder; deine Musik bleibt
unberührt.

Orca fragt nur dann erneut nach einer Freigabe, wenn eine neue Version mehr Zugriff verlangt (2.0
tat es für ihre Einstellungen, 2.3.1 für die Einstellung **Native helper**). Orca listet die Änderung
auf und gibt denselben Befehl mit `--approve <Code>` aus; führe ihn aus. Bis zur Freigabe läuft deine
bisherige Version weiter. Nutzt du `install.ps1`, hol mit `git pull` in seinem Klon die neueste
Fassung; ein erneuter Lauf des Skripts aktualisiert auch das Plugin.

<a id="aimp-setting"></a>

## So spielt B-Side in AIMP

AIMPs Remote API kann die Wiedergabe steuern, aber keine Dateien laden; deshalb übergibt B-Side
Titel an AIMP wie der Explorer. Spielst du ein Album oder einen Titel ab, bittet B-Side AIMP, den
ersten Titel zu öffnen; AIMP leert seine Wiedergabeliste **Default**, fügt den Titel hinzu und spielt
ihn. Danach hängt B-Side den Rest des Albums an. **Zur Warteschlange** fügt Titel ans Ende der
Wiedergabeliste an, die AIMP gerade spielt, und **Als Nächstes spielen** setzt sie direkt hinter den
laufenden Titel (ans Ende, wenn AIMP eine eigene Wiedergabeliste spielt). Läuft nichts, spielen
beide die Titel ab.

Das hängt an einer AIMP-Einstellung, die B-Side nie ändert: **Systemeinstellungen ›
Wiedergabeliste › Datei hinzufügen › Öffne Datei(en) von anderen Anwendungen › Standardaktion**, auf
AIMPs Standardwert **zur leeren Wiedergabeliste "Default" hinzufügen** (englisch: *Preferences ›
Playlist › File adding › Open files from external applications › Default action: Add to empty
playlist "Default"*). Mit einer anderen Wahl spielt AIMP den Titel trotzdem, aber jedes Mal in einem
neuen Wiedergabelisten-Tab (*neue Wiedergabeliste erstellen*) oder angehängt an die schon offene
Liste (*zur aktuellen Wiedergabeliste hinzufügen*), und der Rest des Albums landet am Ende dieser
Liste.

Um bei einem Titel zu beginnen, lädt B-Side das ganze Album oder die ganze Liste und bringt AIMP
mit „Weiter“ zu deinem Titel, während AIMP stummgeschaltet ist (und die Zufallswiedergabe kurz aus
ist). So erreicht Zurück die Titel davor. Das dauert etwa zwei Sekunden; danach sind
Stummschaltung und Zufallswiedergabe wieder wie vorher.

<a id="two-ways-to-use-it"></a>

## Deine Musik in der Cloud

Getestet im November 2026 mit einer OneDrive-Sammlung aus 324 FLAC-Titeln (8,1 GB). B-Side
kann sich selbst bei deinem [OneDrive](#onedrive) oder deiner [Dropbox](#dropbox) anmelden und von dort
streamen. Es funktioniert auch mit diesen drei Arten, deine Musik aufzubewahren:

**Auf diesem PC: alles.** Leg deine Musik in Ordner auf diesem PC (oder in OneDrive, auf
*Immer auf diesem Gerät beibehalten* gestellt). Dateien auf deiner Festplatte bekommen alles: Tags,
Cover, Songtexte und Künstlerbilder. Mit dieser Ordnerstruktur findet B-Side, was es sucht:

```text
Musik\
  Interpret\
    artist.jpg            das Künstlerbild
    Album\
      cover.jpg           das Albumcover, wenn es nicht in den Tags der Dateien steckt
      01 Titel.flac
      01 Titel.lrc        Songtext, nur wenn er nicht in den Tags der Datei steht
```

**OneDrive mit Dateien bei Bedarf.** Richte B-Side auf deinen OneDrive-Musikordner und lass ihn
*nur in der Cloud*. B-Side listet diese Dateien anhand ihrer Ordner- und Dateinamen auf und öffnet
nie eine Datei, die nur in der Cloud liegt, denn das würde sie herunterladen: Die 324 Titel waren in
unter einer Sekunde in der Mediathek, und nichts wurde heruntergeladen. Cover, Songtexte und
Künstlerbilder erscheinen nur für die Dateien, die du auf diesem PC behältst. Spielst du einen Titel
ab, öffnet AIMP ihn, und OneDrive lädt ihn ganz herunter und behält ihn, bis du im Explorer
**Speicherplatz freigeben** für ihn wählst. Das Panel markiert Titel und Alben, die nur in OneDrive
liegen.

**My Clouds: Streaming, nichts zu synchronisieren.** AIMP spielt über das eingebaute **My Clouds**
direkt aus OneDrive (oder Google Drive, Dropbox und mehr), ohne die OneDrive-App. B-Sides Reiter
Läuft zeigt und steuert diese Titel; du wählst sie in AIMP. Das ist der Weg für einen Arbeits-PC:
siehe [Auf einem Arbeits-PC](#work-pc).

| | Auf diesem PC | Dateien bei Bedarf | My Clouds |
|---|---|---|---|
| In B-Side stöbern und suchen | ✓ | ✓ nach Ordner- und Dateinamen | im My-Clouds-Reiter von AIMP |
| Abspielen, Pause, Weiter, Springen, Lautstärke | ✓ | ✓ | ✓ |
| Cover und seine Farben | ✓ | Cover auf diesem PC | ✓ das von AIMP |
| Format (Codec, kHz, kbps) | ✓ mit Bittiefe | ✓ nach dem Abspielen | ✓ ohne Bittiefe |
| Songtext und Künstlerbild | ✓ | Dateien auf diesem PC | — |
| Bis es spielt | sofort | OneDrive lädt den Titel herunter | 6 bis 10 s (gemessen) |
| Festplatte | deine Dateien | jeder gespielte Titel bleibt, bis du ihn freigibst | AIMPs Cache, beim Beenden geleert |

<a id="onedrive"></a>

## Dein OneDrive in B-Side verbinden

B-Side kann sich selbst bei deinem privaten OneDrive anmelden, nur lesend, und die Ordner,
die du wählst, in die Mediathek aufnehmen: Durchsuche jedes Album, ohne es herunterzuladen, mit
Covern, Künstlerbildern und Songtexten, und spiele es in AIMP ab dem Titel, den du wählst.

1. **Mediathek › ⋯ › OneDrive › OneDrive verbinden** (beim ersten Start: **Oder dein OneDrive verbinden**).
2. B-Side zeigt einen Code. Öffne auf diesem PC, deinem Handy oder einem anderen Gerät
   **microsoft.com/link**, gib den Code ein und melde dich mit deinem privaten Microsoft-Konto
   an. Microsoft fragt, ob B-Side *deine Dateien lesen* und *diesen Zugriff behalten* darf: Stimme zu.
   B-Side sieht dein Passwort nie.
3. Zurück in B-Side: **Ordner wählen**, dein OneDrive bis zum Musikordner öffnen, ihn ankreuzen und
   **Diesen Ordner verwenden** drücken. B-Side listet ihn auf (Sekunden für ein paar hundert Titel),
   und seine Alben kommen als Cloud markiert in die Mediathek. Danach liest es einmal die Tags jedes
   Titels aus den ersten Bytes der Datei, nie das Audio. Alle 15 Minuten oder mit **Jetzt
   synchronisieren** sucht es nach Änderungen.

**Abspielen.** B-Side gibt AIMP das Album (oder deine Liste) in der Playlist, die es schon nutzt, mit
den Titeln vor dem gewählten, sodass Zurück zu ihnen führt: Es öffnet ein paar Sekunden seiner
eigenen Stille (`B-Side.wav`), um eine frische Playlist zu beginnen, fügt die Links hinzu und springt
zu deinem Titel, solange stummgeschaltet (unter einer Sekunde). AIMP streamt jeden Titel über
OneDrives Download-Links und schreibt nichts davon auf die Platte, My Clouds ist nicht nötig
(gemessen im November 2026 mit einer FLAC-Sammlung von 324 Titeln: Ton nach 2 bis 8 s, Weiter in etwa
2 s, die Platte unverändert bis auf B-Sides kleine Bilder und Songtexte). Ein Link hält etwa eine
Stunde, darum gibt B-Side AIMP jeweils etwa 40 Minuten Musik und den nächsten Teil, während die
letzten Titel laufen; nach einer langen Pause erneuert es die Links, und AIMP bleibt an derselben
Stelle pausiert. Dafür muss B-Side in Orca laufen, und das tut es, solange das Plugin an ist. Spielst
du diese Dateien auch über AIMPs My Clouds, erkennt B-Side sie und zeigt Songtext und Künstlerbild.

**Schon in einem Bibliotheksordner?** Ist dieser OneDrive-Ordner auch einer deiner Bibliotheksordner
(die Kopie der OneDrive-App auf diesem PC), zeigt B-Side die Sammlung nur einmal: jedes Album vom PC,
wenn alle seine Titel auf dem PC sind, sonst aus OneDrive.

**Was B-Side wo aufbewahrt.**

- Die Anmeldung: ein Aktualisierungstoken in Orcas verschlüsselten Plugin-Geheimnissen (von Windows
  für dein Konto geschützt), versiegelt mit einem Schlüssel, den nur B-Sides Worker liest
  (`%LOCALAPPDATA%\B-Side\onedrive.key`). Das Zugriffstoken, etwa eine Stunde gültig, bleibt im Speicher. Keines
  kommt in eine Datei, ein Log oder ins Panel.
- Deine gewählten Ordner (Namen und IDs) in B-Sides Orca-Speicher; die Liste ihrer Dateien (Namen,
  Größen, Daten und ihre Tags) in `%LOCALAPPDATA%\B-Side\cloud\index.json`; die
  heruntergeladenen Cover, Künstlerbilder und Songtexte in `%LOCALAPPDATA%\B-Side\cloud\files`.
- Die Playlist für AIMP in `%LOCALAPPDATA%\B-Side\queue`, gelöscht, sobald AIMP sie spielt (oder
  beim nächsten Start). AIMP speichert die Adressen in seinen eigenen Playlists; ein Download-Link
  funktioniert nach etwa einer Stunde nicht mehr.

**Berechtigungen und Widerruf.** *Files.Read* (deine Dateien lesen: B-Side schreibt, verschiebt oder
löscht nie etwas in deinem OneDrive) und *offline_access* (den Zugriff behalten, ohne jede Stunde zu
fragen). **Trennen** auf der OneDrive-Seite meldet ab und löscht alles, was B-Side oben aufbewahrt, von diesem PC; die Links, die AIMP in seinen eigenen Playlists gespeichert hat, löscht B-Side nicht, sie funktionieren nach spätestens etwa einer Stunde nicht mehr.
Um B-Sides Zugriff auch in deinem Microsoft-Konto zu entfernen, öffne
**account.live.com/consent/Manage**. Nur private Microsoft-Konten.

<a id="dropbox"></a>

## Dropbox in B-Side verbinden

B-Side kann sich selbst in deiner Dropbox anmelden, nur lesend, und die Ordner, die du
wählst, in die Bibliothek aufnehmen, wie bei OneDrive: jedes Album ohne Download durchsuchen, mit
Covern, Künstlerbildern und Songtexten, und in AIMP ab dem gewählten Titel abspielen.

1. **Bibliothek › ⋯ › Dropbox › Dropbox verbinden**.
2. Die eigene Seite von Dropbox öffnet sich in deinem Browser. Melde dich dort an und drück auf
   **Zulassen**; B-Side merkt es von selbst (während der Anmeldung lauscht es auf
   `127.0.0.1:47731`, um Dropboxs Antwort zu empfangen). B-Side sieht nie dein Passwort.
3. Zurück in B-Side: **Ordner wählen**, öffne deine Dropbox bis zum Musikordner, hake ihn an und
   drück auf **Diesen Ordner verwenden**. B-Side listet ihn und liest einmal die Tags jedes Titels
   aus den ersten Bytes der Datei, nie das Audio; es sucht alle 15 Minuten nach Änderungen oder wenn
   du **Jetzt synchronisieren** drückst.

**Das Abspielen** läuft wie bei OneDrive: AIMP streamt jeden Titel über kurzlebige Links, die Dropbox
B-Side gibt, und schreibt nichts auf die Platte; B-Side erneuert die Links, während du hörst.

**Was B-Side speichert, und wo.** Die Anmeldung: ein Refresh-Token in Orcas verschlüsselten
Plugin-Geheimnissen, versiegelt mit einem Schlüssel, den nur der Worker von B-Side liest
(`%LOCALAPPDATA%\B-Side\dropbox.key`); das Access-Token bleibt im Speicher. Deine gewählten Ordner
liegen in B-Sides Orca-Speicher; die Liste ihrer Dateien sowie heruntergeladene Cover,
Künstlerbilder und Songtexte in `%LOCALAPPDATA%\B-Side\cloud-dropbox`.

**Berechtigungen und wie du sie widerrufst.** Nur lesend: *account_info.read* (welches Konto
verbunden ist, damit ein anderes Konto sich nie mit der Bibliothek des vorigen mischt),
*files.metadata.read* (deine Ordner und Dateien auflisten) und *files.content.read* (die Dateien
lesen, die du abspielst). B-Side schreibt, verschiebt oder löscht nie etwas in deiner Dropbox.
**Trennen** auf der Dropbox-Seite meldet ab und löscht von diesem PC die Anmeldung und alles oben
Genannte. Um B-Sides Zugriff auch in deinem Dropbox-Konto zu entfernen, öffne
**dropbox.com/account/connected_apps**.

<a id="my-clouds"></a>

## Aus My Clouds streamen

1. Klicke im B-Side-Panel auf **AIMP öffnen**.
2. Öffne in AIMP den Reiter **My Clouds**, klicke links mit der rechten Maustaste auf **All** und
   wähle **Add Storage...** (My Clouds hat keine deutsche Übersetzung, die Menüs sind englisch).
3. Dienst: **OneDrive** (oder ein anderer) › **Get Token**. AIMPs Anmeldefenster ist ein alter
   Browser: Gib deine E-Mail-Adresse ein, wähle **Kennwort verwenden** (ein Passkey oder die
   Bestätigung auf dem Handy funktioniert dort nicht) und dann den Code aus deiner
   Authentifizierungs-App oder einer SMS. Zugriff erlauben › **OK**. Auf einem PC mit Arbeits- oder
   Schulkonto lies zuerst [Arbeits- oder Schul-PC](#work-account).
4. Öffne im Baum deinen Musikordner bis zu einem Album: My Clouds listet die Titel des gewählten
   Ordners auf, nicht die seiner Unterordner. Doppelklicke auf einen Titel.

Das Installationsskript schaltet den Streaming-Zugriff ein, ein Titel spielt also schon während des
Downloads. AIMP behält jeden gespielten Titel in seinem Cache (`%TEMP%\MyCloudsCache`, 23 bis 46 MB
pro Titel im Test) und leert ihn beim Beenden. Antwortet Microsoft mit *Too Many Requests*, warte
eine halbe Stunde und klicke erneut auf **Get Token**.

<a id="work-pc"></a>

### Auf einem Arbeits-PC

1. Installiere AIMP aus dem Microsoft Store und B-Side (`orca plugin install icacerescai/b-side`).
2. Optional: Führe `install.ps1` aus ([Installation](#install)); es schaltet den Streaming-Zugriff
   von My Clouds ein.
3. Füge dein privates OneDrive wie oben in My Clouds hinzu, mit deinem **privaten** Konto.
4. Spiele aus dem My-Clouds-Reiter von AIMP ab; steuere und verfolge es in B-Side.

Sperrt die Firma die Anmeldung von AIMP oder privates OneDrive, kopiere die gewünschten Alben in
einen Ordner auf diesem PC (oder auf einen USB-Stick) und füge ihn in B-Side hinzu: Dort
funktioniert alles, Songtexte inklusive. Ist der Download von B-Sides Helfer gesperrt, schalte
**Settings › Plugins › B-Side › Native helper** aus. B-Side spielt über AIMP: Wo AIMP nicht erlaubt
ist, kann es nicht abspielen.

<a id="work-account"></a>

> **⚠ Arbeits- oder Schul-PC: Melde My Clouds mit deinem privaten Konto an.**
>
> Ist Windows mit einem Arbeits- oder Schulkonto angemeldet, kann die Microsoft-Anmeldeseite, die
> **Get Token** öffnet, dieses Konto von selbst wählen; My Clouds würde dann aus deinem
> Arbeits-OneDrive streamen. Wähle in AIMP › **My Clouds** › **Add Storage...** › **OneDrive** ›
> **Get Token** die Option **Anderes Konto verwenden** und melde dich mit deinem privaten
> Microsoft-Konto an; fragt Microsoft nach der Kontoart, wähle **Persönliches Konto**. Das Skript
> warnt dich, wenn Windows ein Arbeits- oder Schulkonto hat.
>
> - **Prüfen**: Öffne den Speicher in My Clouds. Du solltest die Ordner deines privaten OneDrive
>   sehen (deine Musik). Arbeitsdateien oder ein leeres, unbekanntes OneDrive bedeuten das
>   Arbeitskonto.
> - **Beheben**: Rechtsklick auf den Speicher › **Edit Storage...** › **Get Token** und erneut mit
>   deinem privaten Konto anmelden. Oder Rechtsklick › **Remove Storage...** (**Delete local cache**
>   anhaken, um auch die zwischengespeicherten Dateien zu löschen) und neu hinzufügen.

<a id="sound-quality"></a>

## Klangqualität

B-Side fasst das Audio nie an: AIMP dekodiert und spielt es ab. Das Installationsskript schaltet
AIMPs Effekte ab (Überblendungen, Normalisierung, Anti-Clipping, Dithering); den Enhancer verwaltet AIMP
selbst, prüfe ihn im Fenster der Klangeffekte. Damit
Dateien in CD-Qualität ohne Resampling bei deinen Kopfhörern ankommen, stellst du das
Windows-Format des Geräts auf dieselbe Rate: **Einstellungen › System › Sound › dein Gerät ›
Ausgabeeinstellungen › Format: 16 Bit, 44100 Hz**. Andere Töne laufen weiter neben der Musik.

Willst du das Gerät exklusiv? In AIMP unter **Preferences › Playback › Device** den Eintrag
*WASAPI Exclusive* wählen. Benachrichtigungen und Anrufe auf diesem Gerät sind dann stumm,
solange AIMP spielt.

<a id="dj"></a>

## Der DJ für Agenten

Jeder Agent, den du in Orca nutzt (Claude Code, Codex und andere), kann deine Musik
spielen: bitte ihn, *ein Album aufzulegen*, *eine Playlist mit ruhigen Songs zu machen*, *dieses Album
ans Ende zu setzen*, *weiterzuspringen*, *leiser zu stellen* oder zu sagen, *was läuft*.

1. **Einstellungen › Plugins › B-Side › Agent skill**: an. B-Side schreibt einen Skill `b-side` nach
   `~/.claude/skills` und `~/.agents/skills` (nur wo diese Ordner existieren); ausschalten entfernt ihn.
2. Starte eine neue Agenten-Sitzung und frag.

Der Agent schickt B-Side kleine Anfragen auf diesem PC: `now_playing`, `control` (abspielen, Pause,
weiter, zurück, stopp, Zufall, Wiederholen), `set_volume`, `search_library`, `play` (ein Album, ein
Künstler, ein Titel, eine Liste von Titeln in deiner Reihenfolge oder der beste Treffer für einen
Namen), `enqueue` und `play_collection` (deine ganze Sammlung oder einen Ordner daraus, zufällig
gemischt). B-Side antwortet nur auf `127.0.0.1:47729`, lehnt Webseiten und andere Hosts
ab, liest die Bibliothek, ändert aber nie deine Dateien, und hat kein Werkzeug für Konten oder
Einstellungen. **Agent DJ** aus schließt ihn. Dieselben Werkzeuge gibt es über MCP
(`contributes.mcpServers`), sobald Orca MCP-Server für Agenten einschaltet.

Aus einem Terminal, ohne Skill:

```powershell
Invoke-RestMethod -Method Post -ContentType 'application/json; charset=utf-8' -Uri 'http://127.0.0.1:47729/dj/play' -Body '{"query":"Chrome Coastline"}'
```

B-Side hat keinen Knopf in Orcas unterer Leiste; die Befehlspalette hat **B-Side: Play or pause**, **Next track** und **Previous track**.

<a id="how-it-works"></a>

## So funktioniert es

```text
Orca-Panel ──plugin.request──▶ B-Side-Worker (Node) ──stdin/stdout──▶ Helfer (nativ, Rust) ──▶ AIMP
Läuft · Mediathek · Suche      Mediathek-Index, Tags,                 Remote API: Zustand, Steuerung, Cover
                               Suche, Warteschlange                   Shell-Verben: öffnen, zur Liste hinzufügen
                                     │                                Ordnerliste, Vorschaubilder
                                     ▼
                        %LOCALAPPDATA%\B-Side\cache
                        library.json · Vorschaubilder · Warteschlange
```

- **Mediathek**: Der Helfer listet deine Ordner nur aus dem Verzeichnis (Namen, Größen, Daten und
  Windows-Attribute), das Auflisten öffnet also keine Datei. Der Worker liest die Tags lokaler
  Dateien, nur lesend, baut daraus Interpreten, Alben, Titel und Genres und speichert den Index in
  `%LOCALAPPDATA%\B-Side\cache\library.json`; Cover und Künstlerbilder werden daneben zu kleinen
  Vorschaubildern. Nach einem Neustart antwortet Orca sofort aus dem gespeicherten Index und
  frischt ihn im Hintergrund auf. Das Panel bekommt Namen und undurchsichtige IDs, nie Dateipfade.
- **Wiedergabe**: Der Helfer öffnet einen Titel über AIMPs eigene Dateizuordnungen, wie der
  Explorer (*öffnen*, und AIMPs *Zur Wiedergabeliste hinzufügen* für den Rest des Albums, aus einer
  kurzen `.m3u8`-Liste in `%LOCALAPPDATA%\B-Side\queue`, die B-Side nach 10 Minuten löscht). Alles
  andere (Zustand, Wiedergabe/Pause, Spulen, Lautstärke, das Cover) läuft über AIMPs offizielle
  Remote API: Fensternachrichten und den gemeinsamen Speicher `AIMP2_RemoteInfo`. Jeder Befehl
  steht auf einer Erlaubnisliste.
- **Der Helfer** ist ein kleines natives Programm (`bside-helper-x64.exe`, oder `-arm64.exe`,
  etwa 0,5 MB), gebaut aus dem Rust-Code in `native/helper`: Er braucht nichts Installiertes,
  nutzt wenige MB Speicher und antwortet in einem Bruchteil einer Sekunde. Das Repository enthält
  kein Programm: Bei der ersten Nutzung lädt B-Side das für deinen PC aus dem GitHub-Release
  seiner eigenen Version herunter und startet es nur, wenn seine SHA-256 die im Code dieser
  Version festgelegte ist ([Den Helfer prüfen](#verify-helper)). Bis dahin (beim Herunterladen,
  offline, nach einem fehlgeschlagenen Download oder einer fehlgeschlagenen Prüfung) oder wenn er
  nicht starten kann, etwa weil ein Virenscanner oder die Richtlinie eines Arbeits-PCs ihn
  blockiert, nutzt B-Side stattdessen denselben Helfer in PowerShell (`native/aimp-helper.ps1`)
  und sagt das in seinem Protokoll (`orca plugin logs icacerescai.b-side`); dieser kompiliert seinen
  C#-Teil einmal in den Cache-Ordner.
- Orca führt den Worker als *Trusted Worker* aus: einen Node-Prozess mit den Rechten deines
  Benutzerkontos auf diesem PC; deshalb bittet Orca dich um Freigabe. Von Orcas eigenen
  Berechtigungen verlangt das Plugin nur seinen eigenen Speicher (deine Sprache und wo du das Panel
  verlassen hast), seine eigenen Einstellungen (die Musikordner) und seine eigenen Geheimnisse (die
  Anmeldung einer Cloud, die du verbindest): kein Terminal, keine Arbeitsbereiche.

<a id="privacy"></a>

## Datenschutz

- Liest, nur lesend, die Ordner, die du wählst: ihre Dateiliste und die Tags, eingebetteten Cover,
  Songtexte und Bilder der Dateien, die auf dem PC liegen. Dateien, die nur in der Cloud liegen,
  werden nie geöffnet. Außerdem liest es, was AIMP über den laufenden Titel meldet: Titel,
  Interpret, Album, Jahr, Format und Cover.
- Schreibt, verschiebt oder löscht nie deine Musikdateien. Es schreibt nur in
  `%LOCALAPPDATA%\B-Side` (Index, Vorschaubilder und Warteschlange, der heruntergeladene native
  Helfer in `helper\<Version>`, dazu der Build des PowerShell-Helfers, falls er je läuft) und in
  seinen eigenen Orca-Speicher, seine Einstellungen und Geheimnisse. Ordnerpfade bleiben auf diesem PC und
  werden nie gesendet.
- Berührt dein Cloud-Konto und dessen Anmeldung nicht, außer du verbindest OneDrive oder
  Dropbox in B-Side: Dann meldest du dich auf der Seite von Microsoft oder Dropbox an, und B-Side liest
  nur die gewählten Ordner ([OneDrive](#onedrive), [Dropbox](#dropbox)). Die OneDrive-App und My Clouds melden sich selbst an.
- Ohne verbundene Cloud in B-Side nutzt es das Netzwerk nur für zwei Dinge. Einmal pro Version lädt es seinen nativen Helfer (etwa
  0,5 MB) über HTTPS von
  `https://github.com/icacerescai/b-side/releases/download/v<version>/bside-helper-<x64|arm64>.exe`
  herunter (GitHub liefert ihn von seinen eigenen Download-Servern), ohne etwas anderes als diese
  Anfrage zu senden; schlägt der Download fehl, versucht es ihn bei einem späteren Start erneut
  und wartet dabei 10 Minuten, dann 1 Stunde, 6 Stunden und einen Tag. Zum Abschalten stelle
  **Einstellungen › Plugins › B-Side › Native helper** aus: B-Side nutzt dann immer den
  PowerShell-Helfer und lädt ihn nie herunter. Und während ein aus der Cloud gestreamter Titel
  läuft, prüft es die Verbindung, indem es eine TCP-Verbindung zu `graph.microsoft.com:443` öffnet
  (und schließt), ohne etwas zu senden, alle 30 s (alle 5 s nach einer fehlgeschlagenen Prüfung).
  Dateien auf deinem PC brauchen sonst nichts. Es lauscht nur auf 127.0.0.1, für den DJ ([Der DJ für Agenten](#dj)).
- Mit in B-Side verbundenem OneDrive, und nur dann, spricht es auch mit Microsoft: `login.microsoftonline.com` zum Anmelden, `graph.microsoft.com` zum Auflisten der gewählten Ordner (nur lesend) und OneDrives Download-Server für kleine Cover, Künstlerbilder und Songtexte, die ersten Bytes jedes Titels (seine Tags) und den Titel, den AIMP über einen Link abspielt. Was es aufbewahrt und wie du widerrufst: [Dein OneDrive verbinden](#onedrive).
- Ist Dropbox in B-Side verbunden, und nur dann, spricht es auch mit Dropbox: `www.dropbox.com` zur Anmeldung, `api.dropboxapi.com`, um die gewählten Ordner aufzulisten (nur lesend), und Dropboxs Download-Server für kleine Cover, Künstlerbilder und Songtexte, die ersten Bytes jedes Titels (seine Tags) und den Titel, den AIMP über einen Link abspielt. Während der Anmeldung lauscht es auf `127.0.0.1:47731`, um Dropboxs Antwort zu empfangen. Was es speichert und wie du es widerrufst: [Dropbox verbinden](#dropbox).
- Mit **Agent skill** an (aus, solange du es nicht einschaltest) schreibt es seine Skill-Datei `SKILL.md` nach `~/.claude/skills/b-side` und `~/.agents/skills/b-side`, nur wo diese Ordner existieren, und löscht sie, wenn du die Einstellung ausschaltest ([Der DJ für Agenten](#dj)).

<a id="limitations"></a>

## Einschränkungen

- Getestet mit AIMP 4.60 aus dem Microsoft Store und AIMP 5.40.2731 (64 Bit) von aimp.ru. Sind beide auf
  dem PC, nimmt B-Side das laufende; läuft keines, das unter „Programme“, dann das in
  `%LOCALAPPDATA%\Programs\AIMP`, dann die Store-Version.
- Das Abspielen setzt voraus, dass AIMPs **Standardaktion** für Dateien aus anderen Anwendungen auf
  ihrem Standardwert steht ([So spielt B-Side in AIMP](#aimp-setting)).
- **Als Nächstes spielen** startet den
  laufenden Titel an derselben Stelle neu, mit einer kurzen Lücke, weil AIMP Titel nur am Ende
  anfügen kann.
- B-Side zeigt AIMPs Wiedergabeliste nicht. Unter Läuft ist das Format, was AIMP meldet, plus die
  Bittiefe, wenn die Datei in deiner Mediathek ist; Albumseiten zeigen das aus den Dateien gelesene Format.
- Aus My Clouds gestreamte Titel sind nicht in der Mediathek (AIMP gibt seine Liste der
  Cloud-Dateien nicht weiter) und zeigen weder Songtext noch Künstlerbild.
- Bis zu 16 Musikordner. Nur der lokale Orca-Host.
- Auf einem PC mit Arbeits- oder Schulkonto kann sich My Clouds mit diesem Konto anmelden: siehe [Arbeits- oder Schul-PC](#work-account).
- OneDrive verbinden: nur private Microsoft-Konten. Eine Liste aus OneDrive oder Dropbox läuft weiter, solange B-Side in Orca läuft; bei geschlossenem Orca spielt AIMP noch etwa 40 Minuten davon.

<a id="troubleshooting"></a>

## Wiederherstellen und deinstallieren

- **Die Mediathek ist leer oder veraltet**: Prüfe die Ordner (**Ordner ändern**, oder in Orca
  **Settings › Plugins › B-Side › Library folders**) und klicke auf **Erneut einlesen**.
- **Jeder abgespielte Titel öffnet in AIMP einen neuen Wiedergabelisten-Tab**: Stell AIMPs
  **Standardaktion** zurück auf **zur leeren Wiedergabeliste "Default" hinzufügen**
  ([So spielt B-Side in AIMP](#aimp-setting)).
- **AIMP vergisst nach dem Beenden seine Einstellungen** (Microsoft-Store-Version): in einem Klon des Repositorys ([Installation](#install), Schritt 2) `powershell -ExecutionPolicy Bypass -File .\install.ps1 -SkipSettings -SkipPlugin` ausführen.
- **Das Panel meldet, dass AIMP nicht reagiert**: AIMP schweigt seit 8 Sekunden. Beende es im
  Task-Manager und öffne es wieder. B-Side schickt ihm keine Musik, bis es antwortet, und beendet es nie
  selbst.
- **Das Panel meldet AIMP als geschlossen, obwohl es offen ist**: AIMP neu starten; das Panel
  verbindet sich von selbst.
- **Ein Virenscanner blockiert `bside-helper-x64.exe`**: B-Side läuft weiter über den
  PowerShell-Helfer (das Protokoll sagt `using the powershell helper`). Du kannst [prüfen, dass die
  Datei von B-Side stammt](#verify-helper), und sie im Virenscanner erlauben; B-Side nimmt sie beim
  nächsten Start von Orca auf (und lädt sie erneut, falls der Virenscanner sie gelöscht hat). Auf
  einem PC, auf dem heruntergeladene Programme unerwünscht sind, schalte **Native helper** in
  Orcas **Einstellungen › Plugins › B-Side** aus.
- **Änderungen des Skripts an AIMP rückgängig machen**: AIMPs ursprüngliche Einstellungen liegen
  daneben als `AIMP.ini.b-side.bak`.
- **Deinstallieren**: `orca plugin uninstall icacerescai.b-side` (oder `orca plugin dev unload <Pfad>\b-side`,
  wenn du es mit `-Dev` geladen hast), danach AIMP bei Bedarf über Windows-Einstellungen › Apps
  entfernen und den Klon löschen, falls du einen angelegt hast. Um auch den Index zu entfernen, lösche `%LOCALAPPDATA%\B-Side`.

<a id="verify-helper"></a>

## Den Helfer prüfen

Der native Helfer wird nicht auf deinem PC gebaut und liegt nicht im Repository: GitHub Actions
baut ihn aus dem Code dieses Repositorys (`native/helper`, mit `native/build.mjs`), führt alle
Tests dagegen aus und signiert dafür eine
[Build-Provenienz-Attestierung](https://docs.github.com/actions/security-for-github-actions/using-artifact-attestations).
Jedes Release hängt diese Builds an, `bside-helper-x64.exe` und `bside-helper-arm64.exe`, mit
ihren SHA-256 in `SHA256SUMS`, und dieselben SHA-256 sind im Code dieser Version festgelegt
(`src/native-helper.mjs`). Bei der ersten Nutzung lädt B-Side nur den Build für deinen PC aus dem
Release seiner eigenen Version herunter, legt ihn in `%LOCALAPPDATA%\B-Side\helper\<Version>` ab
und startet ihn nur, wenn seine SHA-256 die festgelegte ist; eine abweichende Datei wird gelöscht,
nie gestartet, und das Protokoll sagt warum. Eine neue Version von B-Side lädt ihren eigenen Build
und entfernt den alten. Er ist nicht mit einem Code-Signing-Zertifikat signiert, deshalb zeigt
Windows dafür keinen Herausgeber an.

- **Vergleiche die Prüfsumme** mit der in den `SHA256SUMS` des Releases:

  ```powershell
  Get-ChildItem "$env:LOCALAPPDATA\B-Side\helper" -Recurse -Filter bside-helper-*.exe | Get-FileHash
  ```

- **Prüfe, wo er gebaut wurde**, mit der [GitHub CLI](https://cli.github.com), an dieser Datei
  oder an der aus dem Release:

  ```powershell
  gh attestation verify "$env:LOCALAPPDATA\B-Side\helper\<Version>\bside-helper-x64.exe" --repo icacerescai/b-side
  ```

  Hat eine ältere Version unter diesem Namen keinen Nachweis, nimm `--repo icaceresc/b-side`, den
  Namen des Kontos, als sie gebaut wurde.

  Es nennt den Workflow und den Commit, der die Datei gebaut hat. In einem Klon macht
  `node native/verify.mjs` dasselbe für den heruntergeladenen Helfer (oder `--dir <Ordner>` mit
  den Dateien des Releases), prüft die festgelegte SHA-256 und dass der Commit denselben
  Helfer-Code hat wie deine Kopie.
- **Selbst bauen**: Installiere [Rust](https://rustup.rs) und die C++-Buildtools von Visual
  Studio (für arm64 mit den ARM64-Tools), dann `node native/build.mjs x64`. rustup holt die
  Rust-Version, die die Releases verwenden (`native/helper/rust-toolchain.toml`). Der Build ist
  deterministisch: Mit denselben Compiler- und Linker-Versionen wie GitHubs Runner bekommst du
  dieselben Bytes; mit anderen dasselbe Programm. Ein Klon mit einem Build in `native/bin` (von
  Git ignoriert) nutzt diesen und lädt nichts herunter.
- **Nie herunterladen**: Schalte **Native helper** in **Einstellungen › Plugins › B-Side** aus;
  B-Side nutzt den PowerShell-Helfer, der als Klartext in `native/aimp-helper.ps1` liegt.

<a id="develop"></a>

## Entwickeln

Alles läuft vom Stammverzeichnis des Repositorys aus:

```powershell
orca plugin test .        # Unit-Tests (node:test)
orca plugin validate .
orca plugin dev watch . --check --shot .orca/shots
powershell -ExecutionPolicy Bypass -File .\install.ps1 -Dev    # diesen Ordner statt der GitHub-Version laden
```

Der Helfer ist der einzige Code, der AIMP berührt: `native/helper` (Rust), mit
`node native/build.mjs` nach `native/bin` gebaut (von Git ignoriert; ein Build dort ersetzt den
Download), und sein PowerShell-Zwilling
`native/aimp-helper.ps1`, den der Worker mit einem kleinen Lader startet, der an
`powershell.exe -EncodedCommand` geht, wenn der native nicht starten kann. Beide sprechen
dieselben JSON-Zeilen über stdin/stdout, und `test/helper-parity.test.mjs` prüft, dass sie
gleich antworten; `cargo test` in `native/helper` führt die Rust-Tests aus und
`node scripts/measure-helper.mjs --helper native` misst Speicher, Startzeit und CPU. Die
Mediathek liegt in `src/library/`, die Wiedergabe in `src/playback.mjs` und das Panel in
`panel/`. GitHub Actions führt den CI-Workflow ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) unter Windows aus.

Icon, Titelbild und Screenshots für Orcas Plugin-Seite entstehen mit `python docs/make-assets.py`
(Pillow, dazu Chrome oder Edge): Es zeichnet das echte Panel mit einer synthetischen
Demo-Mediathek; führe es erneut aus, wenn sich das Panel ändert.

<a id="credits"></a>

## Danksagung und Lizenz

- B-Side: [MIT-Lizenz](../LICENSE).
- [AIMP](https://www.aimp.ru) von Artem Izmaylov und My Clouds sind eigenständige Produkte und
  nicht enthalten. Dies ist ein unabhängiges Projekt, kein offizielles AIMP- oder Orca-Projekt.
- Flaggen-Icons: [lipis/flag-icons](https://github.com/lipis/flag-icons), [MIT-Lizenz](../panel/flags/LICENSE).
- Schriften der Skins: [Manrope](https://github.com/sharanda/manrope), [EB Garamond](https://github.com/octaviopardo/EBGaramond12), [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans), [Press Start 2P](https://github.com/codeman38/PressStart2P) und [VT323](https://github.com/phoikoi/VT323), [SIL Open Font License 1.1](../panel/fonts/), im Plugin enthalten.
