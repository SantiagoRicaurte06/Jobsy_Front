// Control minimo de Chrome headless por el protocolo DevTools (sin dependencias).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const FRONT = process.env.JOBSY_FRONT ?? 'http://localhost:4300';
const CHROME = process.env.JOBSY_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export async function abrir() {
  const perfil = path.join(os.tmpdir(), 'jobsy-chrome-' + Date.now());

  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${perfil}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let lista;
  for (let i = 0; i < 40 && !lista; i++) { await espera(250); lista = await fetch('http://localhost:9333/json').then((r) => r.json()).catch(() => null); }
  const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let n = 0; const pendientes = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pendientes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Page.enable'); await cdp('Runtime.enable');

  const evalua = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const p = {
    cdp, evalua,
    async ir(ruta, ms = 2500) { await cdp('Page.navigate', { url: FRONT + ruta }); await espera(ms); },
    url: () => evalua('location.pathname + location.search'),
    texto: (sel = 'body') => evalua(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? null`),
    async clic(sel, ms = 2000) { const ok = await evalua(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`); await espera(ms); return ok; },
    async clicTexto(texto, ms = 2000) { const ok = await evalua(`(() => { const e = [...document.querySelectorAll('a,button')].find((x) => x.innerText.trim().includes(${JSON.stringify(texto)})); if (!e) return false; e.click(); return true; })()`); await espera(ms); return ok; },
    async sesion(respuestaLogin) { await p.ir('/', 500); await evalua(`localStorage.setItem('jobsy_session', ${JSON.stringify(JSON.stringify(respuestaLogin))})`); },
    async salir() { await evalua('localStorage.clear()'); },
    async movil(ancho = 390, alto = 844) { await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 2, mobile: true }); },
    async escritorio() { await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false }); },
    async captura(archivo, completa = false) {
      const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: completa });
      fs.writeFileSync(archivo, Buffer.from(r.result.data, 'base64'));
    },
    /** Elementos más anchos que la ventana: indicio de desborde horizontal en móvil. */
    desborde: () => evalua(`(() => { const w = document.documentElement.clientWidth; return { ancho: w, scroll: document.documentElement.scrollWidth,
      culpables: [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > w + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 5).map((e) => e.tagName.toLowerCase() + '.' + [...e.classList].join('.')) }; })()`),
    async cerrar() { await cdp('Browser.close').catch(() => {}); ws.close(); proc.kill(); },
  };
  return p;
}
