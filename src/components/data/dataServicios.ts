// Catálogo de servicios de Madal Data (2026-12-07). Una sola fuente para la
// portada, la página de servicios y la de precios. Contenido y precios «desde»:
// ../../../../MADAL-DATA-Hoja-de-ruta-6-meses.md, apartado 2. Si cambian allí,
// cambiarlos aquí. Precios sin IVA.

import { LLAMADAS_ACTIVAS, LLAMADA } from '../../lib/llamadas';

// Reserva de llamada: la misma de la gestoría (Calendly). Mientras dure la pausa
// (LLAMADAS_ACTIVAS = false) los botones de llamada no se pintan.
export { LLAMADAS_ACTIVAS };
export const BOOKING_URL = LLAMADA;
// «Revisión gratis»: desde el 2026-12-24 abre el formulario de /data/contacto (antes, un mailto).
// Los casos de uso añaden ?caso=<slug>. El aviso lo manda n8n («Leads de Data») a contacto@.
export const REVISION_URL = '/data/contacto';
export const CORREO_DATA = 'contacto@asesoriamadal.es';

export interface Servicio {
  id: string;
  n: string;
  etiqueta: string;
  titulo: string;
  resumen: string;
  preguntas: string[];
  entregas: string[];
  datos: string[];
  paraQuien: string;
  aviso?: { texto: string; enlace?: { href: string; texto: string } };
  desde: string;
  formato: string;
  calido: boolean;
}

export const SERVICIOS: Servicio[] = [
  {
    id: 'clientes',
    n: '01',
    etiqueta: 'CLIENTES Y MARGEN',
    titulo: 'Quién te compra y qué te deja margen',
    resumen: 'Cohortes, recompra, valor de cada cliente y quién está a punto de irse. Y cuánto margen se lleva cada descuento y cada código promocional.',
    preguntas: [
      '¿Qué parte de lo que facturas viene de clientes que repiten?',
      '¿Cuánto vale un cliente según cómo llegó o qué compró primero?',
      '¿Qué descuentos traen ventas y cuáles solo regalan margen?',
      '¿Quién ha dejado de comprarte y cuándo conviene escribirle?',
      '¿Están tus precios donde deberían para el margen que buscas?',
    ],
    entregas: [
      'Informe con cohortes, recompra y valor del cliente por canal y primer producto',
      'Coste real de cada descuento y código, en euros de margen',
      'Lista priorizada de qué cambiar y qué probar después',
      'Sesión para leer los resultados juntos',
    ],
    datos: ['Exportación de pedidos de Shopify, WooCommerce o tu ERP (unos 2 años si es posible)', 'Coste de producto o margen aproximado por categoría'],
    paraQuien: 'Tiendas online y comercios con historial de ventas por cliente, de cualquier tamaño.',
    desde: '690 €',
    formato: 'Proyecto de 2 a 3 semanas',
    calido: false,
  },
  {
    id: 'experimentacion',
    n: '02',
    etiqueta: 'EXPERIMENTACIÓN',
    titulo: 'Saber si un cambio funciona de verdad',
    resumen: 'Tests A/B y de precio bien diseñados: tamaño de muestra, duración y análisis decididos antes de empezar. Y revisión de los tests que ya hiciste.',
    preguntas: [
      '¿Tus «ganadores» de tests anteriores lo eran, o era ruido?',
      '¿Cuánto tráfico necesitas para detectar la mejora que buscas?',
      '¿Subir el precio un 5 % te hace perder más ventas de las que compensa?',
      '¿Qué probar primero para aprender más en menos tiempo?',
    ],
    entregas: [
      'Revisión de tus tests pasados: cuáles eran concluyentes y cuáles no',
      'Hoja de ruta de experimentos ordenada por impacto y viabilidad',
      'Diseño y análisis de cada test, con su intervalo de confianza',
      'Experimentos de precio con control, sin aplicarlos a todo el catálogo',
    ],
    datos: ['Acceso de lectura a tu analítica (GA4 o similar) o resultados exportados de tu herramienta de tests', 'Tráfico y conversiones de las páginas que quieres probar'],
    paraQuien: 'Tiendas con tráfico suficiente para que un test diga algo.',
    aviso: { texto: 'Con poco tráfico, un test A/B solo detecta cambios grandes. Compruébalo antes con la calculadora.', enlace: { href: '/data/herramientas/test-ab', texto: 'Calcular mi tráfico necesario' } },
    desde: '1.200 €',
    formato: 'Programa de 2 a 3 meses',
    calido: true,
  },
  {
    id: 'ubicacion',
    n: '03',
    etiqueta: 'UBICACIÓN',
    titulo: 'Dónde están tus clientes y dónde crecer',
    resumen: 'Puntuamos zonas y locales con renta, población, competencia y accesibilidad, y estimamos cuánto venderías. Para tiendas online: dónde se concentran tus compradores.',
    preguntas: [
      '¿Cuál de estos tres locales tiene más sentido alquilar?',
      '¿En qué barrios o ciudades se concentran tus compradores online?',
      '¿Dónde abrir una tienda física o un punto de recogida?',
      '¿Cuánto le quitaría un local nuevo a los que ya tienes?',
    ],
    entregas: [
      'Mapa interactivo con la puntuación de cada zona o local candidato',
      'Ventas estimadas por zona y sus supuestos, por escrito',
      'Área de influencia y canibalización entre locales',
      'Informe con la recomendación y sus riesgos',
    ],
    datos: ['Direcciones de tus locales o códigos postales de tus pedidos', 'Candidatos que estés valorando, si los hay'],
    paraQuien: 'Cadenas, franquicias y tiendas online que se plantean dar el salto a lo físico.',
    aviso: { texto: 'Se parte de datos públicos y gratuitos (INE, Catastro, OpenStreetMap, datos abiertos municipales). Si hiciera falta un dato de pago, se comenta antes.' },
    desde: '1.490 €',
    formato: 'Estudio de 2 a 4 semanas',
    calido: true,
  },
  {
    id: 'automatizacion',
    n: '04',
    etiqueta: 'AUTOMATIZACIÓN E IA',
    titulo: 'Lo que hacéis a mano, hecho solo',
    resumen: 'Flujos con n8n, agentes con IA y procesos administrativos conectados: facturas, altas, informes, CRM. Con avisos cuando algo falla, no cajas negras.',
    preguntas: [
      '¿Qué tarea repetís cada semana que nadie quiere hacer?',
      '¿Cuántas veces se copia el mismo dato entre programas?',
      '¿Qué parte de leer, clasificar o responder podría hacer una IA con supervisión?',
      '¿Os enteráis cuando un proceso automático falla?',
    ],
    entregas: [
      'Mapa del proceso actual y del automatizado',
      'Flujos montados con avisos de error',
      'Documentación para que tu equipo lo entienda y lo pueda tocar',
    ],
    datos: ['Acceso a los programas que intervienen (CRM, facturación, correo, hojas de cálculo)', 'Una persona de tu equipo que conozca el proceso de hoy'],
    paraQuien: 'Pymes con procesos repetitivos entre varios programas.',
    desde: '2.000 €',
    formato: 'Por flujo, de 2 a 6 semanas',
    calido: false,
  },
];

// Datos estructurados (2026-12-12, SEO): la línea Madal Data como servicio profesional de la
// organización de la web (mismo @id que el JSON-LD de Layout.astro) y un Service por cada servicio
// con su precio «desde» como precio mínimo. Se usan en /data y en /data/servicios.
const SITIO = 'https://asesoriamadal.es';
const euros = (desde: string) => Number(desde.replace(/[^\d]/g, ''));

export const DATA_LD = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${SITIO}/data#madal-data`,
  name: 'Madal Data',
  url: `${SITIO}/data`,
  description: 'Analítica de clientes y márgenes, experimentación, estudios de ubicación y automatización con IA para tiendas online y negocios con locales.',
  parentOrganization: { '@id': `${SITIO}/#organization` },
  areaServed: { '@type': 'Country', name: 'España' },
  availableLanguage: ['es'],
  knowsAbout: ['Analítica de clientes', 'Análisis de cohortes', 'Tests A/B', 'Análisis geográfico', 'Automatización de procesos', 'n8n', 'Inteligencia artificial'],
};

export const SERVICIOS_LD = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Servicios de Madal Data',
  itemListElement: SERVICIOS.map((s, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'Service',
      name: s.titulo,
      description: s.resumen,
      url: `${SITIO}/data/servicios#${s.id}`,
      provider: { '@id': `${SITIO}/data#madal-data` },
      areaServed: { '@type': 'Country', name: 'España' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'EUR',
        priceSpecification: { '@type': 'PriceSpecification', minPrice: euros(s.desde), priceCurrency: 'EUR', valueAddedTaxIncluded: false },
      },
    },
  })),
};
