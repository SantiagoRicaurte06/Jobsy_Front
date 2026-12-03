import fs from 'node:fs';
import { api, login, sql, registrar } from './lib.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const E = await login(U.empleado2.email);
const A = await login(U.admin.email);
const crear = await api('POST', '/soporte/reportes', { token: E.token, body: { tipo: 'Soporte técnico', asunto: 'No carga mi perfil', descripcion: 'Al entrar al perfil se queda cargando.' } });
const id = crear.body?.id;
const notif = () => sql(`select count(*) from usuarios.notificaciones where id_usuarios = ${E.user.id}`);
const n0 = notif();
const cambio = async (estado) => (await api('PUT', `/soporte/admin/reportes/${id}/estado`, { token: A.token, body: { estado } })).status;
const pasos = [['en_proceso', await cambio('en_proceso')], ['abierto', await cambio('abierto')], ['cerrado', await cambio('cerrado')], ['abierto', await cambio('abierto')]];
const historial = sql(`select count(*) from information_schema.tables where table_schema = 'soporte' and table_name like '%historial%'`);
registrar('MID#64', 'El admin mueve un reporte entre estados sin reglas ni motivo, y reabre uno cerrado',
  pasos.every(([, s]) => s === 200),
  `crear ${crear.status}; ${pasos.map(([e, s]) => `→ ${e} ${s}`).join(', ')}; tablas de historial: ${historial}; notificaciones al usuario ${n0} → ${notif()}`);
const resp = await api('POST', `/soporte/admin/reportes/${id}/mensajes`, { token: A.token, body: { texto: 'Ya lo revisamos.' } });
registrar('MID#61', 'La respuesta de soporte no notifica al usuario', notif() === n0, `respuesta admin → ${resp.status}; notificaciones del usuario siguen en ${notif()}`);
const res = await cambio('resuelto');
const est = sql(`select e.nombre from soporte.reportes r join catalogo.estados e on e.id_estado = r.id_estado where r.id_reportes = ${id}`);
registrar('MID#64', '«Resuelto» y «cerrado» se guardan como el mismo estado', res === 200 && est === 'cerrado', `PUT resuelto → ${res}; estado en BD: ${est}`);
