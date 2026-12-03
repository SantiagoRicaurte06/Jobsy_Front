import fs from 'node:fs';
import { api, login, sql, registrar, unico } from './lib.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const C = await login(U.empleado2.email); // compradora
const A = await login(U.admin.email);
const entrega = { nombre: 'Bea Prueba', telefono: '3001234567', direccion: 'Calle 10 # 20-30', ciudad: 'Yopal' };
const producto = async (id) => (await api('GET', `/tienda/productos/${id}`)).body;
const comprar = (id, cantidad, extra = { metodoPago: 'tarjeta', titular: 'Bea Prueba', ultimos4: '4242' }, clave) =>
  api('POST', '/tienda/pedidos', { token: C.token, headers: clave ? { 'Idempotency-Key': clave } : {}, body: { items: [{ product: { id: String(id) }, cantidad }], ...extra, entrega } });

// ---- Resena de producto sin haberlo comprado (MID#53) ----
const forma = new FormData();
forma.append('calificacion', '5'); forma.append('titulo', 'Muy bueno'); forma.append('comentario', 'Nunca lo compré pero opino.');
const C2 = await login(U.empleado.email);
const sinCompra = await api('POST', '/tienda/productos/1/resenas', { token: C2.token, body: forma });
const prodDespues = await producto(1);
registrar('MID#53', 'Se puede reseñar un producto sin haberlo comprado', sinCompra.status === 201,
  `POST /tienda/productos/1/resenas sin pedidos → ${sinCompra.status}, verificado=${sinCompra.body?.verificado}`);
registrar('MID#53', 'La calificación del producto no se recalcula', prodDespues.calificacion === 0 || prodDespues.calificacion == null,
  `Tras una reseña de 5 estrellas, calificacion del producto = ${prodDespues.calificacion}; rating_promedio en BD = ${sql('select rating_promedio from tienda.productos where id_productos = 1')}`);

// ---- Doble pedido simultaneo (MID#56) ----
const antes = Number(sql(`select count(*) from tienda.facturacion where id_usuarios = ${C.user.id}`));
// El Front envía la misma Idempotency-Key en ambos (doble clic, reintento).
const clave = unico();
const [p1, p2] = await Promise.all([comprar(2, 1, undefined, clave), comprar(2, 1, undefined, clave)]);
const despues = Number(sql(`select count(*) from tienda.facturacion where id_usuarios = ${C.user.id}`));
registrar('MID#56', 'El mismo pago enviado dos veces a la vez crea dos pedidos y dos cobros', p1.status === 201 && p2.status === 201 && despues - antes === 2,
  `Dos POST idénticos simultáneos → ${p1.status}/${p2.status}; pedidos ${p1.body?.numero} y ${p2.body?.numero}; facturas del usuario ${antes} → ${despues}`);

// ---- Doble reembolso simultaneo (MID#56) ----
const pedidoId = p1.body.id;
const pagosAntes = sql(`select count(*) filter (where e.nombre='reembolsado') from tienda.pagos p join catalogo.estados e on e.id_estado = p.id_estado`);
const [r1, r2] = await Promise.all([1, 2].map(() => api('POST', `/tienda/admin/pedidos/${pedidoId}/reembolsar`, { token: A.token, body: { motivo: 'prueba concurrencia' } })));
const stockTras = (await producto(2)).stock;
registrar('MID#56', 'Dos reembolsos simultáneos del mismo pedido se aceptan los dos', r1.status === 200 && r2.status === 200,
  `Respuestas ${r1.status}/${r2.status} (${r1.raw?.error?.mensaje ?? r1.body?.mensaje} | ${r2.raw?.error?.mensaje ?? r2.body?.mensaje}); stock repuesto dos veces si ambos 200 → stock producto 2 = ${stockTras}`);

// ---- Editar producto con stock viejo sobrescribe ventas (Front#103) ----
const vistaAdmin = await producto(3);           // el admin abre el formulario
const compra = await comprar(3, 2);             // mientras tanto alguien compra 2
const tras = (await producto(3)).stock;
const put = await api('PUT', '/tienda/admin/productos/3', { token: A.token, body: { nombre: vistaAdmin.nombre, precio: vistaAdmin.precio, stock: vistaAdmin.stock } });
const final = (await producto(3)).stock;
registrar('Front#103', 'Guardar la edición de un producto restaura el stock que había al abrir el formulario', compra.status === 201 && final === vistaAdmin.stock && tras < vistaAdmin.stock,
  `Stock al abrir ${vistaAdmin.stock}; tras vender 2 → ${tras}; PUT edición → ${put.status}; stock final ${final}`);

// Billetera (Front#91): el MID usa "correo" como celular a proposito (services/tienda.go:476); no es un error.

// ---- No hay operacion para estados de envio (MID#54) ----
const p3 = await comprar(2, 1);
const envio = await api('PUT', `/tienda/admin/pedidos/${p3.body.id}/estado`, { token: A.token, body: { estado: 'enviado' } });
registrar('MID#54', 'No existe operación para pasar un pedido a enviado/entregado', envio.status === 404 || envio.status === 405,
  `PUT /tienda/admin/pedidos/:id/estado → ${envio.status}`);

// ---- Borrar categoria con productos eliminados (MID#63) ----
const cat = await api('POST', '/tienda/admin/categorias', { token: A.token, body: { nombre: `Cat ${unico()}` } });
const prod = await api('POST', '/tienda/admin/productos', { token: A.token, body: { nombre: `Prod ${unico()}`, categoria: cat.body.nombre, descripcion: 'x', precio: 1000, stock: 1, estado: 'publicado' } });
const delProd = await api('DELETE', `/tienda/admin/productos/${prod.body?.id}`, { token: A.token });
const delCat = await api('DELETE', `/tienda/admin/categorias/${cat.body.id}`, { token: A.token });
registrar('MID#63', 'No se puede borrar una categoría cuyos productos ya se eliminaron', delProd.status < 300 && delCat.status === 409,
  `crear cat ${cat.status}, crear prod ${prod.status}, borrar prod ${delProd.status}, borrar cat → ${delCat.status} «${delCat.raw?.error?.mensaje ?? ''}»`);
