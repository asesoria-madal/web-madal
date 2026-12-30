// Lectura de extractos de banco en Excel o CSV para /portal/bancos (Edurne, 2026-12-30). Sin nada de Supabase ni de Cegid.
// Cada banco pone las columnas a su manera: se busca la fila de títulos y se deduce qué es cada columna. Los títulos juntos son
// la «firma» del formato; con ella se guarda la plantilla (banco_plantillas), y el siguiente extracto de ese banco se lee solo,
// sea del cliente que sea. Si no se reconoce, la pantalla deja elegir las columnas a mano y guarda esa plantilla.
export type Columnas = { fecha: number; fechaValor: number | null; conceptos: number[]; importe: number | null; cargo: number | null; abono: number | null; saldo: number | null };
export type Movimiento = { fecha: string; fecha_valor: string | null; concepto: string; importe: number; saldo: number | null; orden: number; clave: string };
export type Celda = string | number | boolean | null | undefined;
export type Deteccion = { cabecera: number; firma: string; columnas: Columnas | null };

export const normal = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const cent = (n: number) => Math.round(n * 100);

// «1.234,56», «-1,234.56», «1234,5 €», «(12,00)», «12,00-» o un número de Excel.
export function leerImporte(v: Celda): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
  let t = String(v ?? '').replace(/[\s\u00a0€]|EUR/gi, '').replace(/[\u2212\u2013]/g, '-');
  if (!t) return null;
  const negativo = /^\(.*\)$/.test(t) || /^-|-$/.test(t);
  t = t.replace(/[()+-]/g, '');
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return null;
  const coma = t.lastIndexOf(','), punto = t.lastIndexOf('.');
  if (coma >= 0 && punto >= 0) t = coma > punto ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (coma >= 0) t = (t.match(/,/g) || []).length > 1 ? t.replace(/,/g, '') : t.replace(',', '.');
  // Solo puntos: «1.234» o «1.234.567» son miles a la española; «12.50» son decimales.
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round((negativo ? -n : n) * 100) / 100 : null;
}

// Fecha de Excel (número de serie) o texto, siempre día primero salvo AAAA-MM-DD. Devuelve AAAA-MM-DD.
export function leerFecha(v: Celda): string | null {
  let a = 0, m = 0, d = 0;
  if (typeof v === 'number') {
    if (v >= 20000101 && v <= 21001231) { a = Math.floor(v / 10000); m = Math.floor(v / 100) % 100; d = v % 100; }
    else if (v > 36000 && v < 74000) { const x = new Date(Math.floor(v - 25569) * 86400000); return x.toISOString().slice(0, 10); }
    else return null;
  } else {
    const t = String(v ?? '').trim();
    let r = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
    if (r) { a = +r[1]; m = +r[2]; d = +r[3]; }
    else if ((r = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?:\s.*)?$/))) { d = +r[1]; m = +r[2]; a = +r[3] < 100 ? 2000 + +r[3] : +r[3]; }
    else return null;
  }
  const x = new Date(Date.UTC(a, m - 1, d));
  return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null;
}

const ES = {
  valor: /\bVALOR\b/, fecha: /^(F|FEC|FECHA|DATA|DATE)\b/, saldo: /\b(SALDO|BALANCE)\b/,
  cargo: /\b(CARGOS?|DEBE|DEBITOS?|DEBITS?|PAGOS|SALIDAS|CARRECS?|DEURE|GASTOS)\b/, abono: /\b(ABONOS?|HABER|CREDITOS?|CREDITS?|INGRESOS|ENTRADAS|ABONAMENTS?|HAVER)\b/,
  importe: /\b(IMPORTE?S?|CANTIDAD|AMOUNT|QUANTITAT)\b/,
  concepto: /\b(CONCEPTOS?|CONCEPTES?|DESCRIPCION|DESCRIPCIO|MOVIMIENTOS?|MOVIMENTS?|OPERACION|OPERACIO|DETALLES?|MAS DATOS|MES DADES|OBSERVACIONES|OBSERVACIONS|REFERENCIAS?|BENEFICIARIO|ORDENANTE|COMENTARIOS?|INFORMACION|DESCRIPTION)\b/,
};
function columnasDe(titulos: string[]): Columnas | null {
  const c: Columnas = { fecha: -1, fechaValor: null, conceptos: [], importe: null, cargo: null, abono: null, saldo: null };
  titulos.forEach((t, i) => {
    if (!t) return;
    if (ES.fecha.test(t)) { if (ES.valor.test(t)) c.fechaValor ??= i; else if (c.fecha < 0) c.fecha = i; }
    else if (ES.saldo.test(t)) c.saldo ??= i;
    else if (ES.importe.test(t)) { if (ES.cargo.test(t)) c.cargo ??= i; else if (ES.abono.test(t)) c.abono ??= i; else c.importe ??= i; }
    else if (ES.concepto.test(t)) c.conceptos.push(i);
    else if (ES.cargo.test(t)) c.cargo ??= i;
    else if (ES.abono.test(t)) c.abono ??= i;
    else if (t === 'VALOR') c.fechaValor ??= i;
  });
  if (c.fecha < 0 && c.fechaValor !== null) { c.fecha = c.fechaValor; c.fechaValor = null; }
  if (c.importe !== null) { c.cargo = null; c.abono = null; }
  return c.fecha >= 0 && c.conceptos.length && (c.importe !== null || (c.cargo !== null && c.abono !== null)) ? c : null;
}
export const firmaDe = (fila: Celda[]) => (fila || []).map(normal).join('|').replace(/\|+$/, '');

// Busca la fila de títulos en las primeras 40. Si ninguna se entiende del todo, devuelve la que más se le parece, sin columnas.
export function detectar(filas: Celda[][]): Deteccion {
  let mejor = 0, puntos = 0;
  for (let i = 0; i < Math.min(filas.length, 40); i++) {
    const titulos = (filas[i] || []).map((x) => (typeof x === 'number' ? '' : normal(x)));
    const columnas = columnasDe(titulos);
    if (columnas) return { cabecera: i, firma: firmaDe(filas[i]), columnas };
    const p = titulos.filter((t) => t && t.length < 40 && Object.values(ES).some((r) => r.test(t))).length;
    if (p > puntos) { puntos = p; mejor = i; }
  }
  return { cabecera: mejor, firma: firmaDe(filas[mejor] || []), columnas: null };
}

// IBAN que aparezca antes de los movimientos (muchos bancos lo ponen arriba), para elegir sola la cuenta.
export function ibanDe(filas: Celda[][], cabecera: number): string | null {
  for (const f of filas.slice(0, cabecera + 1)) for (const c of f || []) {
    const m = String(c ?? '').replace(/[\s-]/g, '').toUpperCase().match(/ES\d{22}/);
    if (m) return m[0];
  }
  return null;
}

export type Lectura = { movimientos: Movimiento[]; avisos: string[]; saldoInicial: number | null; saldoFinal: number | null; cuadra: boolean | null };
export function leerMovimientos(filas: Celda[][], cabecera: number, c: Columnas): Lectura {
  const crudos: Omit<Movimiento, 'orden' | 'clave'>[] = [], avisos: string[] = [];
  let saltadas = 0;
  for (const f of filas.slice(cabecera + 1)) {
    if (!f || f.every((x) => x === null || x === undefined || String(x).trim() === '')) continue;
    const fecha = leerFecha(f[c.fecha]);
    let importe: number | null;
    if (c.importe !== null) importe = leerImporte(f[c.importe]);
    else {
      const cargo = c.cargo === null ? null : leerImporte(f[c.cargo]), abono = c.abono === null ? null : leerImporte(f[c.abono]);
      importe = cargo === null && abono === null ? null : Math.round(((abono ?? 0) - Math.abs(cargo ?? 0)) * 100) / 100;
    }
    if (!fecha || importe === null) { if (importe !== null || fecha) saltadas++; continue; }
    if (cent(importe) === 0) continue;
    const concepto = c.conceptos.map((i) => String(f[i] ?? '').replace(/\s+/g, ' ').trim()).filter((x, i, l) => x && l.indexOf(x) === i).join(' · ').slice(0, 300);
    crudos.push({ fecha, fecha_valor: c.fechaValor === null ? null : leerFecha(f[c.fechaValor]), concepto, importe, saldo: c.saldo === null ? null : leerImporte(f[c.saldo]) });
  }
  if (saltadas) avisos.push(`${saltadas} ${saltadas === 1 ? 'fila no se ha leído porque le falta' : 'filas no se han leído porque les falta'} la fecha o el importe.`);

  // Orden: los bancos listan de más nuevo a más viejo o al revés. Se elige el sentido en que encadenan los saldos y, si no hay
  // saldos, por las fechas.
  const saltos = (l: typeof crudos) => l.reduce((n, m, i) => n + (i && l[i - 1].saldo !== null && m.saldo !== null && cent(l[i - 1].saldo!) + cent(m.importe) !== cent(m.saldo) ? 1 : 0), 0);
  const alReves = [...crudos].reverse();
  const conSaldo = crudos.length > 0 && crudos.every((m) => m.saldo !== null);
  const directo = conSaldo ? saltos(crudos) : 0, inverso = conSaldo ? saltos(alReves) : 0;
  const invertir = conSaldo && directo !== inverso ? inverso < directo : crudos.length > 1 && crudos[0].fecha > crudos[crudos.length - 1].fecha;
  const lista = invertir ? alReves : crudos;

  // Clave para no repetir movimientos al subir extractos que se solapan: fecha, importe, saldo y concepto, y el número de orden
  // entre los que son idénticos (dos comisiones iguales el mismo día son dos movimientos).
  const vistos = new Map<string, number>();
  const movimientos = lista.map((m, i) => {
    const k = [m.fecha, cent(m.importe), m.saldo === null ? '' : cent(m.saldo), normal(m.concepto)].join('|');
    const n = (vistos.get(k) || 0) + 1; vistos.set(k, n);
    return { ...m, orden: i + 1, clave: `${k}|${n}` };
  });
  const fallos = conSaldo ? Math.min(directo, inverso) : 0;
  if (fallos) avisos.push(`El saldo no encadena en ${fallos} ${fallos === 1 ? 'punto' : 'puntos'}: puede faltar algún movimiento o estar mal elegida una columna.`);
  if (movimientos.length && !conSaldo) avisos.push('Este extracto no trae el saldo de cada movimiento: no se puede comprobar que esté completo.');
  const u = movimientos[movimientos.length - 1];
  return { movimientos, avisos, cuadra: conSaldo ? fallos === 0 : null,
    saldoInicial: conSaldo ? Math.round((movimientos[0].saldo! - movimientos[0].importe) * 100) / 100 : null, saldoFinal: conSaldo ? u.saldo : null };
}

// Archivo → filas de la hoja que tenga los movimientos. Vale .xlsx, .xls (también el que en realidad es una página web, que varios
// bancos dan con esa extensión) y .csv. Los textos no se convierten: «1.234,56» se interpreta arriba, a la española.
export async function abrirExtracto(datos: ArrayBuffer): Promise<Celda[][]> {
  const XLSX = await import('xlsx');
  const b = new Uint8Array(datos);
  const binario = (b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf) || b[0] === 0x09;
  if (b[0] === 0x25 && b[1] === 0x50) throw new Error('Es un PDF. Pide al cliente el Excel: en la web del banco suele salir como «Descargar en Excel».');
  let libro;
  if (binario) libro = XLSX.read(b, { type: 'array', cellDates: false });
  else {
    let texto: string;
    try { texto = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { texto = new TextDecoder('windows-1252').decode(b); }
    libro = XLSX.read(texto, { type: 'string', raw: true });
  }
  const hojas = libro.SheetNames.map((n) => XLSX.utils.sheet_to_json(libro.Sheets[n], { header: 1, raw: true, defval: null, blankrows: true }) as Celda[][]).filter((h) => h.length);
  if (!hojas.length) throw new Error('El archivo está vacío.');
  return hojas.find((h) => detectar(h).columnas) || hojas.sort((x, y) => y.length - x.length)[0];
}
