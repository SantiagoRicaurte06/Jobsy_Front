# Pendientes y cómo continuar (actualizado 2026-12-03)

## Estado
- `develop` de Jobsy_API, MID_JOBSY y Jobsy_Front tiene todo lo resuelto de la auditoría 2026-12-02.
- Abierta solo **SantiagoRicaurte06/Jobsy_Front#115** (externa al código).

## Lo que falta
| Issue | Pendiente | Tipo |
|---|---|---|
| Front#115 | Datos de la S.A.S., pasarela y proveedores en `EMPRESA` (`src/app/pages/legal/textos.ts`), revisión de abogado laboral, resolución de MinTrabajo. Se cierra cuando `npm run verificar:legal` pase. | Externo |
| Front#79 | AC-04 y revisión del abogado (los mismos de #115). AC-06 no aplica: no hay pantalla de referencias. | Externo |
| Front#98 | Probar el PDF de la hoja de vida en Firefox, Edge y móvil. | Navegadores/dispositivos |
| Front#92 | Revisión con lector de pantalla y capturas en móvil/escritorio de `jobsy-campo-fecha`. | Navegadores/dispositivos |
| Front#88 | El 2.º recorrido con el MID apagado (`docs/auditoria-2026-12/entorno-pruebas/verificacion/12-pantallas-sin-mid.mjs`) quedó a medias al cambiar de equipo; la prueba unitaria `pages/sin-servidor.spec.ts` pasa. Repetirlo para confirmar las 30 pantallas. | Verificación |

## Cómo levantar todo en el otro equipo
1. PostgreSQL 16+ en el puerto 55432 (usuario `postgres`/`postgres`) con la base `jobsy_api` creada desde `Jobsy_API/deploy/initdb` (y opcionalmente `deploy/demo/cargar.sh`).
2. El script `iniciar-local.ps1` vive **fuera de los repos** (en la carpeta que los contiene): ajusta allí las rutas de PostgreSQL portable y de Go, y ejecútalo. Aplica las migraciones, escribe los `.env` de las 7 APIs (puertos 8081-8087) y arranca el MID (9090).
3. Front: `cd Jobsy_Front && npm ci && npm start` (o `npx ng serve --port 4300` para los guiones de verificación).
4. Comprobaciones:
   - `go test ./...` en MID_JOBSY.
   - `npx ng test --watch=false` y `npx ng build` en Jobsy_Front.
   - `python Jobsy_API/deploy/pruebas/recorridos.py --mid http://localhost:9090 --clave Jobsy2026` (usuarios de desarrollo con esa clave).
   - Desborde en móvil: `JOBSY_MID=http://localhost:9090/api JOBSY_FRONT=http://localhost:4300 node docs/auditoria-2026-12/entorno-pruebas/verificacion/11-movil-anchos-con-sesion.mjs` (necesita Chrome).

## Verificado en este equipo (2026-12-03)
- 7 APIs y MID arriba; `/api/salud` ok; base de desarrollo con los 42 estados (sin aviso de estados faltantes del MID).
- `recorridos.py`: TODO OK.
- Desborde móvil con sesión de los 4 roles: 96 medidas a 360/390/414 px; 3 desbordes a 360 px corregidos.
- Búsqueda de empleados por nombre parcial, filtro de ciudad sin tildes y motivo de ajuste de stock: probados en vivo contra el MID.
- Front: 117 archivos de prueba en verde; `ng build` OK.
