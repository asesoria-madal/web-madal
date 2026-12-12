// Utilidades de las guías de Madal Data (colección `data`, 2026-12-12).
import { getCollection, type CollectionEntry } from 'astro:content';

export type Guia = CollectionEntry<'data'>;

/** Publicada: no es borrador y su fecha ya ha llegado. En desarrollo se ve todo. */
export function publicadaGuia(e: Guia): boolean {
  if (import.meta.env.DEV) return true;
  return !e.data.draft && e.data.date.getTime() <= Date.now();
}

/** Guías publicadas, de la más reciente a la más antigua. */
export async function getGuias(): Promise<Guia[]> {
  return (await getCollection('data', publicadaGuia)).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const PILARES: Record<Guia['data']['pilar'], { etiqueta: string; titulo: string; herramienta?: { href: string; texto: string } }> = {
  clientes: { etiqueta: 'CLIENTES Y MARGEN', titulo: 'Clientes y margen' },
  experimentacion: { etiqueta: 'EXPERIMENTACIÓN', titulo: 'Experimentación', herramienta: { href: '/data/herramientas/test-ab', texto: 'Calculadora de tests A/B' } },
  ubicacion: { etiqueta: 'UBICACIÓN', titulo: 'Ubicación y datos abiertos' },
  automatizacion: { etiqueta: 'AUTOMATIZACIÓN E IA', titulo: 'Automatización e IA' },
};

export const TIPOS: Record<Guia['data']['tipo'], string> = { guia: 'GUÍA', caso: 'CASO', estudio: 'ESTUDIO' };

export function fechaLarga(d: Date): string {
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
}
