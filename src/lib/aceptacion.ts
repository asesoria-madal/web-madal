// Aceptación del presupuesto al enviar el formulario de traspaso (Edurne, 2026-12-26).
// Lo usan el formulario (resumen y casilla), api/traspaso (valida y guarda la prueba) y el PDF
// (src/lib/aceptacionPdf.ts), para que el cliente vea, acepte y reciba exactamente el mismo texto.
//
// Qué se acepta: el presupuesto completo, en PDF, en el idioma del formulario (public/presupuestos/). Si cambian
// los precios o las condiciones: subir los PDF nuevos con otra fecha en el nombre, SIN borrar los anteriores (son
// lo que aceptaron los clientes de antes), y cambiar VERSION_PRESUPUESTO.
export type Idioma = 'es' | 'ca' | 'en';
export type TipoCliente = 'autonomo' | 'sl';
export const VERSION_PRESUPUESTO = '2026-11';
export const pdfPresupuesto = (tipo: TipoCliente, lang: Idioma) => `/presupuestos/presupuesto-${tipo}-${lang}-${VERSION_PRESUPUESTO}.pdf`;

// Plan 'personalizado' = el presupuesto a medida que le mandamos por correo; el cliente escribe la cuota.
export type PlanInfo = { key: string; nombre: string; precio: string; iva: string; duracion: string };
export type DatosAceptacion = {
  tipo: TipoCliente; plan: PlanInfo | null; importe?: number | null;
  facturacion?: string; diaCobro?: number | null; inicio?: string;
};

export const TEXTOS_ACEPTACION: Record<Idioma, Record<string, string>> = {
  es: {
    personalizado: 'El presupuesto personalizado que me enviasteis por correo',
    importe: '¿Qué cuota mensual, sin IVA, pone en ese presupuesto? *',
    inicio: '¿Desde qué mes quieres que empecemos? *',
    inicioHint: 'Ese mes se cobra completo.',
    titulo: 'Aceptación del presupuesto',
    intro: 'Esto es lo que vas a contratar:',
    noSabe: 'Como todavía no has elegido plan, este formulario no te compromete a nada: hablamos contigo y lo cerramos.',
    ver: 'Ver y descargar el presupuesto completo con las condiciones (PDF)',
    clave1: 'Sin permanencia: puedes darte de baja cuando quieras, avisando con un mes de antelación.',
    clave2_autonomo: 'El cambio de gestoría es gratis si te quedas al menos 6 meses. Si te das de baja antes, se facturan 80 € + IVA.',
    clave2_sl: 'El cambio de gestoría es gratis si te quedas al menos 6 meses. Si te das de baja antes, se facturan 150 € + IVA.',
    clave3: 'Los servicios que no entran en tu plan se cobran aparte, según las tarifas del presupuesto.',
    clave4_sl: 'Si hay que cerrar un ejercicio que llevó otra gestoría (Impuesto de Sociedades, libros y cuentas anuales), se facturan 150 € + IVA, más las tasas del Registro.',
    acepto: 'He leído y acepto el presupuesto y sus condiciones del servicio, y contrato los servicios de Asesoría Madal indicados en el resumen.',
    representa: 'Declaro que tengo facultades para contratar en nombre de la sociedad.',
    proceso: 'El contrato queda cerrado al pulsar el botón. Antes puedes revisar y corregir todas tus respuestas. Guardamos la aceptación y te mandamos una copia en PDF por correo. Lo puedes formalizar en castellano, catalán o inglés.',
    boton: 'Aceptar presupuesto y enviar',
    descargar: 'Descargar el justificante de la contratación (PDF)',
    archivo: 'Presupuesto aceptado.pdf',
    l_plan: 'Plan', l_cuota: 'Cuota', l_prog: 'Programa de facturación', l_dia: 'Día de cobro', l_inicio: 'Empezamos en',
    masIva: '+ IVA', mes: '/mes', conIva: 'con IVA', diaDe: 'el {d} de cada mes',
    prog_extra: '5 € + IVA/mes', prog_incluido: 'incluido', prog_no: 'no contratado', prog_nose: 'pendiente de decidir (no contratado)',
    planPersonalizado: 'Presupuesto personalizado enviado por correo',
    pdfTitulo: 'Justificante de aceptación del presupuesto',
    pdfPrestador: 'Prestador', pdfCliente: 'Cliente', pdfRepresentante: 'Representante', pdfContratado: 'Qué se ha contratado', pdfDeclara: 'Qué ha aceptado el cliente',
    pdfPrueba: 'Datos de la aceptación', pdfFecha: 'Fecha y hora (Madrid)', pdfIp: 'Dirección IP', pdfNav: 'Navegador', pdfId: 'Referencia', pdfVersion: 'Versión del presupuesto', pdfHuella: 'Huella del PDF del presupuesto (SHA-256)', pdfCorreo: 'Correo', pdfTel: 'Teléfono',
    pdfMedio: 'Aceptado por medios electrónicos en asesoriamadal.es, al enviar el formulario de cambio de gestoría (arts. 23 a 28 de la Ley 34/2002).',
    pdfAnexo: 'A continuación va el presupuesto completo con sus condiciones, tal como estaba publicado al aceptarlo.',
    pdfAnexoPers: 'A continuación va el presupuesto general con las condiciones del servicio. La cuota y los servicios son los del presupuesto personalizado que se envió por correo.',
  },
  ca: {
    personalizado: 'El pressupost personalitzat que em vau enviar per correu',
    importe: 'Quina quota mensual, sense IVA, posa en aquest pressupost? *',
    inicio: 'Des de quin mes vols que comencem? *',
    inicioHint: 'Aquest mes es cobra complet.',
    titulo: 'Acceptació del pressupost',
    intro: 'Això és el que contractaràs:',
    noSabe: 'Com que encara no has triat pla, aquest formulari no et compromet a res: en parlem amb tu i ho tanquem.',
    ver: 'Veure i descarregar el pressupost complet amb les condicions (PDF)',
    clave1: 'Sense permanència: et pots donar de baixa quan vulguis, avisant amb un mes d’antelació.',
    clave2_autonomo: 'El canvi de gestoria és gratuït si et quedes com a mínim 6 mesos. Si et dones de baixa abans, es facturen 80 € + IVA.',
    clave2_sl: 'El canvi de gestoria és gratuït si et quedes com a mínim 6 mesos. Si et dones de baixa abans, es facturen 150 € + IVA.',
    clave3: 'Els serveis que no entren al teu pla es cobren a part, segons les tarifes del pressupost.',
    clave4_sl: 'Si cal tancar un exercici que va portar una altra gestoria (Impost sobre Societats, llibres i comptes anuals), es facturen 150 € + IVA, més les taxes del Registre.',
    acepto: 'He llegit i accepto el pressupost i les seves condicions del servei, i contracto els serveis d’Asesoría Madal indicats al resum.',
    representa: 'Declaro que tinc facultats per contractar en nom de la societat.',
    proceso: 'El contracte queda tancat quan prems el botó. Abans pots revisar i corregir totes les teves respostes. Guardem l’acceptació i te n’enviem una còpia en PDF per correu. El pots formalitzar en castellà, català o anglès.',
    boton: 'Acceptar el pressupost i enviar',
    descargar: 'Descarregar el justificant de la contractació (PDF)',
    archivo: 'Pressupost acceptat.pdf',
    l_plan: 'Pla', l_cuota: 'Quota', l_prog: 'Programa de facturació', l_dia: 'Dia de cobrament', l_inicio: 'Comencem el',
    masIva: '+ IVA', mes: '/mes', conIva: 'amb IVA', diaDe: 'el {d} de cada mes',
    prog_extra: '5 € + IVA/mes', prog_incluido: 'inclòs', prog_no: 'no contractat', prog_nose: 'pendent de decidir (no contractat)',
    planPersonalizado: 'Pressupost personalitzat enviat per correu',
    pdfTitulo: 'Justificant d’acceptació del pressupost',
    pdfPrestador: 'Prestador', pdfCliente: 'Client', pdfRepresentante: 'Representant', pdfContratado: 'Què s’ha contractat', pdfDeclara: 'Què ha acceptat el client',
    pdfPrueba: 'Dades de l’acceptació', pdfFecha: 'Data i hora (Madrid)', pdfIp: 'Adreça IP', pdfNav: 'Navegador', pdfId: 'Referència', pdfVersion: 'Versió del pressupost', pdfHuella: 'Empremta del PDF del pressupost (SHA-256)', pdfCorreo: 'Correu', pdfTel: 'Telèfon',
    pdfMedio: 'Acceptat per mitjans electrònics a asesoriamadal.es, en enviar el formulari de canvi de gestoria (arts. 23 a 28 de la Llei 34/2002).',
    pdfAnexo: 'A continuació hi ha el pressupost complet amb les seves condicions, tal com estava publicat en acceptar-lo.',
    pdfAnexoPers: 'A continuació hi ha el pressupost general amb les condicions del servei. La quota i els serveis són els del pressupost personalitzat que es va enviar per correu.',
  },
  en: {
    personalizado: 'The personalised quote you emailed me',
    importe: 'What monthly fee, excluding VAT, does that quote show? *',
    inicio: 'Which month would you like us to start? *',
    inicioHint: 'That month is charged in full.',
    titulo: 'Accepting the quote',
    intro: 'This is what you are signing up for:',
    noSabe: 'As you have not chosen a plan yet, this form does not commit you to anything: we will talk to you and settle it.',
    ver: 'View and download the full quote with the terms (PDF)',
    clave1: 'No lock-in: you can cancel whenever you like, with one month’s notice.',
    clave2_autonomo: 'Switching to us is free if you stay at least 6 months. If you cancel earlier, €80 + VAT is charged.',
    clave2_sl: 'Switching to us is free if you stay at least 6 months. If you cancel earlier, €150 + VAT is charged.',
    clave3: 'Services outside your plan are charged separately, at the rates in the quote.',
    clave4_sl: 'If we have to close a financial year kept by another accountant (Corporation Tax, books and annual accounts), €150 + VAT is charged, plus the Registry fees.',
    acepto: 'I have read and accept the quote and its terms of service, and I engage Asesoría Madal for the services shown in the summary.',
    representa: 'I declare that I am authorised to enter into contracts on behalf of the company.',
    proceso: 'The contract is concluded when you press the button. Before that, you can review and correct all your answers. We keep a record of your acceptance and email you a PDF copy. You can complete this in Spanish, Catalan or English.',
    boton: 'Accept quote and send',
    descargar: 'Download your proof of contract (PDF)',
    archivo: 'Accepted quote.pdf',
    l_plan: 'Plan', l_cuota: 'Fee', l_prog: 'Invoicing software', l_dia: 'Payment day', l_inicio: 'We start in',
    masIva: '+ VAT', mes: '/month', conIva: 'incl. VAT', diaDe: 'day {d} of each month',
    prog_extra: '€5 + VAT/month', prog_incluido: 'included', prog_no: 'not contracted', prog_nose: 'to be decided (not contracted)',
    planPersonalizado: 'Personalised quote sent by email',
    pdfTitulo: 'Proof of acceptance of the quote',
    pdfPrestador: 'Provider', pdfCliente: 'Client', pdfRepresentante: 'Representative', pdfContratado: 'What has been contracted', pdfDeclara: 'What the client has accepted',
    pdfPrueba: 'Acceptance details', pdfFecha: 'Date and time (Madrid)', pdfIp: 'IP address', pdfNav: 'Browser', pdfId: 'Reference', pdfVersion: 'Quote version', pdfHuella: 'Fingerprint of the quote PDF (SHA-256)', pdfCorreo: 'Email', pdfTel: 'Phone',
    pdfMedio: 'Accepted electronically at asesoriamadal.es by sending the form to switch accountants (articles 23 to 28 of Spanish Law 34/2002).',
    pdfAnexo: 'The full quote with its terms follows, as published at the time of acceptance.',
    pdfAnexoPers: 'The general quote with the terms of service follows. The fee and services are those in the personalised quote sent by email.',
  },
};

export const euros = (n: number, lang: Idioma) => {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return lang === 'en' ? '€' + s : s.replace('.', ',') + ' €';
};
const LOCALE = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB' } as const;
export const mesTexto = (aaaamm: string, lang: Idioma) => {
  const [a, m] = aaaamm.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALE[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, 1)));
};
// Meses que se pueden elegir para empezar: el actual (hora de Madrid) y los 6 siguientes.
export function mesesInicio(hoy = new Date()): string[] {
  const [a, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit' }).format(hoy).split('-').map(Number);
  return Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(a, m - 1 + i, 1)).toISOString().slice(0, 7));
}

// Resumen de lo contratado: pares [etiqueta, valor], igual en pantalla, en la base de datos y en el PDF.
export function resumenContratado(d: DatosAceptacion, lang: Idioma): [string, string][] {
  const t = TEXTOS_ACEPTACION[lang];
  if (!d.plan) return [];
  const out: [string, string][] = [];
  if (d.plan.key === 'personalizado') {
    out.push([t.l_plan, t.planPersonalizado]);
    if (d.importe) out.push([t.l_cuota, `${euros(d.importe, lang)} ${t.masIva}${t.mes} (${euros(Math.round(d.importe * 121) / 100, lang)} ${t.conIva})`]);
  } else {
    out.push([t.l_plan, d.plan.nombre]);
    out.push([t.l_cuota, `${d.plan.precio} ${t.masIva}${t.mes}. ${d.plan.iva}${d.plan.duracion ? '. ' + d.plan.duracion : ''}`]);
  }
  // En los planes Equipo y Expansión de SL el programa va incluido; en el resto son 5 € + IVA/mes.
  const incluido = d.tipo === 'sl' && ['equipo', 'expansion'].includes(d.plan.key);
  if (d.facturacion) out.push([t.l_prog, d.facturacion === 'no' ? t.prog_no : d.facturacion === 'no_sabe' ? t.prog_nose : d.plan.key === 'personalizado' ? t.planPersonalizado : incluido ? t.prog_incluido : t.prog_extra]);
  if (d.diaCobro) out.push([t.l_dia, t.diaDe.replace('{d}', String(d.diaCobro))]);
  if (d.inicio) out.push([t.l_inicio, mesTexto(d.inicio, lang)]);
  return out;
}
