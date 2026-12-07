<p align="center">
  <img src="docs/flags/gb.svg" height="14" alt="United Kingdom flag"> <a href="README.md">English</a> &nbsp;·&nbsp; <img src="docs/flags/py.svg" height="14" alt="Paraguay flag"> <a href="README.es.md">Español</a> &nbsp;·&nbsp; <img src="docs/flags/de.svg" height="14" alt="Germany flag"> <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <img src="docs/flags/jp.svg" height="14" alt="Japan flag"> <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <img src="docs/flags/cn.svg" height="14" alt="China flag"> <a href="README.zh.md">中文</a> &nbsp;·&nbsp; <img src="docs/flags/ru.svg" height="14" alt="Russia flag"> <b>Русский</b>
</p>

<h1 align="center"><img src="docs/icon.png" width="72" height="72" alt=""><br>B-Side</h1>

<p align="center"><b>Слушайте свою музыкальную коллекцию и управляйте ею прямо в Orca, пока работаете над проектами вместе с агентами.</b><br>
На ПК с Windows, в OneDrive или в Dropbox, с синхронными текстами, тремя скинами и диджеем, которым может управлять любой агент.<br>Играет AIMP, бесплатный плеер.</p>

<p align="center">
  <img src="docs/hero.webp" width="100%" alt="Окно редактора с B-Side в боковой панели: играет демо-трек с синхронным текстом, оформление CD принимает цвета двух обложек, затем Винил и Кассета, и у каждого вращается логотип">
</p>

<p align="center">
  <a href="https://github.com/icaceresc/b-side/releases/latest"><img alt="Последняя версия" src="https://img.shields.io/github/v/release/icaceresc/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icaceresc.b-side"><img alt="В каталоге плагинов Orca" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="Лицензия MIT" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### Вся коллекция — в одно нажатие

Исполнители, альбомы, треки и жанры из ваших папок, с обложками и форматом, прочитанным из каждого
файла (FLAC · 24&nbsp;бита · 96&nbsp;кГц). Нажмите `/` или `Ctrl+K` и печатайте: `rio` находит *Río*.

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="Расширенная панель: сетка демо-альбомов рядом с экраном воспроизведения и синхронным текстом"></p>

### Текст, который идёт вместе с песней

Синхронный текст подсвечивается строка за строкой; A− и A+ меняют его размер. Он берётся из тегов
файлов или из `.lrc` рядом с треком.

### Три оформления и логотип, который играет вместе с музыкой

CD надевает цвета каждой обложки на глубоком чёрном, Винил — это кожа и сдержанное золото, Кассета — кассетная
дека 80-х в пикселях. Нажмите на логотип, чтобы выбрать скин. Логотип живой: диск крутится, тонарм поднимается
на паузе, катушки вращаются, только пока играет музыка.

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="Одна и та же панель в оформлениях CD, Винил и Кассета"></p>

### Ваш OneDrive, без скачивания

Подключите личный OneDrive прямо из панели кодом, который вы подтверждаете на странице Microsoft с любого
устройства. Его альбомы попадают в медиатеку с обложками, фото исполнителей и текстами, сразу ищутся и играют
в AIMP потоком: на диск ничего не записывается. Только чтение. Dropbox (новое в 2.7) работает так же: вход выполняется на странице самого Dropbox.

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="Подключение OneDrive по коду, подключённая папка и медиатека, играющая трек из OneDrive"></p>

### Диджей, которым управляет любой агент

Включите **Agent skill** в настройках B-Side и попросите Claude, Codex или другого агента *поставить этот
альбом*, *собрать плейлист из медленных песен*, *сделать потише* или спросите, *что играет*. Он ищет, включает,
ставит в очередь, переключает и меняет громкость через B-Side, только на этом ПК, и не трогает ваши файлы и аккаунты.

### Локально и приватно

B-Side только читает ваши папки с музыкой и никогда не меняет файлы. Без аккаунта и без слежки. Сеть нужна
для однократной загрузки собственного помощника с GitHub (0,5&nbsp;МБ, проверка SHA-256, можно отключить),
для OneDrive или Dropbox — только если вы их подключили, а диджей для агентов работает только на 127.0.0.1.
[Что он читает, пишет и скачивает](docs/guide.ru.md#privacy).

## Установка

В терминале внутри Orca:

```powershell
orca plugin install icaceresc/b-side
```

Orca покажет, что будет разрешено B-Side, и выведет ту же команду с `--approve <код>`: выполните её.
Затем откройте **B-Side** в правой боковой панели и выберите папки с музыкой.

**Нужны** Windows 10 или 11, [Orca](https://github.com/stablyai/orca) 1.4.276 или новее и
[AIMP из Microsoft Store](https://apps.microsoft.com/detail/9PCLLLH15SMT) (бесплатно). Ещё нет AIMP? `install.ps1` всё подготовит:
[Подробно об установке](docs/guide.ru.md#install).

## Подробнее

[Выбор папок](docs/guide.ru.md#library-folders) ·
[Все возможности](docs/guide.ru.md#features) ·
[Решение проблем](docs/guide.ru.md#troubleshooting) ·
[Конфиденциальность](docs/guide.ru.md#privacy) ·
[Обновление](docs/guide.ru.md#update) ·
[Ваша музыка в облаке](docs/guide.ru.md#two-ways-to-use-it) ·
[Подключить OneDrive](docs/guide.ru.md#onedrive) ·
[Подключить Dropbox](docs/guide.ru.md#dropbox) ·
[Диджей для агентов](docs/guide.ru.md#dj) ·
[Как это работает](docs/guide.ru.md#how-it-works) ·
[Проверка помощника](docs/guide.ru.md#verify-helper) ·
[Разработка](docs/guide.ru.md#develop)

Открытый код (MIT): идеи и помощь приветствуются, см. [как участвовать](CONTRIBUTING.md).

---

<sub>[MIT](LICENSE). Независимый проект, не связанный ни с AIMP, ни с Orca. Изображения и демо-музыка сделаны для
B-Side: вымышленные исполнители, оригинальная синтезированная музыка и сгенерированные обложки. [Благодарности](docs/guide.ru.md#credits).</sub>
