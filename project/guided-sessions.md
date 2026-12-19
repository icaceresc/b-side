# Sesiones guiadas con el dueño (fase 2)

Pasos cortos, en orden, para hacerlos juntos. Nada cuesta dinero: si una página pide tarjeta,
plan pago o "prueba gratuita", no se acepta y se avisa. Lo que el Worker hace va marcado
**(Worker)**; el resto lo hace el dueño. Contexto: project/plans/bside-clouds.md y
project/clouds-research.md.

Álbumes de demo (artistas inventados, música sintética, para subir a las nubes de prueba):
`C:\Users\isaia\orca\workspaces\b-side\bside-night\scratch\tmp-demo-lib` (los genera
`docs/demo/make-demo.py`; no está en Git).

## 1. Aleatorio de toda la colección (sin cuentas, unos 10 minutos)

1. **(Worker)** Anota cómo está AIMP (volumen, silencio), lo silencia, respalda
   `%LOCALAPPDATA%\B-Side` y carga la copia de desarrollo de la rama en Orca (`local.b-side`, junto
   a la instalada, con las mismas carpetas de música).
2. En Orca, abrí el panel **B-Side** de desarrollo (el Worker te dice cuál) y andá a **Biblioteca**.
3. Tocá el botón **aleatorio** (dos flechas cruzadas), a la derecha de Artistas, Álbumes, Temas y Géneros.
4. En **Sonando**, tocá **Siguiente** 3 o 4 veces: tienen que salir temas de artistas distintos.
5. Abrí el menú **⋯** de la Biblioteca: abajo hay una línea **Aleatorio: <carpeta>** por cada
   carpeta (si tenés más de una). Elegí una y mirá que los temas sean de esa carpeta.
6. Contale al Worker qué viste (y si algo se ve cortado o raro en el panel angosto).
7. **(Worker)** Descarga la copia de desarrollo, devuelve sus datos y deja AIMP como estaba
   (volumen y silencio). La lista de AIMP queda con lo último que sonó en la prueba.

Si va bien: el Worker publica el aleatorio como 2.6.0 (revisión, CI, release, catálogo, tu Orca).

## 2. Dropbox (unos 10 minutos, gratis)

1. Entrá a **dropbox.com/basic** y creá una cuenta nueva con el plan **Basic** (gratis, 2 GB). Si
   ofrece un plan pago o una prueba, elegí seguir con Basic.
2. En dropbox.com, **Subir → Carpeta**: subí 2 o 3 carpetas de artista de la carpeta de demo de
   arriba (por ejemplo *Halcyon Tapedeck* y *Ríos de Ámbar y Sal*).
3. Entrá a **dropbox.com/developers/apps** → **Create app**:
   - *Choose an API*: **Scoped access**.
   - *Choose the type of access*: **Full Dropbox** (la música puede estar en cualquier carpeta).
   - *Name your app*: **B-Side Music Player** (no puede decir "Dropbox"; si está tomado, agregá
     algo, por ejemplo *B-Side Music Player PY*). **Create app**.
4. Pestaña **Permissions**: marcá **files.metadata.read** y **files.content.read**, y nada de
   escritura. **Submit**.
5. Pestaña **Settings**:
   - *Redirect URIs*: escribí `http://127.0.0.1:47731/dropbox` y **Add**.
   - *Allow public clients (Implicit Grant & PKCE)*: **Allow**.
6. Copiá el **App key** y pasáselo al Worker (no es secreto: va en el código, como el de
   OneDrive). El **App secret** no se comparte con nadie.

La app queda en *development*: solo tu cuenta puede usarla, hasta 500 con "Enable additional
users", y la revisión de Dropbox (gratis) recién hace falta con 50 usuarios.

## 3. Google Drive: la prueba de las carpetas (unos 20 minutos, gratis)

Qué se prueba: si al elegir **una carpeta** en el selector de Google, B-Side puede leer sus temas
y subcarpetas con el permiso mínimo (`drive.file`). Si sí, B-Side no necesita el permiso
restringido ni la auditoría paga.

1. Entrá a **console.cloud.google.com** con tu cuenta de Google y aceptá los términos si los pide.
   No actives facturación ni la "prueba gratuita": no hacen falta.
2. Selector de proyecto (arriba) → **New project** → nombre **B-Side test** → **Create**, y
   seleccionalo.
3. **APIs & Services → Library**: buscá y activá (**Enable**) **Google Drive API** y **Google Picker API**.
4. **Google Auth Platform → Get started**: *App name* **B-Side test**, *User support email* tu
   correo, *Audience* **External**, *Contact* tu correo, aceptá la política → **Create**.
5. **Audience**: dejá *Publishing status* en **Testing**; en *Test users* → **Add users** → tu correo.
6. **Clients → Create client**: *Application type* **Desktop app**, nombre **B-Side probe** →
   **Create**. Pasale al Worker el **Client ID** (termina en `.apps.googleusercontent.com`). El
   *Client secret* no lo mandes por chat; si hace falta, se pega directo en la terminal.
7. En **drive.google.com**: creá la carpeta **B-Side prueba**, subí adentro un tema de la demo, y
   creá adentro una subcarpeta **Sub** con otro tema.
8. **(Worker)** Corre `node scripts/drive-picker-probe.mjs <CLIENT_ID>`: se abre tu navegador.
   Iniciá sesión; si aparece "Google no verificó esta app", tocá **Continuar** (es tu propia app
   de prueba); aceptá; en el selector elegí **solo la carpeta B-Side prueba** → **Select / Insert**.
9. Cuando el Worker te avise (tenés 3 minutos), subí **un tercer tema** a la carpeta.
10. **(Worker)** Lee el resultado (qué temas pudo ver y leer) y el script revoca el acceso; si el
    script dice que no pudo, entrá a **myaccount.google.com/permissions** y quitá *B-Side test*. El
    proyecto *B-Side test* puede quedar (gratis) o borrarse.

## 4. Página de inicio y privacidad (GitHub Pages, gratis)

Google pide, para cualquier app pública que use tu cuenta, una página que explique qué es B-Side y
una política de privacidad que diga qué hace con los datos. Son dos páginas web simples:
**icacerescai.github.io/b-side** (inicio) y **icacerescai.github.io/b-side/privacy.html**, en inglés y
español, publicadas gratis por GitHub desde la rama `gh-pages`. Dicen lo que B-Side hace de
verdad: solo lectura, sus datos quedan en tu PC, habla con GitHub, con los servicios que conectes
y comprueba la conexión con Microsoft mientras suena un tema de la nube, el DJ responde solo a
programas de tu PC, y sin telemetría.

Solo para salir de *Testing* más adelante (no para la prueba de hoy): Google pide verificar el
dominio en **Search Console**. Con GitHub Pages eso probablemente requiere un repositorio
`icacerescai.github.io` con el archivo de verificación que da Google (inferencia: a confirmar en
Search Console cuando llegue ese paso).
