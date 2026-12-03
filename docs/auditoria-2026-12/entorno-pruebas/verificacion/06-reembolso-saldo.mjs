import fs from 'node:fs';
import { api, login, registrar } from './lib.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const C = await login(U.empleado2.email);
const A = await login(U.admin.email);
const entrega = { nombre: 'Bea Prueba', telefono: '3001234567', direccion: 'Calle 10 # 20-30', ciudad: 'Yopal' };
const saldo = async () => (await api('GET', '/tienda/saldo', { token: C.token })).body;
const stock = async () => (await api('GET', '/tienda/productos/3')).body.stock;

const rec = await api('POST', '/tienda/saldo/recargar', { token: C.token, body: { monto: 100000, metodoPago: 'tarjeta', titular: 'Bea Prueba', ultimos4: '4242' } });
const s0 = await saldo();
const st0 = await stock();
const ped = await api('POST', '/tienda/pedidos', { token: C.token, body: { items: [{ product: { id: '3' }, cantidad: 1 }], metodoPago: 'saldo_jobsy', entrega } });
const s1 = await saldo();
const st1 = await stock();
const [r1, r2] = await Promise.all([1, 2].map(() => api('POST', `/tienda/admin/pedidos/${ped.body.id}/reembolsar`, { token: A.token, body: { motivo: 'prueba' } })));
const s2 = await saldo();
const st2 = await stock();
const num = (s) => s?.saldoDisponible ?? s?.disponible ?? JSON.stringify(s);
registrar('MID#56', 'Doble reembolso simultáneo pagado con saldo: el saldo y el stock se devuelven dos veces',
  r1.status === 200 && r2.status === 200 && num(s2) - num(s1) === 2 * ped.body.total,
  `recarga ${rec.status}; total pedido ${ped.body?.total} (${ped.status}); saldo ${num(s0)} → tras pagar ${num(s1)} → tras 2 reembolsos ${num(s2)}; reembolsos ${r1.status}/${r2.status}; stock ${st0} → ${st1} → ${st2}`);
