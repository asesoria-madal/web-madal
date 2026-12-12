// Estadística de la calculadora de tests A/B de Madal Data (/data/herramientas/test-ab).
// Funciones puras, sin dependencias, para poder probarlas y reutilizarlas.
//
// Supuestos (explícitos para quien revise):
// - Métrica binaria (convierte / no convierte) y visitantes independientes.
// - Contraste bilateral de dos proporciones con aproximación normal. Es lo
//   estándar en herramientas de A/B y es válido con muestras de cientos de
//   conversiones; con muy pocas conversiones se avisa en la interfaz.
// - Tamaño de muestra con la fórmula clásica de dos proporciones (Fleiss sin
//   corrección de continuidad), reparto 50/50.

/** Función de distribución de la normal estándar (Abramowitz y Stegun 7.1.26, error < 1,5e-7). */
export function normCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/** Cuantil de la normal estándar (algoritmo de Acklam, error relativo < 1,2e-9). */
export function normInv(p: number): number {
  if (p <= 0 || p >= 1) return NaN;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) return -normInv(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * Visitantes necesarios POR VARIANTE para detectar una mejora relativa `mde`
 * (0,10 = +10 %) sobre una conversión base `p1` (0,02 = 2 %).
 */
export function muestraPorVariante(p1: number, mde: number, alpha = 0.05, potencia = 0.8): number {
  const p2 = p1 * (1 + mde);
  if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1) || mde === 0) return NaN;
  const za = normInv(1 - alpha / 2);
  const zb = normInv(potencia);
  const pm = (p1 + p2) / 2;
  const num = za * Math.sqrt(2 * pm * (1 - pm)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  return Math.ceil((num * num) / ((p2 - p1) * (p2 - p1)));
}

/** Mejora relativa mínima detectable con `n` visitantes por variante (búsqueda por bisección). */
export function mdeConMuestra(p1: number, n: number, alpha = 0.05, potencia = 0.8): number {
  if (!(n > 0) || !(p1 > 0 && p1 < 1)) return NaN;
  let lo = 0.0005;
  let hi = Math.min(20, (1 - p1) / p1 - 1e-6);
  if (muestraPorVariante(p1, hi, alpha, potencia) > n) return NaN;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (muestraPorVariante(p1, mid, alpha, potencia) > n) lo = mid; else hi = mid;
  }
  return hi;
}

export interface ResultadoTest {
  pA: number;
  pB: number;
  /** Mejora relativa observada de B sobre A (0,08 = +8 %). */
  mejora: number;
  /** Intervalo de confianza de la mejora relativa (método delta sobre el cociente). */
  icMejora: [number, number];
  /** p-valor bilateral del contraste de dos proporciones (varianza combinada). */
  pValor: number;
  /** p-valor del contraste de reparto 50/50 (desequilibrio de muestra, SRM). */
  pReparto: number;
}

export function analizarTest(nA: number, cA: number, nB: number, cB: number, alpha = 0.05): ResultadoTest | null {
  if (!(nA > 0 && nB > 0) || cA < 0 || cB < 0 || cA > nA || cB > nB || cA === 0) return null;
  const pA = cA / nA;
  const pB = cB / nB;
  const pc = (cA + cB) / (nA + nB);
  const se0 = Math.sqrt(pc * (1 - pc) * (1 / nA + 1 / nB));
  const z = se0 > 0 ? (pB - pA) / se0 : 0;
  const pValor = 2 * (1 - normCdf(Math.abs(z)));
  // IC de la mejora relativa: log del cociente pB/pA con error estándar por método delta.
  const ratio = pB / pA;
  const za = normInv(1 - alpha / 2);
  let ic: [number, number] = [NaN, NaN];
  if (cB > 0) {
    const seLog = Math.sqrt((1 - pA) / cA + (1 - pB) / cB);
    ic = [Math.exp(Math.log(ratio) - za * seLog) - 1, Math.exp(Math.log(ratio) + za * seLog) - 1];
  }
  // Desequilibrio de muestra: chi-cuadrado de 1 gl contra 50/50 = z².
  const total = nA + nB;
  const zr = (nA - total / 2) / Math.sqrt(total / 4);
  const pReparto = 2 * (1 - normCdf(Math.abs(zr)));
  return { pA, pB, mejora: ratio - 1, icMejora: ic, pValor, pReparto };
}
