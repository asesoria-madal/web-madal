import type { APIRoute } from 'astro';
import { PDFDocument } from 'pdf-lib';

export const prerender = false;

// Rellena los formularios oficiales de la TGSS para que un cliente pase a nuestra autorización RED
// (Edurne, 2026-11-30):
//   - fr103: «Autorización para actuar en representación de un afiliado (NAF) en el ámbito del Sistema RED»,
//     para el número de afiliación de un autónomo;
//   - fr10: «Autorización para actuar en representación de un código de cuenta de cotización (CCC)»,
//     para el CCC de una SL o de un autónomo con trabajadores.
// Los firma Hugo dos veces: como representante del cliente (con el apoderamiento) y como usuario
// principal de la autorización. Lo llama el workflow de n8n «Apoderamientos y RED» cuando se marca
// «Apoderamiento Seguridad Social» en la Empresa de HubSpot, y guarda el PDF en 0-documentos.
//
// Igual que documentos-alta: no lee ni guarda nada, rellena con lo que recibe; por eso no lleva clave.
// Las plantillas son los PDF oficiales en blanco (versión 09-2020), servidos desde /docs-red/.
const TAMANO_MAXIMO = 10_000;
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const requestLog = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (requestLog.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  requestLog.set(ip, recent);
  return recent.length > RATE_LIMIT_MAX;
}
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

type Datos = Record<string, unknown>;
const txt = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const cifras = (v: unknown) => txt(v, 40).replace(/\D/g, '');
const doc = (v: unknown) => txt(v, 20).toUpperCase().replace(/[\s.-]/g, '');
// Móvil español de 9 cifras (el campo del formulario solo admite 9): se quita el prefijo 34.
const movil = (v: unknown) => { const c = cifras(v); return c.length === 11 && c.startsWith('34') ? c.slice(2) : c.slice(-9); };
// Mismo criterio que documentos-alta: las fuentes estándar solo cubren WinAnsi.
const EXTRA: Record<string, string> = { ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i' };
const winAnsi = (s: string) =>
  [...s.replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"')]
    .map((c) => (/[\x20-\x7E -ÿ€]/.test(c) ? c : (EXTRA[c] ?? c.normalize('NFD').replace(/[̀-ͯ]/g, ''))))
    .filter((c) => /^[\x20-\x7E -ÿ€]*$/.test(c))
    .join('');
function fechaHoy() {
  return new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
}

const plantillas: Record<string, Uint8Array> = {};
async function plantilla(origen: string, archivo: string) {
  if (!plantillas[archivo]) {
    const r = await fetch(new URL(`/docs-red/${archivo}`, origen));
    if (!r.ok) throw new Error(`No se pudo descargar ${archivo} (${r.status})`);
    plantillas[archivo] = new Uint8Array(await r.arrayBuffer());
  }
  return PDFDocument.load(plantillas[archivo]);
}

async function rellenar(origen: string, b: Datos) {
  const tipo = b.tipo === 'fr10' ? 'fr10' : 'fr103';
  const aut = (b.autorizacion ?? {}) as Datos;
  const rep = (b.representante ?? {}) as Datos;
  const numero = cifras(aut.numero);
  const titular = txt(aut.titular, 150).toUpperCase();
  const nifTitular = doc(aut.nif);
  const provincial = txt(b.provincial, 60) || 'Barcelona';
  const lugar = txt(b.lugar, 60) || 'Barcelona';
  const repNombre = txt(rep.nombre, 150).toUpperCase();
  const repNif = doc(rep.nif);
  const fecha = fechaHoy();
  if (!numero || !titular || !nifTitular || !repNombre || !repNif) throw new Error('faltan datos de la autorización o del representante');

  const pdf = await plantilla(origen, tipo === 'fr10' ? 'FR10.pdf' : 'FR103.pdf');
  const form = pdf.getForm();
  const poner = (campo: string, valor: string) => {
    if (!valor) return;
    const c = form.getTextField(campo);
    const max = c.getMaxLength();
    c.setText(winAnsi(max ? valor.slice(0, max) : valor));
  };

  if (tipo === 'fr103') {
    const a = (b.afiliado ?? {}) as Datos;
    const nombre = txt(a.nombre, 150).toUpperCase();
    const naf = cifras(a.naf);
    if (!nombre || !naf) throw new Error('faltan el nombre o el número de afiliación');
    poner('NOMBRE', nombre);
    poner('NAF', naf);
    poner('NIF', doc(a.nif));
    poner('CORREO ELECTRÓNICO', txt(a.email, 120));
    poner('TELEFONO MOVIL', movil(a.movil));
    poner('NOMBRE REPRESENTANTE', repNombre);
    poner('nif representante', repNif);
    poner('TGSS', numero);
    poner('RAZON SOCIAL', titular);
    poner('NAF3', nifTitular); // en la plantilla oficial, el NIF de la autorización se llama «NAF3»
    poner('DIRECCIÓN PROVINCIAL', provincial.toUpperCase());
    poner('LUGAR', lugar); poner('FECHA1', fecha); poner('LUGAR2', lugar); poner('FECHA2', fecha);
    poner('FIRMA', repNombre); poner('nombrefirma', repNombre);
    return { pdf: await pdf.save(), nombre: `FR.103 asignacion NAF RED - ${nombre}.pdf` };
  }

  const e = (b.empresa ?? {}) as Datos;
  const razon = txt(e.razon, 150).toUpperCase();
  // CCC: 11 cifras (provincia + número + control) o 15 con el régimen delante (0111 = régimen general).
  const c = cifras(e.ccc);
  if (!razon || !(c.length === 11 || c.length === 15)) throw new Error('faltan la razón social o el CCC (11 o 15 cifras)');
  const [regimen, prov, num] = c.length === 15 ? [c.slice(0, 4), c.slice(4, 6), c.slice(6)] : ['0111', c.slice(0, 2), c.slice(2)];
  poner('RAZON SOCIAL', razon);
  poner('CODIGOA', regimen); poner('CODIGOB', prov); poner('CODIGOC', num);
  poner('NIF', doc(e.nif));
  poner('CORREO ELECTRÓNICO', txt(e.email, 120));
  poner('TELEFONO MOVIL', movil(e.movil));
  poner('RAZON SOCIAL REPRESENTANTE', repNombre);
  poner('NIF REPRESENTANTE', repNif);
  poner('AUTORIZA', numero);
  poner('RAZON SOCIAL AUTORIZACIÓN', titular);
  poner('NIF AUTORIZACIÓN', nifTitular);
  poner('TGSS', provincial.toUpperCase());
  poner('LUGAR', lugar); poner('FECHA1', fecha); poner('LUGARb', lugar); poner('FECHA1b', fecha);
  poner('FIRMA', repNombre); poner('FIRMAb', repNombre);
  // La segunda hoja (anexo para más CCC) se deja en blanco: no se usa.
  return { pdf: await pdf.save(), nombre: `FR.10 asignacion CCC RED - ${razon}.pdf` };
}

export const POST: APIRoute = async ({ request, clientAddress, url }) => {
  if (isRateLimited(clientAddress)) return json({ error: 'Demasiadas peticiones' }, 429);
  const cuerpo = await request.text();
  if (cuerpo.length > TAMANO_MAXIMO) return json({ error: 'Demasiados datos' }, 413);
  let b: Datos;
  try { b = JSON.parse(cuerpo); } catch { return json({ error: 'JSON inválido' }, 400); }
  if (typeof b !== 'object' || b === null) return json({ error: 'Datos no válidos' }, 400);
  try {
    const r = await rellenar(url.origin, b);
    return json({ nombre: r.nombre, pdf: Buffer.from(r.pdf).toString('base64') });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
};
