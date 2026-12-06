// Plantilla de lectura de un proveedor a partir de una factura ya corregida en /portal/revision (Edurne, 2026-12-06:
// «Guardar como plantilla de este proveedor»). Se guarda en `lectura_plantillas` (una fila por NIF) y n8n
// («Lectura de facturas», lector-facturas.js) relee con ella las siguientes facturas de ese NIF:
//   - nombre: el nombre corregido del proveedor (o del cliente, en emitidas);
//   - numero: regex con un grupo que captura el número: la etiqueta que lo precede en el texto + la forma del
//     número (las cifras se generalizan: «E2026/17553» -> E\d+\/\d+). Solo se guarda si, aplicada al texto como
//     hace el lector, encuentra exactamente ese número;
//   - fecha y total: regex de la etiqueta que precede a la fecha o al total corregidos (el lector toma la fecha
//     más cercana a la etiqueta y el mayor importe detrás de ella).
// Lo que no se puede deducir (el valor no aparece tal cual en el texto, o no lleva etiqueta) no se guarda, y en la
// plantilla se conserva lo que hubiera de antes.

export type Plantilla = { nombre?: string; numero?: string; fecha?: string; total?: string };

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
// Texto como lo ve el lector: sin retornos de carro y con los espacios seguidos reducidos a uno.
const normal = (t: string) => String(t || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ');

// Etiqueta que precede a una posición: las palabras justo antes en la misma línea (como mucho 3, solo letras y signos
// de abreviatura: «Nº factura», «Fecha de emisión», «TOTAL»). Si el valor empieza la línea, vale la línea anterior
// solo si es corta (la etiqueta sola encima del valor), no una fila de cabecera de tabla. Sin palabras así, null.
const PALABRA = /^[A-Za-zÀ-ÿºª°.'’]+$/u;
function etiqueta(t: string, pos: number): string | null {
  const ini = t.lastIndexOf('\n', pos - 1) + 1;
  let antes = t.slice(ini, pos);
  if (!antes.trim()) {
    const iniPrev = t.lastIndexOf('\n', ini - 2) + 1;
    antes = t.slice(iniPrev, ini - 1);
    if (antes.trim().split(/\s+/).length > 3) return null;
  }
  const palabras = antes.replace(/[\s:#\-–=]+$/u, '').split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (let k = palabras.length - 1; k >= 0 && out.length < 3; k--) { if (!PALABRA.test(palabras[k])) break; out.unshift(palabras[k]); }
  const e = out.join(' ');
  if (!/[a-záéíóúñç]{2}/i.test(e)) return null;
  return e;
}
const reEtiqueta = (e: string) => e.split(' ').map(escRe).join('\\s*');

function plantillaNumero(t: string, numero: string): string | undefined {
  const pos = t.toUpperCase().indexOf(numero.toUpperCase());
  if (pos < 0) return undefined;
  const e = etiqueta(t, pos);
  if (!e) return undefined;
  const forma = (numero.match(/\d+|[A-Za-z]+|[^A-Za-z\d]/g) || []).map((x) => (/^\d+$/.test(x) ? '\\d+' : escRe(x))).join('');
  const re = reEtiqueta(e) + '\\s*[:.#º°]*\\s*\\n?\\s*(' + forma + ')';
  // Comprobación como el lector: el primer valor con alguna cifra tiene que ser el número corregido.
  try {
    const r = new RegExp(re, 'gi');
    let m: RegExpExecArray | null;
    while ((m = r.exec(t))) {
      const v = m[1].replace(/[.:]$/, '');
      if (/\d/.test(v)) return v.toUpperCase() === numero.toUpperCase() ? re : undefined;
      r.lastIndex = m.index + 1;
    }
  } catch { /* regex no válida */ }
  return undefined;
}

// Formas habituales de escribir una fecha ISO en una factura.
function formasFecha(iso: string): string[] {
  const [a, m, d] = iso.slice(0, 10).split('-');
  if (!a || !m || !d) return [];
  const dd = String(Number(d)), mm = String(Number(m)), aa = a.slice(2);
  const out = new Set<string>();
  for (const sep of ['/', '-', '.']) for (const [x, y] of [[d, m], [dd, mm], [d, mm], [dd, m]]) for (const año of [a, aa]) out.add(`${x}${sep}${y}${sep}${año}`);
  out.add(`${a}-${m}-${d}`); out.add(`${a}/${m}/${d}`);
  return [...out];
}

function plantillaFecha(t: string, iso: string): string | undefined {
  for (const f of formasFecha(iso)) {
    const re = new RegExp('(^|[^\\d])' + escRe(f) + '(?!\\d)');
    const m = re.exec(t);
    if (!m) continue;
    const pos = m.index + m[1].length;
    const e = etiqueta(t, pos);
    if (!e) continue;
    const r = reEtiqueta(e);
    // El lector usa la primera aparición de la etiqueta: tiene que estar cerca de la fecha (menos de 160 caracteres).
    const p = new RegExp(r, 'i').exec(t);
    if (p && pos - (p.index + p[0].length) >= 0 && pos - (p.index + p[0].length) <= 160) return r;
  }
  return undefined;
}

// Formas de escribir un importe: 1.234,56 · 1234,56 · 1,234.56 · 1234.56 (con y sin signo menos).
function formasImporte(n: number): string[] {
  const abs = Math.abs(n);
  const [ent, dec] = abs.toFixed(2).split('.');
  const miles = (s: string, sep: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return [`${miles(ent, '.')},${dec}`, `${ent},${dec}`, `${miles(ent, ',')}.${dec}`, `${ent}.${dec}`];
}

function plantillaTotal(t: string, total: number): string | undefined {
  const EXCLUIR = /energ|base|iva|vat|potencia|parcial|subtotal|consumo|bruto|excluding|net\b|neto/i;
  for (const f of formasImporte(total)) {
    const re = new RegExp('(^|[^\\d.,])' + escRe(f) + '(?![\\d])', 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const pos = m.index + m[1].length;
      const e = etiqueta(t, pos);
      if (e && !EXCLUIR.test(e)) return reEtiqueta(e);
    }
  }
  return undefined;
}

export function deducirPlantilla(texto: string, d: { nombre?: string | null; numero?: string | null; fecha?: string | null; total?: number | null }): Plantilla {
  const t = normal(texto);
  const out: Plantilla = {};
  if (d.nombre) out.nombre = d.nombre.trim().slice(0, 90);
  if (!t.trim()) return out;
  if (d.numero) { const r = plantillaNumero(t, d.numero.trim()); if (r) out.numero = r; }
  if (d.fecha) { const r = plantillaFecha(t, d.fecha); if (r) out.fecha = r; }
  if (typeof d.total === 'number' && d.total) { const r = plantillaTotal(t, d.total); if (r) out.total = r; }
  return out;
}
