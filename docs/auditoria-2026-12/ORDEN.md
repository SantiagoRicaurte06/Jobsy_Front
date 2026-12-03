# Orden de implementación de la auditoría (2026-12)

> Fuente: issue de seguimiento [Jobsy_Front#106](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/106). Si cambian prioridades o dependencias, actualizar **ambos**: la issue y este archivo.
>
> Resultados de la verificación en vivo: [VERIFICACION.md](VERIFICACION.md). Entorno para reproducirlos: [entorno-pruebas/](entorno-pruebas/README.md).

### Cómo leer este orden
- El **número de paso** es el orden global sugerido. Los pasos de una misma **etapa** pueden hacerse en paralelo **si están en carriles distintos** (los carriles agrupan issues que tocan los mismos archivos y por eso no deben ir a la vez).
- Una issue no empieza hasta que sus **prerrequisitos** estén cerradas (fusionadas en `develop`).
- Las marcadas con 🔒 necesitan primero una **decisión de producto** registrada en la propia issue.
- Al cerrar cada issue, marcar su casilla aquí.

### Grafo de dependencias (bloqueos duros)
```
SantiagoRicaurte06/Jobsy_Front#88 (errores) ──┬─> Jobsy_Front#97 (guardar) ──> MID#59 (franjas) ──┐
                                              ├─> Jobsy_Front#90 (form. pago) ──> Jobsy_Front#91 (billetera)
                                              └─> Jobsy_Front#94 (registro) <── Jobsy_Front#93 (distancia), MID#58 (modalidad)
MID#46 (errores MID) ─────────────────────────────────────────────────> MID#59
MID#57 (buscadores) ──────────────────────────────────────────────────> Jobsy_Front#92 (controles) <── MID#59
MID#47 (sesiones) ──────────> MID#62 (baja) <── MID#51 (contrataciones)
MID#51 (contrataciones) ──┬─> MID#52 (reseñas) ──> MID#60 (empleado contrata empleado)
                          └─> MID#61 (notificaciones)
MID#54 (envío pedidos) + MID#56 (idempotencia) ──> MID#55 (cancelación/devolución)
MID#50 (HV atómica) ──> Jobsy_Front#98 (PDF ATS) ──> Jobsy_Front#99 (limpieza HV/cuenta) <── MID#49 (privacidad)
Todo lo que cambia modelo o datos ──> Jobsy_API#30 (seed)
```

### Etapa 0 — Bloqueantes verificados en vivo (P0, antes que todo)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 0a | [x] [Jobsy_API#31](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/31) Catálogo completo en deploy/initdb (sin él, rechazar, reembolsar, cerrar ofertas… dan 502 en una base limpia) | API-catálogo | — |
| 0b | [ ] [MID_JOBSY#56](https://github.com/juanezzzzz/MID_JOBSY/issues/56) Idempotencia y doble reembolso (**subida a P0**: un doble clic crea saldo y stock) | MID-tienda | — |

### Etapa 1 — Seguridad e integridad de datos (P1, sin prerrequisitos)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 1 | [ ] [MID_JOBSY#47](https://github.com/juanezzzzz/MID_JOBSY/issues/47) Revocar sesiones | MID-auth | — |
| 2 | [ ] [MID_JOBSY#48](https://github.com/juanezzzzz/MID_JOBSY/issues/48) Intentos fallidos y X-Forwarded-For | MID-auth (después de #47) | — |
| 3 | [ ] [Jobsy_Front#89](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/89) 🔒 Verificación en dos pasos (opción mínima primero) | Front-config | — |
| 4 | [ ] [MID_JOBSY#49](https://github.com/juanezzzzz/MID_JOBSY/issues/49) 🔒 Privacidad efectiva y estado «verificado» | MID-usuarios | — |
| 5 | (movida a la etapa 0: MID#56) | | |
| 6 | [ ] [MID_JOBSY#50](https://github.com/juanezzzzz/MID_JOBSY/issues/50) Guardado atómico de la hoja de vida | MID-hoja de vida | — |
| 7 | [ ] [MID_JOBSY#51](https://github.com/juanezzzzz/MID_JOBSY/issues/51) 🔒 Transiciones de contrataciones y postulaciones | MID-empleo | — |
| 8 | [ ] [MID_JOBSY#53](https://github.com/juanezzzzz/MID_JOBSY/issues/53) 🔒 Reseñas de productos solo con compra | MID-tienda (después de #56) | — |
| 9 | [ ] [Jobsy_Front#103](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/103) 🔒 Stock: Productos e Inventario | Front-admin + MID-tienda | — |
| 10 | [ ] [Jobsy_Front#102](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/102) 🔒 Analíticas con datos reales | Front-admin (después de #103) | — |
| 11 | [ ] [MID_JOBSY#58](https://github.com/juanezzzzz/MID_JOBSY/issues/58) 🔒 Modalidades múltiples y años de experiencia | MID-usuarios (después de #49) | — |
| 12 | [ ] [MID_JOBSY#57](https://github.com/juanezzzzz/MID_JOBSY/issues/57) 🔒 Filtros de buscadores en el servidor | MID-empleo (después de #51) | — |
| 13 | [ ] [MID_JOBSY#54](https://github.com/juanezzzzz/MID_JOBSY/issues/54) Ciclo de envío de pedidos | MID-tienda (después de #53) | — |

### Etapa 2 — Base transversal del Front y dependientes directos de la etapa 1
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 14 | [ ] [Jobsy_Front#88](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/88) Errores por campo y manejo centralizado | Front-formularios | — (empezar en cuanto haya capacidad; bloquea a muchos) |
| 15 | [ ] [MID_JOBSY#46](https://github.com/juanezzzzz/MID_JOBSY/issues/46) Errores del MID asociados a su campo | MID-transversal | — |
| 16 | [ ] [MID_JOBSY#52](https://github.com/juanezzzzz/MID_JOBSY/issues/52) 🔒 Reseñas únicas y tras el servicio | MID-empleo | #51 |
| 17 | [ ] [MID_JOBSY#62](https://github.com/juanezzzzz/MID_JOBSY/issues/62) 🔒 Consecuencias de la baja de cuenta | MID-usuarios | #47, #51 |
| 18 | [ ] [Jobsy_Front#97](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/97) Guardar solo con cambios y confirmaciones | Front-formularios | Front#88 |

### Etapa 3 — Flujos funcionales (P2)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 19 | [ ] [Jobsy_Front#93](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/93) Eliminar distancia máxima (Front → MID → API) | Registro | — |
| 20 | [ ] [Jobsy_Front#94](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/94) Persistencia del asistente de registro | Registro | Front#88, Front#93, MID#58 |
| 21 | [ ] [MID_JOBSY#59](https://github.com/juanezzzzz/MID_JOBSY/issues/59) Franjas sin duplicados ni solapes | Disponibilidad | Front#97, MID#46 |
| 22 | [ ] [Jobsy_Front#90](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/90) Formularios de pago | Checkout | Front#88 (relac. Front#75, MID#32) |
| 23 | [ ] [Jobsy_Front#91](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/91) Retirar billetera y recargar con PSE | Checkout | Front#90, MID#32 |
| 24 | [ ] [MID_JOBSY#55](https://github.com/juanezzzzz/MID_JOBSY/issues/55) 🔒 Cancelación y devolución por el comprador | MID-tienda | MID#54, MID#56 |
| 25 | [ ] [Jobsy_Front#98](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/98) 🔒 Hoja de vida en PDF ATS | Hoja de vida | MID#50 |
| 26 | [ ] [Jobsy_Front#99](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/99) Retirar subida de CV e información duplicada | Hoja de vida | Front#98, MID#49 (relac. MID#36) |
| 27 | [ ] [MID_JOBSY#61](https://github.com/juanezzzzz/MID_JOBSY/issues/61) 🔒 Notificaciones y preferencias | MID-transversal | MID#51 (los eventos de #54/#55/#64/#52 se añaden al cerrar cada una) |
| 28 | [ ] [MID_JOBSY#64](https://github.com/juanezzzzz/MID_JOBSY/issues/64) 🔒 Estados de reportes con responsable e historial | MID-soporte | — (coordinar con #61) |
| 29 | [ ] [MID_JOBSY#60](https://github.com/juanezzzzz/MID_JOBSY/issues/60) 🔒 Empleado contrata a empleado | MID-empleo | MID#51, MID#52 |
| 30 | [ ] [Jobsy_Front#95](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/95) Volver a la pantalla de origen | Front-navegación | — |
| 31 | [ ] [Jobsy_Front#96](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/96) 🔒 Eliminar Blog y Trabaja con nosotros | Front-institucional | — (relac. MID#34) |

### Etapa 4 — Consistencia y deuda (P3)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 32 | [ ] [Jobsy_Front#100](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/100) Estados vacíos por filtro | Front-listas | — (después de MID#54 si cambian los grupos de pedidos) |
| 33 | [ ] [Jobsy_Front#92](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/92) Controles personalizados | Front-componentes | MID#57, MID#59 |
| 34 | [ ] [Jobsy_Front#101](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/101) 🔒 Estadísticas del trabajador | Front-navegación | — |
| 35 | [ ] [Jobsy_Front#104](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/104) 🔒 Buscador del panel admin | Front-admin | Front#103 |
| 36 | [ ] [MID_JOBSY#63](https://github.com/juanezzzzz/MID_JOBSY/issues/63) Nombres únicos de categoría y mover productos (premisa de borrado corregida) | MID-tienda | — |
| 36b | [ ] [Jobsy_Front#107](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/107) Desborde en móvil (pie y tablero admin) | Front-componentes | — |
| 37 | [ ] [MID_JOBSY#65](https://github.com/juanezzzzz/MID_JOBSY/issues/65) Archivos huérfanos | MID-archivos | MID#53 |
| 38 | [ ] [Jobsy_Front#105](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/105) Pruebas de comportamiento | Front-pruebas | Front#88 (y tras cada flujo cerrado) |

### Etapa 5 — Cierre
| Paso | Issue | Prerrequisitos |
|---|---|---|
| 39 | [ ] [Jobsy_API#30](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/30) Datos iniciales y de demostración | API#31, MID#49, #52, #53, #54, #55, #57, #58, #59, #61, #63, #64; Front#91, #93, #96, #99, #102 |

### Reglas de reparto entre agentes
- **Un agente por carril a la vez.** Carriles con archivos compartidos: *Front-formularios* (Front#88 y Front#97 tocan casi todos los formularios), *MID-tienda* (`services/tienda.go`, `pagos.go`), *MID-empleo* (`contrataciones.go`, `postulaciones.go`, `resenas.go`), *MID-usuarios* (`cuentas.go`, `registro_perfil.go`, `configuraciones.go`).
- Issues que cruzan repositorios (Front#93, MID#58, MID#52, MID#53, MID#63, MID#64, MID#47): el orden de PR es **API (migración) → MID (aceptando el formato viejo y el nuevo) → Front**, salvo que la issue diga otra cosa.
- Antes de empezar una issue, ejecutar las verificaciones pendientes que la propia issue marca y anotar el resultado.

### Decisiones de producto pendientes (🔒)
Modalidad única vs. múltiple (MID#58); 2FA mínima vs. completa (Front#89); reglas de cancelación/devolución (MID#55); modelo de roles (MID#60); estados de reportes (MID#64); matriz de notificaciones (MID#61); fusión Productos/Inventario (Front#103); buscador admin (Front#104); destino del boletín (Front#96); estadísticas (Front#101); efectos de la baja (MID#62); fuente de verdad de privacidad (MID#49); claves de idempotencia (MID#56); estados que habilitan reseña de producto (MID#53); métricas de analíticas (Front#102); transiciones de contratación (MID#51); regla de coincidencia de disponibilidad (MID#57); mecanismo del PDF (Front#98).

### Issues existentes relacionadas (no duplicadas)
[Jobsy_Front#73](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/73), #74, #75, #76 (parece resuelta), #77, #78, #79; [MID_JOBSY#30](https://github.com/juanezzzzz/MID_JOBSY/issues/30)–#39; [Jobsy_API#23](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/23)–#26.

### Reglas para quien implemente
1. **Auditoría transversal:** antes de corregir, buscar el mismo patrón en el resto del sistema y listar en el PR los sitios revisados.
2. **Causa raíz:** corregir la causa indicada; si al investigar resulta otra, actualizar la issue antes de cambiar código.
3. **Regresión:** cada error corregido deja una prueba automatizada que falla sin el arreglo (o una justificación de por qué no es viable).
4. **Evidencia:** el PR distingue lo verificado (comando, prueba, captura) de lo supuesto.
5. **Alcance:** nada de refactorizaciones ni cambios de arquitectura fuera de lo listado; una decisión nueva se registra en la issue antes de implementarla.
6. **Dependencias:** respetar el orden y los carriles de arriba.
7. **Flujo de Git:** ramas desde `develop` según `GIT_WORKFLOW.md`, Conventional Commits, un PR por issue y repositorio.
