# ESTADO DEL PROYECTO — CleanID

## 1. Lo completado
- Proyecto web híbrido creado con **React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS 4 + Capacitor 7**.
- Validación de TypeScript (`tsc --noEmit`) y compilación web (`vite build`) exitosas localmente.
- Plataforma Android añadida y sincronizada (`npx cap add android`) con los 5 plugins oficiales de Capacitor.
- Implementación completa de la capa nativa en **Kotlin**:
  - `MainActivity.kt` (registro de plugin, barras visibles y `WindowInsetsCompat`).
  - `CleanIdPrivacyPlugin.kt` (puente Capacitor para red/VPN/DNS Privado, lanzamiento de contenedores, purgas, estadísticas y accesos a ajustes Android).
  - `CleanSessionActivity.kt` (navegador aislado en proceso `:cleanid_browser` con `WebView.setDataDirectorySuffix`, escudo en tiempo real, sheet de diagnóstico y purga).
  - `TrackerBlocker.kt`, `UrlSanitizer.kt`, `SessionStorageManager.kt`, `SessionStatsStore.kt`.
- Ícono exclusivo CleanID creado (`assets/cleanid-icon.jpg` y vector adaptativo `drawable/ic_launcher_foreground.xml`).
- `AndroidManifest.xml`, `styles.xml`, `colors.xml`, `strings.xml`, `activity_main.xml` y archivos Gradle configurados (Java 21, Kotlin 1.9.25, portrait, `allowBackup="false"`, barras visibles).
- Pipeline `.github/workflows/build.yml` listo para generar **APK** y **AAB**.
- Documentación (`README.md`, `REPORTE_PROYECTO.md`, `ESTADO.md`) redactada.

## 2. Archivos creados o modificados
- Configuración raíz: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `capacitor.config.ts`, `.gitignore`.
- CI/CD: `.github/workflows/build.yml`.
- Arte ícono: `assets/cleanid-icon.jpg` (se dejó intacto `resources/icon.png` preexistente por no pertenecer a CleanID).
- Web app: `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/types.ts`, `src/data/platforms.ts`, `src/services/cleanIdBridge.ts`, `src/services/storage.ts`, `src/utils/urlSanitizer.ts`, `src/utils/privacyScore.ts`, `src/utils/generators.ts`, `src/components/BrandShieldLogo.tsx`, `src/components/BottomNav.tsx`, `src/components/ToggleRow.tsx`, `src/views/DashboardView.tsx`, `src/views/ProfilesView.tsx`, `src/views/WizardView.tsx`, `src/views/AuditView.tsx`, `src/views/SettingsView.tsx`.
- Android nativo: `android/build.gradle`, `android/app/build.gradle`, `android/app/src/main/AndroidManifest.xml`, `android/app/src/main/java/com/cleanid/privacy/{MainActivity,CleanIdPrivacyPlugin,CleanSessionActivity,TrackerBlocker,UrlSanitizer,SessionStorageManager,SessionStatsStore}.kt`, `android/app/src/main/res/{layout/activity_main.xml,drawable/ic_launcher_foreground.xml,mipmap-anydpi-v26/ic_launcher.xml,mipmap-anydpi-v26/ic_launcher_round.xml,values/colors.xml,values/strings.xml,values/styles.xml,values/ic_launcher_background.xml}`.
- Documentación: `README.md`, `REPORTE_PROYECTO.md`, `ESTADO.md`.

## 3. Siguiente paso exacto
Hacer commit inicial, crear el repositorio público `cleanid-apk` en GitHub con `gh repo create`, subir la rama con `git push`, y supervisar el workflow **Build CleanID Android (APK + AAB)** con `gh run watch` hasta confirmar ambos artefactos (`CleanID-APK` y `CleanID-AAB`) en verde; si ocurre algún error de compilación, leer logs con `gh run view --log-failed`, corregirlo, re-subir y actualizar este estado.
