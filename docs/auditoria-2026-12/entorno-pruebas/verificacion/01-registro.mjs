// Prepara usuarios nuevos y verifica el registro de empleado (MID#58 modalidades, Front#93 distancia).
import fs from 'node:fs';
import { api, login, sql, registrar, unico } from './lib.mjs';

const sufijo = unico();
const acept = [{ documento: 'terminos_usuarios', version: '1.0' }, { documento: 'tratamiento_datos', version: '1.0' }];
const base = { password: 'Jobsy2026', aceptaciones: acept, ciudad: 'Yopal', nacionalidad: 'Colombiana', genero: 'Femenino', fechaNacimiento: '1990-05-05' };

const crear = async (nombre, rol, extra = {}) => {
  const email = `${nombre.toLowerCase()}.${sufijo}@pruebas.jobsy`;
  const r = await api('POST', '/usuarios/registro', { body: { ...base, nombre, apellido: 'Prueba', email, rol, ...extra } });
  if (r.status >= 300) throw new Error(`registro ${nombre}: ${r.status} ${JSON.stringify(r.raw)}`);
  return { email, id: r.body.id };
};

const doc = () => String(1000000000 + Math.floor(Math.random() * 8e8));
const empleado = await crear('Ana', 'empleado', {
  documento: doc(), barrio: 'Centro', distanciaKm: 30,
  modalidades: ['por_horas', 'fin_de_semana'], especialidades: ['Cocina'],
  experiencia: 'Trabajé en 2 casas durante más de cinco años',
});
const empleado2 = await crear('Bea', 'empleado', { documento: doc(), barrio: 'Centro', modalidades: ['por_horas'], especialidades: ['Limpieza profunda'] });
const empleador = await crear('Rosa', 'empleador', { documento: doc(), barrio: 'Centro' });
const admin = await crear('Admin', 'empleador', { documento: doc() });
sql(`update core.usuarios set id_roles_usuarios = 1 where id_usuarios = ${admin.id}`);

// MID#58: dos modalidades elegidas, cuantas quedan.
const fila = sql(`select id_modalidad_trabajo, anios_experiencia, (select count(*) from information_schema.columns where table_schema='empleo' and table_name='perfiles_empleado' and column_name='distancia_max_km'), (select nombre from catalogo.niveles_experiencia n where n.id_nivel_experiencia = p.id_nivel_experiencia) from empleo.perfiles_empleado p where id_usuarios = ${empleado.id}`);
const [idMod, anios, dist, nivel] = fila.split('|');
const nombreMod = sql(`select nombre from catalogo.modalidades_trabajo where id_modalidad_trabajo = ${idMod}`);
const todas = sql(`select modalidades from empleo.perfiles_empleado where id_usuarios = ${empleado.id}`);
registrar('MID#58', 'Se eligen 2 modalidades y la base guarda solo una', todas !== 'por_horas,fin_de_semana',
  `Enviadas: por_horas, fin_de_semana. Columna modalidades="${todas}"; id_modalidad_trabajo=${idMod} (${nombreMod}, la primera).`);
registrar('MID#58', 'Años de experiencia deducidos del primer número del texto', anios === '2',
  `Texto "Trabajé en 2 casas durante más de cinco años" → anios_experiencia=${anios}, nivel=${nivel}`);
registrar('Front#93', 'La distancia máxima sigue en la base aunque nada la use', dist !== '0', `columna distancia_max_km presente=${dist !== '0'} (se envió distanciaKm=30 y el registro respondió bien)`);

fs.writeFileSync('usuarios.json', JSON.stringify({ empleado, empleado2, empleador, admin }, null, 2));
console.log('usuarios', JSON.stringify({ empleado, empleado2, empleador, admin }));
