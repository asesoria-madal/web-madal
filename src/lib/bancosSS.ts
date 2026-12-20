// Bancos que admiten domiciliar las cuotas de autónomo (Edurne, 2026-12-20). Lista oficial de la TGSS «Entidades
// financieras colaboradoras con el sistema de la Seguridad Social», versión del 01-12-2026: solo las de tipo
// «INGRESOS Y PAGOS» (la 0154, Crédit Agricole CIB, solo colabora en pagos y no sirve para cobrar cuotas). Santander
// admite además los códigos 0030, 0075, 0233 y 0238. Se compara el código de entidad del IBAN español (cifras 5 a 8).
// Un IBAN extranjero no es de ninguna entidad de la lista, así que tampoco vale.
// El PDF oficial está en public/docs-ss/entidades-colaboradoras-seguridad-social.pdf y lo enlaza el mensaje de error.
// Se usa en los formularios de alta de autónomo (IBAN de la cuota) y de constitución (IBAN de las cuotas del
// administrador que todavía no es autónomo). Copias literales de la lista en src/scripts/formulario-alta-autonomo.js
// y src/scripts/formulario-constitucion.js (no usan módulos): si la TGSS publica otra lista, cambiar los tres.
export const ENTIDADES_SS = '0003 0019 0030 0049 0061 0073 0075 0078 0081 0108 0128 0133 0149 0159 0162 0182 0184 0186 0198 0211 0225 0233 0234 0235 0238 0240 1465 1474 1485 1491 1525 1550 1563 1567 1590 2000 2045 2056 2080 2085 2095 2100 2103 3001 3005 3007 3008 3009 3016 3017 3018 3020 3023 3025 3029 3035 3045 3058 3059 3060 3067 3070 3076 3080 3081 3085 3089 3095 3096 3098 3102 3104 3105 3110 3111 3112 3113 3115 3117 3118 3119 3121 3123 3127 3130 3134 3135 3138 3140 3144 3150 3152 3157 3159 3160 3162 3165 3166 3174 3179 3183 3187 3190 3191';

/** true si el IBAN es español y de una entidad colaboradora de la Seguridad Social (ingresos y pagos). */
export function admiteCuotasSS(iban: string): boolean {
  const s = String(iban ?? '').replace(/\s+/g, '').toUpperCase();
  return s.startsWith('ES') && s.length === 24 && ENTIDADES_SS.split(' ').includes(s.slice(4, 8));
}
