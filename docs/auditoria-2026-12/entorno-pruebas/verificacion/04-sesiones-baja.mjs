import { api, login, sql, registrar, unico } from './lib.mjs';

const acept = [{ documento: 'terminos_usuarios', version: '1.0' }, { documento: 'tratamiento_datos', version: '1.0' }];
const nuevo = async (nombre, rol) => {
  const email = `${nombre.toLowerCase()}.${unico()}@pruebas.jobsy`;
  const r = await api('POST', '/usuarios/registro', { body: { nombre, apellido: 'Prueba', email, password: 'Jobsy2026', rol, aceptaciones: acept, ciudad: 'Yopal' } });
  if (r.status >= 300) throw new Error(JSON.stringify(r.raw));
  return { email, ...(await login(email)) };
};

// ---- Baja: token sigue valido y la oferta sigue publicada (MID#47, MID#62) ----
const X = await nuevo('Xenia', 'empleador');
const of = await api('POST', '/empleo/ofertas', { token: X.token, body: {
  titulo: `Oferta de cuenta que se dara de baja ${unico()}`, descripcion: 'Prueba', direccion: 'Calle 10 # 20-30', ciudad: 'Yopal',
  precioHora: 15000, horario: 'lun · 08:00 a 12:00', tamano: 'pequeno', esLujo: false, modalidad: 'por_horas', etiquetas: ['Cocina'] } });
const baja = await api('POST', '/usuarios/baja', { token: X.token, body: { password: 'Jobsy2026' } });
const conToken = await api('GET', '/usuarios/perfil', { token: X.token });
const crearTrasBaja = await api('POST', '/empleo/ofertas', { token: X.token, body: {
  titulo: `Creada despues de la baja ${unico()}`, descripcion: 'Prueba', direccion: 'Calle 10 # 20-30', ciudad: 'Yopal',
  precioHora: 15000, horario: 'lun · 08:00 a 12:00', tamano: 'pequeno', esLujo: false, modalidad: 'por_horas', etiquetas: ['Cocina'] } });
registrar('MID#47', 'Tras dar de baja la cuenta, el token sigue funcionando', baja.status < 300 && conToken.status === 200,
  `POST /usuarios/baja → ${baja.status}; con el token anterior: GET /usuarios/perfil → ${conToken.status}, POST /empleo/ofertas → ${crearTrasBaja.status}`);
const lista = await api('GET', '/empleo/ofertas?page=1&pageSize=100');
const sigue = lista.body.items.some((o) => o.id === of.body.id);
const det = await api('GET', `/empleo/ofertas/${of.body.id}`);
registrar('MID#62', 'Las ofertas de una cuenta dada de baja siguen publicadas', sigue && det.status === 200,
  `Oferta ${of.body.id} en el buscador: ${sigue}; detalle → ${det.status}; login de la cuenta → ${(await api('POST', '/usuarios/login', { body: { usuario: X.email, password: 'Jobsy2026' } })).status}`);

// ---- Cambio de contrasena no invalida el token (MID#47) ----
const Y = await nuevo('Yolanda', 'empleado');
const cambio = await api('PUT', '/usuarios/password', { token: Y.token, body: { passwordActual: 'Jobsy2026', passwordNueva: 'Jobsy2027x' } });
const tokViejo = await api('GET', '/usuarios/perfil', { token: Y.token });
registrar('MID#47', 'Tras cambiar la contraseña, el token anterior sigue funcionando', cambio.status < 300 && tokViejo.status === 200,
  `PUT /usuarios/password → ${cambio.status}; token anterior → ${tokViejo.status}`);

// ---- Sin bloqueo por intentos fallidos (MID#48) ----
const Z = await nuevo('Zoe', 'empleado');
const fallos = [];
for (let i = 0; i < 10; i++) fallos.push((await api('POST', '/usuarios/login', { body: { usuario: Z.email, password: 'Incorrecta123' } })).status);
const correcto = await api('POST', '/usuarios/login', { body: { usuario: Z.email, password: 'Jobsy2026' } });
const fila = sql(`select intentos_fallidos, bloqueado from core.credenciales c join core.usuarios u using (id_usuarios) where u.correo = '${Z.email}'`);
registrar('MID#48', '10 contraseñas incorrectas seguidas no bloquean la cuenta', correcto.status === 200,
  `Respuestas: ${fallos.join(',')}; login correcto después → ${correcto.status}; intentos_fallidos|bloqueado = ${fila}`);

// ---- X-Forwarded-For evita el limite por IP (MID#48) ----
const rafaga = async (xff) => {
  const st = await Promise.all(Array.from({ length: 300 }, (_, i) =>
    fetch('http://localhost:19090/api/catalogo/categorias', { headers: xff ? { 'X-Forwarded-For': `10.9.${Math.floor(i / 250)}.${i % 250}` } : {} }).then((r) => r.status)));
  return st.filter((s) => s === 429).length;
};
const sin = await rafaga(false);
const con = await rafaga(true);
registrar('MID#48', 'Variando X-Forwarded-For se evita el límite de peticiones', sin > 0 && con === 0,
  `300 peticiones simultáneas sin cabecera → ${sin} respuestas 429; 300 con X-Forwarded-For distinto → ${con} respuestas 429`);
