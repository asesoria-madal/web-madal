// Tablero «La situación de tu empresa» (Edurne, 2026-12-30): gráficos de la pestaña Informes del área de clientes.
// Los datos llegan de n8n («Informes del portal», informe=tablero; n8n-workflows/workflows/tablero-cliente-calculo.js) en listas de
// 12 meses, así que el filtro por mes o trimestre se hace aquí, sin volver a pedir nada. Textos: ui.ts, bloque `tablero`.
type Fila = { nombre: string; meses: number[] };
type Gasto = Fila & { cuenta: string; ant: number[] | null; quien: Fila[] };
export type DatosTablero = {
  tipo: 'sl' | 'autonomo'; anio: number; hasta: number; hayDatos: boolean;
  ingresos: number[]; gastosMes: number[]; inversiones: number[]; ant: { ingresos: number[]; gastos: number[] } | null;
  gastos: Gasto[]; clientes: Fila[]; proveedores: Fila[];
  banco: (number | null)[] | null; bancoHasta: number | null; cobrar: number | null; pagar: number | null;
  hacienda: { iva: number; retenciones: number; ss: number; isAnterior: number; pagosCuenta: number } | null;
};
/* eslint-disable @typescript-eslint/no-explicit-any */
type Textos = any;

// Impuesto sobre Sociedades: los tipos del artículo modelo-200-impuesto-sociedades (verificados allí). [hasta 50.000 €, resto, de 1 a 10 M€]
const TIPOS_IS: Record<number, [number, number, number]> = { 2025: [0.21, 0.22, 0.24], 2026: [0.19, 0.21, 0.23], 2027: [0.17, 0.20, 0.22] };
export function impuestoSociedades(beneficio: number, ventas: number, anio: number): number {
  if (beneficio <= 0) return 0;
  const t = TIPOS_IS[Math.min(2027, Math.max(2025, anio))];
  if (ventas >= 10_000_000) return beneficio * 0.25;
  if (ventas >= 1_000_000) return beneficio * t[2];
  return Math.min(beneficio, 50_000) * t[0] + Math.max(0, beneficio - 50_000) * t[1];
}

// Grupos de gasto de los autónomos en Cegid -> la misma explicación que la cuenta de una sociedad.
const GRUPO: Record<string, string> = { '01': '600', '03': '600', '04': '640', '08': 'ss', '10': '649', '11': 'dietas', '12': '621', '13': '622', '14': '623', '15': '628', '16': '628', '17': '625', '18': '629', '20': '631', '21': '662', '27': '629' };
const FIJAS_SL = /^(621|625|640|642|662)/, FIJAS_AUT = ['04', '08', '12', '17'];
const esAmortizacion = (g: Gasto, sl: boolean) => (sl ? g.cuenta.startsWith('68') : g.cuenta === '22' || g.cuenta === '23');
const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Gasto fijo al mes: cuentas fijas por naturaleza y proveedores que se repiten (3 meses o más y al menos el 60 % desde
 *  que aparecen). Las compras (60, o grupos 01 a 03) no: dependen de lo que se vende. */
export function gastosFijos(d: DatosTablero, ini: number, fin: number): { fijo: number; variable: number; filas: { nombre: string; mes: number }[] } | null {
  const n = fin - ini + 1; if (n < 3) return null;
  const sl = d.tipo === 'sl', filas: { nombre: string; mes: number }[] = []; let total = 0;
  for (const g of d.gastos) {
    if (esAmortizacion(g, sl)) continue;
    const t = suma(g.meses.slice(ini, fin + 1)); total += t;
    if (sl ? FIJAS_SL.test(g.cuenta) : FIJAS_AUT.includes(g.cuenta)) { if (t > 0) filas.push({ nombre: g.nombre, mes: t / n }); continue; }
    if (sl ? g.cuenta.startsWith('60') : ['01', '02', '03'].includes(g.cuenta)) continue;
    for (const q of g.quien) {
      const xs = q.meses.slice(ini, fin + 1), primero = xs.findIndex((v) => v > 0), veces = xs.filter((v) => v > 0).length;
      if (veces >= 3 && veces / (xs.length - primero) >= 0.6) filas.push({ nombre: q.nombre, mes: suma(xs) / n });
    }
  }
  filas.sort((a, b) => b.mes - a.mes);
  const fijo = suma(filas.map((f) => f.mes));
  return { fijo, variable: Math.max(0, total / n - fijo), filas };
}

/** Previsión a 31 de diciembre: lo real hasta el último mes con facturas y la media mensual para los que faltan. */
export function prevision(d: DatosTablero, ini: number, fin: number) {
  // El mes en curso solo cuenta como completo si ya ha terminado; si no, se estima como los que faltan (o se deja lo real si es más).
  const enCurso = Math.floor(d.hasta / 100) % 100 - 1, dia = d.hasta % 100;
  const finMes = new Date(d.anio, enCurso + 1, 0).getDate(), cerrado = Math.min(fin, dia === finMes ? enCurso : enCurso - 1);
  const n = cerrado - ini + 1; if (n < 3 || cerrado >= 11) return null;
  const cierre = (xs: number[]) => { const media = suma(xs.slice(ini, cerrado + 1)) / n; return suma(xs.slice(0, cerrado + 1)) + xs.slice(cerrado + 1).reduce((s, v) => s + Math.max(v, media), 0); };
  const ingresos = cierre(d.ingresos), gastos = cierre(d.gastosMes), beneficio = ingresos - gastos;
  return { ingresos, gastos, beneficio, impuesto: d.tipo === 'sl' ? impuestoSociedades(beneficio, ingresos, d.anio) : null, meses: n };
}

/** Gastos raros del mes `m`: cuentas muy por encima de su media y de su mes más alto hasta entonces, y proveedores nuevos con
 *  importe alto. Lo que sube solo por un proveedor nuevo sale una vez, como proveedor nuevo. */
export function gastosRaros(d: DatosTablero, ini: number, m: number) {
  const out: { tipo: 'sube' | 'nuevo'; nombre: string; importe: number; pct?: number; media?: number }[] = [];
  if (m - ini < 3) return out;
  const nuevos = d.proveedores.filter((p) => !p.meses.slice(0, m).some(Boolean) && p.meses[m] >= Math.max(300, d.gastosMes[m] * 0.1));
  for (const g of d.gastos) {
    if (esAmortizacion(g, d.tipo === 'sl')) continue;
    const antes = g.meses.slice(ini, m), media = suma(antes) / antes.length, v = g.meses[m] - suma(g.quien.filter((q) => nuevos.some((p) => p.nombre === q.nombre)).map((q) => q.meses[m]));
    if (antes.filter((x) => x > 0).length >= 3 && media > 0 && v - media >= 50 && v >= media * 1.4 && v >= Math.max(...antes) * 1.15) out.push({ tipo: 'sube', nombre: g.nombre, importe: v, media, pct: v / media - 1 });
  }
  for (const p of nuevos) out.push({ tipo: 'nuevo', nombre: p.nombre, importe: p.meses[m] });
  return out.sort((a, b) => (b.importe - (b.media || 0)) - (a.importe - (a.media || 0))).slice(0, 4);
}

const NS = 'http://www.w3.org/2000/svg';
let observador: ResizeObserver | null = null;

export function pintarTablero(raiz: HTMLElement, d: DatosTablero, T: Textos, locale: string, opciones: { empresa: string; anios: number[]; cambiarAnio: (a: number) => void }) {
  observador?.disconnect();
  const sl = d.tipo === 'sl', ultimo = Math.floor(d.hasta / 100) % 100 - 1;
  const h = (tag: string, clase = '', texto = '') => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
  const s = (tag: string, at: Record<string, string | number>, texto = '') => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, String(at[k])); if (texto) e.textContent = texto; return e; };
  const tpl = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
  const nf = (v: number, dec: number) => v.toLocaleString(locale, { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' } as Intl.NumberFormatOptions).replace(/^-/, '−');
  const eur = (v: number) => nf(Math.round(v) || 0, 0) + '\u00a0€';
  const eur2 = (v: number) => nf(v, 2) + '\u00a0€';
  const pct = (v: number) => nf(Math.round(v * 100) || 0, 0) + '\u00a0%';
  const mesCorto = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 15).toLocaleDateString(locale, { month: 'short' }).replace('.', ''));
  const mesLargo = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 15).toLocaleDateString(locale, { month: 'long' }));
  const fecha = (n: number) => { const x = String(n); return x.slice(6, 8) + '-' + x.slice(4, 6) + '-' + x.slice(0, 4); };
  const beneficioMes = d.ingresos.map((v, i) => v - d.gastosMes[i]);
  // Tramo con actividad: del primer al último mes con algún ingreso o gasto.
  const hay = d.ingresos.map((v, i) => Boolean(v || d.gastosMes[i]));
  const ini = Math.max(0, hay.indexOf(true)), fin = Math.max(ini, hay.lastIndexOf(true));

  raiz.innerHTML = '';
  // ---- Cabecera: periodo e imprimir ----
  raiz.appendChild(h('p', 'tb-solo-impreso', `${opciones.empresa} · ${T.datosA} ${fecha(d.hasta)}`));
  const barra = h('div', 'tb-barra');
  const sel = (etiqueta: string, ops: [string, string][], valor: string, alCambiar: (v: string) => void) => {
    const l = h('label', '', etiqueta), x = document.createElement('select');
    for (const [v, t] of ops) { const o = document.createElement('option'); o.value = v; o.textContent = t; x.appendChild(o); }
    x.value = valor; x.addEventListener('change', () => alCambiar(x.value)); l.appendChild(x); barra.appendChild(l); return x;
  };
  if (opciones.anios.length > 1) sel(T.anio, opciones.anios.map((a) => [String(a), String(a)]), String(d.anio), (v) => opciones.cambiarAnio(Number(v)));
  const periodos: [string, string][] = [['anio', tpl(T.todoAnio, { y: d.anio })]];
  for (let q = 0; q * 3 <= ultimo; q++) periodos.push(['t' + q, tpl(T.trimestre, { n: q + 1 })]);
  for (let m = 0; m <= ultimo; m++) periodos.push(['m' + m, mesLargo[m].charAt(0).toUpperCase() + mesLargo[m].slice(1)]);
  let periodo = 'anio';
  const selPeriodo = sel(T.periodo, periodos, periodo, (v) => { periodo = v; pintar(); });
  const pdf = h('button', 'pf-descargar', T.pdf) as HTMLButtonElement; pdf.type = 'button';
  pdf.addEventListener('click', () => { document.body.classList.add('tb-imprimiendo'); dibujarGraficos(true); window.print(); setTimeout(() => { document.body.classList.remove('tb-imprimiendo'); dibujarGraficos(); }, 500); });
  barra.appendChild(pdf); raiz.appendChild(barra);

  if (!d.hayDatos) { raiz.appendChild(h('p', 'pf-estado', tpl(T.vacio, { y: d.anio }))); pdf.hidden = true; return; }

  const tip = h('div', 'tb-tip'); tip.hidden = true;
  const cuerpo = h('div', 'tb-cuerpo'); raiz.append(cuerpo, tip);
  const abiertos = new Set<string>(); let verTodos = false, enTabla = false;
  let cajaMeses: HTMLElement | null = null, cajaBanco: HTMLElement | null = null;

  const enRango = (i: number) => periodo === 'anio' ? true : periodo[0] === 't' ? Math.floor(i / 3) === Number(periodo.slice(1)) : i === Number(periodo.slice(1));
  const sp = (xs: number[]) => suma(xs.filter((_, i) => enRango(i)));

  function tarjeta(titulo: string, sub = '', clase = '') { const c = h('section', 'tb-card ' + clase); c.appendChild(h('h3', '', titulo)); if (sub) c.appendChild(h('p', 'tb-sub', sub)); return c; }
  function mostrarTip(titulo: string, filas: [string, string, string][], x: number, y: number) {
    tip.innerHTML = ''; tip.appendChild(h('strong', 'tb-tip-t', titulo));
    for (const [serie, valor, nombre] of filas) { const f = h('div', 'tb-tip-f'); f.append(h('i', 'tb-raya tb-' + serie), h('b', '', valor), h('span', '', nombre)); tip.appendChild(f); }
    tip.hidden = false;
    const r = raiz.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(x - r.left - w / 2, r.width - w)) + 'px'; tip.style.top = Math.max(0, y - r.top - tip.offsetHeight - 10) + 'px';
  }
  const quitarTip = () => { tip.hidden = true; };
  function escala(min: number, max: number) {
    const bruto = Math.max(1, (max - min) / 4), p = 10 ** Math.floor(Math.log10(bruto)), paso = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= bruto) || bruto;
    const a = Math.floor(min / paso) * paso, b = Math.max(a + paso, Math.ceil(max / paso) * paso), v: number[] = [];
    for (let x = a; x <= b + paso / 2; x += paso) v.push(Math.round(x * 100) / 100);
    return { a, b, v };
  }
  // Marco común de los dos gráficos: ejes, líneas de guía y una zona sensible por mes (ratón, dedo y teclado).
  function lienzo(caja: HTMLElement, ancho: number, alto: number, min: number, max: number, etiqueta: string, alPasar: (i: number) => [string, string, string][], alPulsar?: (i: number) => void) {
    caja.innerHTML = '';
    const e = escala(min, max), izq = 12 + Math.max(...e.v.map((v) => nf(v, 0).length)) * 6.6, arr = 10, aba = 24, W = ancho - izq - 4, H = alto - arr - aba, b = W / 12;
    const y = (v: number) => arr + H * (1 - (v - e.a) / (e.b - e.a)), x = (i: number) => izq + b * (i + 0.5);
    const svg = s('svg', { width: ancho, height: alto, viewBox: `0 0 ${ancho} ${alto}`, role: 'group', 'aria-label': etiqueta, class: 'tb-svg' });
    for (const v of e.v) { svg.appendChild(s('line', { x1: izq, x2: ancho - 4, y1: y(v), y2: y(v), class: v === 0 ? 'tb-cero' : 'tb-guia' })); svg.appendChild(s('text', { x: izq - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'tb-eje' }, nf(v, 0))); }
    mesCorto.forEach((m, i) => svg.appendChild(s('text', { x: x(i), y: alto - 7, 'text-anchor': 'middle', class: 'tb-eje' + (periodo !== 'anio' && enRango(i) ? ' tb-eje-sel' : '') }, b < 30 ? m.charAt(0).toUpperCase() : m)));
    const zonas = s('g', {});
    for (let i = 0; i <= ultimo; i++) {
      const filas = alPasar(i); if (!filas.length) continue;
      const z = s('rect', { x: izq + b * i, y: arr, width: b, height: H, class: 'tb-zona', tabindex: 0, role: alPulsar ? 'button' : 'img', 'aria-label': `${mesLargo[i]}: ${filas.map((f) => f[2] + ' ' + f[1]).join(', ')}` });
      const ver = () => { const r = z.getBoundingClientRect(); mostrarTip(`${mesLargo[i]} ${d.anio}`, filas, r.left + r.width / 2, r.top + 10); };
      z.addEventListener('pointerenter', ver); z.addEventListener('focus', ver); z.addEventListener('pointerleave', quitarTip); z.addEventListener('blur', quitarTip);
      if (alPulsar) { z.addEventListener('click', () => alPulsar(i)); z.addEventListener('keydown', (ev) => { if ((ev as KeyboardEvent).key === 'Enter') alPulsar(i); }); }
      zonas.appendChild(z);
    }
    caja.appendChild(svg);
    return { svg, x, y, b, listo: () => svg.appendChild(zonas) };
  }
  const barraVertical = (x: number, w: number, y0: number, y1: number) => { const r = Math.min(4, w / 2, Math.abs(y1 - y0)), k = y1 < y0 ? 1 : -1; return `M${x},${y0}V${y1 + k * r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + k * r}V${y0}Z`; };

  function graficoMeses(caja: HTMLElement, ancho: number) {
    const todos = [0, ...d.ingresos, ...d.gastosMes, ...beneficioMes];
    const g = lienzo(caja, ancho, 270, Math.min(...todos), Math.max(...todos), T.graficoMeses, (i) => i < ini ? [] : [['ing', eur(d.ingresos[i]), T.ingresos], ['gas', eur(d.gastosMes[i]), T.gastos], ['ben', eur(beneficioMes[i]), T.beneficio]],
      (i) => { periodo = periodo === 'm' + i ? 'anio' : 'm' + i; selPeriodo.value = periodo; quitarTip(); pintar(); });
    const w = Math.min(20, g.b * 0.34);
    for (let i = 0; i <= ultimo; i++) for (const [v, clase, dx] of [[d.ingresos[i], 'tb-ing', -w - 1], [d.gastosMes[i], 'tb-gas', 1]] as [number, string, number][])
      if (Math.abs(g.y(v) - g.y(0)) > 0.4) g.svg.appendChild(s('path', { d: barraVertical(g.x(i) + dx, w, g.y(0), g.y(v)), class: clase + (enRango(i) ? '' : ' tb-tenue') }));
    const pts = Array.from({ length: fin - ini + 1 }, (_, k) => ini + k);
    g.svg.appendChild(s('path', { d: 'M' + pts.map((i) => `${g.x(i)},${g.y(beneficioMes[i])}`).join('L'), class: 'tb-linea' + (periodo === 'anio' ? '' : ' tb-tenue') }));
    for (const i of pts) g.svg.appendChild(s('circle', { cx: g.x(i), cy: g.y(beneficioMes[i]), r: 4.5, class: 'tb-punto' + (enRango(i) ? '' : ' tb-tenue-punto') }));
    g.listo();
  }
  function graficoBanco(caja: HTMLElement, ancho: number) {
    const b = d.banco!, vs = b.filter((v): v is number => v !== null), n = vs.length - 1;
    const g = lienzo(caja, ancho, 190, Math.min(0, ...vs), Math.max(0, ...vs), T.banco, (i) => b[i] === null ? [] : [['ben', eur(b[i]!), T.saldoFin]]);
    const pts = vs.map((v, i) => `${g.x(i)},${g.y(v)}`).join('L');
    g.svg.appendChild(s('path', { d: `M${g.x(0)},${g.y(0)}L${pts}L${g.x(n)},${g.y(0)}Z`, class: 'tb-area' })); g.svg.appendChild(s('path', { d: 'M' + pts, class: 'tb-linea' }));
    g.svg.appendChild(s('circle', { cx: g.x(n), cy: g.y(vs[n]), r: 4.5, class: 'tb-punto' }));
    g.listo();
  }
  function dibujarGraficos(impreso = false) {
    if (cajaMeses) graficoMeses(cajaMeses, impreso ? 960 : Math.max(280, cajaMeses.clientWidth));
    if (cajaBanco) graficoBanco(cajaBanco, impreso ? 460 : Math.max(260, cajaBanco.clientWidth));
  }
  const filaCuenta = (t: string, v: string, clase = '') => { const f = h('div', 'tb-linea-cuenta ' + clase); f.append(h('span', '', t), h('b', '', v)); return f; };
  function listaBarras(filas: { nombre: string; v: number }[], clase: string, total: number) {
    const ul = h('ul', 'tb-lista'), max = Math.max(...filas.map((f) => f.v), 1);
    for (const f of filas) { const li = h('li', ''), cab = h('div', 'tb-fila-cab'); cab.append(h('span', '', f.nombre), h('b', '', eur(f.v)), h('em', '', total > 0 ? pct(f.v / total) : '')); const p = h('div', 'tb-pista'), r = h('i', clase); r.style.width = Math.max(0, f.v / max * 100) + '%'; p.appendChild(r); li.append(cab, p); ul.appendChild(li); }
    return ul;
  }

  function pintar() {
    cuerpo.innerHTML = '';
    const ing = sp(d.ingresos), gas = sp(d.gastosMes), ben = ing - gas, anual = periodo === 'anio';
    const antI = d.ant ? sp(d.ant.ingresos) : 0, antG = d.ant ? sp(d.ant.gastos) : 0, hayAnt = Boolean(d.ant && (antI || antG));
    // ---- Cifras ----
    const cifras = h('div', 'tb-cifras');
    const cifra = (t: string, v: string, ant: string, serie: string, neg = false) => { const c = h('article', 'tb-cifra'), k = h('p', 'tb-cifra-t', ''); if (serie) k.appendChild(h('i', 'tb-cuadro tb-' + serie)); k.appendChild(h('span', '', t)); c.append(k, h('p', 'tb-cifra-v' + (neg ? ' tb-neg' : ''), v)); if (ant) c.appendChild(h('p', 'tb-sub', ant)); cifras.appendChild(c); };
    const a = (v: number) => hayAnt ? tpl(T.antes, { y: d.anio - 1, v: eur(v) }) : '';
    cifra(T.ingresos, eur(ing), a(antI), 'ing'); cifra(T.gastos, eur(gas), a(antG), 'gas');
    cifra(ben < 0 ? T.perdida : T.beneficio, eur(ben), a(antI - antG), 'ben', ben < 0);
    cifra(T.margen, ing > 0 ? pct(ben / ing) : '—', ing > 0 && ben >= 0 ? tpl(T.margenTxt, { x: eur(Math.round(ben / ing * 100)) }) : '', '');
    cuerpo.appendChild(cifras);

    // ---- Gráfico por meses ----
    const cm = tarjeta(T.graficoMeses, T.graficoSub, 'tb-ancha'), cab = h('div', 'tb-leyenda');
    for (const [k, t] of [['ing', T.ingresos], ['gas', T.gastos], ['ben', T.beneficio]]) { const l = h('span'); l.append(h('i', (k === 'ben' ? 'tb-raya' : 'tb-cuadro') + ' tb-' + k), document.createTextNode(t)); cab.appendChild(l); }
    const bt = h('button', 'rs-enlace tb-no-imprimir', enTabla ? T.verGrafico : T.verTabla) as HTMLButtonElement; bt.type = 'button'; bt.addEventListener('click', () => { enTabla = !enTabla; pintar(); }); cab.appendChild(bt); cm.appendChild(cab);
    cajaMeses = null;
    if (enTabla) {
      const caja = h('div', 'mf-tabla-caja'), tb = h('table', 'mf-tabla tb-tabla'), th = h('tr');
      [T.mes, T.ingresos, T.gastos, T.beneficio].forEach((t, i) => th.appendChild(h('th', i ? 'num' : '', t))); const he = h('thead'); he.appendChild(th); tb.appendChild(he); const bo = h('tbody');
      for (let i = ini; i <= ultimo; i++) { const tr = h('tr'); tr.appendChild(h('td', '', mesLargo[i])); for (const v of [d.ingresos[i], d.gastosMes[i], beneficioMes[i]]) tr.appendChild(h('td', 'num', eur2(v))); bo.appendChild(tr); }
      tb.appendChild(bo); caja.appendChild(tb); cm.appendChild(caja);
    } else { cajaMeses = h('div', 'tb-grafico'); cm.appendChild(cajaMeses); }
    cuerpo.appendChild(cm);

    // ---- Qué dicen los números y gastos raros ----
    const obs: string[] = [], filasG = d.gastos.map((g) => ({ g, v: sp(g.meses), a: g.ant ? sp(g.ant) : 0 })).filter((x) => Math.abs(x.v) >= 0.005).sort((x, y) => y.v - x.v);
    if (filasG[0] && gas > 0 && filasG.length > 1) obs.push(tpl(T.obs.mayor, { n: filasG[0].g.nombre, p: pct(filasG[0].v / gas), v: eur(filasG[0].v) }));
    const meses = fin - ini + 1;
    if (anual && meses >= 3) {
      obs.push(tpl(T.obs.media, { v: eur(gas / meses) }));
      const mal = beneficioMes.map((v, i) => [v, i]).filter(([v, i]) => i >= ini && i <= fin && v <= -1).map(([, i]) => mesLargo[i]);
      if (mal.length) obs.push(tpl(mal.length === 1 ? T.obs.perdida1 : T.obs.perdidas, { n: mal.length, m: new Intl.ListFormat(locale).format(mal) }));
      else { const mejor = beneficioMes.indexOf(Math.max(...beneficioMes)); obs.push(tpl(T.obs.mejor, { m: mesLargo[mejor], v: eur(beneficioMes[mejor]) })); }
    }
    if (hayAnt) { const sube = filasG.map((x) => ({ n: x.g.nombre, x: x.v - x.a })).sort((p, q) => q.x - p.x)[0]; if (sube && sube.x >= 50) obs.push(tpl(T.obs.sube, { n: sube.n, v: eur(sube.x), y: d.anio - 1 })); }
    const cli = d.clientes.map((c) => ({ nombre: c.nombre || T.sinNombre, v: sp(c.meses), id: Boolean(c.nombre) })).filter((c) => c.v > 0).sort((x, y) => y.v - x.v), totC = suma(cli.map((c) => c.v));
    if (cli[0]?.id && totC > 0 && cli[0].v / totC >= 0.4) obs.push(tpl(T.obs.cliente, { n: cli[0].nombre, p: pct(cli[0].v / totC) }));
    const inv = sp(d.inversiones); if (inv > 0) obs.push(tpl(T.obs.inversion, { v: eur(inv) }));
    const co = tarjeta(T.obsTitulo), ul = h('ul', 'tb-obs'); obs.forEach((t) => ul.appendChild(h('li', '', t))); co.appendChild(ul); if (obs.length) cuerpo.appendChild(co);

    const mRaro = periodo[0] === 'm' ? Number(periodo.slice(1)) : periodo[0] === 't' ? Math.min(fin, Number(periodo.slice(1)) * 3 + 2) : fin;
    const raros = gastosRaros(d, ini, mRaro), cr = tarjeta(T.rarosTitulo, tpl(T.rarosSub, { m: mesLargo[mRaro] })), ur = h('ul', 'tb-obs tb-raros');
    raros.forEach((r) => ur.appendChild(h('li', '', r.tipo === 'sube' ? tpl(r.pct! > 2 ? T.rarosMucho : T.rarosSube, { n: r.nombre, p: pct(r.pct!), v: eur(r.importe), a: eur(r.media!) }) : tpl(T.rarosNuevo, { n: r.nombre, v: eur(r.importe) }))));
    if (raros.length) cr.appendChild(ur); else cr.appendChild(h('p', 'tb-frase', mRaro - ini < 3 ? T.rarosPocos : T.rarosNada)); cuerpo.appendChild(cr);

    // ---- Dónde se va el dinero ----
    const cg = tarjeta(T.gastosTitulo, T.gastosSub, 'tb-ancha'), lista = h('div', 'tb-gastos'), max = Math.max(...filasG.map((x) => x.v), 1);
    (verTodos ? filasG : filasG.slice(0, 8)).forEach((x) => {
      const det = document.createElement('details'), su = document.createElement('summary'); det.open = abiertos.has(x.g.cuenta);
      det.addEventListener('toggle', () => { if (det.open) abiertos.add(x.g.cuenta); else abiertos.delete(x.g.cuenta); });
      const f = h('div', 'tb-fila-cab'); f.append(h('span', '', x.g.nombre), h('b', '', eur(x.v)), h('em', '', gas > 0 ? pct(x.v / gas) : ''));
      const p = h('div', 'tb-pista'), r = h('i', 'tb-gas'); r.style.width = Math.max(0, x.v / max * 100) + '%'; p.appendChild(r); su.append(f, p); det.appendChild(su);
      const dt = h('div', 'tb-detalle'), que = T.que[sl ? x.g.cuenta.slice(0, 3) : GRUPO[x.g.cuenta]]; if (que) dt.appendChild(h('p', 'tb-frase', que));
      if (hayAnt) dt.appendChild(h('p', 'tb-frase', tpl(T.antes, { y: d.anio - 1, v: eur(x.a) })));
      const qs = x.g.quien.map((q) => ({ n: q.nombre, v: sp(q.meses) })).filter((q) => Math.abs(q.v) >= 0.005).sort((m, n) => n.v - m.v), resto = x.v - suma(qs.slice(0, 10).map((q) => q.v));
      qs.slice(0, 10).forEach((q) => dt.appendChild(filaCuenta(q.n, eur2(q.v)))); if (Math.abs(resto) >= 0.01) dt.appendChild(filaCuenta(T.resto, eur2(resto)));
      dt.appendChild(h('p', 'tb-sub', (sl ? T.subcuenta : T.grupo) + ' ' + x.g.cuenta)); det.appendChild(dt); lista.appendChild(det);
    });
    if (!filasG.length) lista.appendChild(h('p', 'tb-frase', T.sinGastos)); cg.appendChild(lista);
    if (filasG.length > 8) { const b = h('button', 'rs-enlace tb-no-imprimir', verTodos ? T.verMenos : tpl(T.verTodos, { n: filasG.length })) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', () => { verTodos = !verTodos; pintar(); }); cg.appendChild(b); }
    cuerpo.appendChild(cg);

    // ---- Fijos y variables ----
    if (anual) {
      const cf = tarjeta(T.fijosTitulo, T.fijosSub), fv = gastosFijos(d, ini, fin);
      if (!fv) cf.appendChild(h('p', 'tb-frase', T.pocosMeses));
      else {
        cf.appendChild(h('p', 'tb-grande', tpl(T.alMes, { v: eur(fv.fijo) }))); cf.appendChild(h('p', 'tb-frase', T.fijosFrase));
        fv.filas.slice(0, 6).forEach((f) => cf.appendChild(filaCuenta(f.nombre, eur(f.mes)))); if (fv.filas.length > 6) cf.appendChild(filaCuenta(T.resto, eur(suma(fv.filas.slice(6).map((f) => f.mes)))));
        cf.appendChild(filaCuenta(T.variables, eur(fv.variable), 'tb-total'));
      }
      cuerpo.appendChild(cf);
      // ---- Previsión de cierre: solo el año en curso ----
      const pv = prevision(d, ini, fin), actual = d.anio === new Date().getFullYear();
      if (actual && (pv || ultimo < 11)) {
        const cp = tarjeta(tpl(T.cierreTitulo, { y: d.anio }), T.cierreSub);
        if (!pv) cp.appendChild(h('p', 'tb-frase', T.pocosMeses));
        else {
          cp.appendChild(h('p', 'tb-grande' + (pv.beneficio < 0 ? ' tb-neg' : ''), eur(pv.beneficio))); cp.appendChild(h('p', 'tb-frase', tpl(pv.beneficio < 0 ? T.cierrePerdida : T.cierreFrase, { n: pv.meses })));
          cp.append(filaCuenta(T.ingresos, eur(pv.ingresos)), filaCuenta(T.gastos, eur(pv.gastos)));
          if (pv.impuesto !== null) { cp.append(filaCuenta(T.isEstimado, eur(pv.impuesto)), filaCuenta(T.quedaEmpresa, eur(pv.beneficio - pv.impuesto), 'tb-total')); cp.appendChild(h('p', 'tb-sub', T.isNota)); } else cp.appendChild(h('p', 'tb-sub', T.irpfNota));
        }
        cuerpo.appendChild(cp);
      }
    }

    // ---- Banco y lo que es tuyo de verdad (sociedades con banco contabilizado) ----
    cajaBanco = null;
    if (d.banco && d.hacienda && d.bancoHasta && anual) {
      const mb = Math.floor(d.bancoHasta / 100) % 100 - 1, saldo = d.banco[mb] || 0, hc = d.hacienda;
      const bHasta = suma(beneficioMes.slice(0, mb + 1)), is = Math.max(0, impuestoSociedades(bHasta, suma(d.ingresos), d.anio) - hc.pagosCuenta), tuyo = saldo - hc.iva - hc.retenciones - hc.ss - hc.isAnterior - is;
      const ct = tarjeta(T.tuyoTitulo, tpl(T.tuyoSub, { m: mesLargo[mb] }));
      ct.append(h('p', 'tb-grande' + (tuyo < 0 ? ' tb-neg' : ''), eur(tuyo)), h('p', 'tb-frase', tuyo < 0 ? T.tuyoNeg : T.tuyoFrase), filaCuenta(T.enBanco, eur(saldo)));
      for (const [t, v] of [[T.iva, hc.iva], [T.retenciones, hc.retenciones], [T.ss, hc.ss], [T.isAnterior, hc.isAnterior], [T.isEstimado, is]] as [string, number][]) if (v >= 0.5) ct.appendChild(filaCuenta(t, '−' + eur(v)));
      ct.append(filaCuenta(T.tuyoTotal, eur(tuyo), 'tb-total')); if (is >= 0.5) ct.appendChild(h('p', 'tb-sub', T.isNota)); cuerpo.appendChild(ct);
      const cb = tarjeta(T.banco, tpl(T.bancoSub, { f: fecha(d.bancoHasta) })); cajaBanco = h('div', 'tb-grafico'); cb.appendChild(cajaBanco);
      cb.append(filaCuenta(T.cobrar, eur(d.cobrar || 0)), filaCuenta(T.pagar, eur(d.pagar || 0)), h('p', 'tb-sub', T.cobrarNota)); cuerpo.appendChild(cb);
    }

    else if (sl && anual) { const ct = tarjeta(T.tuyoTitulo); ct.appendChild(h('p', 'tb-frase', T.sinBanco)); cuerpo.appendChild(ct); }

    // ---- Clientes y proveedores ----
    const top = (titulo: string, xs: { nombre: string; v: number }[], total: number, clase: string) => { if (!xs.length) return; const c = tarjeta(titulo); const r = xs.slice(5); c.appendChild(listaBarras([...xs.slice(0, 5), ...(r.length ? [{ nombre: tpl(T.otros, { n: r.length }), v: suma(r.map((x) => x.v)) }] : [])], clase, total)); cuerpo.appendChild(c); };
    top(T.clientes, cli, totC, 'tb-ing');
    const pro = d.proveedores.map((p) => ({ nombre: p.nombre, v: sp(p.meses) })).filter((p) => p.v > 0).sort((x, y) => y.v - x.v); top(T.proveedores, pro, gas, 'tb-gas');
    cuerpo.appendChild(h('p', 'pf-aviso tb-ancha', tpl(sl ? T.notaSl : T.notaAutonomo, { f: fecha(d.hasta) })));
    dibujarGraficos();
  }
  pintar();
  let ancho = raiz.clientWidth;
  observador = new ResizeObserver(() => { if (raiz.clientWidth && raiz.clientWidth !== ancho && !document.body.classList.contains('tb-imprimiendo')) { ancho = raiz.clientWidth; dibujarGraficos(); } });
  observador.observe(raiz);
}
