# Evidencia: textos legales, casillas y bitácora (Front#79)

Entorno: PostgreSQL local (55432) con la base `jobsy_limpia` (initdb + demo), las 7 APIs y el MID; recorridos de `Jobsy_API/deploy/pruebas/recorridos.py`. Fecha: 2026-12-03.

| Criterio | Estado | Evidencia |
|---|---|---|
| AC-01 tabla y triggers | ✅ | `tr_auditoria_inmutable` y `tr_auditoria_sin_truncate` en `soporte.auditoria` (salida abajo) |
| AC-02 registro deja `aceptacion_legal` | ✅ | filas de los usuarios 56 y 57 creados por los recorridos, con versión, IP y navegador |
| AC-03 UPDATE/DELETE rechazados | ✅ | el usuario de las APIs no tiene permiso; incluso `postgres` choca con el trigger |
| AC-04 sin corchetes | ⛔ bloqueado | quedan `[RAZÓN SOCIAL]`, `[NIT]`, `[DIRECCIÓN]`, `[TELÉFONO]`, `[FECHA]`, `[NOMBRE DE LA PASARELA]`, `[PROVEEDOR]` ×2, `[N]`: dependen de constituir la S.A.S. y contratar pasarela y proveedores. No se inventan datos legales |
| AC-05 autorización de perfil | ✅ | casilla obligatoria al subir documento y al guardar la hoja de vida (si falta la versión vigente); se registra antes de la acción |
| AC-06 referencias | N/A | el front no tiene pantalla para registrar referencias; el registro ya envía `referencias_consentidas` (ver AC-02) |
| AC-07 uso de imagen | ✅ | casilla **opcional** al subir la foto; marcada, deja `uso_imagen` antes de subir (`uso-imagen.spec.ts`) |
| AC-08 re-aceptación | ✅ | `ReaceptarLegalComponent` compara `GET /api/legal/aceptaciones` con `VERSIONES` y bloquea el panel hasta aceptar (`reaceptar-legal.spec.ts`) |

```
$ psql -d jobsy_limpia -c "select tgname from pg_trigger where tgrelid='soporte.auditoria'::regclass and not tgisinternal"
 tr_auditoria_inmutable
 tr_auditoria_sin_truncate

$ psql -c "select id_usuarios, detalle, ip, agente_usuario from soporte.auditoria where accion='aceptacion_legal'"
 57 | {"documentos":[{"documento":"terminos_usuarios","version":"2026-12"},{"documento":"tratamiento_datos",...}]} | ::1 | Python-urllib/3.12
 56 | {"documentos":[{"documento":"terminos_usuarios","version":"2026-12"},...]} | ::1 | Python-urllib/3.12

$ psql -c "set role app_prueba" -c "update soporte.auditoria set ip='x' ..." -c "delete from soporte.auditoria ..."
ERROR:  permission denied for schema soporte
ERROR:  permission denied for schema soporte
$ psql -c "update soporte.auditoria set ip='x' ..."        (como postgres)
ERROR:  soporte.auditoria es de solo insercion
```

## AC-04 en el código
- Todos los datos por llenar (14) viven en `EMPRESA` de `src/app/pages/legal/textos.ts`; ningún texto lleva corchetes escritos directamente.
- `npm run verificar:legal` falla y los lista mientras quede alguno. Es el paso obligatorio antes de publicar en producción.
- Llenarlos (razón social, NIT, dirección, teléfono, fecha, medios de pago, pasarela, zona y plazo de entrega, proveedores, garantía, país de servidores) y la revisión por abogado laboral son tareas externas al código, en SantiagoRicaurte06/Jobsy_Front#115.
