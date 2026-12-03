// Front#88: con el MID apagado, ninguna pantalla se queda cargando y todas muestran el fallo.
// Uso: iniciar sesión con el MID arriba (sesiones.json), apagar el MID y correr esto.
import fs from 'node:fs';
import { abrir } from './navegador.mjs';
const ses = JSON.parse(fs.readFileSync('sesiones.json', 'utf8'));
const rutas = {
  visitante: ['/', '/empleos', '/empleados', '/empleados/1', '/empleos/1', '/tienda', '/tienda/producto/1'],
  empleado: ['/app/inicio', '/app/perfil', '/app/hoja-de-vida', '/app/disponibilidad', '/app/mis-postulaciones', '/app/contrataciones', '/app/estadisticas', '/app/configuracion', '/app/cuenta/plan', '/app/reportes', '/app/pedidos', '/app/perfiles-guardados'],
  empleador: ['/app/mis-ofertas', '/agendar', '/app/contrataciones'],
  admin: ['/admin/dashboard', '/admin/analiticas', '/admin/productos', '/admin/inventario', '/admin/categorias', '/admin/reportes', '/admin/auditoria', '/admin/documentos'],
};
const p = await abrir();
await p.escritorio();
const malos = [];
let total = 0;
try {
  for (const [rol, lista] of Object.entries(rutas)) {
    if (rol === 'visitante') await p.salir(); else await p.sesion(ses[rol]);
    for (const r of lista) {
      await p.ir(r, 7000);
      total++;
      const e = await p.evalua(`(() => {
        const txt = document.body.innerText;
        const cargando = !!document.querySelector('jobsy-loading-spinner') || /Cargando\.\.\./.test(txt);
        const error = !!document.querySelector('[role=alert], .error, jobsy-empty-state') || /No hay conexi|No pudimos|Reintentar|servidor/i.test(txt);
        return { cargando, error, url: location.pathname };
      })()`);
      const bien = !e.cargando && e.error;
      if (!bien) malos.push({ rol, r, ...e });
      console.log(bien ? 'ok      ' : 'REVISAR ', rol.padEnd(9), r.padEnd(26), JSON.stringify(e));
    }
  }
} finally { p.cerrar(); }
console.log('pantallas', total, 'a revisar', malos.length);
