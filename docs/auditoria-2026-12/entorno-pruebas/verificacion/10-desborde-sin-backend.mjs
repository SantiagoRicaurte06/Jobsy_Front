// Mide el desborde horizontal a 360, 390 y 414 px sin backend (basta ng serve --port 4300).
// Sale con codigo 1 si alguna ruta desborda. Las rutas con sesion las cubre 09-movil.mjs.
import { abrir } from './navegador.mjs';

const rutas = ['/', '/empleos', '/empleados', '/tienda', '/tienda/carrito', '/soporte/centro-ayuda', '/soporte/contacto', '/empresa/sobre-nosotros', '/legal/privacidad', '/legal/terminos', '/legal/cookies', '/auth/login', '/registro/crear-cuenta'];
const p = await abrir();
let fallos = 0;
try {
  for (const ancho of [360, 390, 414]) {
    await p.movil(ancho, 844);
    for (const r of rutas) {
      await p.ir(r, 2500);
      const d = await p.evalua('({ ancho: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth })');
      const mal = d.scroll > d.ancho;
      if (mal) fallos++;
      console.log(`${mal ? 'DESBORDA' : 'ok      '} ${ancho} ${r.padEnd(26)} ${d.ancho}/${d.scroll}`);
    }
  }
} finally { p.cerrar(); }
process.exit(fallos ? 1 : 0);
