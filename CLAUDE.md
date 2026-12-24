## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Verificación de contenido fiscal (blog y FAQs)

El usuario tiene un notebook de NotebookLM ("Blog y FAQs AM", en notebooklm.google.com) que usa para revisar la precisión de los artículos del blog y las FAQs antes de darlos por buenos. Sus fuentes son normativa oficial (manuales e instrucciones de la Agencia Tributaria, leyes y reales decretos del BOE — Ley IRPF, Ley IVA, Ley General Tributaria, Verifactu, etc.), no los propios artículos.

Cuando se genere o edite contenido fiscal nuevo para el blog/FAQs, hay que pasarlo por ese notebook antes de darlo por definitivo: se abre vía Chrome (`mcp__claude-in-chrome__*`), se localiza el notebook en la pantalla de inicio de NotebookLM, y se pega en el chat cada pregunta/afirmación a verificar (funciona bien pegar el `{ q: '...', a: '...' }` tal cual sale de `ui.ts`) pidiendo que confirme si es correcto contra las fuentes y señale matices o errores. Si el notebook detecta que falta una fuente relevante (p. ej. una ley concreta no incluida), tiene la opción "Fast Research" para buscarla en la web e importarla como fuente nueva — usarla cuando la duda no se pueda resolver con las fuentes ya cargadas, pero verificar después si las fuentes que trae son oficiales (BOE/AEAT) o de terceros (despachos/blogs) antes de dar el dato por bueno.

## Diseño y marca

La paleta y tipografía corporativas reales viven como custom properties en `src/styles/global.css` (paper/ink/accent/warm + modo oscuro) y `@font-face` para Domine (display) + Public Sans (body) — **son la fuente de verdad, no un mockup antiguo**. `web-mockup/` (marca antigua "Cuenta Clara") ya no existe en el repo. Antes de proponer cualquier paleta o tipografía nueva para la web, comprobar primero `global.css`: en la sesión del 2026-09-15 se sustituyó por error esta paleta real por otra "menos genérica de IA" sin verificar que ya era la marca en producción — no repetir ese error.

Hubo una ronda de exploración visual de la home (hero tipográfico, tabla comparativa estilo Bauhaus, etc.) iterada en un canvas de diseño publicado como Artifact: https://claude.ai/code/artifact/2487eeb5-2f05-4653-b05d-472e741df4f4 — el resultado de esa exploración ya se aplicó directamente al código (ver más abajo), el canvas queda solo como referencia histórica.

**Rediseño visual v2 — 2026-09-17 (en producción):** ronda de diseño empezada de cero, inspirada en 4 referencias externas (8vo Designs, Waaark, Born Group, Root Studio) pero manteniendo intacta la paleta/tipografía de arriba. Canvas con el historial de iteración: https://claude.ai/artifact/KZBoezyiPCYywwpAqY21Uo. Sistema final en `Home.astro`/`global.css`/`Header.astro`: hero partido asimétrico con ticket de precio (colores de modo claro fijos incluso en oscuro, a propósito), CTA circular hover + botón `.btn-stamp` con volumen (tonos intercambiados en modo oscuro), más color en "La diferencia"/tabla de precios/"Cómo empezamos", `TrustBanner.astro` con frases reales (sin logos — candidatos CEC/Punt PAE/Colaborador Social AEAT, ver comentario en el componente). Sigue pendiente sin definir la sección de "prueba real" (balance/PyG anonimizado), ver más abajo.

**Navegación — 2026-09-17 (revertido el mismo día):** se probó la hamburguesa como único punto de entrada también en escritorio, pero se volvió al menú horizontal clásico (`nav.primary`) en escritorio, con la hamburguesa otra vez solo para `max-width: 860px`. El enlace de "Alta" se quitó del nivel superior del menú (ya está dentro del desplegable de "Nuestros servicios"), que ahora lleva una flechita de texto (`▾`, no icono) para indicar que se abre en hover.

Tres gotchas de CSS que costaron tiempo de depurar en esta ronda, por si se repiten: **(1)** el contenido de un `<details>` no se deja forzar a visible con CSS de forma fiable cuando no está `[open]` — usar botón + `div` con clase de estado si hace falta un desplegable siempre-en-el-DOM; **(2)** `backdrop-filter` (como el de `header.site`) crea un contexto de posicionamiento propio para descendientes `position:fixed`, que se quedan encogidos a su altura en vez de llegar a toda la pantalla; **(3)** transiciones de opacity/visibility pueden quedarse a medias combinadas con la regla global `prefers-reduced-motion` de este sitio — mejor `display:none/block` sin transición para mostrar/ocultar por hover/clic.

## Rediseño de interacción — 2026-09-15

Auditoría de diseño de toda la web (no solo la home) con el objetivo de que se sienta dinámica/memorable sin parecer una plantilla genérica de IA, manteniendo estrictamente la paleta y tipografía corporativas de arriba. Implementado directamente en el código real (no solo maquetas):

- **Transiciones de página** nativas de Astro (`<ClientRouter />` en `Layout.astro`, `astro:transitions`), con el wordmark del header persistiendo visualmente entre navegaciones (`transition:name="wordmark"`).
- **Cifras de precio animadas**: `src/scripts/countup.ts` — el precio del hero, la tabla de precios, y la caja de alta cuentan hasta su valor final al entrar en pantalla. Respeta `prefers-reduced-motion`.
- **FAQ con apertura animada**: `src/scripts/faqAccordion.ts` — los `<details>` nativos se quedan como fuente de verdad (accesibles, funcionan sin JS), solo se anima la transición de altura.
- **Header sin iconografía emoji**: 🌙☀️🌐🇪🇸🇬🇧👤 sustituidos por SVGs propios de un color (`currentColor`) y una insignia de texto ES/CA/EN consistente para los tres idiomas.
- **`/servicios#dashboards`**: ejemplo ilustrativo del mismo gráfico SVG que ya existe en el Portal (mismo trazo, mismas clases CSS `.finanzas-evo-*`), con datos fijos explícitamente etiquetados como "ejemplo ilustrativo, no son datos reales de ningún cliente" en los 3 idiomas — demuestra el reporting en vez de solo describirlo en texto.
- **404 con personalidad**: "Esta página no cuadra en el balance" en vez de un 404 genérico.
- **Fix necesario para que lo anterior no rompiera nada**: con `<ClientRouter />`, los scripts de componentes que aparecen en todas las páginas (Header, ContactSwitch, CookieConsent) o en páginas a las que se navega mucho desde otras (buscador/FAQ de Blog, compartir/FAQ de Articulo) dejaban de reaccionar tras la primera transición si no se reenganchaban al evento `astro:page-load`. Están arreglados; **el resto de scripts del sitio (Portal, formularios largos) no se tocaron** — si en algún momento se navega a ellos vía transición de página desde otra ruta en vez de con carga completa, podrían necesitar el mismo arreglo.

**Pendiente de decidir (no implementado):** una sección de "prueba sin testimonios inventados" — mostrar un fragmento real anonimizado de un balance/PyG explicado, en vez de testimonios de clientes (que en este momento no existen y fabricarlos sería una práctica engañosa "lista negra" bajo la Ley de Competencia Desleal reformada en 2022 — riesgo legal real, no solo de estilo). Retomar cuando el usuario quiera definir el contenido concreto.

**Limitación conocida, no bloqueante:** el listener de scroll del aviso flotante de contacto en `Articulo.astro` (`.article-nudge`) se reengancha en cada `astro:page-load` sin desenganchar el anterior — no rompe nada (apunta a elementos ya desmontados), pero con muchas navegaciones seguidas entre artículos se acumulan listeners inertes. Limpiar si se quiere pulir del todo.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Cambios de producto — 2026-10-23 (léelo antes de tocar el alta, la facturación o el simulador)

Decisiones de Hugo, ya en producción:

- **El simulador de precio y todo el camino de presupuestos se eliminaron**: páginas `/simulador` y `/solicitud` (es/ca/en), `api/presupuesto`, enlaces de cabecera/pie/home/alta/404/blog y textos legales. Los CTA que llevaban al simulador ahora abren la reserva de llamada (Calendly, `https://calendly.com/asesoriamadal4`; antes HubSpot Meetings, cambiado el 2026-12-02 porque HubSpot gratis no deja pedir el teléfono). Los precios viven solo en `src/i18n/ui.ts` (sección `precios`). Las tablas `presupuestos`/`quote_counters` se borran a mano con `supabase/retirar-simulador.sql` (irreversible). **No reintroducir el simulador ni flujos de presupuesto sin que Hugo lo pida.** (La demo ilustrativa "simulador" de la página de Pricing también se eliminó el 2026-11-21, a petición de Hugo; no volver a ponerla.)
- **Alta de clientes**: a mano desde `/portal` (modo admin) o en el Table Editor; si el formulario de alta o traspaso llega antes, la ficha la crea n8n (`Responden formulario`, desde 2026-11-04). El formulario pide, además, **teléfono, idioma (es/ca/en) y plan**; se guardan en `clientes` (`telefono`, `idioma`, `plan`) y los usan n8n y HubSpot. El idioma decide el idioma de los correos automáticos. Detalle del flujo en `ARQUITECTURA.md` (§ "Alta de clientes").
- **El portal ya no emite facturas** (retirado el 2026-11-05): la facturación pasa al ERP Cegid. Se conserva la subida de facturas del cliente (`facturas_subidas`).
- **n8n y HubSpot**: el onboarding crea contacto + deal ("Onboarding") + tarea en HubSpot, correos por idioma y la carpeta de Drive del cliente; `Responden formulario` confirma, avisa y mueve el deal; `Sync HubSpot` sincroniza `clientes` con HubSpot. Todo en el repo `n8n-workflows` (ver su `CLAUDE.md` y `hubspot/README.md`).
- **Textos legales** (aviso legal, privacidad, cookies) editados para quitar el simulador: el aviso legal quedó con 5 secciones. Conviene una revisión con criterio jurídico.
- Planes de prueba (alta y facturación) y la memoria de Claude viven fuera de este repo; si faltan, pedirlos a Hugo.

## Reserva de llamadas en pausa (del 2026-12-07 al 15/01/2027; alargada por Edurne el 2026-12-22)

Interruptor `LLAMADAS_ACTIVAS` en `src/lib/llamadas.ts` (Edurne: «vamos de culo»). Con false no sale ningún enlace a Calendly salvo el de `/constituir-sl`: se ocultan los botones (home, alta, cambiar de gestoría, herramientas, contacto, servicios, pie, modal de contacto, 404), las frases que ofrecen la llamada se cambian por las de `PAUSA` y los botones de Madal Data pasan a «Escríbenos» (mailto) o se ocultan. Los 4 artículos de precios que la pausa pasó a mailto enlazan desde el 2026-12-12 a `/asesoria-de-precios`: al reactivar no hay que tocarlos. Las páginas son estáticas: el cambio necesita publicar la web.

## Documentación de procesos

Si un cambio en la web afecta a un proceso del negocio (formularios, correos, precios, plazos o pasos), actualiza también `../n8n-workflows/procesos/` y publícalo en Drive. Las instrucciones están en `../n8n-workflows/CLAUDE.md`.

## Asesoría de precios — 2026-12-12 (antes línea Madal Pricing)

Decisión de Hugo: la asesoría de precios es **un servicio más de la gestoría**, con su diseño, no una línea aparte. Página `/asesoria-de-precios` (`src/components/pages/AsesoriaPrecios.astro`), enlazada desde el desplegable «Nuestros servicios» y desde `/servicios#precios`. Calculadoras en `/herramientas/tarifa-por-hora` y `/herramientas/precio-servicio` (marco `HerramientaShell`, estilos `.pp-*` al final de `global.css`, lógica compartida en `src/scripts/pricingCalc.ts`). **Desde el 2026-12-24 todo esto está en es/ca/en**; los textos (también los que pinta el navegador en las calculadoras) viven en `src/i18n/asesoriaPrecios.ts`, no en `ui.ts` ni en `herramientas.ts`. Los 5 artículos de precios están en el blog normal en castellano y, desde el 2026-12-24, en catalán (`src/content/blog/es/` y `ca/`, categoría propia `cat: pricing`, en las listas de categorías es y ca de `ui.ts`; `/blog?cat=pricing` abre el blog ya filtrado). No hay versión inglesa: en en se enlazan los de castellano, avisando (`articulosLang` en `asesoriaPrecios.ts`). Las cajas «Herramienta gratuita» al final de los artículos (`PRICING_DE` en `Articulo.astro`) salen en los tres idiomas. En `/herramientas` las dos calculadoras van en una sección aparte al final, «Herramientas de pricing», y la home tiene un bloque que anuncia la asesoría de precios (después de los servicios), ambos en los tres idiomas. **`/pricing` ya no existe:** todas sus URL redirigen con 301 (astro.config.mjs).

**Norma de Hugo: nunca FAQs concretas de precios** (ni en esta página, ni en las calculadoras, ni en `ui.ts`). Solo la básica de si va incluido en la cuota de la asesoría (no). El precio del servicio no se publica (los precios son terreno de Edurne).

## Línea Madal Data — 2026-12-07

Línea de analítica e IA de la marca. Plan vigente: `../MADAL-DATA-Hoja-de-ruta-6-meses.md` (decisiones de Hugo: no es por dinero, **anónimos** —sin nombres de los socios—, sin venta en frío; previsión y energía descartadas). Páginas (solo español, indexables): `/data`, `/data/servicios`, `/data/herramientas`, `/data/herramientas/test-ab`, `/data/casos-de-uso` (+ una página por caso), `/data/precios`. Componentes en `src/components/data/`, marco `DataFrame.astro`; **los cuatro servicios y sus precios «desde» viven solo en `src/components/data/dataServicios.ts`** (portada, servicios y precios leen de ahí). La calculadora A/B calcula en el navegador con `src/lib/abtest.ts` (funciones puras, supuestos y fuentes en la cabecera). Desde el 2026-12-24 admite repartos desiguales (80/20…) y, al analizar, da la probabilidad de que B sea mejor, la pérdida esperada y el riesgo de falso positivo (Colquhoun 2019): ideas tomadas de las calculadoras públicas de Ubaldo Hervas, reescritas desde las fuentes, sin copiar su código.

Data no tiene nada de precios para autónomos (eso es de la gestoría, ver arriba).

**Casos de uso (desde el 2026-12-24; sustituyen a las Guías y a los Ejemplos, decisión de Hugo):** una sola pestaña, «Casos de uso». Nueve preguntas prácticas de un directivo («¿cómo sé si un cambio en mi web funciona?», «¿dónde abro mi nueva tienda?»…), elegidas a partir de lo que ofrecen otras consultoras de datos y de lo que buscan las pymes (fuentes en la cabecera del archivo). Datos solo en `src/components/data/casosDeUso.ts`; índice `DataCasosUso.astro` agrupado por servicio y ficha `DataCasoUso.astro`: arriba un bloque rápido (el problema / qué entregamos / resultado esperado) y debajo un ejemplo ilustrativo más largo, rotulado como inventado, con una pieza interactiva opcional de `src/components/data/interactivos/`. Las URL de las guías antiguas, `/data/guias` y `/data/casos` redirigen con 301 a los casos (astro.config.mjs); la colección `data` y `src/content/data/` ya no existen. Fuera a propósito: previsión de demanda (descartada en la hoja de ruta), medición de publicidad y cuadros de mando (son de la gestoría). También `/data/equipo` (sin nombres: formación en Economía y Estadística) y `/data/metodologia`. Estrategia y calendario de contenido: `../MADAL-DATA-Estrategia-contenido-SEO.md`. Reglas: ninguna cifra de cliente inventada (los ejemplos se rotulan como ilustrativos) y los casos de automatización solo cuentan lo que de verdad funciona en n8n, sin secretos ni URL internas. La calculadora A/B acepta `?p=&v=&mde=` para llegar con el plan relleno. Estilos: base heredada de la antigua Pricing (`madal-pricing*.css`) + tokens fríos y piezas nuevas en `madal-data.css`; el contenedor lleva `.madal-pricing.madal-data`. Datos estructurados: `DATA_LD` (ProfessionalService, hijo de `#organization`) en `/data`, `SERVICIOS_LD` (Service con precio «desde» como `minPrice`) en `/data/servicios`, ambos en `dataServicios.ts`; `WebApplication` en la calculadora A/B. `/data` también aparece en `public/llms.txt`.

**Sin venta cruzada:** la web de la gestoría no promociona /data (se quitaron el pop-up de Pricing); desde el 2026-12-13 solo hay un enlace discreto «Madal Data» en la línea legal del pie (`Footer.astro`), por SEO, decisión de Hugo. **Tono (Hugo, 2026-12-13):** los textos de Data son generales; no cuentan lo que se ha montado para la propia gestoría ni dicen «en nuestra empresa», y no prometen nada (sin «estamos preparando», herramientas «en construcción», garantías de revisión humana ni plazos de soporte). Sin testimonios ni casos inventados: los ejemplos de los casos de uso son ilustrativos y lo dicen; los gráficos de la portada están rotulados como ilustrativos. Contacto: desde el 2026-12-24 «revisión gratis» abre el formulario `/data/contacto` (`DataContacto.astro`; constante `REVISION_URL`, los casos añaden `?caso=<slug>`), que guarda en `leads` con `tipo = 'data'`; n8n («Leads de Data») solo avisa a contacto@ y se contesta a mano (no pasa por «Leads web» ni por HubSpot). El botón de llamada usa el Calendly de la gestoría y respeta `LLAMADAS_ACTIVAS`.
