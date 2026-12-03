import fs from 'node:fs';
import { api, login, registrar, unico } from './lib.mjs';
import { abrir } from './navegador.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const p = await abrir();
await p.escritorio();
const tarjetas = () => p.evalua('document.querySelectorAll("jobsy-employee-card").length');

try {
  // ---- Filtro semanal de empleados (MID#57) ----
  await p.ir('/empleados', 3500);
  const sinFiltro = await tarjetas();
  await p.ir('/empleados?dias=sab,dom&horas=6', 3500);
  const conFiltro = await tarjetas();
  const conteo = await p.texto('.conteo_empleados');
  registrar('MID#57', 'Elegir días en Buscar empleados no filtra a nadie', sinFiltro > 0 && sinFiltro === conFiltro,
    `Sin filtro: ${sinFiltro} perfiles; con sábado y domingo: ${conFiltro} perfiles («${conteo?.trim()}»), aunque ningún perfil de prueba tiene disponibilidad el fin de semana`);

  // ---- Volver desde Mis postulaciones (Front#95) ----
  const E2 = await login(U.empleado2.email);
  await p.sesion(E2);
  await p.ir('/app/mis-postulaciones', 3000);
  const fuiOferta = await p.clicTexto('Ver oferta', 2500);
  const enOferta = await p.url();
  const volvi = await p.clicTexto('Todas las ofertas', 2500);
  registrar('Front#95', 'Desde Mis postulaciones, «volver» lleva a la lista general de ofertas', fuiOferta && volvi && (await p.url()).startsWith('/empleos') && !(await p.url()).includes('postulaciones'),
    `Mis postulaciones → ${enOferta} → «Todas las ofertas» → ${await p.url()}`);

  // ---- Estados vacios por filtro (Front#100) ----
  await p.ir('/app/contrataciones', 3000);
  await p.clicTexto('Finalizadas', 1000);
  const vacioFinal = (await p.texto('jobsy-empty-state'))?.split('\n')[0];
  await p.clicTexto('En curso', 1000);
  const vacioCurso = (await p.texto('jobsy-empty-state'))?.split('\n')[0];
  registrar('Front#100', 'Mis trabajos usa el mismo mensaje vacío en todas las pestañas', vacioFinal === vacioCurso,
    `Finalizadas: «${vacioFinal}»; En curso: «${vacioCurso}»`);
  await p.ir('/app/pedidos', 3000);
  await p.clicTexto('Entregados', 1000);
  const vEnt = await p.texto('.pedidos__vacio');
  await p.clicTexto('En curso', 1000);
  const vCur = await p.texto('.pedidos__vacio');
  registrar('Front#100', 'Mis pedidos usa el mismo mensaje vacío por pestaña', !!vEnt && vEnt === vCur, `Entregados: «${vEnt}»; En curso: «${vCur}»`);

  // ---- Registro: «Atras» pierde lo escrito (Front#94) ----
  const email = `reg.${unico()}@pruebas.jobsy`;
  await api('POST', '/usuarios/registro', { body: { nombre: 'Reg', apellido: 'Prueba', email, password: 'Jobsy2026', rol: 'empleado', aceptaciones: [{ documento: 'terminos_usuarios', version: '1.0' }, { documento: 'tratamiento_datos', version: '1.0' }] } });
  await p.sesion(await login(email));
  await p.ir('/registro/paso-2', 2500);
  await p.evalua(`(() => { const t = document.querySelector('#experiencia'); t.value = 'Cinco años cocinando'; t.dispatchEvent(new Event('input')); })()`);
  await p.clicTexto('Atrás', 1500);
  const enPaso = await p.url();
  await p.evalua('history.back()'); await espera(1500);
  const tras = await p.evalua(`document.querySelector('#experiencia')?.value`);
  registrar('Front#94', 'Ir «Atrás» en el registro pierde lo escrito en el paso actual', tras === '',
    `Escribí la experiencia en paso 2, pulsé Atrás (→ ${enPaso}) y volví a ${await p.url()}: campo = «${tras}»`);

  // ---- Empleador en hoja de vida (Front#99) ----
  await p.sesion(await login(U.empleador.email));
  await p.ir('/app/hoja-de-vida', 3000);
  registrar('Front#99', 'Un empleador puede abrir /app/hoja-de-vida', (await p.url()) === '/app/hoja-de-vida' && !!(await p.texto('h1')),
    `URL final ${await p.url()}, título «${(await p.texto('h1'))?.trim()}»`);

  // ---- Guardar perfil en la ficha (Front#97) ----
  await p.ir('/empleados/8', 3000);
  const boton = await p.evalua(`[...document.querySelectorAll('button')].find((b) => /perfil guardado|guardar perfil/i.test(b.innerText))?.innerText.trim()`);
  registrar('Front#97', '«Guardar perfil» tras recargar muestra el estado correcto (no reproduce fallo)', boton === 'Perfil guardado',
    `La ficha de un perfil ya guardado muestra: «${boton}»`);

  // ---- Analiticas (Front#102) y buscador admin (Front#104) ----
  await p.sesion(await login(U.admin.email));
  await p.ir('/admin/analiticas', 3000);
  const a30 = await p.texto('main');
  await p.clicTexto('Últimos 7 días', 1000);
  const a7 = await p.texto('main');
  await p.clicTexto('Últimos 12 meses', 1000);
  const a12 = await p.texto('main');
  const usuariosReales = (await api('GET', '/usuarios/empleados?page=1&pageSize=1')).body.total;
  registrar('Front#102', 'Analíticas muestra cifras fijas y el periodo no cambia nada', a30 === a7 && a7 === a12 && a30.includes('312'),
    `Contenido idéntico en 30 días / 7 días / 12 meses: ${a30 === a7 && a7 === a12}; muestra «312» usuarios totales con ~15 usuarios en la base (empleados reales: ${usuariosReales})`);
  await p.ir('/admin/reportes', 3000);
  const buscador = await p.evalua(`document.querySelector('input[placeholder*="productos"]')?.placeholder`);
  registrar('Front#104', 'El buscador de productos aparece en Reportes', !!buscador, `En /admin/reportes hay un campo «${buscador}»`);
} finally {
  p.cerrar();
}
