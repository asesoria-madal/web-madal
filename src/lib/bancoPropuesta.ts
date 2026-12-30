// Propuesta de asiento para cada movimiento de banco (/portal/bancos; Edurne, 2026-12-30). Sin nada de Supabase ni de Cegid.
//   verde   → factura encontrada (importe + nombre o número) o regla conocida
//   naranja → hay una idea, pero falta confirmarla
//   roja    → no se sabe qué es: falta la factura o decidir la cuenta
//   gris    → parece que ya está en Cegid (alguien lo metió a mano)
// Los importes van siempre con el signo del banco: un pago es negativo y un cobro, positivo. Un pendiente también: una factura
// recibida de 100 € está pendiente por -100, y un abono de un proveedor, por +100.
import { normal } from './bancoExtracto';
export type Linea = { cuenta: string; importe: number; registro?: string; numero?: string; fecha?: string; total?: number; nombre?: string; cuenta_nombre?: string };
export type Pendiente = { cuenta: string; nombre: string; registro: string; numero: string; fecha: string; importe: number };
export type Regla = { id: number; cliente_id: string | null; texto: string; signo: number | null; cuenta: string };
export type Mov = { id: number; fecha: string; concepto: string; importe: number };
export type AsientoBanco = { fecha: string; importe: number; registro: string };
export type Propuesta = { color: 'verde' | 'naranja' | 'roja' | 'gris'; motivo: string; lineas: Linea[]; registro?: string };
export type Contexto = { pendientes: Pendiente[]; reglas: Regla[]; digitos: number; propio: string; enCegid: AsientoBanco[] };

const cent = (n: number) => Math.round(n * 100);
const dias = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
const esTercero = (c: string) => /^(40|41|43|44|523|173)/.test(c);
export const completar = (c: string, digitos: number) => c.padEnd(digitos, '0');

// Reglas que valen para todas. cuenta: tres o cuatro cifras. seguro = verde sin más.
const GENERALES: { re: RegExp; signo: -1 | 1; cuenta: string; seguro: boolean; motivo: string }[] = [
  { re: /\b(COMISION(ES)?|COMISSIO(NS)?|COM MANTENIMIENTO|MANTENIMIENTO (DE )?(LA )?CUENTA|MANTENIMENT|CUOTA (DE )?TARJETA|SERVICIOS? BANCARIOS?|ADMINISTRACION (DE )?CUENTA)\b/, signo: -1, cuenta: '626', seguro: true, motivo: 'Comisión del banco' },
  { re: /\b(TGSS|SEGURIDAD SOCIAL|SEGURETAT SOCIAL|SEG SOCIAL|SEGUROS SOCIALES|TESORERIA GENERAL)\b/, signo: -1, cuenta: '476', seguro: false, motivo: 'Seguridad Social: la 476 si está contabilizada la nómina o la cuota; si no, la 642' },
  { re: /\b(AEAT|AGENCIA TRIBUTARIA|IMPUESTOS?|IMPOSTOS|HACIENDA|TRIBUTOS?|MODELO \d{3})\b/, signo: -1, cuenta: '4750', seguro: false, motivo: 'Impuesto: 4750 para el 303, 4751 para el 111 o el 115 y 473 para el 202' },
  { re: /\b(AEAT|AGENCIA TRIBUTARIA|DEVOLUCION(ES)? TRIBUTARIAS?)\b/, signo: 1, cuenta: '4700', seguro: false, motivo: 'Devolución de Hacienda' },
  { re: /\bNOMINA(S|ES)?\b/, signo: -1, cuenta: '465', seguro: false, motivo: 'Nómina' },
  { re: /\b(PRESTAMO|PRESTEC|HIPOTECA|LEASING)\b/, signo: -1, cuenta: '520', seguro: false, motivo: 'Cuota de préstamo: separa la parte de intereses en la 662' },
  { re: /\b(INTERES(ES|SOS)?)\b/, signo: -1, cuenta: '669', seguro: false, motivo: 'Intereses' },
  { re: /\b(INTERES(ES|SOS)?)\b/, signo: 1, cuenta: '769', seguro: false, motivo: 'Intereses a favor' },
  { re: /\b(CAPITAL SOCIAL|APORTACION|APORTACIO|CONSTITUCION|CONSTITUCIO|DESEMBOLSO)\b/, signo: 1, cuenta: '100', seguro: false, motivo: 'Aportación de capital' },
];

const VACIAS = new Set(('SL SLU SLP SA SAU SCP SCCL CB SOCIEDAD SOCIETAT LIMITADA ANONIMA UNIPERSONAL THE AND DEL DELS LAS LOS LES PER PARA CON AMB SERVICIOS SERVEIS SERVICES GRUPO GRUP GROUP ESPANA SPAIN IBERIA '
  + 'BARCELONA MADRID CATALUNYA COMPANY COMPANIA EMPRESA GENERAL GLOBAL TRANSFERENCIA RECIBO REBUT PAGO FACTURA STUDIO').split(' '));
const palabras = (nombre: string, propio: Set<string>) => normal(nombre).split(' ').filter((p) => p.length >= 4 && !VACIAS.has(p) && !propio.has(p));
// ¿Sale el nombre del tercero en el concepto? Vale con dos palabras, o con una si es la única o es larga. Los bancos cortan los
// nombres, así que una palabra del concepto de 5 letras o más vale si es el principio de la del nombre.
function saleNombre(concepto: string, nombre: string, propio: Set<string>): boolean {
  const ps = palabras(nombre, propio); if (!ps.length) return false;
  const cs = concepto.split(' ');
  const n = ps.filter((p) => cs.some((c) => c === p || (c.length >= 5 && p.startsWith(c)))).length;
  return n >= 2 || (n === 1 && (ps.length === 1 || ps.some((p) => p.length >= 7 && cs.includes(p))));
}
function saleNumero(concepto: string, numero: string): boolean {
  const n = normal(numero).replace(/ /g, ''); if (n.length < 3 || !/\d/.test(n)) return false;
  if (n.length >= 6) return concepto.replace(/ /g, '').includes(n);
  return new RegExp(`(^| )${normal(numero)}( |$)`).test(concepto);
}
// Facturas que suman justo el importe (hasta 14 pendientes). Devuelve la combinación solo si no hay dos distintas.
function combinacion(ps: Pendiente[], importe: number): Pendiente[] | null | 'varias' {
  const obj = cent(importe);
  if (ps.length > 1 && ps.reduce((s, p) => s + cent(p.importe), 0) === obj) return ps;
  const l = ps.slice(0, 14), ok: number[] = [];
  for (let m = 1; m < 1 << l.length && ok.length < 2; m++) { let s = 0; for (let i = 0; i < l.length; i++) if (m >> i & 1) s += cent(l[i].importe); if (s === obj) ok.push(m); }
  return ok.length === 1 ? l.filter((_, i) => ok[0] >> i & 1) : ok.length ? 'varias' : null;
}
const lineaDe = (p: Pendiente): Linea => ({ cuenta: p.cuenta, importe: p.importe, registro: p.registro, numero: p.numero, fecha: p.fecha, total: p.importe, nombre: p.nombre });
export const textoRegla = (concepto: string) => normal(concepto).split(' ').filter((p) => !/\d/.test(p)).slice(0, 5).join(' ');
const coincide = (r: Regla, m: Pick<Mov, 'importe'>, c: string) => (!r.signo || Math.sign(m.importe) === r.signo) && !!normal(r.texto) && ` ${c} `.includes(` ${normal(r.texto)} `);

export const entraEnRegla = (texto: string, signo: number, m: Pick<Mov, 'importe' | 'concepto'>) => coincide({ id: 0, cliente_id: null, texto, signo, cuenta: '' }, m, normal(m.concepto));

function una(m: Mov, ctx: Contexto, libres: Pendiente[], propio: Set<string>): Propuesta {
  const c = normal(m.concepto);
  // Un cargo paga pendientes negativos y un abono cobra positivos.
  const mios = libres.filter((p) => Math.sign(p.importe) === Math.sign(m.importe));
  // La más cercana en fecha; segura si es la única o la siguiente queda al menos 10 días más lejos (alquileres iguales cada mes).
  // Lo normal es pagar después de la factura: los días de una factura posterior al pago cuentan el triple.
  const lejos = (p: Pendiente) => dias(p.fecha, m.fecha) * (p.fecha > m.fecha ? 3 : 1);
  const cercana = (l: Pendiente[]) => { const o = [...l].sort((a, b) => lejos(a) - lejos(b)); return { p: o[0], segura: o.length === 1 || lejos(o[1]) - lejos(o[0]) >= 10 }; };
  const regla = ctx.reglas.filter((r) => coincide(r, m, c)).sort((a, b) => Number(!!b.cliente_id) - Number(!!a.cliente_id) || b.texto.length - a.texto.length)[0];
  const cuentaRegla = regla && completar(regla.cuenta, ctx.digitos);
  const suyo = (p: Pendiente) => (regla && esTercero(regla.cuenta) ? p.cuenta === cuentaRegla : saleNombre(c, p.nombre, propio));

  const conNumero = mios.filter((p) => cent(p.importe) === cent(m.importe) && saleNumero(c, p.numero));
  if (conNumero.length === 1) return { color: 'verde', motivo: 'Coinciden el importe y el número de factura', lineas: [lineaDe(conNumero[0])] };
  const delTercero = mios.filter(suyo);
  const exactas = delTercero.filter((p) => cent(p.importe) === cent(m.importe));
  if (exactas.length) {
    const { p, segura } = cercana(exactas);
    return { color: segura ? 'verde' : 'naranja', motivo: segura ? 'Coinciden el importe y el nombre' : `Hay ${exactas.length} facturas iguales de este proveedor o cliente: comprueba cuál es`, lineas: [lineaDe(p)] };
  }
  if (regla && !esTercero(regla.cuenta)) return { color: 'verde', motivo: `Regla guardada: «${regla.texto}»`, lineas: [{ cuenta: cuentaRegla, importe: m.importe }] };
  if (new Set(delTercero.map((p) => p.cuenta)).size === 1) {
    // Se cuentan también sus abonos (signo contrario): se suelen descontar del pago.
    const todas = libres.filter((p) => p.cuenta === delTercero[0].cuenta);
    const k = combinacion(todas, m.importe);
    if (k && k !== 'varias') return { color: 'verde', motivo: `Suma de ${k.length} documentos suyos`, lineas: k.map(lineaDe) };
    return { color: 'naranja', motivo: k ? 'Varias combinaciones de facturas suman este importe: elige cuáles' : 'Es de este proveedor o cliente, pero no cuadra con ninguna factura: pago parcial, a cuenta o falta una factura',
      lineas: [{ cuenta: delTercero[0].cuenta, importe: m.importe, nombre: delTercero[0].nombre }] };
  }
  if (regla) return { color: 'naranja', motivo: 'Es de este proveedor o cliente, pero no tiene ninguna factura pendiente', lineas: [{ cuenta: cuentaRegla, importe: m.importe }] };
  const g = GENERALES.find((x) => x.signo === Math.sign(m.importe) && x.re.test(c));
  if (g) return { color: g.seguro ? 'verde' : 'naranja', motivo: g.motivo, lineas: [{ cuenta: completar(g.cuenta, ctx.digitos), importe: m.importe }] };
  const iguales = mios.filter((p) => cent(p.importe) === cent(m.importe));
  if (iguales.length) return { color: 'naranja', motivo: iguales.length === 1 ? 'Solo coincide el importe: comprueba que es esta factura' : `Solo coincide el importe, y con ${iguales.length} facturas`, lineas: [lineaDe(cercana(iguales).p)] };
  return { color: 'roja', motivo: m.importe < 0 ? 'Sin factura ni regla' : 'Cobro sin identificar', lineas: [] };
}

// Todos los movimientos sin contabilizar, de más antiguo a más nuevo. Dos vueltas: primero se reparten las facturas claras y luego,
// con lo que queda libre, lo dudoso; así un importe suelto no le quita la factura a su pago de verdad.
export function proponer(movs: Mov[], ctx: Contexto): Map<number, Propuesta> {
  const out = new Map<number, Propuesta>(), propio = new Set(normal(ctx.propio).split(' '));
  let libres = [...ctx.pendientes]; const enCegid = [...ctx.enCegid];
  const quitar = (p: Propuesta) => { const r = new Set(p.lineas.map((l) => l.registro && l.cuenta + l.registro).filter(Boolean)); if (r.size) libres = libres.filter((x) => !r.has(x.cuenta + x.registro)); };
  const orden = [...movs].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);
  for (const m of orden) {
    const i = enCegid.findIndex((a) => cent(a.importe) === cent(m.importe) && dias(a.fecha, m.fecha) <= 3);
    if (i >= 0) { const [a] = enCegid.splice(i, 1); out.set(m.id, { color: 'gris', motivo: `Parece que ya está en Cegid (asiento ${a.registro})`, lineas: [], registro: a.registro }); }
  }
  for (const m of orden) { if (out.has(m.id)) continue; const p = una(m, ctx, libres, propio); if (p.color === 'verde') { out.set(m.id, p); quitar(p); } }
  // Una factura pagada en dos veces (60 % y 40 %): dos movimientos sin aclarar que suman justo lo pendiente. Solo si no hay dos parejas posibles.
  const sueltos = orden.filter((m) => { if (out.has(m.id)) return false; const p = una(m, ctx, libres, propio); return p.color === 'roja' || p.motivo.startsWith('Solo coincide'); });
  for (const f of [...libres]) {
    const ps: [Mov, Mov][] = [];
    sueltos.forEach((a, i) => { for (const b of sueltos.slice(i + 1)) if (!out.has(a.id) && !out.has(b.id) && Math.sign(a.importe) === Math.sign(f.importe) && Math.sign(b.importe) === Math.sign(f.importe) && cent(a.importe) + cent(b.importe) === cent(f.importe)) ps.push([a, b]); });
    if (ps.length !== 1) continue;
    const [a, b] = ps[0]; for (const [m, otro] of [[a, b], [b, a]]) out.set(m.id, { color: 'naranja', motivo: `Puede ser un pago parcial: con el del ${otro.fecha.slice(0, 10).split('-').reverse().join('-')} suma justo esta factura`, lineas: [{ ...lineaDe(f), importe: m.importe }] });
    libres = libres.filter((x) => x !== f);
  }
  for (const m of orden) { if (out.has(m.id)) continue; const p = una(m, ctx, libres, propio); out.set(m.id, p); quitar(p); }
  return out;
}
export const cuadran = (lineas: Linea[], importe: number) => lineas.length > 0 && lineas.reduce((s, l) => s + cent(l.importe), 0) === cent(importe);
