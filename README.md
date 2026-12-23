# CleanID — Tu escudo de privacidad digital

Aplicación Android híbrida (**Capacitor 7 + React 19 + TypeScript + Kotlin Nativo**) 100% local en el dispositivo (costo **S/ 0**, sin servidores propios), con estética Material You oscura mate (`#0B0F14`, esmeralda `#10B981`, cian `#06B6D4`).

> **Compilación automática en la nube:** Cada push a `main` ejecuta [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) y publica en **Artifacts**:
> - **`CleanID-APK`** (`app-debug.apk` y `CleanID-v1.0.0.apk` firmado).
> - **`CleanID-AAB`** (`CleanID-v1.0.0.aab` firmado para Google Play).

---

## Los 4 Módulos Principales

1. **Generador y Destructor de Correos Vírgenes (`src/services/mailTm.ts` + `MailView.tsx`):**
   - Crea buzones reales aleatorios mediante `https://api.guerrillamail.com/ajax.php` (`f=get_email_address`) con un toque.
   - Guarda `email_addr` y `sid_token` localmente en `@capacitor/preferences` para no perder la sesión.
   - Bandeja integrada en tiempo real con **auto-refresco cada 8 segundos** (`f=check_email&seq=0`).
   - Detecta y extrae automáticamente códigos **OTP (4 a 8 dígitos, prioridad 6)** leyendo cada correo con `f=fetch_email`, y muestra un botón grande **"Copiar código"**.
   - Botón **"Destruir Identidad y Reiniciar"**: envía `f=forget_me` a Guerrilla Mail, guarda la IP actual como referencia anterior, borra los rastros locales y purga el almacenamiento del WebView nativo.
2. **Verificador de Cambio de IP — Semáforo Anti-Rastreo (`src/services/ipCheck.ts`):**
   - Consulta la IP pública vía `api.ipify.org` (respaldo `api64.ipify.org`) y la compara contra la IP previa guardada en `@capacitor/preferences`.
   - **Verde:** `"IP Nueva / Limpia"`.
   - **Ámbar:** `"Misma IP anterior: activa y desactiva Modo Avión 5 segundos para renovar"` con botón **"Recargar IP"**.
3. **Contenedor Web Aislado con Purga Total (`CleanSessionActivity.kt`):**
   - Abre las versiones web móviles de **TikTok, Instagram, Facebook, X y Discord** dentro de un proceso Android aislado (`:cleanid_browser`) con `WebView.setDataDirectorySuffix()` (Android 9+).
   - Ejecuta limpieza profunda antes de cada nueva identidad (`CookieManager.removeAllCookies`, `WebStorage.deleteAllData`, caché y `WebViewDatabase`) y rota aleatoriamente el **User-Agent móvil**.
   - **Barra superior fija sobre el WebView** (sin superponerse a la página) con acceso rápido para **Copiar correo virgen** y **Ver código OTP** (consultando Guerrilla Mail en vivo sin salir del contenedor).
   - Incluye bloqueador nativo de rastreadores (+110 dominios), limpieza de URLs (`fbclid`, `igshid`, `ttclid`, `utm_*`), cookies de terceros bloqueadas, cabeceras `DNT`/`Sec-GPC` y botón **Purgar y Cerrar**.
4. **Interfaz Material You Oscura + Branding (`#0B0F14`):**
   - Paleta oscura mate (`#0B0F14`), esmeralda (`#10B981`) y cian (`#06B6D4`).
   - Cabecera **CleanID** con subtítulo **"Tu escudo de privacidad digital"**.
   - Orientación `portrait`, barras de estado/navegación siempre visibles y respeto estricto de Safe Area (`WindowInsetsCompat` + `env(safe-area-inset-*)`).

---

## Stack técnico

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Lucide React
- **Híbrido:** Capacitor 7 (`appId: "com.cleanid.app"`, `appName: "CleanID"`)
- **Nativo:** Kotlin 1.9.25, Java 21 (requerido por Capacitor 7), Android SDK 35 (`minSdk 23`, `targetSdk 35`)
- **CI/CD:** GitHub Actions (`build-apk.yml`) — Node 22 + Temurin Java 21 + Android SDK 35

> **Nota sobre ícono:** El archivo local preexistente `resources/icon.png` contenía un flyer ajeno a CleanID, por lo que no se incluyó en el repositorio público ni en el APK. En su lugar se usa el escudo exclusivo CleanID en `assets/cleanid-icon.jpg` y su vector adaptativo `android/app/src/main/res/drawable/ic_launcher_foreground.xml` sobre fondo `#0B0F14`.

---

## Descargar APK y AAB desde GitHub

1. Abre el repositorio: `https://github.com/fredysilvagean12-dot/cleanid-apk`
2. Ve a **Actions** → última ejecución en verde de **Build CleanID APK & AAB**.
3. En **Artifacts**, descarga **`CleanID-APK`** (`app-debug.apk` / `CleanID-v1.0.0.apk`) y **`CleanID-AAB`** (`CleanID-v1.0.0.aab`).

---

## Comandos para subir cambios a GitHub

```bash
git add .
git commit -m "feat: actualización CleanID"
git push origin main
```

Si creas un repositorio nuevo desde cero:

```bash
git init
git branch -M main
git add .
git commit -m "feat: CleanID app inicial"
gh repo create cleanid-apk --public --source=. --remote=origin --push
```
