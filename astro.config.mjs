// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://asesoriamadal.es',
  output: 'server',
  // Sin esto, Google indexaba /ruta y /ruta/ como URLs distintas (con el
  // mismo canonical, pero dos entradas separadas en Search Console). Con
  // output "server" y el adaptador de Vercel, Astro redirige en servidor
  // (301) la variante con barra final a la que no la lleva, así que no
  // hace falta configurar la redirección aparte en Vercel.
  trailingSlash: 'never',
  // El artículo "precio-gestoria-online-2026" (en) se publicó antes con este
  // slug descriptivo en inglés; Google todavía tiene la URL vieja indexada
  // y da 404 (visto en Search Console). Redirigimos para no perder ese
  // rastro en vez de dejarlo roto.
  redirects: {
    // La línea Pricing reorganizó sus calculadoras bajo /pricing/calculadoras (2026-11-21).
    '/pricing/calculadora-tarifa': '/pricing/calculadoras/tarifa-por-hora',
    '/pricing/calculadora-servicio': '/pricing/calculadoras/precio-servicio',
    // Madal Pricing se integra en Madal Data (2026-12-07): las páginas de la
    // marca Pricing llevan a sus equivalentes de Data. Calculadoras y blog
    // siguen en /pricing/... (ver src/components/pricing/PricingFrame.astro).
    '/pricing': '/data',
    '/pricing/que-hacemos': '/data/servicios#clientes',
    '/pricing/planes': '/data/precios',
    '/pricing/calculadoras': '/data/herramientas',
    '/en/blog/how-much-does-an-online-accounting-firm-cost-in-spain': '/en/blog/precio-gestoria-online-2026',
  },
  adapter: vercel(),
  build: {
    // Una sola hoja de estilos global de ~7 KB para todo el sitio: meterla
    // inline en el <head> quita una petición bloqueante de la ruta crítica
    // de renderizado (ver hallazgo de PageSpeed sobre "Solicitudes que
    // bloquean el renderizado").
    inlineStylesheets: 'always',
  },
  integrations: [
    sitemap({
      // /solicitud no se indexa (llega solo por enlace directo); las páginas
      // de paginación del blog (/blog/pagina/N) llevan noindex porque no
      // deben competir con los artículos; aviso-legal/privacidad/cookies
      // llevan noindex a propósito (ver Layout), así que tampoco tiene
      // sentido listar ninguna de ellas en el sitemap. Lo mismo con los
      // formularios, que también llevan noindex. /pricing (línea Madal Pricing)
      // es pública e indexable desde 2026-11-21, con su blog y calculadora.
      filter: (page) =>
        !page.includes('/solicitud') &&
        !page.includes('/pagina/') &&
        !page.includes('/aviso-legal') &&
        !page.includes('/privacidad') &&
        !page.includes('/cookies') &&
        !page.includes('/formulario-') &&
        // /portal: acceso de clientes, sin valor en buscadores (noindex desde 2026-11-14).
        !/\/portal\/?$/.test(page),
      // Sin esto el sitemap no llevaba <lastmod> en ninguna URL. Usamos la
      // fecha de este build: es un dato real (cuándo se generó este HTML
      // exacto), no inventado, aunque no distinga qué páginas cambiaron de
      // verdad de las que no.
      serialize(item) {
        item.lastmod = new Date().toISOString();
        return item;
      },
    }),
  ],
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'ca', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
