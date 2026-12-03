# Entorno de pruebas aislado

Levanta Jobsy completo (PostgreSQL, 7 APIs, MID y Front) **sin tocar la base de desarrollo (55432) ni el árbol de trabajo de los repositorios**.

| Pieza | Valor |
|---|---|
| Código | `git archive HEAD` de `Jobsy_API`, `MID_JOBSY` y `Jobsy_Front` en `<destino>\src` (los cambios sin confirmar no entran) |
| Base | clúster propio en `<destino>\pgdata`, puerto **55433**, base `jobsy_api`, usuario `postgres` / `postgres` |
| Puertos | APIs 18081–18087 · MID **19090** · Front **4300** |
| Destino | `%USERPROFILE%\jobsy-pruebas` (o `JOBSY_PRUEBAS`) |

## Requisitos y variables
- PostgreSQL (binarios), Go, Node 24, Chrome (solo para los guiones `08` y `09`).
- `JOBSY_PG_BIN`: carpeta `bin` de PostgreSQL, si `pg_ctl.exe` no está en el `PATH`.
- `JOBSY_GO`: ruta de `go.exe`, si no está en el `PATH`.
- `JOBSY_REPOS`: carpeta que contiene los tres repos (por defecto, la deducida desde este archivo).
- `JOBSY_CHROME`: ruta de Chrome, si no está en la ruta estándar.

## Uso
```powershell
.\iniciar-pruebas.ps1              # exporta el código la primera vez, crea la base y arranca todo
.\iniciar-pruebas.ps1 -Exportar    # vuelve a copiar el código confirmado (tras nuevos commits)
.\iniciar-pruebas.ps1 -Recrear     # base nueva desde cero
.\iniciar-pruebas.ps1 -Detener
cd $env:USERPROFILE\jobsy-pruebas\src\Jobsy_Front; npx ng serve --port 4300
cd $env:USERPROFILE\jobsy-pruebas\src\MID_JOBSY; go run ./cmd/sembrar-credenciales -url http://localhost:18081 -password Jobsy2026
```
Usuarios sembrados: `laura@jobsy.co` (empleado), `carlos@jobsy.co` (empleador), `vale@jobsy.co` (empleado), contraseña `Jobsy2026`.

## Paso provisional
`estados-faltantes.sql` completa el catálogo de estados que `deploy/initdb` no carga ([Jobsy_API#31](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/31)). Sin él, rechazar postulaciones, reembolsar o cerrar ofertas dan 502. **Retirarlo del lanzador cuando se cierre esa issue.**

## Guiones de verificación
En `verificacion/` (Node 24, sin dependencias). Ejecutar en orden desde una carpeta de trabajo (escriben `usuarios.json` y `capturas/` en el directorio actual), con `JOBSY_PG_BIN` definido:

| Guion | Qué verifica |
|---|---|
| `00-reconocimiento` | Login por rol y datos de partida |
| `01-registro` | Crea usuarios de prueba (empleado, empleador, admin); modalidades, experiencia, distancia |
| `02-empleo-seguridad` | Notificaciones, contratación, reseñas, privacidad, 2FA, hoja de vida, guardados, disponibilidad |
| `03-postulacion-estados` | Transición rechazada → en revisión |
| `04-sesiones-baja` | Token tras baja y cambio de contraseña, bloqueo por intentos, `X-Forwarded-For` |
| `05-tienda` | Reseñas sin compra, pedido y reembolso dobles, stock sobrescrito, estados de envío, categorías |
| `06-reembolso-saldo` | Doble reembolso pagado con saldo |
| `07-reportes` | Transiciones de reportes y notificaciones |
| `08-interfaz` | Filtro semanal, navegación, estados vacíos, registro, Analíticas, buscador admin (Chrome headless) |
| `09-movil` | Desborde horizontal y capturas a 390 px por rol |

Cada línea `CONFIRMADO` significa que el comportamiento descrito ocurre. Cuando se corrija una issue, su guion debe pasar a `NO REPRODUCIDO`: sirve como prueba de regresión manual hasta que exista la automatizada.
