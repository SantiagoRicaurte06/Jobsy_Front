import fs from 'node:fs';
import { login } from './lib.mjs';
import { abrir } from './navegador.mjs';

const U = JSON.parse(fs.readFileSync('usuarios.json', 'utf8'));
const dir = 'capturas';
fs.mkdirSync(dir, { recursive: true });
const p = await abrir();
await p.movil();
const filas = [];
const revisar = async (rol, ruta) => {
  await p.ir(ruta, 3000);
  const d = await p.desborde();
  const nombre = `${rol}${ruta.replace(/[/?=&]+/g, '_')}.png`;
  await p.captura(`${dir}/${nombre}`, true);
  filas.push({ rol, ruta, desborde: d.scroll > d.ancho, ...d, captura: nombre });
};
try {
  for (const r of ['/', '/empleos', '/empleados', '/tienda', '/tienda/carrito', '/soporte/centro-ayuda', '/auth/login', '/registro/crear-cuenta']) await revisar('visitante', r);
  await p.sesion(await login(U.empleado.email));
  for (const r of ['/app/inicio', '/app/perfil', '/app/hoja-de-vida', '/app/disponibilidad', '/app/mis-postulaciones', '/app/contrataciones', '/app/configuracion', '/app/cuenta', '/app/reportes']) await revisar('empleado', r);
  await p.sesion(await login(U.empleador.email));
  for (const r of ['/app/mis-ofertas', '/publicar-oferta', '/agendar', '/app/pedidos', '/tienda/checkout/tarjeta']) await revisar('empleador', r);
  await p.sesion(await login(U.admin.email));
  for (const r of ['/admin/dashboard', '/admin/analiticas', '/admin/productos', '/admin/inventario', '/admin/reportes', '/admin/auditoria']) await revisar('admin', r);
} finally { p.cerrar(); }
fs.writeFileSync('movil.json', JSON.stringify(filas, null, 2));
for (const f of filas) console.log(`${f.desborde ? 'DESBORDA' : 'ok      '} ${f.rol.padEnd(9)} ${f.ruta.padEnd(26)} ${f.ancho}/${f.scroll} ${f.desborde ? f.culpables.join(' ') : ''}`);
