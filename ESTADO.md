# ESTADO DEL PROYECTO — CleanID

## 1. Lo completado
- Migración completa del módulo de correo temporal a **Guerrilla Mail** (`https://api.guerrillamail.com/ajax.php`) en la app web y en el contenedor nativo.
- **Persistencia de sesión al crear cuenta:** una sesión de cuenta (cookies, login, localStorage) se mantiene abierta y no se purga sola; solo se borra cuando el usuario lo decide.
  - `src/App.tsx`: los lanzamientos respetan el modo del perfil (`cleanBeforeLaunch = profile.mode === 'ephemeral'`). Un perfil **Persistente aislado** (`isolated`) no se limpia al abrir, por lo que la cuenta iniciada se conserva.
  - `src/views/ProfilesView.tsx`: banner informativo al crear/editar perfil (efímero se purga al cerrar; persistente se mantiene hasta que el usuario decida purgar) y toast de advertencia al abrir un perfil efímero.
  - `src/views/SettingsView.tsx`: el toggle global "Contenedores efímeros por defecto" describe el efecto sobre la sesión y la anulación por perfil.
  - `CleanSessionActivity.kt`: en modo `ephemeral=false` (`isolated`) `confirmOrFinish()`/`onDestroy()` no llaman a `wipeAndExit()` ni marcan pending wipe; los datos permanecen en `cleanid_<suffix>` hasta que el usuario pulse "Purgar y Cerrar" o "Purga Total".
- Documentación: `REPORTE_PROYECTO.md` (sección 5: comportamiento de sesión y purga).
- `npm run build` / `tsc --noEmit`: **OK, sin errores de TypeScript**.
- Git: cambios subidos a `https://github.com/fredysilvagean12-dot/cleanid-apk.git` (commits `86a24f8` y `2a9f241`).
- GitHub Actions **Build CleanID APK & AAB**: run `51606479599` en **verde/success** con artefactos `CleanID-APK` y `CleanID-AAB`.

## 2. Archivos modificados
- `ESTADO.md`
- `REPORTE_PROYECTO.md`
- `src/App.tsx`
- `src/views/ProfilesView.tsx`
- `src/views/SettingsView.tsx`

## 3. Verificación
- Compilación en la nube (GitHub Actions): **verde**, APK y AAB generados correctamente.
- Prueba funcional recomendada (pendiente en dispositivo real): crear perfil "Persistente aislado", iniciar sesión en una cuenta, cerrar el contenedor, volver a abrir y comprobar que la sesión sigue abierta; purgar solo cuando el usuario lo decida.

## 4. Siguiente paso exacto
Instalar el APK desde **Actions → Build CleanID APK & AAB → Artifacts** y probar en un Android real el flujo de mantener sesión y purga manual. Si todo funciona, dar la tarea por terminada.
