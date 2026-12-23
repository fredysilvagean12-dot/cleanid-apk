# ESTADO DEL PROYECTO — CleanID

## 1. Lo completado
- Migración completa del módulo de correo temporal a **Guerrilla Mail** (`https://api.guerrillamail.com/ajax.php`) en la app web y en el contenedor nativo.
- **`src/services/mailTm.ts`:**
  - `createVirginMailbox()` usa `f=get_email_address` y guarda `email_addr` + `sid_token`.
  - `fetchInboxMessages()` usa `f=check_email&seq=0&sid_token=<sid_token>` y lee cada correo con `f=fetch_email&email_id=<mail_id>&sid_token=<sid_token>`.
  - `destroyMailbox()` usa `f=forget_me` y limpia el almacenamiento local.
  - Interfaces renombradas a `GuerrillaMailbox` / `GuerrillaMessage`; la sesión se restaura desde `@capacitor/preferences`.
  - Extractor OTP de 4–8 dígitos con prioridad al código de 6 dígitos.
- **`src/App.tsx`:** tipos `GuerrillaMailbox`/`GuerrillaMessage`, mensajes de error/estado de Guerrilla Mail y toast ajustado a la safe area inferior.
- **`src/views/MailView.tsx`:** textos de Guerrilla Mail y banner de error de alto contraste (`role="alert"`, fondo ámbar oscuro, texto claro e ícono).
- **`src/views/DashboardView.tsx` / `src/views/SettingsView.tsx`:** tipos, títulos y manifiesto de privacidad actualizados a Guerrilla Mail.
- **`src/services/cleanIdBridge.ts`:** el WebView nativo recibe `mailToken` desde `mailbox.sidToken`.
- **`CleanSessionActivity.kt`:** consulta `check_email`/`fetch_email` con `sid_token` y `mail_id` codificados (`URLEncoder`), textos de Guerrilla Mail y contraste de la barra Correo/OTP mejorado. La barra sigue fija encima del WebView (no se superpone a la página).
- **Documentación:** `README.md` y `REPORTE_PROYECTO.md` actualizados a Guerrilla Mail.

## 2. Archivos modificados
- `ESTADO.md`
- `README.md`
- `REPORTE_PROYECTO.md`
- `android/app/src/main/java/com/cleanid/app/CleanSessionActivity.kt`
- `src/App.tsx`
- `src/services/cleanIdBridge.ts`
- `src/services/mailTm.ts`
- `src/views/DashboardView.tsx`
- `src/views/MailView.tsx`
- `src/views/SettingsView.tsx`

## 3. Verificación
- `npm run build` (ejecuta `tsc --noEmit` + `vite build`): **OK, sin errores de TypeScript**.

## 4. Siguiente paso exacto
1. `git add . && git commit -m "feat: complete temporary mail module on Guerrilla Mail" && git push origin main`
2. Supervisar GitHub Actions (**Build CleanID APK & AAB**) hasta que `CleanID-APK` y `CleanID-AAB` queden en verde.
3. Instalar el APK y probar en un Android real: generar buzón Guerrilla Mail, recibir un correo, extraer el OTP de 6 dígitos, abrir el contenedor web y destruir la identidad.
