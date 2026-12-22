# ESTADO DEL PROYECTO — CleanID

## 1. Lo completado
- Refactor completo de `appId` a **`com.cleanid.app`** y paleta Material You oscura mate **`#0B0F14`** (esmeralda `#10B981`, cian `#06B6D4`).
- **Módulo 1 (Mail.tm OTP):** `src/services/mailTm.ts` y `src/views/MailView.tsx` con creación real de buzón vía `https://api.mail.tm`, almacenamiento local del token en `@capacitor/preferences`, bandeja con auto-refresco cada **8 segundos**, extracción automática de códigos OTP (4–8 dígitos), botón grande **"Copiar código"** y **"Destruir Identidad y Reiniciar"** (`DELETE` + purga total + guardado de IP anterior).
- **Módulo 2 (Semáforo IP Anti-Rastreo):** `src/services/ipCheck.ts` integrado en `DashboardView.tsx` con semáforo Verde (*"IP Nueva / Limpia"*) y Ámbar (*"Misma IP anterior: activa y desactiva Modo Avión 5 segundos para renovar"*) + botón **"Recargar IP"**.
- **Módulo 3 (Contenedor Web Aislado):** `CleanSessionActivity.kt` actualizado en `com.cleanid.app` con limpieza profunda previa (`CookieManager.removeAllCookies`, `WebStorage.deleteAllData`, caché y `WebViewDatabase`), rotación aleatoria de User-Agent móvil, y **barra superior flotante interna** para **Copiar correo virgen** y **Ver código OTP** (consultando Mail.tm en vivo sin salir del WebView).
- **Workflow CI/CD:** `.github/workflows/build-apk.yml` reemplazando `build.yml`, corrigiendo `python3-pil` (sin error pip en Ubuntu 24.04), usando Temurin Java 21 (requerido por Capacitor 7), y generando tanto **`CleanID-APK`** (`app-debug.apk` + `CleanID-v1.0.0.apk`) como **`CleanID-AAB`** (`CleanID-v1.0.0.aab`).
- **Documentación:** `README.md`, `REPORTE_PROYECTO.md` y `ESTADO.md` actualizados.

## 2. Archivos modificados o creados
- Config/CI: `capacitor.config.ts`, `index.html`, `.github/workflows/build-apk.yml` (eliminado `.github/workflows/build.yml`).
- Web app: `src/index.css`, `src/types.ts`, `src/data/platforms.ts`, `src/services/mailTm.ts`, `src/services/ipCheck.ts`, `src/services/storage.ts`, `src/services/cleanIdBridge.ts`, `src/components/BottomNav.tsx`, `src/views/DashboardView.tsx`, `src/views/MailView.tsx`, `src/views/SettingsView.tsx`, `src/App.tsx`.
- Android nativo: `android/app/build.gradle`, `android/app/src/main/java/com/cleanid/app/*.kt` (migrado desde `com/cleanid/privacy`), `android/app/src/main/res/{layout/activity_main.xml,drawable/ic_launcher_foreground.xml,values/colors.xml,values/strings.xml,values/ic_launcher_background.xml}`.
- Documentación: `README.md`, `REPORTE_PROYECTO.md`, `ESTADO.md`.

## 3. Siguiente paso exacto
Validar TypeScript, Vite build, XML Android y `cap sync android`; hacer commit y `git push origin main`, y supervisar el flujo **Build CleanID APK & AAB** en GitHub Actions hasta confirmar ambos artefactos (`CleanID-APK` y `CleanID-AAB`) en estado verde.
