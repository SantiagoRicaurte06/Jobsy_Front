# Verificación en vivo de la auditoría (2026-12-02)

Comprobación de los hallazgos de la auditoría contra la aplicación en marcha, en un entorno aislado ([entorno-pruebas/](entorno-pruebas/README.md)):

- Código confirmado de `develop`: Front `f73f546`, MID `1f8c99c`, API `bf6af82` (sin cambios locales sin confirmar).
- Base PostgreSQL nueva creada con `deploy/initdb` + migraciones desde 2026-10-01, puertos propios (55433, 18081–18087, 19090, 4300).
- Interfaz con Chrome headless por el protocolo DevTools; móvil emulado a 390×844.

Cada fila se reproduce con el guion indicado (carpeta `entorno-pruebas/verificacion/`). El detalle numérico está como comentario en cada issue.

## Confirmados en vivo

| Issue | Resultado observado | Guion |
|---|---|---|
| [API#31](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/31) **(nueva, P0)** | Base desde `deploy/initdb`: 17 de 39 estados del catálogo; rechazar una postulación → 502 `estado "postulacion"/"rechazado" no existe` | `03` sobre una base creada sin `estados-faltantes.sql` |
| [MID#56](https://github.com/juanezzzzz/MID_JOBSY/issues/56) **(subida a P0)** | Pedido doble simultáneo → 2 pedidos y 2 cobros. Doble reembolso simultáneo pagado con saldo: saldo 79.500 → 120.500 (se devuelve dos veces) y stock 199 → 201 | `05`, `06` |
| [MID#47](https://github.com/juanezzzzz/MID_JOBSY/issues/47) | Tras la baja, el token sigue válido (perfil 200) y **puede crear ofertas (201)**; tras cambiar la contraseña, el token anterior sigue válido | `04` |
| [MID#48](https://github.com/juanezzzzz/MID_JOBSY/issues/48) | 10 contraseñas erróneas no bloquean (`intentos_fallidos=0`); 300 peticiones: 187 × 429 sin cabecera, 0 × 429 variando `X-Forwarded-For` | `04` |
| [MID#49](https://github.com/juanezzzzz/MID_JOBSY/issues/49) | Con perfil privado y oculto en búsquedas, sigue en el listado y su ficha da 200; `verificado` siempre `false` | `02` |
| [Front#89](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/89) | `dobleFactor=true` guardado; el login con solo contraseña emite token | `02` |
| [MID#50](https://github.com/juanezzzzz/MID_JOBSY/issues/50) | Guardar sin cambios recrea las experiencias (id 4 → 5); un resumen vacío no se guarda | `02` |
| [MID#51](https://github.com/juanezzzzz/MID_JOBSY/issues/51) | Finalizar dos veces → 200/200, `total_trabajos` +2; postulación `rechazada → en_revision` → 200 | `02`, `03` |
| [MID#52](https://github.com/juanezzzzz/MID_JOBSY/issues/52) | Reseña con la contratación activa → 201; tres reseñas por la misma contratación → 201 ×3 | `02` |
| [MID#53](https://github.com/juanezzzzz/MID_JOBSY/issues/53) | Reseña de producto sin compra → 201; la calificación del producto sigue en 0 | `05` |
| [MID#54](https://github.com/juanezzzzz/MID_JOBSY/issues/54) | No hay ruta para estados de envío (`PUT …/pedidos/:id/estado` → 404) | `05` |
| [MID#57](https://github.com/juanezzzzz/MID_JOBSY/issues/57) | `/empleados` y `/empleados?dias=sab,dom&horas=6` muestran los mismos 8 perfiles | `08` |
| [MID#58](https://github.com/juanezzzzz/MID_JOBSY/issues/58) | Dos modalidades elegidas → se guarda una; «Trabajé en 2 casas… más de cinco años» → 2 años | `01` |
| [MID#59](https://github.com/juanezzzzz/MID_JOBSY/issues/59), [MID#46](https://github.com/juanezzzzz/MID_JOBSY/issues/46) | Franjas superpuestas aceptadas; el duplicado se rechaza sin `campos` | `02` |
| [MID#61](https://github.com/juanezzzzz/MID_JOBSY/issues/61) | Se notifica aunque la preferencia esté desactivada; respuestas y cambios de reporte no notifican | `02`, `07` |
| [MID#62](https://github.com/juanezzzzz/MID_JOBSY/issues/62) | Las ofertas de una cuenta dada de baja siguen publicadas | `04` |
| [MID#64](https://github.com/juanezzzzz/MID_JOBSY/issues/64) | Transiciones libres sin motivo ni historial; «resuelto» se guarda como «cerrado» | `07` |
| [Front#93](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/93) | `distancia_max_km = 30` guardado sin uso | `01` |
| [Front#94](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/94) | Paso 2 → «Atrás» → volver: la experiencia escrita desaparece | `08` |
| [Front#95](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/95) | Mis postulaciones → oferta → «Todas las ofertas» → `/empleos` | `08` |
| [Front#99](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/99) | Un empleador abre `/app/hoja-de-vida` y el MID le crea una hoja | `02`, `08` |
| [Front#100](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/100) | «Sin contrataciones» en todas las pestañas; «No hay pedidos en este grupo.» | `08` |
| [Front#102](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/102) | Contenido idéntico en 7 días / 30 días / 12 meses; muestra «312» usuarios con ~15 en la base | `08` |
| [Front#103](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/103) | Stock 200 → se venden 2 (198) → el admin guarda la edición → 200 | `05` |
| [Front#104](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/104) | El buscador de productos aparece en `/admin/reportes` | `08` |
| [Front#107](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/107) **(nueva)** | 22 de 28 pantallas desbordan a 526 px en móvil (fila legal del pie); tablero admin con elementos cortados | `09` |

## Corregidos tras verificar

| Issue | Corrección |
|---|---|
| [MID#63](https://github.com/juanezzzzz/MID_JOBSY/issues/63) | La categoría **sí** se borra: los productos sin ventas se eliminan físicamente y los vendidos no se pueden borrar. Título ajustado; queda la unicidad del nombre y mover productos. |
| [Front#91](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/91) | El teléfono en `correo` para billeteras es intencional en el MID (`services/tienda.go:476-477`). |

## No reproducido

| Issue | Resultado |
|---|---|
| [Front#97](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/97) («Guardar perfil») | Los ids coinciden y, tras recargar, la ficha muestra «Perfil guardado». |

## Sin verificar

- Fallo a mitad del guardado de la hoja de vida (MID#50): requiere inyectar fallos en el upstream.
- Carrera al crear dos categorías con el mismo nombre (MID#63).
- Accesibilidad con teclado y lector de pantalla.
- Dispositivos móviles reales (solo emulación de Chrome).
- La base de desarrollo (55432) no se inspeccionó: no se sabe si tiene el catálogo completo.
