import fs from 'node:fs';
import { api, login, sql, registrar, unico } from './lib.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const E = await login(U.empleado.email);
const E2 = await login(U.empleado2.email);
const R = await login(U.empleador.email);
const paso = (n, r) => { if (r.status >= 300) console.log(`  [${n}] ${r.status} ${JSON.stringify(r.raw).slice(0, 300)}`); return r; };
const cfgBase = { perfilPublico: true, mostrarCorreo: false, mostrarTelefono: false, hvVisible: true, aparecerBusquedas: true,
  mostrarUbicacion: false, dobleFactor: false, notifCorreo: true, notifPlataforma: true, notifNuevasOfertas: true,
  notifActualizaciones: false, notifMensajes: true, notifPostulaciones: true };

// ---- Preferencia de notificacion desactivada (MID#61) ----
paso('cfg R', await api('PUT', '/usuarios/configuracion', { token: R.token, body: { ...cfgBase, notifPostulaciones: false, notifPlataforma: false } }));

// ---- Oferta y postulaciones ----
const oferta = paso('oferta', await api('POST', '/empleo/ofertas', { token: R.token, body: {
  titulo: `Limpieza semanal ${unico()}`, descripcion: 'Casa de prueba', direccion: 'Calle 10 # 20-30', ciudad: 'Yopal',
  precioHora: 15000, horario: 'lun, mie · 08:00 a 12:00', tamano: 'mediano', esLujo: false, modalidad: 'por_horas', etiquetas: ['Limpieza profunda'] } }));
const idOferta = oferta.body.id;
const notifAntes = Number(sql(`select count(*) from usuarios.notificaciones where id_usuarios = ${R.user.id}`));
const post1 = paso('postular E', await api('POST', '/empleo/postulaciones', { token: E.token, body: { jobId: idOferta, mensaje: 'Me interesa', dias: ['lun'], horaInicio: '08:00', horaFin: '12:00', tarifa: 15000 } }));
const post2 = paso('postular E2', await api('POST', '/empleo/postulaciones', { token: E2.token, body: { jobId: idOferta, mensaje: 'Disponible', dias: ['lun'], horaInicio: '08:00', horaFin: '12:00', tarifa: 15000 } }));
const notifDespues = Number(sql(`select count(*) from usuarios.notificaciones where id_usuarios = ${R.user.id}`));
registrar('MID#61', 'Se notifica al empleador aunque desactivó notifPostulaciones y notifPlataforma', notifDespues > notifAntes,
  `Notificaciones del empleador: antes ${notifAntes}, después de 2 postulaciones ${notifDespues}.`);

// ---- Postulacion rechazada vuelve a revision (MID#51) ----
const idP2 = post2.body.id;
const rech = paso('rechazar', await api('PUT', `/empleo/postulaciones/${idP2}/estado`, { token: R.token, body: { estado: 'rechazada' } }));
const reab = paso('reabrir', await api('PUT', `/empleo/postulaciones/${idP2}/estado`, { token: R.token, body: { estado: 'en_revision' } }));
registrar('MID#51', 'Una postulación rechazada puede volver a «en revisión» sin control', rech.status === 200 && reab.status === 200,
  `rechazada → ${rech.status}; rechazada → en_revision → ${reab.status}`);

// ---- Contratacion, resena anticipada, finalizar doble, resena duplicada ----
const manana = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
const contr = paso('contratar', await api('POST', '/empleo/contrataciones', { token: R.token, body: {
  postulacionId: post1.body.id, direccion: 'Calle 10 # 20-30', fechaInicio: manana, horaInicio: '08:00', horaFin: '12:00',
  duracionHoras: 4, tarifa: 15000, dias: ['lun'] } }));
const idC = contr.body.id;
const resenaAntes = paso('resena antes', await api('POST', '/usuarios/resenas', { token: R.token, body: { sobreUsuarioId: E.user.id, postulacionId: post1.body.id, calificacion: 1, comentario: 'Antes de empezar' } }));
registrar('MID#52', 'Se puede reseñar antes de que el servicio termine', resenaAntes.status === 201,
  `Contratación ${idC} en estado "${contr.body.estado}"; POST /usuarios/resenas → ${resenaAntes.status}`);

const trabajos = () => sql(`select total_trabajos from empleo.perfiles_empleado where id_usuarios = ${E.user.id}`);
const t0 = trabajos();
const f1 = paso('finalizar 1', await api('POST', `/empleo/contrataciones/${idC}/finalizar`, { token: R.token }));
const f2 = paso('finalizar 2', await api('POST', `/empleo/contrataciones/${idC}/finalizar`, { token: R.token }));
const t2 = trabajos();
registrar('MID#51', 'Finalizar dos veces suma dos trabajos', f1.status === 200 && f2.status === 200 && Number(t2) - Number(t0) === 2,
  `finalizar → ${f1.status}, ${f2.status}; total_trabajos ${t0} → ${t2}`);

const r2 = paso('resena 2', await api('POST', '/usuarios/resenas', { token: R.token, body: { sobreUsuarioId: E.user.id, postulacionId: post1.body.id, calificacion: 5, comentario: 'Excelente' } }));
const r3 = paso('resena 3', await api('POST', '/usuarios/resenas', { token: R.token, body: { sobreUsuarioId: E.user.id, postulacionId: post1.body.id, calificacion: 5, comentario: 'Excelente otra vez' } }));
const nRes = sql(`select count(*) || ' reseñas, promedio ' || (select rating_promedio from empleo.perfiles_empleado where id_usuarios=${E.user.id}) from empleo.resenas where id_reviewer = ${R.user.id} and id_reviewed = ${E.user.id}`);
registrar('MID#52', 'Reseñas duplicadas para la misma contratación', r2.status === 201 && r3.status === 201, `Tres POST aceptados para la misma postulación: ${nRes}`);

// ---- Privacidad (MID#49) ----
paso('cfg E privada', await api('PUT', '/usuarios/configuracion', { token: E.token, body: { ...cfgBase, perfilPublico: false, aparecerBusquedas: false } }));
const lista = await api('GET', '/usuarios/empleados?page=1&pageSize=100');
const aparece = lista.body.items.some((x) => x.usuarioId === E.user.id);
const idEmp = lista.body.items.find((x) => x.usuarioId === E.user.id)?.id ?? E.user.id;
const det = await api('GET', `/usuarios/empleados/${idEmp}`);
registrar('MID#49', 'Con perfilPublico=false y aparecerBusquedas=false el empleado sigue público', aparece && det.status === 200,
  `Aparece en el listado: ${aparece}; GET /usuarios/empleados/${idEmp} anónimo → ${det.status}`);
const perfilE = await api('GET', '/usuarios/perfil', { token: E.token });
registrar('MID#49', '«verificado» sale de perfil_publico (siempre false)', perfilE.body.verificado === false,
  `verificado=${perfilE.body.verificado}; core.usuarios.perfil_publico=${sql(`select perfil_publico from core.usuarios where id_usuarios=${E.user.id}`)}`);

// ---- 2FA (Front#89) ----
paso('cfg E 2fa', await api('PUT', '/usuarios/configuracion', { token: E.token, body: { ...cfgBase, dobleFactor: true } }));
const conf2fa = await api('GET', '/usuarios/configuracion', { token: E.token });
const l2fa = await api('POST', '/usuarios/login', { body: { usuario: U.empleado.email, password: 'Jobsy2026' } });
registrar('Front#89', 'Con la verificación en dos pasos activa, el login no pide código', conf2fa.body.dobleFactor === true && l2fa.status === 200 && !!l2fa.body.token,
  `dobleFactor guardado=${conf2fa.body.dobleFactor}; login solo con contraseña → ${l2fa.status}, token emitido=${!!l2fa.body.token}`);

// ---- Empleador abre la hoja de vida (Front#99) ----
const hvAntes = sql(`select count(*) from empleo.hojas_vida where id_usuarios = ${R.user.id}`);
const hvR = await api('GET', '/usuarios/hoja-de-vida', { token: R.token });
const hvDespues = sql(`select count(*) from empleo.hojas_vida where id_usuarios = ${R.user.id}`);
registrar('Front#99', 'Un empleador puede abrir la hoja de vida y el MID le crea una', hvR.status === 200 && hvDespues > hvAntes,
  `GET /usuarios/hoja-de-vida como empleador → ${hvR.status}; filas en empleo.hojas_vida ${hvAntes} → ${hvDespues}`);

// ---- Hoja de vida: borrar y reinsertar (MID#50) ----
await api('PUT', '/usuarios/hoja-de-vida', { token: E.token, body: { resumenProfesional: 'Resumen', experiencias: [{ cargo: 'Aseo', empresa: 'Familia Pérez', desde: '2020-01', hasta: '2022-01', descripcion: '' }], educacion: [], habilidades: [], certificaciones: [] } });
const ids1 = sql(`select string_agg(id_hv_experiencias::text, ',') from empleo.hv_experiencias e join empleo.hojas_vida h using (id_hojas_vida) where h.id_usuarios = ${E.user.id}`);
await api('PUT', '/usuarios/hoja-de-vida', { token: E.token, body: { resumenProfesional: 'Resumen', experiencias: [{ cargo: 'Aseo', empresa: 'Familia Pérez', desde: '2020-01', hasta: '2022-01', descripcion: '' }], educacion: [], habilidades: [], certificaciones: [] } });
const ids2 = sql(`select string_agg(id_hv_experiencias::text, ',') from empleo.hv_experiencias e join empleo.hojas_vida h using (id_hojas_vida) where h.id_usuarios = ${E.user.id}`);
registrar('MID#50', 'Guardar la hoja de vida sin cambios borra y recrea las experiencias', ids1 !== ids2,
  `ids de experiencias tras 1.er guardado: ${ids1}; tras 2.º guardado idéntico: ${ids2}`);
const vac = await api('PUT', '/usuarios/hoja-de-vida', { token: E.token, body: { resumenProfesional: '' } });
registrar('MID#50', 'Un resumen vacío no se puede guardar (se conserva el anterior)', vac.body?.resumenProfesional === 'Resumen', `Tras enviar resumen "" queda: "${vac.body?.resumenProfesional}"`);

// ---- Guardar perfil (favoritos) ----
paso('guardar', await api('POST', '/usuarios/guardados', { token: R.token, body: { empleadoId: idEmp } }));
const guard = await api('GET', '/usuarios/guardados', { token: R.token });
const coincide = guard.body?.some?.((x) => x.id === idEmp);
registrar('Front#97', '«Guardar perfil»: tras recargar, el detalle reconoce el perfil guardado', coincide === true,
  `Ruta del detalle usa id=${idEmp}; ids en /usuarios/guardados: ${JSON.stringify(guard.body?.map?.((x) => x.id))} (status ${guard.status})`);

// ---- Disponibilidad (MID#59) ----
const solape = await api('PUT', '/usuarios/disponibilidad', { token: E.token, body: [{ dia: 'lun', horaInicio: '08:00', horaFin: '18:00' }, { dia: 'lun', horaInicio: '13:00', horaFin: '17:00' }] });
registrar('MID#59', 'Se aceptan franjas superpuestas el mismo día', solape.status === 200, `08:00–18:00 + 13:00–17:00 el lunes → ${solape.status}`);
const dup = await api('PUT', '/usuarios/disponibilidad', { token: E.token, body: [{ dia: 'mar', horaInicio: '08:00', horaFin: '12:00' }, { dia: 'mar', horaInicio: '08:00', horaFin: '12:00' }] });
registrar('MID#59 / MID#46', 'El duplicado se rechaza sin indicar día ni campo', dup.status === 400 && !dup.raw?.error?.campos,
  `→ ${dup.status} «${dup.raw?.error?.mensaje}», campos=${JSON.stringify(dup.raw?.error?.campos ?? null)}`);

fs.writeFileSync('estado-empleo.json', JSON.stringify({ idOferta, idC, idEmp }, null, 2));
