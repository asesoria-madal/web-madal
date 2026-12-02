// Avisos del área de clientes (Edurne, 2026-12-02). Recuadro arriba del todo del portal, en el idioma en que el
// cliente lo tenga abierto. Tres fuentes:
//   1. Por calendario: se calculan aquí con la fecha de Madrid y salen solos cada año (facturas del mes anterior,
//      impuestos del trimestre, campaña de la renta, «antes del 31 de diciembre»).
//   2. Generales del equipo: tabla avisos_portal con cliente_id NULL, filtrados por `para` (todos|autonomo|sl).
//   3. Individuales: avisos_portal con cliente_id del cliente (los pone el equipo o n8n, p. ej. certificados).
// Los de 1 y 2 se pueden cerrar (se recuerda en el navegador); los individuales van en otro color y NO se pueden
// cerrar, para que no los descarten sin leerlos (Edurne). Desaparecen cuando pasa su fecha `hasta`.
import type { SupabaseClient } from '@supabase/supabase-js';

type Lang = 'es' | 'ca' | 'en';
type Nivel = 'info' | 'recordatorio' | 'urgente';
interface Aviso { id: string; nivel: Nivel; titulo: string; texto: string; enlace?: string; enlaceTexto?: string; personal: boolean }
interface Fila {
  id: string; cliente_id: string | null; para: string; nivel: string;
  titulo_es: string; titulo_ca: string | null; titulo_en: string | null;
  texto_es: string | null; texto_ca: string | null; texto_en: string | null;
  enlace: string | null;
}

const MESES: Record<Lang, string[]> = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  ca: ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
// Catalán: «de gener» pero «d'abril», «d'agost», «d'octubre».
const deMes = (lang: Lang, mes: string) => (lang === 'ca' ? (/^[aeiou]/.test(mes) ? `d'${mes}` : `de ${mes}`) : lang === 'es' ? `de ${mes}` : mes);

const T: Record<Lang, {
  region: string; cerrar: string; masInfo: string; paraTi: string;
  facturasTit: (mes: string) => string; facturasTxt: (mes: string, dia: number) => string;
  trimTit: (t: number, y: number) => string; trimTxt: string; trimEnero: string;
  rentaTit: (y: number) => string; rentaTxt: string;
  diciembreTit: string; diciembreTxt: string;
}> = {
  es: {
    region: 'Avisos', cerrar: 'Cerrar aviso', masInfo: 'Más información', paraTi: 'Para ti',
    facturasTit: (m) => `Súbenos las facturas ${m}`,
    facturasTxt: (m, d) => `Sube las facturas y tickets ${m} antes del día ${d}, así llevamos tu contabilidad al día.`,
    trimTit: (t, y) => `Estamos con tus impuestos del ${t}T ${y}`,
    trimTxt: 'Si te falta subir alguna factura o ticket del trimestre, súbelo cuanto antes. Te enviaremos los borradores para que los revises.',
    trimEnero: ' En enero también presentamos los resúmenes anuales que te correspondan.',
    rentaTit: (y) => `Campaña de la renta ${y}`,
    rentaTxt: 'Ya ha empezado la campaña de la renta. Escríbenos si quieres que te la hagamos o si tienes dudas.',
    diciembreTit: 'Antes del 31 de diciembre',
    diciembreTxt: 'Todavía puedes hacer algunas cosas este año para pagar menos impuestos. Te lo contamos en este artículo.',
  },
  ca: {
    region: 'Avisos', cerrar: 'Tanca l’avís', masInfo: 'Més informació', paraTi: 'Per a tu',
    facturasTit: (m) => `Puja’ns les factures ${m}`,
    facturasTxt: (m, d) => `Puja les factures i tiquets ${m} abans del dia ${d}, així portem la teva comptabilitat al dia.`,
    trimTit: (t, y) => `Estem amb els teus impostos del ${t}T ${y}`,
    trimTxt: 'Si et falta pujar alguna factura o tiquet del trimestre, puja’l com més aviat millor. T’enviarem els esborranys perquè els revisis.',
    trimEnero: ' Al gener també presentem els resums anuals que et corresponguin.',
    rentaTit: (y) => `Campanya de la renda ${y}`,
    rentaTxt: 'Ja ha començat la campanya de la renda. Escriu-nos si vols que te la fem o si tens dubtes.',
    diciembreTit: 'Abans del 31 de desembre',
    diciembreTxt: 'Encara pots fer algunes coses aquest any per pagar menys impostos. T’ho expliquem en aquest article.',
  },
  en: {
    region: 'Notices', cerrar: 'Close notice', masInfo: 'More information', paraTi: 'For you',
    facturasTit: (m) => `Send us your ${m} invoices`,
    facturasTxt: (m, d) => `Upload your ${m} invoices and receipts before the ${d}th so we can keep your books up to date.`,
    trimTit: (t, y) => `We’re working on your Q${t} ${y} taxes`,
    trimTxt: 'If you still have invoices or receipts from the quarter to upload, please do so as soon as possible. We’ll send you the drafts to review.',
    trimEnero: ' In January we also file the annual summaries that apply to you.',
    rentaTit: (y) => `${y} income tax return season`,
    rentaTxt: 'The income tax return season has started. Write to us if you’d like us to prepare yours or if you have any questions.',
    diciembreTit: 'Before 31 December',
    diciembreTxt: 'There are still a few things you can do this year to pay less tax. We explain them in this article.',
  },
};

const CLAVE_CERRADOS = 'portal-avisos-cerrados';
function leerCerrados(): string[] {
  try { return JSON.parse(localStorage.getItem(CLAVE_CERRADOS) || '[]'); } catch { return []; }
}
function guardarCerrado(id: string) {
  try {
    // Se guardan los 100 últimos: los de calendario llevan el año en el id y no se acumulan sin fin.
    const lista = [...leerCerrados().filter((x) => x !== id), id].slice(-100);
    localStorage.setItem(CLAVE_CERRADOS, JSON.stringify(lista));
  } catch { /* sin almacenamiento: el aviso volverá a salir, no pasa nada */ }
}

// Fecha de hoy en Madrid, como { y, m (1-12), d } y como AAAA-MM-DD.
function hoyMadrid() {
  const iso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d, iso };
}

// Primer día del mes siguiente a (año, mes 1-12), como AAAA-MM-DD: un mes cuenta si el cliente empezó antes.
const finDeMes = (y: number, m: number) => (m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`);

// inicio (AAAA-MM-DD o ''): no se le piden meses anteriores a cuando empezó con nosotros (Edurne, 2026-12-02),
// igual que en el correo «Facturas del mes». Aquí es la más tardía entre la creación de la ficha y la fecha de
// alta de actividad (el correo usa las fechas de HubSpot, que el portal no tiene).
function avisosDeCalendario(lang: Lang, tipo: string | null, inicio: string): Aviso[] {
  const t = T[lang];
  const { y, m, d } = hoyMadrid();
  const out: Aviso[] = [];
  // 1. Facturas del mes anterior: del 1 al 5 (al 8 en enero, por las fiestas). Mismo plazo que el correo «Facturas del mes».
  const limite = m === 1 ? 8 : 5;
  const yMesAnt = m === 1 ? y - 1 : y, mesAntNum = m === 1 ? 12 : m - 1;
  if (d <= limite && (!inicio || inicio < finDeMes(yMesAnt, mesAntNum))) {
    const mesAnt = MESES[lang][(m + 10) % 12];
    const yAnt = m === 1 ? y - 1 : y;
    out.push({ id: `cal-facturas-${yAnt}-${m === 1 ? 12 : m - 1}`, nivel: 'recordatorio', personal: false,
      titulo: t.facturasTit(deMes(lang, mesAnt)), texto: t.facturasTxt(deMes(lang, mesAnt), limite) });
  }
  // 2. Impuestos del trimestre: del 1 al 20 de abril, julio y octubre; del 1 al 30 en enero.
  const trim = m === 1 ? 4 : (m - 1) / 3;
  const yTrim = m === 1 ? y - 1 : y;
  if ([1, 4, 7, 10].includes(m) && d <= (m === 1 ? 30 : 20) && (!inicio || inicio < finDeMes(yTrim, trim * 3))) {
    out.push({ id: `cal-trimestre-${yTrim}-${trim}`, nivel: 'info', personal: false,
      titulo: t.trimTit(trim, yTrim), texto: t.trimTxt + (m === 1 ? t.trimEnero : '') });
  }
  // 3. Campaña de la renta (abril a junio), solo autónomos.
  if (tipo === 'autonomo' && m >= 4 && m <= 6) {
    out.push({ id: `cal-renta-${y - 1}`, nivel: 'info', personal: false, titulo: t.rentaTit(y - 1), texto: t.rentaTxt });
  }
  // 4. Del 1 al 15 de diciembre: lo que aún se puede hacer antes de cerrar el año.
  if (m === 12 && d <= 15) {
    out.push({ id: `cal-diciembre-${y}`, nivel: 'info', personal: false, titulo: t.diciembreTit, texto: t.diciembreTxt,
      enlace: `${lang === 'es' ? '' : '/' + lang}/blog/antes-del-31-de-diciembre` });
  }
  return out;
}

function deFila(f: Fila, lang: Lang): Aviso {
  const pick = (k: 'titulo' | 'texto') => ((f as unknown as Record<string, string | null>)[`${k}_${lang}`] || '').trim() || (f[`${k}_es`] || '').trim();
  const nivel = (['info', 'recordatorio', 'urgente'].includes(f.nivel) ? f.nivel : 'info') as Nivel;
  // Solo enlaces http(s) o rutas de la web; cualquier otra cosa se ignora.
  const enlace = f.enlace && /^(https?:\/\/|\/)/.test(f.enlace.trim()) ? f.enlace.trim() : undefined;
  return { id: f.id, nivel, titulo: pick('titulo'), texto: pick('texto'), enlace, personal: Boolean(f.cliente_id) };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function pintar(cont: HTMLElement, avisos: Aviso[], lang: Lang) {
  const t = T[lang];
  const cerrados = new Set(leerCerrados());
  const visibles = avisos.filter((a) => a.personal || !cerrados.has(a.id));
  cont.innerHTML = '';
  cont.hidden = visibles.length === 0;
  cont.setAttribute('aria-label', t.region);
  for (const a of visibles) {
    const el = document.createElement('div');
    el.className = `portal-aviso aviso-${a.nivel}${a.personal ? ' aviso-personal' : ''}`;
    el.setAttribute('role', a.nivel === 'urgente' ? 'alert' : 'status');
    const parrafos = a.texto ? a.texto.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join('') : '';
    const externo = a.enlace && /^https?:/.test(a.enlace);
    el.innerHTML = `<div class="portal-aviso-cuerpo">
        ${a.personal ? `<span class="portal-aviso-etiqueta">${esc(t.paraTi)}</span>` : ''}
        <strong class="portal-aviso-titulo">${esc(a.titulo)}</strong>${parrafos}
        ${a.enlace ? `<a class="portal-aviso-enlace" href="${esc(a.enlace)}"${externo ? ' target="_blank" rel="noopener"' : ''}>${esc(t.masInfo)} →</a>` : ''}
      </div>`;
    if (!a.personal) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'portal-aviso-cerrar'; b.setAttribute('aria-label', t.cerrar); b.textContent = '×';
      b.addEventListener('click', () => { guardarCerrado(a.id); el.remove(); if (!cont.querySelector('.portal-aviso')) cont.hidden = true; });
      el.appendChild(b);
    }
    cont.appendChild(el);
  }
}

// Se llama cada vez que se pinta un cliente (también cuando un admin cambia de cliente en el selector).
let pintadoPara = 0;
export async function renderAvisos(supabase: SupabaseClient, cliente: { id: string; tipo_persona: string | null; inicio?: string }, lang: Lang) {
  const cont = document.getElementById('portal-avisos');
  if (!cont) return;
  const turno = ++pintadoPara;
  const calendario = avisosDeCalendario(lang, cliente.tipo_persona, cliente.inicio || '');
  pintar(cont, calendario, lang);
  const hoy = hoyMadrid().iso;
  const { data, error } = await supabase.from('avisos_portal')
    .select('id, cliente_id, para, nivel, titulo_es, titulo_ca, titulo_en, texto_es, texto_ca, texto_en, enlace')
    .lte('desde', hoy).gte('hasta', hoy).order('created_at', { ascending: false });
  if (turno !== pintadoPara || error || !data) return; // si falla, se quedan los de calendario
  // Un admin lee todas las filas: aquí se deja solo lo que vería este cliente.
  const propios = (data as Fila[]).filter((f) => f.cliente_id
    ? f.cliente_id === cliente.id
    : f.para === 'todos' || f.para === cliente.tipo_persona);
  const orden: Record<Nivel, number> = { urgente: 0, recordatorio: 1, info: 2 };
  const filas = propios.map((f) => deFila(f, lang)).filter((a) => a.titulo);
  // Primero los individuales; luego por importancia; los de calendario al final de su nivel.
  const todos = [...filas, ...calendario].sort((a, b) => Number(b.personal) - Number(a.personal) || orden[a.nivel] - orden[b.nivel]);
  pintar(cont, todos, lang);
}
