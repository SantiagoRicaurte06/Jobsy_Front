// Front#107: desborde horizontal a 360, 390 y 414 px en las rutas publicas y con sesion de
// empleado, empleador y admin. Entorno local: JOBSY_MID=http://localhost:9090/api JOBSY_FRONT=http://localhost:4300
import { login } from './lib.mjs';
import { abrir } from './navegador.mjs';
const rutas = {
  visitante: ['/', '/empleos', '/empleados', '/tienda', '/tienda/carrito', '/soporte/centro-ayuda', '/auth/login', '/registro/crear-cuenta'],
  'laura@jobsy.co': ['/app/inicio', '/app/perfil', '/app/hoja-de-vida', '/app/disponibilidad', '/app/mis-postulaciones', '/app/contrataciones', '/app/estadisticas', '/app/configuracion', '/app/cuenta', '/app/reportes'],
  'carlos@jobsy.co': ['/app/mis-ofertas', '/publicar-oferta', '/agendar', '/app/pedidos', '/tienda/checkout/tarjeta', '/app/contrataciones'],
  'admin@jobsy.co': ['/admin/dashboard', '/admin/analiticas', '/admin/productos', '/admin/inventario', '/admin/categorias', '/admin/reportes', '/admin/auditoria', '/admin/documentos'],
};
const p = await abrir();
let malos = 0, total = 0;
try {
  for (const [quien, lista] of Object.entries(rutas)) {
    if (quien !== 'visitante') await p.sesion(await login(quien));
    for (const ancho of [360, 390, 414]) {
      await p.movil(ancho);
      for (const r of lista) {
        await p.ir(r, 2500);
        const d = await p.desborde();
        total++;
        if (d.scroll > d.ancho) { malos++; console.log('DESBORDA', ancho, quien, r, d.ancho + '/' + d.scroll, (d.culpables || []).join(' ')); }
      }
    }
  }
} finally { p.cerrar(); }
console.log('medidas', total, 'desbordes', malos);
