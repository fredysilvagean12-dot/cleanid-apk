# ESTADO DEL PROYECTO — CleanID

## 1. Lo completado
- Migración completa del módulo de correo temporal a **Guerrilla Mail** (`https://api.guerrillamail.com/ajax.php`) en la app web y en el contenedor nativo.
- **Persistencia de sesión al crear cuenta:** se corrigió el comportamiento para que una sesión de cuenta (cookies, login, localStorage) se mantenga abierta y no se purge sola.
  - `src/App.tsx`: los lanzamientos de contenedor respetan ahora el modo del perfil (`cleanBeforeLaunch = profile.mode === 'ephemeral'`). Un perfil **Persistente aislado** (`isolated`) ya no se limpia al abrir, por lo que la cuenta iniciada se conserva.
  - `src/views/ProfilesView.tsx`: al crear/editar un perfil se muestra un banner informativo: en modo efímero se advierte que la sesión se purga al cerrar y se recomienda "Persistente aislado" para crear cuentas y mantener la sesión; en modo persistente se indica que solo se purga cuando el usuario lo decida. Al abrir un perfil efímero se muestra un toast de advertencia.
  - `src/views/SettingsView.tsx`: el toggle global "Contenedores efímeros por defecto" describe ahora el efecto sobre la sesión y cómo anularlo por perfil.
  - `android/app/src/main/java/com/cleanid/app/CleanSessionActivity.kt`: ya se comportaba correctamente — en modo `ephemeral=false` (`isolated`) `confirmOrFinish()`/`onDestroy()` no llaman a `wipeAndExit()` ni marcan pending wipe; los datos permanecen en la carpeta `cleanid_<suffix>` hasta que el usuario pulse "Purgar y Cerrar" o "Purga Total".
- `npm run build` (`tsc --noEmit` + `vite build`): **OK, sin errores de TypeScript**.

## 2. Archivos modificados
- `ESTADO.md`
- `src/App.tsx`
- `src/views/ProfilesView.tsx`
- `src/views/SettingsView.tsx`

## 3. Verificación pendiente
- Subir cambios a GitHub y verificar que GitHub Actions (Build CleanID APK & AAB) termine en verde con artefactos APK y AAB.
- Instalar el APK y probar: crear un perfil "Persistente aislado", abrirlo, iniciar sesión en una cuenta, cerrar el contenedor, volver a abrir y comprobar que la sesión sigue abierta; purgar solo cuando el usuario lo decida.

## 4. Siguiente paso exacto
Hacer `git add .`, `git commit -m "feat: mantener sesión abierta al crear cuenta; modo persistente no se purga solo"` y `git push`; luego verificar el run de GitHub Actions.
