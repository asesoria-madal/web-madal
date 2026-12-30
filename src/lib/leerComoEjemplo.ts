// Lee una factura tomando como ejemplo otra del mismo proveedor ya corregida en /portal/revision (Edurne, 2026-12-30).
// Las plantillas (plantillaLectura.ts) necesitan una etiqueta delante del dato; aquí basta con que las dos facturas tengan el
// mismo diseño: se busca en el ejemplo la línea donde está el valor corregido y, en la nueva, la línea igual con otras cifras.
// Sirve incluso si el PDF pega dos números («4300001282» + «1528»): lo que va pegado al valor se toma como fijo.
// Si el valor sale en varios sitios y no coinciden, no se propone nada.
export type Valores = { numero?: string | null; fecha?: string | null; total?: number | null };

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const lineasDe = (t: string) => String(t || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
const CIFRAS = /\d[\d.,/-]*/g;
const general = (s: string) => { let out = '', p = 0; for (const m of s.matchAll(CIFRAS)) { out += escRe(s.slice(p, m.index)) + '\\d[\\d.,/-]*'; p = m.index! + m[0].length; } return out + escRe(s.slice(p)); };
const letras = (s: string) => (s.match(/\p{L}/gu) || []).length;

// `formas`: cómo puede estar escrito el valor en el ejemplo, con la expresión que lo captura en la nueva.
function buscar(ejemplo: string[], nueva: string[], formas: { texto: string; re: string }[], pegado: boolean): string | null {
  const hallados = new Set<string>();
  for (const f of formas) for (let i = 0; i < ejemplo.length; i++) {
    const l = ejemplo[i];
    for (let k = l.indexOf(f.texto); k >= 0; k = l.indexOf(f.texto, k + 1)) {
      const antes = l.slice(0, k), despues = l.slice(k + f.texto.length);
      const izq = antes.match(/\d[\d.,/-]*$/)?.[0] || '';
      if ((izq && !pegado) || /^[.,]?\d/.test(despues)) continue;
      const re = new RegExp('^' + general(antes.slice(0, antes.length - izq.length)) + escRe(izq) + '(' + f.re + ')' + general(despues) + '$', 'i');
      // Una línea casi sin letras no identifica nada: tiene que coincidir también la anterior.
      const previa = letras(antes + despues) < 3 ? ejemplo[i - 1] : null;
      if (previa === undefined || (previa !== null && letras(previa) < 3)) continue;
      const reP = previa === null ? null : new RegExp('^' + general(previa) + '$', 'i');
      nueva.forEach((n, j) => { const m = re.exec(n); if (m && (!reP || (j > 0 && reP.test(nueva[j - 1])))) hallados.add(m[1]); });
    }
  }
  return hallados.size === 1 ? [...hallados][0] : null;
}

export function leerComoEjemplo(textoEjemplo: string, valores: Valores, textoNuevo: string): Valores {
  const e = lineasDe(textoEjemplo), n = lineasDe(textoNuevo), out: Valores = {};
  if (!e.length || !n.length) return out;
  const num = (valores.numero || '').trim();
  if (/\d/.test(num)) {
    const re = (num.match(/\d+|[^\d]+/g) || []).map((x) => (/^\d/.test(x) ? '\\d+' : escRe(x))).join('');
    const v = buscar(e, n, [{ texto: num, re }], num.length >= 3);
    // El mismo número que el ejemplo no es el número de factura, sino algo fijo (o es la misma factura).
    if (v && v.toUpperCase() !== num.toUpperCase()) out.numero = v;
  }
  if (typeof valores.total === 'number' && valores.total) {
    const [ent, dec] = Math.abs(valores.total).toFixed(2).split('.');
    const miles = (sep: string) => ent.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    const formas = [...new Set([`${miles('.')},${dec}`, `${ent},${dec}`])].map((texto) => ({ texto, re: '(?:\\d{1,3}(?:\\.\\d{3})+|\\d+),\\d{2}' }))
      .concat([...new Set([`${miles(',')}.${dec}`, `${ent}.${dec}`])].map((texto) => ({ texto, re: '(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}' })));
    for (const f of [formas.filter((x) => x.texto.at(-3) === ','), formas.filter((x) => x.texto.at(-3) === '.')]) {
      const v = out.total === undefined ? buscar(e, n, f, false) : null;
      if (v) out.total = Number(v.at(-3) === ',' ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, ''));
    }
  }
  if (valores.fecha) {
    const [a, m, d] = valores.fecha.slice(0, 10).split('-');
    for (const sep of ['/', '-', '.']) {
      const v = out.fecha ? null : buscar(e, n, [{ texto: [d, m, a].join(sep), re: `\\d{2}${escRe(sep)}\\d{2}${escRe(sep)}\\d{4}` }], false);
      if (v) { const [x, y, z] = v.split(sep); if (Number(y) >= 1 && Number(y) <= 12 && Number(x) <= 31) out.fecha = `${z}-${y}-${x}`; }
    }
  }
  return out;
}
