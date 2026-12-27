// Enlaces del área de clientes a los artículos del blog que explican cada modelo (Edurne, 2026-12-27).
// Cada enlace va al apartado de ese modelo: el ancla se saca de los títulos del artículo al construir la web,
// así que si se cambia un título no se rompe. Si un artículo no tiene el apartado, el build falla a propósito.
import { getEntry, render } from 'astro:content';
import { localizedPath, useTranslations } from '../i18n/utils';
import type { Locale } from '../i18n/ui';

// Modelos con artículo propio (el ancla solo hace falta en los que comparten artículo).
const PROPIOS: Record<string, { articulo: string; ancla: boolean }> = {
  '303': { articulo: 'modelo-303-paso-a-paso', ancla: false },
  '130': { articulo: 'calculo-irpf-trimestral', ancla: false },
  '111': { articulo: 'modelo-111-retenciones', ancla: false },
  '115': { articulo: 'modelo-115-retenciones-alquiler', ancla: false },
  '200': { articulo: 'modelo-200-impuesto-sociedades', ancla: false },
  '390': { articulo: 'modelos-390-190-180', ancla: true },
  '190': { articulo: 'modelos-390-190-180', ancla: true },
  '180': { articulo: 'modelos-390-190-180', ancla: true },
};
// El resto, en el artículo general de cada tipo de cliente.
const GENERAL = { autonomo: 'interpretar-modelos-fiscales-aut', sl: 'interpretar-modelos-fiscales-sl' };
const MODELOS = {
  autonomo: ['303', '130', '111', '115', '349', '390', '190', '180', '347', '100'],
  sl: ['303', '111', '115', '202', '349', '390', '190', '180', '347', '200', '232'],
};

export async function guiasModelos(lang: Locale, tipo: 'autonomo' | 'sl'): Promise<{ href: string; texto: string }[]> {
  const t = useTranslations(lang).portal.doc;
  return Promise.all(MODELOS[tipo].map(async (m) => {
    const { articulo, ancla } = PROPIOS[m] ?? { articulo: GENERAL[tipo], ancla: true };
    const entrada = await getEntry('blog', `${lang}/${articulo}`);
    if (!entrada) throw new Error(`guiasModelos: falta el artículo ${lang}/${articulo}`);
    let href = localizedPath(`/blog/${entrada.data.slug}`, lang);
    if (ancla) {
      const titulo = (await render(entrada)).headings.find((h) => h.depth === 2 && new RegExp(`\\b${m}\\b`).test(h.text));
      if (!titulo) throw new Error(`guiasModelos: ${lang}/${articulo} no tiene apartado del modelo ${m}`);
      href += `#${titulo.slug}`;
    }
    return { href, texto: `${t.guiasModelosPrefijo} ${m}: ${t.guiasModelos[m]}` };
  }));
}
