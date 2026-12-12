import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/blog',
    // El basename (sin la carpeta de idioma) se repite entre locales a propósito:
    // usamos la ruta completa como id para que no colisionen.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    lang: z.enum(['es', 'ca', 'en']),
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    // Solo para buscadores (<title> y meta description): el título visible (H1 y tarjetas)
    // y la descripción de las tarjetas siguen siendo title y description.
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    // 'pricing' (2026-12-12): artículos de la asesoría de precios, solo en castellano.
    cat: z.enum(['fiscalidad', 'contabilidad', 'laboral', 'finanzas', 'pricing']),
    date: z.coerce.date(),
    // Fecha de la última revisión de contenido. Opcional: si no se indica,
    // se asume que la fecha de publicación sigue siendo la vigente.
    updatedDate: z.coerce.date().optional(),
    // Normativa oficial citada (BOE, AEAT, Seguridad Social...). Opcional a
    // propósito: solo se rellena cuando aporta valor citar la norma exacta,
    // y siempre tras verificarla (ver "Verificación de contenido fiscal" en CLAUDE.md).
    sources: z.array(z.object({ label: z.string(), url: z.string().url() })).optional(),
    draft: z.boolean().default(false),
  }),
});

// Guías y casos de Madal Data (2026-12-12). Colección aparte del blog de la gestoría: no salen
// en /blog, ni en su buscador, ni en all.json (sin venta cruzada). Viven en /data/guias.
// Plan: ../MADAL-DATA-Estrategia-contenido-SEO.md. `pilar` es el id del servicio en
// src/components/data/dataServicios.ts; `interactivo` pinta una simulación o calculadora
// después del texto (ver src/pages/data/guias/[slug].astro).
const data = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/data' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    pilar: z.enum(['clientes', 'experimentacion', 'ubicacion', 'automatizacion']),
    tipo: z.enum(['guia', 'caso', 'estudio']).default('guia'),
    interactivo: z.enum(['peeking', 'poco-trafico', 'test-precio', 'coste-descuento']).optional(),
    // Resumen de 2-3 frases que va arriba del todo (respuesta directa para buscadores e IA).
    resumen: z.string(),
    date: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    sources: z.array(z.object({ label: z.string(), url: z.string().url() })).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog, data };
