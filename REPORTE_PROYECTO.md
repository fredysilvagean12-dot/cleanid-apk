# REPORTE DEL PROYECTO — CleanID ("Tu escudo de privacidad digital")

## 1. Resumen de creación

**CleanID** (`appId: "com.cleanid.app"`) es una aplicación Android híbrida construida con **Capacitor 7**, **React 19 + TypeScript + Tailwind CSS 4** y **Kotlin nativo**, 100% local en el dispositivo (costo S/ 0, sin servidores propios).

### Módulos implementados
1. **Generador y Destructor de Correos Vírgenes (Guerrilla Mail API):**
   - `src/services/mailTm.ts`: crea un buzón con `GET https://api.guerrillamail.com/ajax.php?f=get_email_address`, guardando `email_addr` y `sid_token` en `@capacitor/preferences` para reutilizar la misma sesión.
   - Consulta la bandeja con `f=check_email&seq=0&sid_token=<sid_token>` y lee cada correo con `f=fetch_email&email_id=<mail_id>&sid_token=<sid_token>`.
   - `src/views/MailView.tsx`: bandeja en tiempo real con auto-refresco cada **8 segundos**, extractor inteligente de OTP (4 a 8 dígitos, prioridad 6) y botón grande **"Copiar código"**.
   - **Destruir Identidad y Reiniciar:** envía `f=forget_me`, guarda la IP actual como referencia anterior, purga estado local y llama `wipeAllData()` nativo.
2. **Verificador de Cambio de IP (Semáforo Anti-Rastreo):**
   - `src/services/ipCheck.ts`: consulta `api.ipify.org` (respaldo `api64.ipify.org`) y compara con la IP guardada en `@capacitor/preferences`.
   - Muestra semáforo **Verde** (*"IP Nueva / Limpia"*) o **Ámbar** (*"Misma IP anterior: activa y desactiva Modo Avión 5 segundos para renovar"*) con botón **"Recargar IP"**.
3. **Contenedor Web Aislado con Purga Total (`CleanSessionActivity.kt`):**
   - Proceso Android dedicado (`:cleanid_browser`) con `WebView.setDataDirectorySuffix()` en Android 9+.
   - Antes de abrir cada nueva identidad ejecuta limpieza profunda (`CookieManager.removeAllCookies`, `WebStorage.deleteAllData`, caché y `WebViewDatabase`) y rota aleatoriamente el **User-Agent móvil** (`MOBILE_USER_AGENT_POOL`).
   - **Barra superior fija sobre el WebView** (sin superponerse a la página) con accesos directos para **Copiar correo** y **Ver código OTP** (consultando Guerrilla Mail en vivo sin salir del navegador aislado).
   - Incluye bloqueador nativo de rastreadores (+110 dominios), limpieza de URLs y `Purgar y Cerrar`.
4. **Interfaz Material You oscura (`#0B0F14`) + Safe Area:**
   - Paleta `#0B0F14` con acentos esmeralda (`#10B981`) y cian (`#06B6D4`).
   - Orientación `portrait`, barras de estado/navegación visibles y `WindowInsetsCompat` nativo + `env(safe-area-inset-*)` CSS.

### Nota de seguridad sobre `resources/icon.png` y Java 21
- El archivo `resources/icon.png` que ya estaba en la carpeta contenía un flyer promocional ajeno a CleanID (con número de teléfono), por lo que se excluyó vía `.gitignore` del repositorio público y no se empaquetó en el APK. Se generó y aplicó el escudo exclusivo de CleanID (`assets/cleanid-icon.jpg` + `drawable/ic_launcher_foreground.xml` sobre fondo `#0B0F14`).
- Capacitor 7 (`@capacitor/android`) compila internamente con `JavaVersion.VERSION_21`, por lo que `.github/workflows/build-apk.yml` utiliza **Temurin Java 21** (usar Java 17 causaría incompatibilidad de bytecode en Gradle).

---

## 2. Arquitectura y carpetas

```text
cleanid-apk/
├── .github/workflows/build-apk.yml     # CI/CD: app-debug.apk, release APK y AAB
├── assets/cleanid-icon.jpg             # Arte oficial del escudo CleanID
├── capacitor.config.ts                 # appId com.cleanid.app, fondo #0B0F14
├── src/
│   ├── services/
│   │   ├── mailTm.ts                   # Cliente API Guerrilla Mail + extractor OTP
│   │   ├── ipCheck.ts                  # Semáforo de IP anti-rastreo
│   │   ├── cleanIdBridge.ts            # Puente Capacitor + rotación UA móvil
│   │   └── storage.ts                  # Persistencia @capacitor/preferences
│   ├── views/
│   │   ├── DashboardView.tsx           # Semáforo IP, Guerrilla Mail, lanzador web móvil
│   │   ├── MailView.tsx                # Bandeja OTP en tiempo real (cada 8 s)
│   │   ├── ProfilesView.tsx            # Contenedores aislados configurables
│   │   ├── WizardView.tsx              # Checklist 7 pasos + limpiador URL + generador
│   │   └── SettingsView.tsx            # Defaults, lista negra, purga total
│   └── components/                     # BottomNav, BrandShieldLogo, ToggleRow
└── android/app/src/main/
    ├── AndroidManifest.xml             # portrait, allowBackup=false, :cleanid_browser
    ├── java/com/cleanid/app/
    │   ├── MainActivity.kt
    │   ├── CleanIdPrivacyPlugin.kt
    │   ├── CleanSessionActivity.kt     # Barra flotante Correo/OTP + WebView aislado
    │   ├── TrackerBlocker.kt
    │   ├── UrlSanitizer.kt
    │   ├── SessionStorageManager.kt
    │   └── SessionStatsStore.kt
    └── res/                            # Adaptive icon vectorial + colores #0B0F14
```

---

## 3. Códigos y librerías utilizadas

- `react` / `react-dom` `^19.1.0`, `typescript` `^5.8.3`, `vite` `^6.3.5`, `tailwindcss` `^4.1.10`, `lucide-react` `^0.511.0`
- `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` `^7.4.0`
- `@capacitor/app`, `@capacitor/clipboard`, `@capacitor/haptics`, `@capacitor/preferences`, `@capacitor/status-bar` `^7.0.0`
- Kotlin `1.9.25`, AGP `8.7.2`, Gradle `8.11.1`, `compileSdk 35`, `targetSdk 35`, `minSdk 23`, Java `21`.

### Workflow `.github/workflows/build-apk.yml`
- Instala Node 22, Temurin Java 21 y SDK Android 35 preinstalado.
- Genera mipmap PNGs desde `assets/cleanid-icon.jpg` con fondo `#0B0F14` usando `python3-pil`.
- Ejecuta `npm ci`, `npm run typecheck`, `npm run build`, `npx cap sync android`.
- Compila `assembleDebug assembleRelease bundleRelease` y sube:
  - **`CleanID-APK`**: `app-debug.apk` + `CleanID-v1.0.0.apk`
  - **`CleanID-AAB`**: `CleanID-v1.0.0.aab`

---

## 4. Guía de uso y compilación

- **Repositorio GitHub:** `https://github.com/fredysilvagean12-dot/cleanid-apk`
- **Descarga de APK y AAB:** Pestaña **Actions** → flujo **Build CleanID APK & AAB** (en verde) → **Artifacts** (`CleanID-APK` y `CleanID-AAB`).

---

## 5. Comportamiento de sesión: mantener cuenta abierta y purga solo por decisión del usuario

CleanID distingue dos modos de contenedor WebView aislado:

- **Efímero (`ephemeral`)**: al cerrar el contenedor (`confirmOrFinish` / `onDestroy` en `CleanSessionActivity.kt`) se ejecutan `clearLiveWebSession()`, `CookieManager.removeAllCookies`, `WebStorage.deleteAllData`, `WebViewDatabase` y se marca un wipe pendiente de la carpeta `cleanid_<suffix>`. Es decir, **la sesión y cualquier cuenta iniciada se purgan sola al cerrar**. Es el modo por defecto cuando "Contenedores efímeros por defecto" está activado en Ajustes.
- **Persistente aislado (`isolated`)**: al cerrar **no** se borra nada. Las cookies, `localStorage`, IndexedDB y la cuenta iniciada permanecen en la carpeta `cleanid_<suffix>` del dispositivo. Al volver a abrir el mismo perfil, la sesión sigue abierta. La purga solo ocurre cuando el usuario lo decide explícitamente: botón **"Purgar y Cerrar"** dentro del contenedor, **"Purgar datos del perfil"** en la lista de contenedores o **"Purga Total"** en Ajustes.

### Flujo recomendado para crear una cuenta y conservar la sesión
1. En **Contenedores**, crea un perfil para la plataforma (ej. Instagram) y selecciona **"Persistente aislado"** en lugar de "Efímero". Aparece un banner avisando que la sesión se mantendrá y que solo se purgará cuando tú decidas.
2. Abre ese contenedor, registra/inicia sesión en la cuenta.
3. Cierra el contenedor normalmente: **la sesión y la cuenta permanecen guardadas**.
4. Cuando ya no necesites la sesión, usa **"Purgar datos del perfil"** o **"Purga Total"** desde Ajustes.

Los cambios clave se implementaron en `src/App.tsx` (lanzar respetando el modo del perfil: `cleanBeforeLaunch` solo para efímeros), `src/views/ProfilesView.tsx` (banner informativo y toast de advertencia al abrir efímeros) y `src/views/SettingsView.tsx` (descripción del toggle global). El código nativo de `CleanSessionActivity.kt` ya respetaba el modo aislado sin auto-purga.
