import fs from 'node:fs';
import { api, login, registrar, unico } from './lib.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const E2 = await login(U.empleado2.email);
const R = await login(U.empleador.email);
const of = await api('POST', '/empleo/ofertas', { token: R.token, body: {
  titulo: `Cocina diaria ${unico()}`, descripcion: 'Prueba', direccion: 'Calle 10 # 20-30', ciudad: 'Yopal',
  precioHora: 15000, horario: 'lun, mie · 08:00 a 12:00', tamano: 'mediano', esLujo: false, modalidad: 'por_horas', etiquetas: ['Cocina'] } });
const p = await api('POST', '/empleo/postulaciones', { token: E2.token, body: { jobId: of.body.id, mensaje: 'Hola', dias: ['lun'], horaInicio: '08:00', horaFin: '12:00', tarifa: 15000 } });
const rech = await api('PUT', `/empleo/postulaciones/${p.body.id}/estado`, { token: R.token, body: { estado: 'rechazada' } });
const reab = await api('PUT', `/empleo/postulaciones/${p.body.id}/estado`, { token: R.token, body: { estado: 'en_revision' } });
registrar('MID#51', 'Una postulación rechazada puede volver a «en revisión» sin control', rech.status === 200 && reab.status === 200,
  `rechazada → ${rech.status}; rechazada → en_revision → ${reab.status} (estado final: ${reab.body?.estado})`);
