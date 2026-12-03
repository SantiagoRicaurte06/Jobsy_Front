# Errores en el Front

Estándar acordado en Jobsy_Front#88.

## Leer un error del MID
El MID responde `{ "error": { "codigo", "mensaje", "campos"? } }`. Nunca leer `err.error.error.mensaje` a mano: usar `core/utils/errores.ts`.

| Función | Uso |
|---|---|
| `mensajeDe(err, porDefecto)` | Texto para el usuario. Usa el del MID; si no hay, distingue sin conexión (0), 401, 403, 404, 409, 429 y 5xx. Nunca muestra detalles técnicos. |
| `camposDe(err)` | Errores por campo del MID, con su ruta: `{ "franjas[2].horaFin": "…" }`. |
| `enfocarPrimerError(campos, ids?)` | Lleva el foco al primer campo con error (`ids` traduce la ruta del MID al `id` del input). |

## Formularios
- Cada error va **debajo de su campo**: `<p class="error" id="e-<campo>">`, y el control lleva `aria-invalid` y `aria-describedby` apuntando a ese `id`.
- Arriba del formulario, un resumen con `role="alert"`: «Revisa el campo marcado» / «Revisa los N campos marcados». Nada de «Completa todos los campos».
- Los errores del servidor se guardan en una señal (`servidor` o `campos`) con `camposDe(err)` y se muestran en el mismo lugar que los del navegador. Se limpian al volver a enviar.
- Las rutas de campo son las del MID (`experiencias[0].desde`, `franjas[1].horaInicio`).

## Cargas
- Toda suscripción de carga tiene manejador de error: se apaga el spinner y se muestra el mensaje con **Reintentar**.
- Un fallo del servidor **no** se presenta como «sin resultados» (buscadores) ni vacía lo que ya se veía (notificaciones).

## Pantallas con el MID apagado (verificado el 2026-12-03)
Guion `docs/auditoria-2026-12/entorno-pruebas/verificacion/12-pantallas-sin-mid.mjs`: inicia sesión de empleado, empleador y admin con el MID arriba (`sesiones.json`), lo apaga y recorre 30 pantallas; cada una debe dejar de cargar y mostrar el fallo (`role="alert"`, «No hay conexión…» o estado vacío).

Encontradas y corregidas:
- **Se quedaban cargando para siempre:** detalle de oferta, tienda, mis postulaciones y plan (también el botón «Cambiar» quedaba en «cambiando»).
- **Mostraban ceros como si fueran datos:** inicio del panel, mis estadísticas y tablero admin.
- **El error de carga del catálogo admin no se mostraba en ninguna pantalla:** ahora lo muestra el layout de administración, con «Reintentar», para Productos, Inventario y Categorías.

Regla: toda carga inicial tiene `error:` y una señal `errorCarga` que la plantilla muestra con «Reintentar»; un refresco automático que falla no borra lo que ya se veía. Prueba: `pages/sin-servidor.spec.ts`.
