// Cálculo automático de importes en /portal/revision (Edurne, 2026-12-30): con la base y el % salen la cuota de IVA, la
// retención y el total; con el total y el % salen la base, la cuota y la retención.
// Regla: al escribir la base, el IVA o la retención, el total se cambia siempre (Edurne, 2026-12-30), aunque sea el leído de
// la factura; la pantalla avisa si no es el que se leyó. La base solo se calcula desde el total si estaba vacía o la había
// puesto el cálculo.
// «Auto» = lo ha puesto el cálculo, así que se puede volver a calcular.
export type LineaCalc = { base: number | null; pct: number | null; cuota: number | null; baseAuto?: boolean };
export type Importes = { lineas: LineaCalc[]; retPct: number | null; retCuota: number | null; total: number | null; totalAuto?: boolean; sinIva: boolean };
export type CampoImporte = 'base' | 'pct' | 'cuota' | 'retPct' | 'retCuota' | 'total' | 'sinIva';

const r2 = (n: number) => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;

// `campo` es lo que se acaba de tocar (en la línea `i`). `fin` = ha salido del campo: solo entonces se rellena el propio
// campo si se ha dejado vacío (mientras escribe, no, para poder borrar y volver a escribir).
export function recalcular(e: Importes, campo: CampoImporte, i = 0, fin = false): Importes {
  const s: Importes = { ...e, lineas: e.lineas.map((l) => ({ ...l })) };
  const l = s.lineas[i];
  if (campo === 'base' && l && !fin) l.baseAuto = false;
  if (campo === 'total' && !fin) s.totalAuto = false;
  const cuotaDe = (x: LineaCalc) => (s.sinIva ? 0 : x.cuota || 0);

  // 1. Del total a la base: si solo hay una línea sin base propia y el total es de la factura.
  const huecos = s.lineas.filter((x) => x.base === null || x.baseAuto);
  const h = huecos.length === 1 ? huecos[0] : null;
  const escribiendoBase = campo === 'base' && h === l && !fin;
  const desdeTotal = !!h && !escribiendoBase && s.total !== null && !s.totalAuto && (h.pct !== null || s.sinIva) && !(campo === 'cuota' && h === l);
  if (desdeTotal && h) {
    const otras = s.lineas.filter((x) => x !== h && x.base !== null);
    const ret = (s.retPct || 0) / 100, iva = s.sinIva ? 0 : (h.pct || 0) / 100;
    // Lo que queda para esta línea: total − lo que suman las otras con su IVA y su retención.
    const resto = (s.total as number) - otras.reduce((a, x) => a + (x.base as number) * (1 - ret) + cuotaDe(x), 0);
    h.base = r2(resto / (1 + iva - ret)); h.baseAuto = true;
    const bases = r2(s.lineas.reduce((a, x) => a + (x.base || 0), 0));
    if (s.retPct !== null) s.retCuota = r2(bases * ret);
    // La cuota absorbe el céntimo del redondeo, para que la suma dé exactamente el total.
    if (!s.sinIva) h.cuota = iva ? r2((s.total as number) - bases + (s.retCuota || 0) - otras.reduce((a, x) => a + cuotaDe(x), 0)) : 0;
    return s;
  }
  if (h && h.baseAuto && campo === 'total' && s.total === null) { h.base = null; h.cuota = null; if (s.retPct !== null) s.retCuota = null; return s; }

  // 2. De la base a la cuota de esa línea y a la retención.
  if (l && (campo === 'base' || campo === 'pct') && !fin && !s.sinIva) {
    if (l.base === null) l.cuota = null;
    else if (l.pct !== null) l.cuota = r2(l.base * l.pct / 100);
  }
  const conBase = s.lineas.filter((x) => x.base !== null);
  const bases = r2(conBase.reduce((a, x) => a + (x.base as number), 0));
  if (!fin && (campo === 'base' || campo === 'retPct')) {
    if (s.retPct !== null) s.retCuota = conBase.length ? r2(bases * s.retPct / 100) : null;
    else if (campo === 'retPct') s.retCuota = null;
  }

  // 3. Al total: siempre que se escribe otro importe; al salir de un campo, solo si está vacío o lo había puesto el cálculo.
  // Un total propio no se borra mientras falte la base o una cuota: puede hacer falta para calcular la base.
  const completas = conBase.length > 0 && conBase.every((x) => s.sinIva || x.cuota !== null);
  if (s.total === null || s.totalAuto ? !(campo === 'total' && !fin) : completas && campo !== 'total' && !fin) {
    s.total = completas ? r2(bases + conBase.reduce((a, x) => a + cuotaDe(x), 0) - (s.retCuota || 0)) : null;
    s.totalAuto = true;
  }
  return s;
}
