// Reserva de llamadas (Calendly) en pausa: Edurne, 2026-12-07, «hasta el 18 de diciembre desactiva lo de reservar
// llamadas [...] vamos de culo». Con LLAMADAS_ACTIVAS = false la web no enseña ningún botón ni enlace de reserva de
// llamada y las frases que la ofrecen se cambian por las de PAUSA. Se mantiene el botón «llamada de constitución»
// de /constituir-sl: Edurne quiere seguir ofreciendo la llamada a quien quiere constituir una SL.
// Para reactivar (a partir del 18/12/2026): poner true, y restaurar el enlace a Calendly de los 4 artículos de
// src/content/pricing/ (el texto original está en el commit de la rama edurne/pausa-llamadas). Volver a poner
// también la línea «Reservar una llamada» (Calendly) en public/llms.txt y public/agents.md (quitadas el 2026-12-10). Las páginas son
// estáticas: hace falta volver a publicar la web.
import type { Locale } from '../i18n/ui';

export const LLAMADAS_ACTIVAS = false;
export const LLAMADA = 'https://calendly.com/asesoriamadal4';
export const CORREO = 'mailto:contacto@asesoriamadal.es';

// Frases sin la oferta de llamada, para mientras dure la pausa.
export const PAUSA: Record<Locale, { inicioContacto: string; cambioFinal: string; leadsAside: string }> = {
  es: {
    inicioContacto: 'Te respondemos en menos de 24 horas laborables.',
    cambioFinal: 'Escríbenos y te contamos cómo sería en tu caso.',
    leadsAside: 'También puedes escribirnos:',
  },
  ca: {
    inicioContacto: 'Et responem en menys de 24 hores laborables.',
    cambioFinal: 'Escriu-nos i t’expliquem com seria en el teu cas.',
    leadsAside: 'També ens pots escriure:',
  },
  en: {
    inicioContacto: 'We reply in under 24 working hours.',
    cambioFinal: 'Write to us and we will explain how it would work in your case.',
    leadsAside: 'You can also email us:',
  },
};
