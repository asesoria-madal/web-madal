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
    // Madal Pricing deja de ser una línea aparte (2026-12-12, decisión de Hugo): la asesoría de precios
    // es un servicio más de la gestoría (/asesoria-de-precios), las calculadoras pasan a /herramientas y
    // los artículos al blog. Todas las URL antiguas de /pricing redirigen (301) a su nuevo sitio para no
    // perder lo posicionado. Las dos primeras eran ya redirecciones de URL anteriores (2026-11-21).
    '/pricing': { status: 301, destination: '/asesoria-de-precios' },
    '/pricing/que-hacemos': { status: 301, destination: '/asesoria-de-precios' },
    '/pricing/planes': { status: 301, destination: '/asesoria-de-precios' },
    '/pricing/calculadoras': { status: 301, destination: '/herramientas' },
    '/pricing/calculadoras/tarifa-por-hora': { status: 301, destination: '/herramientas/tarifa-por-hora' },
    '/pricing/calculadoras/precio-servicio': { status: 301, destination: '/herramientas/precio-servicio' },
    '/pricing/calculadora-tarifa': { status: 301, destination: '/herramientas/tarifa-por-hora' },
    '/pricing/calculadora-servicio': { status: 301, destination: '/herramientas/precio-servicio' },
    '/pricing/blog': { status: 301, destination: '/blog' },
    '/pricing/blog/[slug]': { status: 301, destination: '/blog/[slug]' },
    // Madal Data (2026-12-24, Hugo): «Guías» y «Ejemplos» se sustituyen por una sola sección,
    // /data/casos-de-uso. Cada guía redirige (301) al caso de uso que cubre su tema.
    '/data/casos': { status: 301, destination: '/data/casos-de-uso' },
    '/data/guias': { status: 301, destination: '/data/casos-de-uso' },
    '/data/guias/por-que-no-mirar-test-ab-cada-dia': { status: 301, destination: '/data/casos-de-uso/saber-si-un-cambio-en-la-web-funciona' },
    '/data/guias/test-ab-con-poco-trafico': { status: 301, destination: '/data/casos-de-uso/saber-si-un-cambio-en-la-web-funciona' },
    '/data/guias/tests-de-precio-tienda-online': { status: 301, destination: '/data/casos-de-uso/subir-precios-sin-perder-ventas' },
    '/data/guias/coste-real-codigo-descuento': { status: 301, destination: '/data/casos-de-uso/descuentos-que-traen-ventas' },
    '/data/guias/analisis-cohortes-tienda-online': { status: 301, destination: '/data/casos-de-uso/que-clientes-son-rentables' },
    '/data/guias/datos-abiertos-para-elegir-ubicacion': { status: 301, destination: '/data/casos-de-uso/donde-abrir-mi-nueva-tienda' },
    '/data/guias/errores-n8n-que-fallan-sin-avisar': { status: 301, destination: '/data/casos-de-uso/que-tareas-se-pueden-automatizar' },
    '/data/guias/publicar-linkedin-n8n-ia': { status: 301, destination: '/data/casos-de-uso/que-tareas-se-pueden-automatizar' },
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
      // formularios, que también llevan noindex.
      filter: (page) =>
        !page.includes('/solicitud') &&
        !page.includes('/pagina/') &&
        !page.includes('/aviso-legal') &&
        !page.includes('/privacidad') &&
        !page.includes('/cookies') &&
        !page.includes('/formulario-') &&
        // /portal: acceso de clientes, sin valor en buscadores (noindex desde 2026-11-14).
        !/\/portal(\/|$)/.test(page),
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
