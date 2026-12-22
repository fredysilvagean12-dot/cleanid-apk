# CleanID — Tu escudo de privacidad digital

Aplicación Android híbrida (**Capacitor 7 + React 19 + TypeScript + Kotlin Nativo**) orientada a la gestión de sesiones aisladas, bloqueo de rastreadores, limpieza de enlaces y protocolos de higiene digital para proteger tu privacidad al crear o administrar cuentas en redes sociales (TikTok, Instagram, Facebook, X, Discord, Reddit y sitios web personalizados).

> **Compilación en la nube:** Este proyecto compila automáticamente mediante GitHub Actions generando **dos artefactos descargables**: **APK** (`CleanID-v1.0.0.apk`) y **AAB** (`CleanID-v1.0.0.aab`).

---

## Características principales

- **Contenedores Aislados Multiproceso (`CleanSessionActivity`):**
  - Ejecuta cada sesión dentro de un proceso Android independiente (`:cleanid_browser`).
  - En Android 9+ (API 28+) utiliza `WebView.setDataDirectorySuffix("cleanid_<id>")` para separar cookies, `localStorage`, `IndexedDB` y caché a nivel de sistema de archivos.
  - Modo **Efímero** (purga automática al cerrar) y modo **Persistente aislado**.
- **Escudo Anti-Rastreadores Nativo (`TrackerBlocker.kt`):**
  - Intercepta más de 110 dominios conocidos de analítica, píxeles publicitarios, atribución móvil y telemetría (Google Analytics/Tag Manager/DoubleClick, Meta Pixel/fbevents, TikTok analytics/log pixels, X ads pixel, AppsFlyer, Adjust, Hotjar, Mixpanel, Segment, Sentry, Criteo, Taboola, Outbrain, etc.).
  - Modos **Equilibrado** (preserva compatibilidad de inicio/registro) y **Estricto** (bloqueo más agresivo), más **lista negra personalizada** por el usuario.
- **Limpiador de Enlaces (`UrlSanitizer.kt` / `urlSanitizer.ts`):**
  - Elimina automáticamente parámetros de rastreo cruzado (`fbclid`, `igshid`, `igsh`, `ttclid`, `twclid`, `gclid`, `msclkid`, `utm_*`, `ref_src`, `si`, `_r`, etc.) y fuerza HTTPS.
- **Guía de Cuenta Limpia (Protocolo de 7 pasos):**
  - Lista de verificación interactiva con detección automática de VPN/datos móviles, DNS Privado (DoT), limpieza previa, modo aislado y nota de alias de correo.
  - Generador local seguro (`crypto.getRandomValues`) de usuarios neutrales, patrones de alias y contraseñas fuertes de 18 caracteres.
- **Diagnóstico y Auditoría 100% Local:**
  - Estadísticas reales sincronizadas entre procesos mediante `cleanid_session_stats.json` (rastreadores bloqueados, URLs limpiadas, sesiones lanzadas, MB purgados y dominios interceptados).
  - Accesos rápidos a Ajustes de Android (VPN, DNS Privado, Ubicación e Info de la app).
  - Sin telemetría, sin anuncios, sin servidores propios y con `allowBackup="false"`.
- **Diseño de Aplicación (No fullscreen):**
  - Orientación vertical (`portrait`) fija.
  - Barras de estado y navegación siempre visibles.
  - Respeto estricto de Safe Area con `WindowInsetsCompat` nativo (Android 15/16) y `env(safe-area-inset-*)` en CSS.

---

## Tecnologías y librerías

| Capa | Tecnología |
| --- | --- |
| UI Web | React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Lucide React |
| Puente Híbrido | Capacitor 7 (`@capacitor/core`, `android`, `cli`, `app`, `clipboard`, `haptics`, `preferences`, `status-bar`) |
| Nativo Android | Kotlin 1.9.25, Java 21, Android SDK 35 (minSdk 23, targetSdk 35), AGP 8.7.2 |
| CI/CD | GitHub Actions (`ubuntu-latest`, Temurin JDK 21, Node 22, Android SDK 35) |

---

## Arquitectura del proyecto

```text
cleanid-apk/
├── .github/workflows/build.yml        # Compilación en nube APK + AAB
├── assets/cleanid-icon.jpg            # Arte maestro del ícono CleanID
├── src/
│   ├── components/                    # BottomNav, ToggleRow, BrandShieldLogo
│   ├── data/platforms.ts              # Presets de plataformas, UA y checklist
│   ├── services/
│   │   ├── cleanIdBridge.ts           # Puente TS -> Plugin Kotlin + fallback web
│   │   └── storage.ts                 # Persistencia local (@capacitor/preferences)
│   ├── utils/
│   │   ├── urlSanitizer.ts            # Sanitizador URL y upgrade HTTPS
│   │   ├── privacyScore.ts            # Cálculo honesto del Índice CleanID
│   │   └── generators.ts              # Generador criptográfico local
│   ├── views/                         # Escudo, Perfiles, Guía, Auditoría, Ajustes
│   ├── App.tsx / main.tsx / index.css
├── android/app/src/main/
│   ├── AndroidManifest.xml            # portrait, allowBackup=false, :cleanid_browser
│   ├── java/com/cleanid/privacy/
│   │   ├── MainActivity.kt            # Registro de plugin y WindowInsetsCompat
│   │   ├── CleanIdPrivacyPlugin.kt    # API nativa Capacitor
│   │   ├── CleanSessionActivity.kt    # Navegador aislado multiproceso
│   │   ├── TrackerBlocker.kt          # Bloqueador de rastreadores (+110 dominios)
│   │   ├── UrlSanitizer.kt            # Limpiador de parámetros URL nativo
│   │   ├── SessionStorageManager.kt   # Gestión y borrado físico por contenedor
│   │   └── SessionStatsStore.kt       # Auditoría JSON segura entre procesos
│   └── res/                           # Adaptive icon vectorial, estilos y colores
├── capacitor.config.ts
├── REPORTE_PROYECTO.md
└── ESTADO.md
```

---

## Cómo descargar el APK y el AAB

1. Entra al repositorio en GitHub: `https://github.com/fredysilvagean12-dot/cleanid-apk`
2. Ve a la pestaña **Actions** y abre el flujo **Build CleanID Android (APK + AAB)** en verde.
3. En la sección **Artifacts**, descarga:
   - **`CleanID-APK`** → contiene `CleanID-v1.0.0.apk` para instalación directa en Android.
   - **`CleanID-AAB`** → contiene `CleanID-v1.0.0.aab` (Android App Bundle).

> **Firma de producción para Google Play:** El workflow usa automáticamente los secretos `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD` si están configurados en el repositorio. Si no existen, genera una clave temporal de CI para que tanto el APK como el AAB sean instalables/verificables de inmediato.

---

## Desarrollo local (solo capa web)

```bash
npm install
npm run typecheck
npm run build
npx cap sync android
```

> **Importante:** No se compila Android/Gradle localmente en Termux. Toda compilación de APK y AAB se ejecuta en GitHub Actions.

---

## Nota técnica y alcance

CleanID es una herramienta legítima de privacidad, aislamiento de sesiones e higiene digital. No incluye evasión ilegal, bypass de CAPTCHA, automatización masiva ni promesas engañosas de anonimato total. Su efectividad depende de combinar el aislamiento técnico del contenedor con buenas prácticas de red (VPN confiable o datos móviles, DNS Privado, alias de correo únicos y enlaces limpios).
