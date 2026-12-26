// ---------- avisos fiscales al cliente (Edurne, 2026-12-11) ----------
// avisosCliente(datos, ctx) -> borradores de correo para el cliente, en su idioma, que la pantalla /portal/revision
// enseña al revisar la factura. El equipo los lee, los cambia si hace falta y pulsa «Enviar correo al cliente»:
// los manda n8n («Aviso fiscal al cliente», webhook POST aviso-fiscal) con la factura adjunta y copia oculta a contacto@.
// Nada se envía solo.
//
// Casos (comprobados con NotebookLM «Blog y FAQs AM» el 2026-12-11):
//   alquiler_sin_retencion  recibida de alquiler (grupo 12 o cuenta 621) de un arrendador español sin retención. Si es un local
//                           para la actividad, hay que retener el 19 % (art. 75.3.g RIRPF: salvo rentas de hasta 900 € al año
//                           por arrendador o certificado de exención del arrendador; la vivienda habitual no lleva retención).
//   alquiler_115            recibida de alquiler con retención y el cliente no tiene el 115 en la ficha: hay que presentar el
//                           115 trimestral y el 180 anual.
//   ue_con_iva              proveedor de otro país de la UE que cobra IVA: entre empresas no debe (art. 69 y 84 LIVA); ese IVA
//                           no se deduce en España (art. 92 LIVA). Factura rectificada con el NIF-IVA (ES + NIF), alta en el ROI
//                           si no la tiene (036, casilla 582), o devolución por el modelo 360.
//   emitida_ue_con_iva      factura del cliente a una empresa de otro país de la UE (NIF-IVA válido en VIES) con IVA: va sin IVA
//                           (servicios: no sujeta, art. 69; bienes: exenta, art. 25) y hay que hacer una rectificativa (art. 15
//                           RD 1619/2012). Va en el 349.
//   extranjero_216          primer pago a un proveedor de fuera de España: para saber si hay que retener (216) hay que saber qué
//                           se paga. Solo si el equipo no lo ha clasificado todavía.
// Sin rayas largas (regla de los correos). Catalán e inglés: primer borrador sin revisión nativa, como el resto de la web.
import type { DatosIva } from './revisarIva';
import { avisoNifMalEscrito } from './nif';

export type Idioma = 'es' | 'ca' | 'en';
export type AvisoCliente = { tipo: string; titulo: string; asunto: string; cuerpo: string };
export type CtxAviso = {
  idioma?: string | null; nombreCliente?: string | null; tipoPersona?: string | null; grupo?: string | null; modelos?: string[] | null;
  proveedor?: string | null; numero?: string | null; fecha?: string | null; total?: number | null; clasificado?: boolean;
};

const UE = ['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'FI', 'FR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK'];
const esEspanol = (nif: string) => /^([\dXYZ]\d{7}[A-Z]|[A-W]\d{7}[0-9A-J])$/.test(nif);

export function avisosCliente(d: (DatosIva & { tipo?: string | null; emisor?: { nif?: string | null; nombre?: string | null } | null; receptor?: { nif?: string | null; nombre?: string | null } | null }) | null | undefined, ctx: CtxAviso): AvisoCliente[] {
  if (!d) return [];
  const L: Idioma = ctx.idioma === 'ca' || ctx.idioma === 'en' ? ctx.idioma : 'es';
  const emitida = d.tipo === 'emitida';
  const contra = (emitida ? d.receptor : d.emisor) || {};
  const nif = String(contra.nif || '').toUpperCase().replace(/[\s-]/g, '');
  if (!nif || nif === 'SINNIF') return [];
  const intra = UE.includes(nif.slice(0, 2));
  const espanol = esEspanol(nif);
  const isp = d.sin_iva === 'inversion_sujeto_pasivo';
  const cuota = isp && !emitida ? 0 : (d.lineas || []).reduce((s, l) => s + (Number(l && l.cuota) || 0), 0);
  const conIva = Math.abs(cuota) > 0.005;
  const grupo = String(ctx.grupo || '');
  const alquiler = /^621/.test(grupo) || grupo === '12';
  const ret = d.retencion && d.retencion.cuota ? d.retencion : null;
  const modelos = (ctx.modelos || []).map(String);
  const roi = modelos.includes('349');

  const quien = (ctx.proveedor || contra.nombre || nif) as string;
  const fact = [ctx.numero ? (L === 'en' ? 'no. ' : 'nº ') + ctx.numero : '', ctx.fecha ? (L === 'en' ? 'of ' : 'del ') + ctx.fecha.slice(0, 10).split('-').reverse().join('-') : ''].filter(Boolean).join(' ');
  const hola = { es: 'Hola ' + (ctx.nombreCliente || '') + ',', ca: 'Hola ' + (ctx.nombreCliente || '') + ',', en: 'Hi ' + (ctx.nombreCliente || '') + ',' }[L].replace(' ,', ',');
  const firma = { es: 'Un saludo,\nAsesoría Madal', ca: 'Salutacions,\nAsesoría Madal', en: 'Best regards,\nAsesoría Madal' }[L];
  const adj = { es: 'Te adjuntamos la factura.', ca: "T'adjuntem la factura.", en: 'The invoice is attached.' }[L];
  const dudas = { es: 'Si tienes cualquier duda, contesta a este correo.', ca: 'Si tens qualsevol dubte, contesta aquest correu.', en: 'If you have any questions, just reply to this email.' }[L];
  const montar = (asunto: string, parrafos: string[]) => ({ asunto, cuerpo: [hola, ...parrafos, adj + ' ' + dudas, firma].join('\n\n') });
  const out: AvisoCliente[] = [];

  if (!emitida && alquiler && espanol && !ret) {
    const t = {
      es: montar('Factura de alquiler de ' + quien + ' sin retención', [
        'Hemos revisado la factura de alquiler de ' + quien + ' ' + fact + ' y no lleva retención de IRPF.',
        'Si es el alquiler de un local u oficina para tu actividad, en la factura tiene que aparecer una retención del 19 % sobre la base del alquiler. Esa retención la pagas tú a Hacienda en lugar del arrendador, cada trimestre (modelo 115), y por eso pagas al arrendador un importe menor.',
        'Solo no se retiene si el arrendador tiene un certificado de Hacienda que le exime (en ese caso, pídele una copia y nos la mandas), si en todo el año le pagas 900 € o menos, o si se trata de tu vivienda.',
        '¿Nos confirmas de qué es este alquiler? Si es un local u oficina, pide al arrendador que rectifique la factura con la retención, o mándanos su certificado de exención.']),
      ca: montar('Factura de lloguer de ' + quien + ' sense retenció', [
        'Hem revisat la factura de lloguer de ' + quien + ' ' + fact + ' i no porta retenció d\'IRPF.',
        "Si és el lloguer d'un local o oficina per a la teva activitat, a la factura hi ha d'aparèixer una retenció del 19 % sobre la base del lloguer. Aquesta retenció la pagues tu a Hisenda en lloc de l'arrendador, cada trimestre (model 115), i per això pagues a l'arrendador un import menor.",
        "Només no es reté si l'arrendador té un certificat d'Hisenda que l'eximeix (en aquest cas, demana-li'n una còpia i ens la envies), si en tot l'any li pagues 900 € o menys, o si es tracta del teu habitatge.",
        "Ens confirmes de què és aquest lloguer? Si és un local o oficina, demana a l'arrendador que rectifiqui la factura amb la retenció, o envia'ns el seu certificat d'exempció."]),
      en: montar('Rent invoice from ' + quien + ' without withholding', [
        'We have reviewed the rent invoice from ' + quien + ' ' + fact + ' and it does not include any income tax withholding.',
        'If this is the rent of premises or an office for your business, the invoice must show a 19% withholding on the rent. You pay that amount to the Tax Agency instead of the landlord, every quarter (form 115), which is why you pay the landlord a smaller amount.',
        'The only exceptions are a Tax Agency certificate exempting the landlord (if so, ask them for a copy and send it to us), total rent of 900 € or less in the year, or rent of your home.',
        'Could you confirm what this rent is for? If it is premises or an office, ask the landlord to correct the invoice with the withholding, or send us their exemption certificate.']),
    }[L];
    out.push({ tipo: 'alquiler_sin_retencion', titulo: 'Alquiler sin retención', ...t });
  }

  if (!emitida && alquiler && ret && !modelos.includes('115')) {
    const t = {
      es: montar('Retenciones del alquiler: modelo 115', [
        'Hemos visto en la factura de alquiler de ' + quien + ' ' + fact + ' que retienes el ' + String(ret.pct).replace('.', ',') + ' % del alquiler.',
        'Esa retención hay que ingresarla en Hacienda cada trimestre con el modelo 115 (del 1 al 20 de abril, julio, octubre y enero), y en enero se presenta además el resumen anual, el modelo 180. A partir de ahora los presentamos nosotros: te enviaremos el borrador con el resto de impuestos del trimestre.',
        'Si has pagado otros meses de alquiler con retención que no nos hayas pasado, mándanos esas facturas para incluirlas.']),
      ca: montar('Retencions del lloguer: model 115', [
        'Hem vist a la factura de lloguer de ' + quien + ' ' + fact + ' que retens el ' + String(ret.pct).replace('.', ',') + ' % del lloguer.',
        "Aquesta retenció s'ha d'ingressar a Hisenda cada trimestre amb el model 115 (de l'1 al 20 d'abril, juliol, octubre i gener), i al gener es presenta també el resum anual, el model 180. A partir d'ara els presentem nosaltres: t'enviarem l'esborrany amb la resta d'impostos del trimestre.",
        "Si has pagat altres mesos de lloguer amb retenció que no ens hagis passat, envia'ns aquestes factures per incloure-les."]),
      en: montar('Rent withholding: form 115', [
        'We have seen in the rent invoice from ' + quien + ' ' + fact + ' that you withhold ' + String(ret.pct) + '% of the rent.',
        'That withholding must be paid to the Tax Agency every quarter with form 115 (1st to 20th of April, July, October and January), and in January the annual summary, form 180, is also filed. From now on we will file them for you: we will send you the draft together with the rest of the quarter\'s taxes.',
        'If you have paid other months of rent with withholding that you have not sent us yet, please send us those invoices so we can include them.']),
    }[L];
    out.push({ tipo: 'alquiler_115', titulo: 'Alquiler con retención sin el 115', ...t });
  }

  if (!emitida && intra && conIva) {
    const extraRoi = {
      es: roi ? 'Ya estás dado de alta en el registro de operadores intracomunitarios: tu NIF-IVA es ES seguido de tu NIF. Pásaselo al proveedor para que rectifique la factura sin IVA.' : 'Para que no te cobren IVA tienes que estar dado de alta en el registro de operadores intracomunitarios (ROI) y darle al proveedor tu NIF-IVA (ES seguido de tu NIF). Ahora no lo estás: si compras a menudo a proveedores de otros países de la UE, podemos darte de alta nosotros. Dinos si quieres.',
      ca: roi ? "Ja estàs donat d'alta al registre d'operadors intracomunitaris: el teu NIF-IVA és ES seguit del teu NIF. Passa-li al proveïdor perquè rectifiqui la factura sense IVA." : "Perquè no et cobrin IVA has d'estar donat d'alta al registre d'operadors intracomunitaris (ROI) i donar al proveïdor el teu NIF-IVA (ES seguit del teu NIF). Ara no ho estàs: si compres sovint a proveïdors d'altres països de la UE, et podem donar d'alta nosaltres. Digues-nos si vols.",
      en: roi ? 'You are already registered as an intra-EU operator: your VAT number is ES followed by your NIF. Give it to the supplier so they can correct the invoice without VAT.' : 'To avoid being charged VAT you need to be registered as an intra-EU operator (ROI) and give the supplier your VAT number (ES followed by your NIF). You are not registered yet: if you often buy from suppliers in other EU countries, we can register you. Just let us know.',
    }[L];
    const t = {
      es: montar('Factura de ' + quien + ' con IVA de otro país', [
        'La factura de ' + quien + ' ' + fact + ' es de un proveedor de otro país de la UE y te cobra IVA.',
        'Entre empresas de distintos países de la UE la factura va sin IVA, y el IVA lo declaramos nosotros en España. El IVA de otro país no se puede deducir aquí, así que, tal como está, ese IVA sería un gasto más para ti.',
        extraRoi,
        'Si no se puede rectificar, la contabilizamos con el IVA como gasto.']),
      ca: montar('Factura de ' + quien + " amb IVA d'un altre país", [
        'La factura de ' + quien + ' ' + fact + " és d'un proveïdor d'un altre país de la UE i et cobra IVA.",
        "Entre empreses de països diferents de la UE la factura va sense IVA, i l'IVA el declarem nosaltres a Espanya. L'IVA d'un altre país no es pot deduir aquí, així que, tal com està, aquest IVA seria una despesa més per a tu.",
        extraRoi,
        "Si no es pot rectificar, la comptabilitzem amb l'IVA com a despesa."]),
      en: montar('Invoice from ' + quien + ' with foreign VAT', [
        'The invoice from ' + quien + ' ' + fact + ' comes from a supplier in another EU country and charges you VAT.',
        'Between businesses in different EU countries the invoice goes without VAT, and we declare the VAT in Spain. VAT from another country cannot be deducted here, so as it stands that VAT would simply be an extra cost for you.',
        extraRoi,
        'If it cannot be corrected, we will record it with the VAT as an expense.']),
    }[L];
    out.push({ tipo: 'ue_con_iva', titulo: 'Proveedor de la UE que cobra IVA', ...t });
  }

  if (emitida && intra && conIva && d.vies && d.vies.valido) {
    const t = {
      es: montar('Tu factura a ' + quien + ' no debe llevar IVA', [
        'Hemos revisado tu factura ' + fact + ' a ' + quien + '. Es una empresa de otro país de la UE con NIF-IVA válido, y la factura lleva IVA.',
        'En este caso la factura va sin IVA: si son servicios, con la mención «Inversión del sujeto pasivo» (o «Reverse charge»), y si son bienes que se envían a otro país, como entrega intracomunitaria exenta. Hay que hacer una factura rectificativa que anule el IVA, y mandarla al cliente.',
        'Si facturas desde nuestro programa de facturación y necesitas ayuda para hacer la rectificativa, contesta a este correo y te ayudamos.']),
      ca: montar('La teva factura a ' + quien + " no ha de portar IVA", [
        'Hem revisat la teva factura ' + fact + ' a ' + quien + ". És una empresa d'un altre país de la UE amb NIF-IVA vàlid, i la factura porta IVA.",
        "En aquest cas la factura va sense IVA: si són serveis, amb la menció «Inversió del subjecte passiu» (o «Reverse charge»), i si són béns que s'envien a un altre país, com a lliurament intracomunitari exempt. Cal fer una factura rectificativa que anul·li l'IVA, i enviar-la al client.",
        "Si factures des del nostre programa de facturació i necessites ajuda per fer la rectificativa, contesta aquest correu i t'ajudem."]),
      en: montar('Your invoice to ' + quien + ' should not include VAT', [
        'We have reviewed your invoice ' + fact + ' to ' + quien + '. It is a business in another EU country with a valid VAT number, and the invoice includes VAT.',
        'In this case the invoice goes without VAT: for services, with the note «Reverse charge», and for goods shipped to another country, as an exempt intra-community supply. A corrective invoice cancelling the VAT has to be issued and sent to the client.',
        'If you invoice from our invoicing program and need help with the corrective invoice, just reply to this email and we will help you.']),
    }[L];
    out.push({ tipo: 'emitida_ue_con_iva', titulo: 'Factura emitida a la UE con IVA', ...t });
  }

  if (!emitida && !espanol && !ctx.clasificado && !avisoNifMalEscrito(nif)) {
    const t = {
      es: montar('Pago a ' + quien + ': ¿qué es?', [
        'Hemos recibido la factura de ' + quien + ' ' + fact + ', un proveedor de fuera de España.',
        'Según lo que se pague, a veces hay que retener una parte y pagarla a Hacienda (modelo 216): pasa, por ejemplo, con el alquiler de un inmueble en España, con licencias o derechos de uso (de software, marcas, contenidos…) o con intereses de un préstamo. Con un servicio normal (publicidad, una suscripción, un trabajo profesional) casi nunca.',
        '¿Nos dices brevemente qué es este pago? Con eso lo dejamos clasificado y no te lo volveremos a preguntar con las siguientes facturas de este proveedor.']),
      ca: montar('Pagament a ' + quien + ': què és?', [
        'Hem rebut la factura de ' + quien + ' ' + fact + ", un proveïdor de fora d'Espanya.",
        "Segons el que es pagui, de vegades cal retenir-ne una part i pagar-la a Hisenda (model 216): passa, per exemple, amb el lloguer d'un immoble a Espanya, amb llicències o drets d'ús (de programari, marques, continguts…) o amb interessos d'un préstec. Amb un servei normal (publicitat, una subscripció, una feina professional) gairebé mai.",
        'Ens dius breument què és aquest pagament? Amb això el deixem classificat i no t\'ho tornarem a preguntar amb les properes factures d\'aquest proveïdor.']),
      en: montar('Payment to ' + quien + ': what is it?', [
        'We have received the invoice from ' + quien + ' ' + fact + ', a supplier outside Spain.',
        'Depending on what is being paid, part of it sometimes has to be withheld and paid to the Tax Agency (form 216): for example, rent of a property in Spain, licences or rights of use (software, trademarks, content…) or interest on a loan. With an ordinary service (advertising, a subscription, professional work) almost never.',
        'Could you briefly tell us what this payment is for? Then we can classify it and will not ask again for future invoices from this supplier.']),
    }[L];
    out.push({ tipo: 'extranjero_216', titulo: 'Proveedor extranjero (216)', ...t });
  }
  return out;
}

// Clasificación de un proveedor extranjero para el 216 (tabla proveedores_extranjeros). Propuesta de «retiene» según el tipo;
// el equipo la puede cambiar. Servicio: normalmente no, si hay convenio y certificado de residencia fiscal del proveedor (válido
// un año); aun sin retención, el pago va en el resumen anual 296 con su clave de exención.
export const TIPOS_EXTRANJERO: Record<string, { texto: string; retiene: boolean }> = {
  servicio: { texto: 'Servicio (publicidad, suscripción, trabajo profesional…)', retiene: false },
  canon: { texto: 'Licencia o derechos de uso (canon)', retiene: true },
  alquiler: { texto: 'Alquiler de un inmueble en España', retiene: true },
  interes: { texto: 'Intereses', retiene: true },
  bienes: { texto: 'Compra de bienes', retiene: false },
  otro: { texto: 'Otro (mirar a mano)', retiene: true },
};
