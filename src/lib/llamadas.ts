// Reserva de llamadas (Calendly) en pausa: Edurne, 2026-12-07, «hasta el 18 de diciembre desactiva lo de reservar
// llamadas [...] vamos de culo». Con LLAMADAS_ACTIVAS = false la web no enseña ningún botón ni enlace de reserva de
// llamada y las frases que la ofrecen se cambian por las de PAUSA. Desde el 2026-12-10 (Hugo) también se oculta
// el botón «llamada de constitución» de /constituir-sl, que hasta entonces se había dejado activo.
// Pausa alargada por Edurne el 2026-12-22 hasta el 15/01/2027 («luego ya veremos»).
// Para reactivar (a partir del 15/01/2027): poner true. (Los 4 artículos de precios que la pausa pasó a mailto
// están ahora en src/content/blog/es/ y desde el 2026-12-12 enlazan a /asesoria-de-precios: no hay que tocarlos.) Volver a poner
// también la línea «Reservar una llamada» (Calendly) en public/llms.txt y public/agents.md (quitadas el 2026-12-10). Las páginas son
// estáticas: hace falta volver a publicar la web.
import type { Locale } from '../i18n/ui';

export const LLAMADAS_ACTIVAS = false;
export const LLAMADA = 'https://calendly.com/asesoriamadal4';
export const CORREO = 'mailto:contacto@asesoriamadal.es';

// Frases sin la oferta de llamada, para mientras dure la pausa.
export const PAUSA: Record<Locale, { inicioContacto: string; cambioFinal: string; leadsAside: string }> = {
  es: {
    inicioContacto: 'Te respondemos en menos de 24 horas.',
    cambioFinal: 'Escríbenos y te contamos cómo sería en tu caso.',
    leadsAside: 'También puedes escribirnos:',
  },
  ca: {
    inicioContacto: 'Et responem en menys de 24 hores.',
    cambioFinal: 'Escriu-nos i t’expliquem com seria en el teu cas.',
    leadsAside: 'També ens pots escriure:',
  },
  en: {
    inicioContacto: 'We reply in under 24 hours.',
    cambioFinal: 'Write to us and we will explain how it would work in your case.',
    leadsAside: 'You can also email us:',
  },
};
