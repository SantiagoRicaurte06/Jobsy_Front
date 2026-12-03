import { api, login, sql } from './lib.mjs';

for (const u of ['laura@jobsy.co', 'carlos@jobsy.co', 'vale@jobsy.co']) {
  const s = await login(u);
  console.log(u, s.user.rol, 'id', s.user.id);
}
const emp = await api('GET', '/usuarios/empleados?page=1&pageSize=50');
console.log('empleados', emp.status, emp.body.total, emp.body.items?.map((e) => `${e.id}/${e.usuarioId}:${e.nombre}`).join(', '));
const of = await api('GET', '/empleo/ofertas?page=1&pageSize=50');
console.log('ofertas', of.status, of.body.total);
const pr = await api('GET', '/tienda/productos?page=1&pageSize=5');
console.log('productos', pr.status, JSON.stringify(pr.body).slice(0, 300));
console.log('tablas', sql("select count(*) from empleo.contrataciones") , sql("select count(*) from tienda.productos"), sql("select count(*) from empleo.ofertas"));
