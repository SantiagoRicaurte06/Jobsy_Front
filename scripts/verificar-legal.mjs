// Front#79 AC-04: el sitio de produccion no se publica con datos legales por llenar.
// Todo dato pendiente vive en EMPRESA (textos.ts); falla si queda un corchete ahi
// o escrito directo en algun texto.
import { readFileSync } from 'node:fs';

const fuente = readFileSync(new URL('../src/app/pages/legal/textos.ts', import.meta.url), 'utf8');
const pendientes = [...fuente.matchAll(/^\s*(\w+):\s*'([^']*\[[^\]]+\][^']*)'/gm)].map((m) => `${m[1]}: ${m[2]}`);
const cuerpo = fuente.slice(fuente.indexOf('};', fuente.indexOf('export const EMPRESA')) + 2);
for (const m of cuerpo.matchAll(/\[[A-ZÁÉÍÓÚÑ][^\]\n]{0,40}\]/g)) pendientes.push(`texto: ${m[0]}`);
if (pendientes.length) {
  console.error(`Textos legales con datos por llenar (${pendientes.length}):\n  ${pendientes.join('\n  ')}`);
  process.exit(1);
}
console.log('Textos legales sin datos pendientes.');
