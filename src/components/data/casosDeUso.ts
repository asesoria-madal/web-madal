// Casos de uso de Madal Data (2026-12-24, Hugo): sustituyen a las guías y a los «Ejemplos».
// Cada caso responde a una pregunta práctica que se hace un directivo y que se busca en Google o se
// le pregunta a una IA. Arriba, el bloque rápido (problema, qué entregamos, resultado esperado);
// debajo, un caso ilustrativo más largo.
//
// Cómo se eligieron los nueve (búsqueda del 2026-12-24): se cruzaron los cuatro servicios de
// dataServicios.ts con los casos de uso que publican las consultoras de analítica para comercio y
// ecommerce (Keyrus, Clarkston, L.E.K., RSM, Kraz) y con las preguntas que repiten las guías para
// pymes (Shopify, red.es, Esri, KPMG): valor del cliente y recompra, abandono, precios y descuentos,
// tests A/B, ubicación, por qué bajan las ventas y automatización de procesos y documentos con IA.
// Se dejan fuera a propósito la previsión de demanda (descartada en la hoja de ruta), la medición
// de publicidad (motivación 1 de 5 en la hoja de ruta) y los cuadros de mando (son de la gestoría).
//
// Reglas (web/CLAUDE.md, «Línea Madal Data»): los ejemplos son ILUSTRATIVOS (negocio y cifras
// inventados para explicar el método, y así se rotula); ninguna cifra se presenta como de un
// cliente; no se promete resultado: el «resultado esperado» es la decisión que se puede tomar.
// Las cuentas de cada ejemplo están comprobadas (ver los comentarios junto a cada cifra).

export type Interactivo = 'peeking' | 'poco-trafico' | 'test-precio' | 'coste-descuento';
export type ServicioId = 'clientes' | 'experimentacion' | 'ubicacion' | 'automatizacion';

export interface CasoDeUso {
  slug: string;
  servicio: ServicioId;
  /** La pregunta tal como la haría un directivo. Es el H1 y el título de la tarjeta. */
  pregunta: string;
  /** Título SEO (sin la marca, que añade el layout). */
  seoTitle: string;
  description: string;
  /** Una frase para la tarjeta del índice. */
  gancho: string;
  problema: string;
  entregamos: string[];
  resultado: string;
  ejemplo: {
    negocio: string;
    situacion: string;
    pasos: string[];
    resultado: string;
    decision: string;
  };
  /** Lo que conviene saber aunque no se contrate nada (lo útil de las antiguas guías). */
  claves: string[];
  interactivo?: Interactivo;
  herramienta?: { href: string; texto: string };
  fuentes?: { label: string; url: string }[];
}

export const CASOS_DE_USO: CasoDeUso[] = [
  {
    slug: 'saber-si-un-cambio-en-la-web-funciona',
    servicio: 'experimentacion',
    pregunta: '¿Cómo sé si un cambio en mi web ha funcionado de verdad?',
    seoTitle: 'Cómo saber si un cambio en tu web funciona: test A/B bien hecho',
    description: 'Cambiaste la ficha de producto, el botón o el checkout y las ventas se movieron. Cómo separar el efecto del cambio de la temporada y del azar con un test A/B bien diseñado.',
    gancho: 'Separar el efecto del cambio de la temporada, las campañas y el azar.',
    problema: 'Cambias la ficha de producto, el botón o el proceso de compra y las ventas suben o bajan. Comparar antes y después no separa el cambio de la temporada o de la campaña de esa semana, y un test que se mira cada día da «ganadores» que no lo son.',
    entregamos: [
      'Cálculo previo: cuánto tráfico y cuántos días necesita tu test para detectar la mejora que te interesa',
      'Diseño por escrito antes de empezar: qué se mide, cuánto dura y cuándo se para',
      'Análisis con intervalo de confianza: cuánto mejora, como mínimo y como máximo',
      'Revisión de los tests que ya hiciste: cuáles eran concluyentes y cuáles no',
    ],
    resultado: 'Sabes si el cambio se queda, se descarta o no se puede medir con tu tráfico, y cuánto cabe esperar que mueva las ventas, con su margen de error.',
    ejemplo: {
      negocio: 'Una tienda online de cosmética natural con unas 40.000 visitas al mes a sus fichas de producto y un 2 % de conversión.',
      situacion: 'Quiere cambiar las fotos de producto por otras con el producto en uso. Un test anterior sobre el botón de compra se paró al tercer día porque «ya ganaba».',
      pasos: [
        // n por variante ≈ 16·p(1−p)/δ²: compra 2 % → 2,2 %: 16·0,02·0,98/0,002² ≈ 78.400 (≈156.800 en total, unos 4 meses).
        'Para detectar una mejora del 10 % en las compras (del 2 % al 2,2 %) harían falta unas 78.000 visitas por versión: unos cuatro meses de tráfico. Demasiado.',
        // añadir al carrito 8 % → 8,8 %: 16·0,08·0,92/0,008² ≈ 18.400 por variante (≈36.800 en total, menos de un mes).
        'Se mide un paso anterior y más frecuente, «añadir al carrito» (8 %): para la misma mejora del 10 % bastan unas 18.400 visitas por versión, menos de un mes.',
        'Se fija por escrito la duración (cuatro semanas completas, para incluir todos los días de la semana) y no se mira el resultado antes.',
        'Se vuelve a analizar el test del botón con todos sus datos: la diferencia del tercer día había desaparecido.',
      ],
      resultado: 'Las fotos nuevas suben «añadir al carrito» entre un 2 % y un 14 % (intervalo de confianza del 95 %).',
      decision: 'Las fotos nuevas se quedan. El botón vuelve a su versión anterior, que era la más sencilla de mantener.',
    },
    claves: [
      'Mirar el test cada día y pararlo al primer resultado «significativo» multiplica los falsos ganadores: del 5 % prometido a cifras del 20 % o más.',
      'Con poco tráfico, un test sobre las compras solo detecta mejoras muy grandes. Mide un paso anterior o prueba cambios más ambiciosos.',
      'Un resultado no concluyente también es información: el cambio no mueve lo bastante como para notarlo.',
    ],
    interactivo: 'peeking',
    herramienta: { href: '/data/herramientas/test-ab', texto: 'Calculadora de tests A/B' },
    fuentes: [
      { label: 'Johari, Pekelis y Walsh (2017): Peeking at A/B Tests, KDD', url: 'https://dl.acm.org/doi/10.1145/3097983.3097992' },
    ],
  },
  {
    slug: 'subir-precios-sin-perder-ventas',
    servicio: 'experimentacion',
    pregunta: '¿Puedo subir precios sin perder ventas?',
    seoTitle: 'Cómo subir precios sin perder ventas: punto de equilibrio y test de precio',
    description: 'Cuántas ventas puedes perder al subir un precio y seguir ganando lo mismo, y cómo probar una subida sin enseñar dos precios al mismo cliente.',
    gancho: 'Cuántas ventas puedes perder y ganar lo mismo, y cómo probarlo sin arriesgar todo el catálogo.',
    problema: 'Los costes suben y no sabes cuánto puedes subir sin que dejen de comprarte. Una subida a ciegas en todo el catálogo es difícil de deshacer, y una caída de ventas el mes siguiente puede deberse a la temporada.',
    entregamos: [
      'Punto de equilibrio por producto o familia: cuántas ventas puedes perder y seguir ganando lo mismo',
      'Diseño de la prueba sin enseñar dos precios al mismo cliente (por familias parecidas, por periodos, con paquetes o con gastos de envío)',
      'Análisis de la prueba frente a un grupo de control',
      'Recomendación por familia: subir, mantener o probar otra cosa',
    ],
    resultado: 'Sabes qué productos aguantan una subida y cuáles no, y con cuánta seguridad, antes de tocar todo el catálogo.',
    ejemplo: {
      negocio: 'Una tienda online de café de especialidad que vende bolsas de 14 € con un coste, envío incluido, de 8,40 €.',
      situacion: 'El café verde ha subido y quiere subir un 10 %, pero teme perder clientes fieles.',
      pasos: [
        // margen 14 − 8,40 = 5,60; a 15,40 el margen es 7,00; equilibrio 1 − 5,60/7,00 = 20 %.
        'Margen por bolsa: 5,60 €. Con la subida a 15,40 €, pasa a 7,00 €, así que las ventas pueden caer hasta un 20 % y ganar lo mismo.',
        'Se sube el precio en dos de los cuatro orígenes durante seis semanas. Los otros dos, de ventas parecidas, hacen de control.',
        'Se comparan las unidades vendidas con las del control, no con el mes anterior.',
      ],
      // 0,93 · 7,00 = 6,51 € por cada 5,60 € de antes: +16 % de margen.
      resultado: 'Las unidades bajan un 7 % frente al control (entre un −15 % y un +1 %). Incluso en el peor caso del intervalo queda por debajo del 20 % de equilibrio: el margen total sube alrededor de un 16 %.',
      decision: 'La subida se extiende al resto de orígenes, con un seguimiento mensual de la recompra de los clientes habituales.',
    },
    claves: [
      'Calcula el punto de equilibrio antes de probar nada: cuanto más estrecho es el margen, más ventas aguanta una subida.',
      'Enseñar precios distintos a la vez a clientes distintos genera desconfianza. Hay maneras de probar sin hacerlo.',
      'Una subida puede no notarse en la primera compra y sí en la recompra. Mira los dos.',
    ],
    interactivo: 'test-precio',
  },
  {
    slug: 'descuentos-que-traen-ventas',
    servicio: 'clientes',
    pregunta: '¿Mis descuentos traen ventas o solo regalan margen?',
    seoTitle: 'Cuánto cuesta de verdad un código de descuento y cuándo compensa',
    description: 'Un código de descuento regala dinero a quien iba a comprar igual. Cómo calcular cuántos pedidos trae de verdad y cuánto margen cuesta cada código y cada campaña.',
    gancho: 'Cuánto margen cuesta cada código y qué parte de los pedidos habría llegado igual.',
    problema: 'El código del 15 % aparece en muchos pedidos, pero buena parte de esos clientes habría comprado igual. La plataforma te dice cuántos pedidos llevan código, no cuántos ha traído el código.',
    entregamos: [
      'Coste de cada código y campaña en euros de margen',
      'Qué parte de los pedidos con código habría llegado igual, comparando con clientes y periodos sin código',
      'Qué códigos mantener, cuáles cortar y cuáles probar con un grupo de control',
      'Reglas para los que se quedan: solo primera compra, mínimo de compra, caducidad',
    ],
    resultado: 'Sabes cuánto margen te cuesta cada descuento y cuáles se pagan solos.',
    ejemplo: {
      negocio: 'Una tienda online de ropa infantil con un margen del 40 % y un código de bienvenida del 15 % para quien se suscribe a la newsletter.',
      situacion: 'Tres de cada diez pedidos llevan el código y nadie sabe si compensa.',
      pasos: [
        // Equilibrio f: f·0,15 = (1 − f)·0,25 → f = 0,625.
        'Con un 40 % de margen y un 15 % de descuento, el código pierde dinero en cuanto más del 62,5 % de quienes lo usan habrían comprado igual.',
        'Se compara la compra de los suscriptores antes y después de lanzar el código, y con los que llegan por otras vías.',
        'Resultado del análisis: unos 7 de cada 10 pedidos con código habrían llegado igual.',
      ],
      // Por cada 100 pedidos con código de importe V: 70 · 0,15V = 10,5V regalados; 30 · 0,25V = 7,5V ganados: −3V.
      resultado: 'Por cada 100 pedidos con código, se regala más margen a quien iba a comprar del que se gana con los pedidos nuevos: el código pierde dinero.',
      decision: 'El código pasa a ser solo para la primera compra y se prueba un 10 % frente al 15 % con un grupo de control.',
    },
    claves: [
      'Lo que importa no es cuántos pedidos llevan código, sino cuántos no habrían existido sin él.',
      'El umbral de equilibrio depende del margen: con márgenes bajos, casi cualquier descuento genérico pierde dinero.',
      'Un grupo de control (gente que no recibe el código) es la forma más limpia de medirlo.',
    ],
    interactivo: 'coste-descuento',
  },
  {
    slug: 'que-clientes-son-rentables',
    servicio: 'clientes',
    pregunta: '¿Qué clientes me hacen ganar dinero de verdad?',
    seoTitle: 'Qué clientes son rentables: valor del cliente y cohortes en una tienda online',
    description: 'Cuánto vale un cliente según cómo llegó y qué compró primero, cuántos vuelven y cuánto puedes pagar por captar uno. Con la exportación de pedidos de tu tienda.',
    gancho: 'Cuánto vale un cliente según cómo llegó y qué compró primero.',
    problema: 'Facturas lo mismo que el año pasado, pero no sabes si viene de clientes que repiten o de sustituir a los que se van con publicidad cada vez más cara. La recompra media lo esconde.',
    entregamos: [
      'Cohortes por mes de primera compra: cuántos vuelven y cuánto gastan después',
      'Valor de un cliente a 12 y 24 meses por canal de entrada y por primer producto',
      'Cuánto tiene sentido pagar por captar un cliente de cada canal',
      'Lista priorizada de qué cambiar y sesión para leer los resultados juntos',
    ],
    resultado: 'Sabes qué canales y productos de entrada traen clientes que vuelven, y cuánto puedes gastar para captarlos sin perder dinero.',
    ejemplo: {
      negocio: 'Una tienda online de alimentación para mascotas, con dos años de pedidos exportados de Shopify y un margen del 30 %.',
      situacion: 'Invierte casi todo en anuncios de Instagram con juguetes en oferta, porque son los que más pedidos traen.',
      pasos: [
        'Se agrupan los clientes por mes y producto de su primera compra y se sigue qué hacen después.',
        'Quien entra comprando pienso vuelve en los tres meses siguientes en un 45 % de los casos; quien entra con un juguete en oferta, en un 12 %.',
        // 160 € · 30 % = 48 €; 48 € · 30 % ≈ 14 €.
        'Valor a 12 meses: 160 € de compras (48 € de margen) frente a 48 € de compras (unos 14 € de margen).',
      ],
      resultado: 'El anuncio que más pedidos trae es el que trae los clientes que menos valen. Captar un cliente con pienso puede costar más de tres veces más y salir a cuenta.',
      decision: 'Se reduce la inversión en anuncios de juguetes y se prueba captar con muestras de pienso.',
    },
    claves: [
      'La recompra media mezcla clientes de hace años con los del mes pasado. Las cohortes los separan.',
      'Con la exportación de pedidos de Shopify o WooCommerce basta para empezar: fecha, cliente, importe y productos.',
      'El valor del cliente marca el máximo que tiene sentido pagar por captarlo.',
    ],
  },
  {
    slug: 'clientes-que-dejan-de-comprar',
    servicio: 'clientes',
    pregunta: '¿Qué clientes están a punto de dejar de comprarme?',
    seoTitle: 'Detectar clientes que van a dejar de comprar (abandono) en una tienda',
    description: 'En una tienda nadie se da de baja: deja de comprar. Cómo detectar a tiempo a los clientes en riesgo, a quién escribir y cómo saber si escribirle sirve.',
    gancho: 'A quién escribir, cuándo, y cómo saber si escribirle sirve.',
    problema: 'En una tienda sin suscripción nadie se da de baja: simplemente deja de comprar. Cuando lo notas, hace meses que se fue, y escribir a todos con un descuento regala margen a quien iba a volver igual.',
    entregamos: [
      'Definición de «cliente en riesgo» a partir de vuestro propio ritmo de compra',
      'Lista periódica de clientes en riesgo, ordenada por lo que valen',
      'Propuesta de acción por grupo y prueba con un grupo de control para saber si funciona',
      'Si se quiere, la lista enviada sola a vuestra herramienta de correo',
    ],
    resultado: 'Sabes a quién escribir y cuándo, y tienes medido si escribirle recupera clientes o no.',
    ejemplo: {
      negocio: 'Una tienda online de cosmética de reposición (cremas, champús sólidos).',
      situacion: 'Manda el mismo cupón del 20 % a todos los clientes que llevan tres meses sin comprar, y el margen de esas ventas es muy bajo.',
      pasos: [
        'Se mide el ritmo de compra: la mitad de los clientes repite antes de 45 días; tras 90 días sin comprar, solo vuelve uno de cada diez.',
        'Se define el riesgo entre los 60 y los 90 días sin compra, para clientes con dos pedidos o más.',
        'Durante dos meses, la mitad de esa lista recibe un recordatorio sin descuento y la otra mitad no recibe nada.',
      ],
      resultado: 'Vuelve a comprar el 22 % de quienes recibieron el recordatorio, frente al 15 % de quienes no recibieron nada.',
      decision: 'El recordatorio sin descuento se automatiza cada mes. El cupón se reserva para los clientes de más valor.',
    },
    claves: [
      'El momento de escribir depende del ritmo de compra de cada tienda: no hay un número de días que sirva para todas.',
      'Sin grupo de control no sabes cuántos habrían vuelto igual, y el descuento parece funcionar siempre.',
      'Basta con fecha, cliente e importe de cada pedido; no hace falta un modelo complicado para empezar.',
    ],
  },
  {
    slug: 'por-que-han-bajado-las-ventas',
    servicio: 'clientes',
    pregunta: '¿Por qué han bajado mis ventas?',
    seoTitle: 'Por qué bajan las ventas: cómo encontrar la causa con tus datos',
    description: 'Visitas, conversión, pedido medio, clientes nuevos y recurrentes, productos y canales: cómo descomponer una caída de ventas para saber qué pieza ha fallado.',
    gancho: 'Qué parte de la caída explica cada causa y por dónde empezar.',
    problema: 'Las ventas bajan un 12 % y cada uno tiene su teoría: la web, la competencia, el tiempo, los precios. Mirando solo el total no se sabe qué pieza ha fallado, y se acaba bajando precios sin necesidad.',
    entregamos: [
      'Descomposición de la caída: visitas, conversión y pedido medio; clientes nuevos y recurrentes; productos, canales y zonas',
      'Comparación con el mismo periodo del año anterior, para quitar la temporada',
      'Las dos o tres causas que explican la mayor parte, con su peso en euros',
      'Qué comprobar o probar para confirmarlas',
    ],
    resultado: 'Sabes qué parte de la caída explica cada causa y por dónde empezar a arreglarla.',
    ejemplo: {
      negocio: 'Una tienda de material deportivo con web y un local, que vende un tercio a clientes nuevos.',
      situacion: 'El trimestre cierra un 12 % por debajo del año anterior y se plantea una campaña de rebajas.',
      pasos: [
        'Los clientes recurrentes compran lo mismo que el año anterior y el pedido medio sube un 3 %.',
        // 1/3 de la venta · −35 % ≈ −11,7 %.
        'Los clientes nuevos, un tercio de la venta, caen un 35 %: eso explica casi toda la caída.',
        'Las visitas desde Google bajan un 30 % desde el cambio de web de septiembre: muchas direcciones antiguas daban error.',
      ],
      resultado: 'La causa principal no es el precio ni la competencia, sino el tráfico perdido con el cambio de web.',
      decision: 'Se redirigen las direcciones antiguas y se descarta la campaña de rebajas.',
    },
    claves: [
      'Ventas = visitas × conversión × pedido medio. Separar las tres piezas ya dice mucho.',
      'Compara siempre con el mismo periodo del año anterior; el mes anterior mezcla la temporada.',
      'Clientes nuevos y recurrentes suelen moverse por causas distintas: míralos por separado.',
    ],
  },
  {
    slug: 'donde-abrir-mi-nueva-tienda',
    servicio: 'ubicacion',
    pregunta: '¿Dónde abro mi nueva tienda?',
    seoTitle: 'Dónde abrir una tienda o un local: estudio de ubicación con datos públicos',
    description: 'Cómo comparar zonas y locales con renta, población, competencia y paso, estimar ventas y canibalización, y decidir con datos oficiales y gratuitos de España.',
    gancho: 'Comparar locales con los mismos criterios antes de firmar un contrato de años.',
    problema: 'Tienes varios locales en mente y la decisión se toma por intuición y una visita un sábado. Un local mal elegido es un contrato de años, y uno demasiado cerca de los que ya tienes les quita clientes.',
    entregamos: [
      'Puntuación de cada zona o local: renta, población, competencia, accesibilidad y paso, con datos públicos (Agencia Tributaria, INE, Padrón, Catastro, OpenStreetMap)',
      'Dónde están hoy tus clientes, a partir de los códigos postales de pedidos o fichas',
      'Ventas estimadas y cuánto le quitaría cada candidato a tus locales actuales',
      'Mapa interactivo e informe con la recomendación y sus riesgos',
    ],
    resultado: 'Comparas los candidatos con los mismos criterios, por escrito, y sabes en qué supuestos se apoya cada estimación.',
    ejemplo: {
      negocio: 'Una pequeña cadena de dos panaderías en Barcelona con una app de pedidos para recoger en tienda.',
      situacion: 'Duda entre tres locales para la tercera tienda.',
      pasos: [
        'Con los códigos postales de la app se ve que siete de cada diez clientes viven a menos de diez minutos a pie de su tienda.',
        'Local A: mucho paso, pero a 600 metros de una de las actuales; se llevaría parte de sus clientes.',
        'Local B: renta por encima de la media, población joven y ninguna panadería a menos de 400 metros.',
        'Local C: el alquiler más barato, pero en una zona de oficinas con poca población residente.',
      ],
      resultado: 'El local B obtiene la mejor puntuación y es el único que no le quita clientes a las tiendas actuales.',
      decision: 'Se negocia el local B. Antes de firmar, se prueba la demanda con un punto de recogida de la app en la zona.',
    },
    claves: [
      'En España hay datos oficiales y gratuitos de renta por código postal y sección censal, población y comercios. Ninguno basta solo, pero juntos dicen mucho.',
      'Un radio en el mapa es solo un punto de partida: calles, vías del tren o un río cambian lo que la gente camina de verdad.',
      'Una prueba barata (punto de recogida, tienda temporal) reduce el riesgo antes de firmar.',
    ],
    fuentes: [
      { label: 'Agencia Tributaria: estadística del IRPF por código postal', url: 'https://sede.agenciatributaria.gob.es/Sede/datosabiertos/catalogo/hacienda/Estadistica_del_IRPF_por_codigo_postal.shtml' },
      { label: 'INE: Atlas de Distribución de Renta de los Hogares', url: 'https://ine.es/dyngs/Prensa/ADRH2024.htm' },
    ],
  },
  {
    slug: 'que-tareas-se-pueden-automatizar',
    servicio: 'automatizacion',
    pregunta: '¿Qué tareas de mi equipo se pueden automatizar?',
    seoTitle: 'Qué tareas de tu empresa se pueden automatizar (y cuáles no)',
    description: 'Copiar datos entre el correo, el CRM, la hoja de cálculo y la facturación. Cómo decidir qué automatizar, qué dejar a mano y cómo enterarte cuando algo falla.',
    gancho: 'Qué automatizar, qué dejar a mano y cómo enterarte cuando algo falla.',
    problema: 'El equipo pasa horas copiando los mismos datos entre el correo, la hoja de cálculo, el CRM y el programa de facturación. Todo el mundo sabe que «se podría automatizar», pero no qué ni cuánto costaría mantenerlo, y cuando algo falla nadie se entera.',
    entregamos: [
      'Mapa del proceso actual: pasos, programas, quién lo hace y cuánto tarda',
      'Qué automatizar, qué dejar a mano y por qué',
      'Flujos montados (n8n) con avisos cuando algo falla',
      'Documentación para que vuestro equipo lo entienda y lo pueda tocar',
    ],
    resultado: 'Las tareas repetitivas se hacen solas, y cuando algo falla os llega un aviso en lugar de enteraros por un cliente.',
    ejemplo: {
      negocio: 'Una distribuidora con tres personas en administración que recibe los pedidos de sus clientes por correo.',
      situacion: 'Cada pedido se teclea en el ERP, se manda una confirmación al cliente y, a fin de mes, se revisa todo a mano para facturar.',
      pasos: [
        'Se cronometra el proceso y se ve que la mayoría del tiempo se va en teclear y en confirmar.',
        'Un flujo lee cada correo de pedido, crea el pedido en el ERP y manda la confirmación al cliente.',
        'Los pedidos con algo raro (un producto que no existe, una cantidad fuera de lo normal, un cliente nuevo) no se crean solos: pasan a una lista de revisión.',
        'Si un paso falla, llega un aviso con el pedido y el motivo.',
      ],
      resultado: 'La mayoría de los pedidos entran solos y administración solo revisa la lista de dudosos.',
      decision: 'Se deja la facturación de fin de mes para una segunda fase, cuando el flujo de pedidos lleve un tiempo funcionando sin sustos.',
    },
    claves: [
      'Lo más importante de una automatización es saber cuándo no actuar: lo dudoso, a revisión.',
      'Los errores más caros son los que no dan error: un flujo que deja de ejecutarse sin avisar. Hacen falta avisos.',
      'Empieza por el proceso más repetitivo y con menos excepciones, no por el más complicado.',
    ],
  },
  {
    slug: 'ia-para-leer-facturas-pedidos-y-correos',
    servicio: 'automatizacion',
    pregunta: '¿Puede una IA leer nuestras facturas, pedidos y correos?',
    seoTitle: 'IA para leer facturas, pedidos y correos con supervisión',
    description: 'Lectura automática de facturas de proveedores, albaranes, pedidos y correos con reglas, plantillas e IA, con comprobaciones que separan lo seguro de lo dudoso.',
    gancho: 'Que la mayoría pase sola y el equipo revise solo lo que no cuadra.',
    problema: 'Facturas de proveedores, albaranes, pedidos o correos de clientes llegan en PDF o en texto libre, y alguien los lee y los teclea. Una IA puede leerlos, pero un error al contabilizar o al responder a un cliente sale caro.',
    entregamos: [
      'Lectura automática de vuestros documentos: reglas, plantillas por proveedor e IA donde hace falta',
      'Comprobaciones que separan lo seguro de lo dudoso: cuadres, NIF, duplicados',
      'Una lista o pantalla de revisión para lo dudoso',
      'Conexión con vuestro programa (ERP, contabilidad o CRM)',
    ],
    resultado: 'La mayoría de los documentos pasa sola y el equipo revisa solo los que no cuadran.',
    ejemplo: {
      negocio: 'Una empresa de servicios que recibe unas 300 facturas de proveedores al mes, la mayoría en PDF.',
      situacion: 'Una persona dedica varios días al mes a teclearlas en el programa de contabilidad.',
      pasos: [
        'Cada factura se lee al llegar: proveedor, NIF, número, fecha, bases, IVA, retención y total.',
        'Se comprueba que base más IVA menos retención da el total, que el NIF es válido y que no está ya registrada.',
        'Las que cuadran quedan listas para contabilizar con un clic; las que no, se marcan con el motivo.',
        'Para los proveedores que fallan siempre, basta con corregir una vez: se guarda una plantilla y la siguiente se lee bien.',
      ],
      resultado: 'El trabajo pasa de teclear cada factura a revisar las marcadas.',
      decision: 'Se mantiene la revisión humana antes de contabilizar: la IA lee, pero no decide sola lo que no cuadra.',
    },
    claves: [
      'Con PDF con texto, las reglas y las plantillas aciertan mucho; las fotos y los escaneados necesitan reconocimiento de imagen o IA.',
      'Las comprobaciones (cuadres, NIF, duplicados) son las que dan confianza, más que el modelo que lee.',
      'Los datos de proveedores y clientes no deberían salir a servicios gratuitos que puedan usarlos para entrenar.',
    ],
  },
];

export function casoPorSlug(slug: string): CasoDeUso | undefined {
  return CASOS_DE_USO.find((c) => c.slug === slug);
}
