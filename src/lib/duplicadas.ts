// Comparación aproximada de dos facturas para detectar duplicadas (Edurne, 2026-12-20: «se tienen que pillar por el
// número de factura, fechas o importes, aunque no sean exactos, sino que se parezcan o que coincidan en dos campos
// mínimo»). Antes (2026-11-27) solo contaba el mismo número normalizado con el mismo NIF o el mismo importe exacto.
// Copia de n8n-workflows/workflows/duplicadas-facturas.js (con tipos). Se usa también en el nodo "Contabilizar" de «Contabilizar en Cegid» (se monta con
// `node workflows/montar-concepto-duplicadas.cjs`) y web/src/lib/duplicadas.ts (pantalla /portal/revision).
// Si se cambia, cambiar los dos.
//
// Criterios:
//  - número parecido: igual normalizado (mayúsculas, bloques de letras y cifras sin signos ni ceros a la izquierda:
//    F-0012 = F12 = f 12), mismas cifras sin las letras (3 o más), uno acaba en el otro (4 cifras o más:
//    2026/000123 y 123... no, 0123 y 2026-0123 sí) o una sola letra o cifra distinta (5 caracteres o más,
//    típico de una mala lectura);
//  - fecha cercana: 5 días o menos;
//  - importe parecido: diferencia del 2 % o menos (como mínimo 2 céntimos); exacto si difiere 1 céntimo o menos.
// Decisión (veredicto):
//  - mismo NIF y al menos dos de los tres: «Duplicada» si el número es igual y el importe exacto; si no, «Posible duplicada»;
//  - otro NIF: «Posible duplicada» solo si el número se parece y además la fecha o el importe. Con otro NIF, fecha e
//    importe solos no bastan: dos proveedores distintos pueden facturar lo mismo el mismo día.
export const normNum = (s?: string | null) => (String(s || '').toUpperCase().match(/[A-Z]+|\d+/g) || []).map((t) => t.replace(/^0+(?=\d)/, '')).join('·');
export const normNif = (s?: string | null) => String(s || '').toUpperCase().replace(/[\s-]/g, '');
const cifras = (s?: string | null) => String(s || '').replace(/\D/g, '').replace(/^0+/, '');
function unaDistinta(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, dif = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++dif > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return dif + (a.length - i) + (b.length - j) <= 1;
}
export function numeroParecido(a?: string | null, b?: string | null): { parecido: boolean; igual: boolean } {
  const na = normNum(a), nb = normNum(b);
  if (!na || !nb) return { parecido: false, igual: false };
  if (na === nb) return { parecido: true, igual: true };
  const ca = cifras(a), cb = cifras(b);
  if (ca && ca === cb && ca.length >= 3) return { parecido: true, igual: false };
  if (ca.length >= 4 && cb.length >= 4 && (ca.endsWith(cb) || cb.endsWith(ca))) return { parecido: true, igual: false };
  const sa = na.replace(/·/g, ''), sb = nb.replace(/·/g, '');
  if (Math.min(sa.length, sb.length) >= 5 && unaDistinta(sa, sb)) return { parecido: true, igual: false };
  return { parecido: false, igual: false };
}
// Fecha en AAAA-MM-DD, AAAAMMDD (número o texto) o ISO; devuelve días desde 1970 o null.
function dia(v: unknown): number | null {
  const m = String(v ?? '').match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null;
}
// fechasA y fechasB: listas (la de la factura y la contable, por ejemplo); vale la pareja más cercana.
export function fechaCercana(fechasA: unknown[], fechasB: unknown[]): boolean {
  const a = fechasA.map(dia).filter((x): x is number => x !== null), b = fechasB.map(dia).filter((x): x is number => x !== null);
  return a.some((x) => b.some((y) => Math.abs(x - y) <= 5));
}
export function importeParecido(a: unknown, b: unknown): { parecido: boolean; exacto: boolean } {
  if (typeof a !== 'number' || typeof b !== 'number' || !isFinite(a) || !isFinite(b)) return { parecido: false, exacto: false };
  const x = Math.abs(a), y = Math.abs(b), d = Math.abs(x - y);
  return { parecido: d <= Math.max(0.02, Math.max(x, y) * 0.02), exacto: d <= 0.01 };
}
// a y b: { numero, nif, fechas: [..], total }. Devuelve null si no se parecen, o { segura, coincide: [...] }.
export type FacturaComparable = { numero?: string | null; nif?: string | null; fechas?: unknown[]; total?: number | null };
export function compararFacturas(a: FacturaComparable, b: FacturaComparable): { segura: boolean; mismoNif: boolean; coincide: string[] } | null {
  const n = numeroParecido(a.numero, b.numero);
  const f = fechaCercana(a.fechas || [], b.fechas || []);
  const i = importeParecido(a.total, b.total);
  const coincide = [n.igual ? 'mismo número' : n.parecido && 'número parecido', f && 'fecha cercana', i.exacto ? 'mismo importe' : i.parecido && 'importe parecido'].filter(Boolean) as string[];
  const mismoNif = !!normNif(a.nif) && normNif(a.nif) === normNif(b.nif);
  if (mismoNif ? coincide.length < 2 : !(n.parecido && (f || i.parecido))) return null;
  return { segura: mismoNif && n.igual && i.exacto, mismoNif, coincide };
}
