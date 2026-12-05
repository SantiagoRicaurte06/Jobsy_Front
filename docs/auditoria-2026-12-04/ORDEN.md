# Orden de implementación de la segunda auditoría (2026-12-04)

> Fuente: issue de seguimiento [Jobsy_Front#118](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/118). Si cambian prioridades o dependencias, actualizar **ambos**: la issue y este archivo.
>
> Auditoría anterior: [../auditoria-2026-12/ORDEN.md](../auditoria-2026-12/ORDEN.md).

### Cómo leer este orden
- El **número de paso** es el orden global sugerido. Los pasos de una misma **etapa** pueden hacerse en paralelo **si están en carriles distintos** (un carril agrupa issues que tocan los mismos archivos).
- Una issue no empieza hasta que sus **prerrequisitos** estén cerradas (fusionadas en `develop`).
- 🔒 = necesita primero una **decisión de producto** registrada en la propia issue.
- Al cerrar cada issue, marcar su casilla aquí.

### Grafo de dependencias (bloqueos duros)
```
MID#71 (zona horaria de tokens) ──> MID#78 (código de verificación de registro)
MID#78 ──> Jobsy_Front#122 (persistencia del registro)
MID#73 (reseñas empleados) + MID#74 (reseñas productos) ──> MID#88 (indicadores) ──> MID#89 (métricas nuevas)
MID#73 ──> MID#83 (perfil de empleador)
MID#74 ──> Jobsy_Front#120 (carrusel de destacados)
MID#75 (almacenamiento, ADR) ──> MID#76 (varias imágenes por producto)
MID#80 (requisitos de documentos) ──> Jobsy_Front#123 (confirmación de subida)
MID#81 (retirar planes MID + Front) ──> Jobsy_API#38 (retirar suscripciones_API y tablas)
Jobsy_Front#127 (avisos unificados) ──> MID#86
MID#85 (infraestructura tiempo real) ──> MID#86 (fase 1) ──> MID#87 (fase 2)
MID#84 (pedidos) ──> MID#87
Todo lo que cambia modelo o datos ──> Jobsy_API#30 (seeds, reabierta)
```

### Decisiones pendientes (🔒)
| Issue | Decisión |
|---|---|
| MID#72 | Qué estimado de costo semanal muestra la tarjeta sin horas |
| MID#74 | Estado mínimo del pedido para reseñar un producto (¿`entregado`?) |
| Jobsy_Front#120 | Carrusel global o filtrado por la categoría activa |
| MID#75 / MID#76 | Proveedor de almacenamiento; límites de cantidad, tamaño y formato |
| MID#78 | Acciones vetadas a cuentas sin verificar; cuentas existentes marcadas como verificadas |
| MID#80 | Requisitos mínimos de perfil; qué pasa al reemplazar un documento aprobado |
| MID#81 | Redacción legal sin planes (requiere responsable legal, ver Jobsy_Front#115) |
| MID#82 | Alcance exacto de «contraofertas» y trato de postulaciones pendientes |
| MID#88 / MID#89 | Definición de cada indicador y de la conversión; «Satisfacción» |
| MID#85 | Tecnología de tiempo real (recomendado: SSE) |

### Etapa 1 — Correcciones P1 sin decisión previa
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 1 | [ ] [MID_JOBSY#71](https://github.com/juanezzzzz/MID_JOBSY/issues/71) Enlaces de recuperación vencidos (zona horaria) | MID-cuentas | — |
| 2 | [ ] [MID_JOBSY#73](https://github.com/juanezzzzz/MID_JOBSY/issues/73) Reseñas de empleados: autor y calificaciones | MID-reseñas | — |
| 3 | [ ] [MID_JOBSY#74](https://github.com/juanezzzzz/MID_JOBSY/issues/74) 🔒 Calificaciones de productos ficticias | MID-reseñas (después de #73) | — |
| 4 | [ ] [MID_JOBSY#77](https://github.com/juanezzzzz/MID_JOBSY/issues/77) «Escríbenos» no envía | MID-correo | — |
| 5 | [ ] [MID_JOBSY#72](https://github.com/juanezzzzz/MID_JOBSY/issues/72) 🔒 Quitar horas del filtro semanal | MID-empleo + Front-buscadores | — |
| 6 | [ ] [MID_JOBSY#88](https://github.com/juanezzzzz/MID_JOBSY/issues/88) 🔒 Indicadores con datos ficticios | MID-analíticas | MID#73, MID#74 |

### Etapa 2 — Registro y cuenta
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 7 | [ ] [MID_JOBSY#78](https://github.com/juanezzzzz/MID_JOBSY/issues/78) 🔒 Verificación de correo con código | MID-cuentas | MID#71 |
| 8 | [ ] [Jobsy_Front#122](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/122) Registro pierde el documento | Front-registro | MID#78 |
| 9 | [ ] [Jobsy_Front#121](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/121) Confirmación de contraseña en vivo | Front-registro (después de #122) | — |

### Etapa 3 — Retiro de funcionalidades
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 10 | [ ] [MID_JOBSY#81](https://github.com/juanezzzzz/MID_JOBSY/issues/81) 🔒 Retirar planes de pago (MID + Front) | MID-suscripciones | — |
| 11 | [ ] [Jobsy_API#38](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/38) Retirar suscripciones_API y tablas | API-datos | MID#81 desplegada |
| 12 | [ ] [MID_JOBSY#82](https://github.com/juanezzzzz/MID_JOBSY/issues/82) 🔒 Retirar contraofertas | MID-empleo (después de #72) | — |

### Etapa 4 — Funcionalidades (P2)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 13 | [ ] [MID_JOBSY#75](https://github.com/juanezzzzz/MID_JOBSY/issues/75) 🔒 Almacenamiento centralizado (ADR) | MID-archivos | — |
| 14 | [ ] [MID_JOBSY#76](https://github.com/juanezzzzz/MID_JOBSY/issues/76) 🔒 Varias imágenes por producto | MID-tienda | MID#75 |
| 15 | [ ] [Jobsy_Front#120](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/120) 🔒 Carrusel de destacados | Front-tienda | MID#74 |
| 16 | [ ] [MID_JOBSY#80](https://github.com/juanezzzzz/MID_JOBSY/issues/80) 🔒 Requisitos antes de subir documentos | MID-archivos (después de #75) | — |
| 17 | [ ] [Jobsy_Front#123](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/123) Confirmación al subir documentos | Front-perfil | MID#80 |
| 18 | [ ] [MID_JOBSY#83](https://github.com/juanezzzzz/MID_JOBSY/issues/83) Perfil público de empleador | MID-reseñas | MID#73 |
| 19 | [ ] [MID_JOBSY#79](https://github.com/juanezzzzz/MID_JOBSY/issues/79) Ofertas recomendadas | MID-empleo (después de #82) | — |
| 20 | [ ] [Jobsy_Front#128](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/128) Fecha y versión por documento legal | Front-legal + MID-legal | — |
| 21 | [ ] [MID_JOBSY#84](https://github.com/juanezzzzz/MID_JOBSY/issues/84) Seguimiento y gestión de pedidos | MID-tienda (después de #76) | — |
| 22 | [ ] [MID_JOBSY#89](https://github.com/juanezzzzz/MID_JOBSY/issues/89) 🔒 Métricas de ofertas y conversión | MID-analíticas | MID#88 |
| 23 | [ ] [MID_JOBSY#90](https://github.com/juanezzzzz/MID_JOBSY/issues/90) Auditoría administrativa | MID-auditoría | — |

### Etapa 5 — Experiencia transversal (en paralelo a las etapas 3–4)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 24 | [ ] [Jobsy_Front#127](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/127) Avisos temporales unificados | Front-transversal | — |
| 25 | [ ] [Jobsy_Front#126](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/126) Panel de notificaciones superpuesto | Front-transversal (después de #127) | — |
| 26 | [ ] [Jobsy_Front#119](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/119) Buscadores reactivos | Front-buscadores | MID#72 |
| 27 | [ ] [Jobsy_Front#124](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/124) Botón Guardar visible | Front-perfil | — |
| 28 | [ ] [Jobsy_Front#125](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/125) Horas en formato de 12 h | Front-formato | — |
| 29 | [ ] [Jobsy_Front#129](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/129) SKU editable | Front-tienda (después de #120) | — |
| 30 | [ ] [MID_JOBSY#91](https://github.com/juanezzzzz/MID_JOBSY/issues/91) Mensajes sin tildes | MID-transversal | Conviene tras MID#71 y MID#77 (mismos textos) |

### Etapa 6 — Tiempo real (P3)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 31 | [ ] [MID_JOBSY#85](https://github.com/juanezzzzz/MID_JOBSY/issues/85) 🔒 Infraestructura de tiempo real | MID-eventos | — |
| 32 | [ ] [MID_JOBSY#86](https://github.com/juanezzzzz/MID_JOBSY/issues/86) Fase 1: notificaciones, postulaciones, contrataciones, soporte | MID-eventos | MID#85, Front#127 |
| 33 | [ ] [MID_JOBSY#87](https://github.com/juanezzzzz/MID_JOBSY/issues/87) Fase 2: pedidos, inventario, documentos, reseñas, analíticas | MID-eventos | MID#86, MID#84 |

### Etapa 7 — Datos (al final)
| Paso | Issue | Carril | Prerrequisitos |
|---|---|---|---|
| 34 | [ ] [Jobsy_API#30](https://github.com/SantiagoRicaurte06/Jobsy_API/issues/30) Datos iniciales y de demostración (reabierta) | API-datos | MID#72, #73, #74, #76, #78, #80, #81, #82, #83, #84, #88, #89, #90; Jobsy_API#38; Jobsy_Front#120, #128 |

### Externa al código
- [ ] [Jobsy_Front#115](https://github.com/SantiagoRicaurte06/Jobsy_Front/issues/115) Datos legales de la S.A.S. y revisión del abogado (bloquea el lanzamiento; alimenta Front#128 y la redacción de MID#81).
