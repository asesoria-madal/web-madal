// Información básica de protección de datos («primera capa», art. 11 LOPDGDD) que se enseña
// junto al botón de envío de cada formulario (2026-12-27). El detalle completo está en
// /privacidad. Si cambia la finalidad o la base legal allí, cambiarla también aquí.
// En los formularios de trabajadores la responsable es la empresa cliente; nosotros, encargados.
import type { Locale } from './ui';

export type TipoCapa = 'contacto' | 'cliente' | 'alta' | 'constitucion' | 'trabajador';
type Textos = {
  titulo: string; responsable: string; encargado: string; finalidad: string; legitimacion: string; destinatarios: string; derechos: string; mas: string;
  masPre: string; masLink: string; quien: string; empresa: string; dest: string; destContacto: string; der: string; derTrab: string;
  fin: Record<TipoCapa, string>; leg: Record<TipoCapa, string>;
};

const T: Record<Locale, Textos> = {
  es: {
    titulo: 'Información básica sobre protección de datos',
    responsable: 'Responsable', encargado: 'Encargado', finalidad: 'Finalidad', legitimacion: 'Legitimación', destinatarios: 'Destinatarios', derechos: 'Derechos', mas: 'Más información',
    masPre: 'en la', masLink: 'política de privacidad',
    quien: 'Hugo Madrid Rodríguez (Asesoría Madal).', empresa: 'la empresa que contrata al trabajador.',
    dest: 'proveedores que nos prestan servicio y las administraciones, notarías o registros que requiera el trámite.',
    destContacto: 'proveedores que nos prestan servicio. No cedemos tus datos a terceros, salvo obligación legal.',
    der: 'acceso, rectificación, supresión, oposición y los demás, en contacto@asesoriamadal.es.',
    derTrab: 'el trabajador puede ejercerlos ante su empresa; también puede escribirnos a contacto@asesoriamadal.es y se lo trasladamos.',
    fin: { contacto: 'responderte, prepararte una propuesta y hacer su seguimiento.', cliente: 'prestarte los servicios que contratas y gestionar el cambio de gestoría.', alta: 'tramitar tu alta como autónomo/a y, si sigues con nosotros, prestarte el servicio.', constitucion: 'tramitar la constitución de la sociedad y, si seguís con nosotros, prestaros el servicio.', trabajador: 'gestionar el contrato, la nómina, el alta o la baja y los trámites con la Seguridad Social.' },
    leg: { contacto: 'medidas precontractuales a petición tuya e interés legítimo para el seguimiento.', cliente: 'ejecución del contrato y obligaciones legales.', alta: 'ejecución del encargo y obligaciones legales; tu consentimiento para los datos de discapacidad u otra situación protegida.', constitucion: 'ejecución del encargo y obligaciones legales.', trabajador: 'la relación laboral y las obligaciones legales de la empresa.' },
  },
  ca: {
    titulo: 'Informació bàsica sobre protecció de dades',
    responsable: 'Responsable', encargado: 'Encarregat', finalidad: 'Finalitat', legitimacion: 'Legitimació', destinatarios: 'Destinataris', derechos: 'Drets', mas: 'Més informació',
    masPre: 'a la', masLink: 'política de privacitat',
    quien: 'Hugo Madrid Rodríguez (Asesoría Madal).', empresa: 'l’empresa que contracta el treballador.',
    dest: 'proveïdors que ens presten servei i les administracions, notaries o registres que requereixi el tràmit.',
    destContacto: 'proveïdors que ens presten servei. No cedim les teves dades a tercers, llevat d’obligació legal.',
    der: 'accés, rectificació, supressió, oposició i els altres, a contacto@asesoriamadal.es.',
    derTrab: 'el treballador els pot exercir davant la seva empresa; també ens pot escriure a contacto@asesoriamadal.es i li ho traslladem.',
    fin: { contacto: 'respondre’t, preparar-te una proposta i fer-ne el seguiment.', cliente: 'prestar-te els serveis que contractes i gestionar el canvi de gestoria.', alta: 'tramitar la teva alta com a autònom/a i, si continues amb nosaltres, prestar-te el servei.', constitucion: 'tramitar la constitució de la societat i, si continueu amb nosaltres, prestar-vos el servei.', trabajador: 'gestionar el contracte, la nòmina, l’alta o la baixa i els tràmits amb la Seguretat Social.' },
    leg: { contacto: 'mesures precontractuals a petició teva i interès legítim per al seguiment.', cliente: 'execució del contracte i obligacions legals.', alta: 'execució de l’encàrrec i obligacions legals; el teu consentiment per a les dades de discapacitat o una altra situació protegida.', constitucion: 'execució de l’encàrrec i obligacions legals.', trabajador: 'la relació laboral i les obligacions legals de l’empresa.' },
  },
  en: {
    titulo: 'Basic data protection information',
    responsable: 'Controller', encargado: 'Processor', finalidad: 'Purpose', legitimacion: 'Legal basis', destinatarios: 'Recipients', derechos: 'Rights', mas: 'More information',
    masPre: 'in the', masLink: 'privacy policy',
    quien: 'Hugo Madrid Rodríguez (Asesoría Madal).', empresa: 'the company that employs the worker.',
    dest: 'providers that work for us and the authorities, notaries or registries the procedure requires.',
    destContacto: 'providers that work for us. We do not share your data with third parties unless required by law.',
    der: 'access, rectification, erasure, objection and the rest, at contacto@asesoriamadal.es.',
    derTrab: 'the employee can exercise them with their company; they can also write to us at contacto@asesoriamadal.es and we will pass it on.',
    fin: { contacto: 'to reply to you, prepare a proposal and follow it up.', cliente: 'to provide the services you contract and manage the switch of accountant.', alta: 'to register you as self-employed and, if you stay with us, provide the service.', constitucion: 'to incorporate the company and, if you stay with us, provide the service.', trabajador: 'to manage the contract, payroll, registration or termination and the Social Security formalities.' },
    leg: { contacto: 'pre-contractual steps at your request and legitimate interest for the follow-up.', cliente: 'performance of the contract and legal obligations.', alta: 'performance of the engagement and legal obligations; your consent for data on disability or another protected situation.', constitucion: 'performance of the engagement and legal obligations.', trabajador: 'the employment relationship and the company’s legal obligations.' },
  },
};

// HTML y no componente, porque los formularios de alta y constitución se insertan con set:html.
export function primeraCapa(lang: Locale, tipo: TipoCapa): string {
  const t = T[lang];
  const trab = tipo === 'trabajador';
  const href = lang === 'es' ? '/privacidad' : `/${lang}/privacidad`;
  const filas: [string, string][] = [
    [t.responsable, trab ? t.empresa : t.quien],
    ...(trab ? [[t.encargado, t.quien] as [string, string]] : []),
    [t.finalidad, t.fin[tipo]],
    [t.legitimacion, t.leg[tipo]],
    [t.destinatarios, tipo === 'contacto' ? t.destContacto : t.dest],
    [t.derechos, trab ? t.derTrab : t.der],
    [t.mas, `${t.masPre} <a href="${href}" target="_blank" rel="noopener">${t.masLink}</a>.`],
  ];
  return `<div class="primera-capa"><p><strong>${t.titulo}</strong></p>${filas.map(([k, v]) => `<p><strong>${k}:</strong> ${v}</p>`).join('')}</div>`;
}
