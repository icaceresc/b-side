<p align="center">
  <img src="docs/flags/gb.svg" height="14" alt="United Kingdom flag"> <a href="README.md">English</a> &nbsp;·&nbsp; <img src="docs/flags/py.svg" height="14" alt="Paraguay flag"> <b>Español</b> &nbsp;·&nbsp; <img src="docs/flags/de.svg" height="14" alt="Germany flag"> <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <img src="docs/flags/jp.svg" height="14" alt="Japan flag"> <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <img src="docs/flags/cn.svg" height="14" alt="China flag"> <a href="README.zh.md">中文</a> &nbsp;·&nbsp; <img src="docs/flags/ru.svg" height="14" alt="Russia flag"> <a href="README.ru.md">Русский</a>
</p>

<h1 align="center"><img src="docs/icon.png" width="72" height="72" alt=""><br>B-Side</h1>

<p align="center"><b>Escucha y maneja tu propia colección de música desde Orca mientras construyes con agentes.</b><br>
En tu PC con Windows, en tu OneDrive o en tu Dropbox, con letras sincronizadas, tres aspectos y un DJ que cualquier agente puede manejar.<br>Suena en AIMP, un reproductor gratuito.</p>

<p align="center">
  <img src="docs/hero.webp" width="100%" alt="Una ventana de editor con B-Side en su barra lateral reproduciendo una canción de demostración con letra sincronizada: el aspecto CD toma los colores de dos portadas, luego Vinilo y Casete, cada uno con su logo girando">
</p>

<p align="center">
  <a href="https://github.com/icacerescai/b-side/releases/latest"><img alt="Última versión" src="https://img.shields.io/github/v/release/icacerescai/b-side?sort=semver&style=flat-square&label=version&color=0078D4"></a>
  <a href="https://orca.dev/plugins/icacerescai/b-side"><img alt="En el catálogo de plugins de Orca" src="https://img.shields.io/badge/Orca-plugin%20catalog-2da44e?style=flat-square"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-6e7781?style=flat-square"></a>
</p>

### Toda tu colección, a una tecla de distancia

Artistas, álbumes, canciones y géneros de tus propias carpetas, con portadas y el formato leído
de cada archivo (FLAC · 24&nbsp;bits · 96&nbsp;kHz). Pulsa `/` o `Ctrl+K` y escribe: `rio` encuentra *Río*. El botón de
aleatorio reproduce toda la colección en orden aleatorio; si hay varias carpetas, el menú **⋯**
también mezcla una sola.

<p align="center"><img src="docs/readme-library.webp" width="100%" alt="El panel ensanchado: una cuadrícula de álbumes de demostración junto a Sonando con letra sincronizada"></p>

### Letras que siguen la canción

La letra sincronizada se ilumina línea a línea; A− y A+ cambian su tamaño. Sale de las etiquetas de
tus archivos o de un `.lrc` junto a la canción.

### Tres aspectos, y un logo que sigue la música

CD se viste con los colores de cada portada sobre un negro profundo, Vinilo es cuero y oro sobrio, Casete es
una casetera de los 80 en píxeles. Toca el logo para elegir uno. El logo acompaña: el disco gira, la púa se
levanta al pausar y los carretes giran solo mientras suena la música.

<p align="center"><img src="docs/readme-skins.webp" width="100%" alt="El mismo panel en los aspectos CD, Vinilo y Casete"></p>

### Tu OneDrive o Dropbox, sin descargarlo

Conecta cualquiera de los dos desde el panel, en solo lectura: tu OneDrive personal con un código que
apruebas en la página de Microsoft desde cualquier dispositivo, Dropbox en su propia página en tu navegador.
Los álbumes de las carpetas que elijas entran a la biblioteca con portadas, fotos de artista y letras, y se
buscan al instante. AIMP reproduce cada canción en streaming, sin guardarla en el disco.

<p align="center"><img src="docs/readme-onedrive.webp" width="100%" alt="Conectar OneDrive con un código, una carpeta de Dropbox conectada y la biblioteca reproduciendo una canción de la nube"></p>

### Un DJ que maneja cualquier agente

Activa **Agent skill** en los ajustes de B-Side y pídele a Claude, a Codex o a cualquier otro agente que
*ponga tal álbum*, *arme una lista de temas lentos*, *baje el volumen* o te diga *qué suena*. Busca, reproduce,
encola, salta y ajusta el volumen a través de B-Side, solo en este PC, y nunca cambia tus archivos ni tus cuentas.

### Local y privado

B-Side solo lee tus carpetas de música y nunca cambia tus archivos. Sin cuenta y sin rastreo. Usa la red
para descargar desde GitHub, una vez por versión, su propio ayudante de 0,5&nbsp;MB (verificado por SHA-256,
se puede desactivar); para OneDrive o Dropbox, solo si los conectas; para comprobar la conexión con Microsoft
mientras suena una canción de la nube; y para el DJ de los agentes, solo en 127.0.0.1.
[Qué lee, qué escribe y qué descarga](docs/guide.es.md#privacy).

## Instalación

En una terminal dentro de Orca:

```powershell
orca plugin install icacerescai/b-side
```

Orca muestra lo que B-Side podrá hacer e imprime el mismo comando con `--approve <código>`:
ejecútalo. Luego abre **B-Side** en la barra lateral derecha y elige tus carpetas de música. Su icono es un
disco en dos mitades; no hay botón en la barra inferior.

**Necesitas** Windows 10 u 11, [Orca](https://github.com/stablyai/orca) 1.4.276 o posterior y AIMP (gratis):
[de Microsoft Store](https://apps.microsoft.com/detail/9PCLLLH15SMT) (4.60) o [de aimp.ru](https://www.aimp.ru) (probado con 5.40.2731, 64 bits), instalado en
Archivos de programa o descomprimido en `%LOCALAPPDATA%\Programs\AIMP`. ¿No tienes AIMP?
`install.ps1` prepara por ti la edición de la Store: [Instalación en detalle](docs/guide.es.md#install).

Si AIMP deja de responder, B-Side te lo dice y no le envía música hasta que conteste. Nunca cierra AIMP.

## Más información

[Elige tus carpetas](docs/guide.es.md#library-folders) ·
[Todo lo que hace](docs/guide.es.md#features) ·
[Solución de problemas](docs/guide.es.md#troubleshooting) ·
[Privacidad](docs/guide.es.md#privacy) ·
[Actualizar](docs/guide.es.md#update) ·
[Tu música en la nube](docs/guide.es.md#two-ways-to-use-it) ·
[Conecta tu OneDrive](docs/guide.es.md#onedrive) ·
[Conecta tu Dropbox](docs/guide.es.md#dropbox) ·
[El DJ para agentes](docs/guide.es.md#dj) ·
[Cómo funciona](docs/guide.es.md#how-it-works) ·
[Comprobar el helper](docs/guide.es.md#verify-helper) ·
[Desarrollo](docs/guide.es.md#develop)

Código abierto (MIT): las ideas y la ayuda son bienvenidas, mira [cómo contribuir](CONTRIBUTING.md).

---

<sub>[MIT](LICENSE). Un proyecto independiente, sin relación con AIMP ni con Orca. Las imágenes y la música de
demostración están hechas para B-Side: artistas inventados, música sintética original y portadas
generadas. [Créditos](docs/guide.es.md#credits).</sub>
