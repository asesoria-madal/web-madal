// Subcuenta escrita a mano en /portal/revision para una sociedad (Edurne, 2026-12-30). Se guarda con 8 cifras, las del plan de
// Cegid: así se ve entera antes de mandarla y n8n no tiene que completarla. Se admite:
//   - la subcuenta completa: 62300001;
//   - con punto, que se rellena de ceros por el medio: 623.1 -> 62300001;
//   - la cuenta de 3 o 4 cifras, que se rellena por la derecha: 6231 -> 62310000.
// Con 5, 6 o 7 cifras no se adivina: 6230001 podría ser 62300001 o 62300010.
export function leerSubcuenta(texto: string, emitida: boolean): { cuenta: string } | { error: string } {
  const t = texto.replace(/\s/g, '');
  const p = t.match(/^(\d{3,7})[.,](\d{1,5})$/);
  let c = '';
  if (p && p[1].length + p[2].length <= 8) c = p[1] + p[2].padStart(8 - p[1].length, '0');
  else if (/^\d{3,4}$/.test(t)) c = t.padEnd(8, '0');
  else if (/^\d{8}$/.test(t)) c = t;
  else return { error: 'Escribe las 8 cifras (62300001) o usa el punto (623.1).' };
  if (!(emitida ? /^7/ : /^[26]/).test(c)) return { error: emitida ? 'En una emitida tiene que ser del grupo 7.' : 'En una recibida tiene que ser del grupo 6, o del 2 si es inmovilizado.' };
  return { cuenta: c };
}
