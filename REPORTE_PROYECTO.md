# REPORTE DEL PROYECTO — CleanID ("Tu escudo de privacidad digital")

## 1. Resumen de creación

**CleanID** fue diseñada y construida desde cero como una aplicación Android híbrida profesional usando **Capacitor 7**, **React 19 + TypeScript + Tailwind CSS 4** y **Kotlin nativo** para lograr aislamiento real entre sesiones web, bloqueo de rastreadores, limpieza de URLs y guía práctica de higiene digital al crear cuentas en redes sociales (TikTok, Instagram, Facebook, X, Discord, Reddit y webs personalizadas).

### Paso a paso de construcción y decisiones de diseño
1. **Análisis inicial y reglas de plataforma:**
   - Se verificó el entorno local (`Node v24`, `npm 12`, `gh` autenticado en `fredysilvagean12-dot`).
   - Se inspeccionó `resources/icon.png` existente y se detectó que contenía un arte promocional ajeno a CleanID, por lo que **no se reutilizó ni se eliminó**; en su lugar se creó un ícono exclusivo de escudo hexagonal esmeralda-cian (`assets/cleanid-icon.jpg` y vector adaptativo nativo `drawable/ic_launcher_foreground.xml`).
   - Al tratarse de una **aplicación** (no videojuego), se aplicó estrictamente orientación vertical (`portrait`), barras del sistema siempre visibles y márgenes seguros (`WindowInsetsCompat` nativo + `env(safe-area-inset-*)` en CSS).
2. **Capa Web híbrida (`src/`):**
   - Interfaz oscura de alto contraste (`#080D16` base, acentos esmeralda `#10B981` y cian `#06B6D4`) con 5 secciones mediante barra de navegación inferior: **Escudo**, **Perfiles**, **Guía**, **Auditoría** y **Ajustes**.
   - Índice de privacidad transparente y verificable (0–100) calculado únicamente con señales reales: aislamiento multiproceso, bloqueo de rastreadores, cookies de terceros, sanitización URL, VPN/datos móviles, DNS Privado (DoT), geolocalización/WebRTC y DNT/GPC/purga automática.
   - Herramientas integradas 100% locales: Limpiador de enlaces con desglose de parámetros eliminados y Generador criptográfico (`crypto.getRandomValues`) de usuarios neutrales, patrones de alias y contraseñas fuertes.
3. **Capa Nativa Kotlin (`android/app/src/main/java/com/cleanid/privacy/`):**
   - **`CleanSessionActivity.kt`** ejecuta un navegador `WebView` dedicado en un **proceso Android separado (`:cleanid_browser`)**. En Android 9+ (API 28+) invoca `WebView.setDataDirectorySuffix("cleanid_<id>")` antes de instanciar el `WebView`, garantizando aislamiento real a nivel de sistema de archivos entre contenedores.
   - Al cerrarse un contenedor efímero, la actividad limpia cookies/caché/WebStorage, marca la carpeta para borrado (`cleanid_pending_wipes.txt`) y finaliza el proceso `:cleanid_browser` para que el siguiente perfil inicie un proceso completamente virgen y pueda aplicar un nuevo sufijo sin conflicto.
   - **`SessionStatsStore.kt`** utiliza escritura atómica por archivo temporal (`cleanid_session_stats.json`) para compartir métricas y eventos de auditoría de forma segura entre el proceso principal y `:cleanid_browser` (evitando inconsistencias de `SharedPreferences` entre procesos).
   - **Permisos mínimos (Google Play friendly):** Únicamente `INTERNET` y `ACCESS_NETWORK_STATE`, más `android:allowBackup="false"` y `android:usesCleartextTraffic="false"`.
4. **Compilación en la nube (GitHub Actions):**
   - Se configuró `.github/workflows/build.yml` para validar TypeScript, compilar la web, sincronizar Capacitor, generar PNGs de respaldo del ícono en todas las densidades y compilar **APK firmado (`CleanID-v1.0.0.apk`)** y **AAB firmado (`CleanID-v1.0.0.aab`)**.

---

## 2. Arquitectura y carpetas

```text
cleanid-apk/
├── .github/workflows/build.yml          # Pipeline CI/CD en nube (APK + AAB)
├── assets/cleanid-icon.jpg              # Ícono maestro generado para CleanID
├── capacitor.config.ts                  # appId com.cleanid.privacy, StatusBar oscuro
├── index.html                           # viewport-fit=cover, no-referrer, dark scheme
├── package.json                         # Dependencias React/Vite/Capacitor 7
├── tsconfig.json / vite.config.ts
├── src/
│   ├── main.tsx / App.tsx / index.css   # Shell Safe Area, estado y navegación
│   ├── types.ts                         # Contratos TypeScript de perfiles y puente
│   ├── components/
│   │   ├── BrandShieldLogo.tsx          # Logo vectorial del escudo CleanID
│   │   ├── BottomNav.tsx                # Barra inferior de 5 pestañas
│   │   └── ToggleRow.tsx                # Interruptor accesible reutilizable
│   ├── data/
│   │   └── platforms.ts                 # TikTok, IG, FB, X, Discord, Reddit, UAs, Guía
│   ├── services/
│   │   ├── cleanIdBridge.ts             # Cliente tipado del plugin nativo CleanIdPrivacy
│   │   └── storage.ts                   # Persistencia con @capacitor/preferences
│   ├── utils/
│   │   ├── urlSanitizer.ts              # Limpieza de fbclid/igshid/ttclid/utm_*
│   │   ├── privacyScore.ts              # Cálculo del Índice CleanID y formateadores
│   │   └── generators.ts                # Generador CSPRNG local
│   └── views/
│       ├── DashboardView.tsx            # Panel principal + red + IP opcional
│       ├── ProfilesView.tsx             # CRUD y configuración por contenedor
│       ├── WizardView.tsx               # Checklist + limpiador URL + generador
│       ├── AuditView.tsx                # Dominios bloqueados, superficie e historial
│       └── SettingsView.tsx             # Defaults globales, lista negra y purga total
└── android/
    ├── build.gradle                     # Kotlin 1.9.25 + AGP 8.7.2
    └── app/
        ├── build.gradle                 # Java 21, jvmTarget 21, signingConfigs release
        └── src/main/
            ├── AndroidManifest.xml      # portrait, allowBackup=false, :cleanid_browser
            ├── java/com/cleanid/privacy/
            │   ├── MainActivity.kt
            │   ├── CleanIdPrivacyPlugin.kt
            │   ├── CleanSessionActivity.kt
            │   ├── TrackerBlocker.kt
            │   ├── UrlSanitizer.kt
            │   ├── SessionStorageManager.kt
            │   └── SessionStatsStore.kt
            └── res/
                ├── layout/activity_main.xml
                ├── drawable/ic_launcher_foreground.xml
                ├── mipmap-anydpi-v26/ic_launcher*.xml
                └── values/{colors,strings,styles,ic_launcher_background}.xml
```

---

## 3. Códigos y librerías utilizadas

### Paquetes npm principales
- `react` / `react-dom` (`^19.1.0`)
- `typescript` (`^5.8.3`)
- `vite` (`^6.3.5`) + `@vitejs/plugin-react` (`^4.5.2`)
- `tailwindcss` / `@tailwindcss/vite` (`^4.1.10`)
- `lucide-react` (`^0.511.0`)
- `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` (`^7.4.0`)
- `@capacitor/app`, `@capacitor/clipboard`, `@capacitor/haptics`, `@capacitor/preferences`, `@capacitor/status-bar` (`^7.0.0`)

### Configuración de pantalla, orientación y Safe Area
- **`AndroidManifest.xml`:** ambas actividades (`MainActivity` y `CleanSessionActivity`) declaran `android:screenOrientation="portrait"` y `android:windowSoftInputMode="adjustResize"`.
- **`MainActivity.kt` y `CleanSessionActivity.kt`:**
  - `WindowCompat.setDecorFitsSystemWindows(window, true)`
  - Barras en `#080D16` con iconos claros (`isAppearanceLightStatusBars = false`, `isAppearanceLightNavigationBars = false`).
  - `ViewCompat.setOnApplyWindowInsetsListener` aplicando relleno exacto de `systemBars() or displayCutout()` y `ime()` para garantizar compatibilidad estricta en Android 15/16.
- **`src/index.css`:** `.safe-app-shell` aplica `padding-top: env(safe-area-inset-top)`, `padding-bottom: env(safe-area-inset-bottom)`, `padding-left` y `padding-right`.

### Flujo de GitHub Actions (`.github/workflows/build.yml`)
- Runner: `ubuntu-latest`
- Node `22`, Temurin Java `21`, Android SDK `platforms;android-35` y `build-tools;35.0.0`
- Pasos: `npm ci` → `npm run typecheck` → `npm run build` → `npx cap sync android` → generación de PNGs mipmap desde `assets/cleanid-icon.jpg` → keystore (desde GitHub Secrets o clave temporal CI) → `./gradlew assembleRelease bundleRelease --stacktrace --no-daemon` → subida de artefactos `CleanID-APK` y `CleanID-AAB`.

---

## 4. Guía de uso y compilación

- **Repositorio GitHub:** `https://github.com/fredysilvagean12-dot/cleanid-apk`
- **Descarga de binarios compilados:**
  1. Abrir la pestaña **Actions** en GitHub.
  2. Seleccionar la ejecución más reciente con estado verde del workflow **Build CleanID Android (APK + AAB)**.
  3. Descargar los dos artefactos:
     - **`CleanID-APK`** (`CleanID-v1.0.0.apk`): listo para instalar directamente en tu Android.
     - **`CleanID-AAB`** (`CleanID-v1.0.0.aab`): Android App Bundle para distribución en Google Play (recomendado configurar secretos de keystore permanente antes de publicar en producción).

### Nota de honestidad técnica sobre "+90% de efectividad"
Ninguna app cliente puede garantizar un 100% de omisión frente a sistemas propietarios de detección de plataformas. CleanID maximiza la separación legítima entre sesiones combinando **aislamiento real de proceso/directorio WebView**, **bloqueo de rastreadores (+110 dominios)**, **limpieza automática de parámetros URL**, **bloqueo de cookies de terceros**, **cabeceras DNT/GPC** y un **protocolo verificable de red y alias**.
