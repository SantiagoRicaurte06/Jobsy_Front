// Utilidades para verificar Jobsy contra el entorno de pruebas aislado (MID 19090, base 55433).
import { execFileSync } from 'node:child_process';

// JOBSY_MID permite usar el entorno local de desarrollo (9090) en lugar del aislado.
export const MID = process.env.JOBSY_MID ?? 'http://localhost:19090/api';
const PSQL = process.env.JOBSY_PG_BIN ? `${process.env.JOBSY_PG_BIN}/psql.exe` : 'psql';

export async function api(metodo, ruta, { token, body, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let cuerpo;
  if (body instanceof FormData) cuerpo = body;
  else if (body !== undefined) { h['Content-Type'] = 'application/json'; cuerpo = JSON.stringify(body); }
  const r = await fetch(MID + ruta, { method: metodo, headers: h, body: cuerpo });
  const texto = await r.text();
  let json; try { json = JSON.parse(texto); } catch { json = texto; }
  return { status: r.status, body: json?.data ?? json, raw: json };
}

export async function login(usuario, password = 'Jobsy2026') {
  const r = await api('POST', '/usuarios/login', { body: { usuario, password } });
  if (r.status !== 200) throw new Error(`login ${usuario}: ${r.status} ${JSON.stringify(r.raw)}`);
  return { token: r.body.token, user: r.body.user };
}

/** Consulta SQL en la base de PRUEBAS (55433). Nunca en la de desarrollo. */
export function sql(consulta) {
  // Por stdin: en Windows los argumentos con tildes no llegan en UTF-8.
  return execFileSync(PSQL, ['-h', 'localhost', '-p', '55433', '-U', 'postgres', '-d', 'jobsy_api', '-At', '-f', '-'],
    { input: consulta, encoding: 'utf8', env: { ...process.env, PGPASSWORD: 'postgres', PGCLIENTENCODING: 'UTF8' } }).trim();
}

const resultados = [];
export function registrar(id, descripcion, ok, detalle) {
  resultados.push({ id, descripcion, ok, detalle });
  console.log(`${ok ? 'CONFIRMADO' : 'NO REPRODUCIDO'} | ${id} | ${descripcion}\n    ${detalle}`);
}
export const resumen = () => resultados;
export const unico = () => Date.now().toString(36) + Math.floor(Math.random() * 1e4);
