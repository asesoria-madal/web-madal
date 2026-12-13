---
slug: por-que-no-mirar-test-ab-cada-dia
title: 'Por qué no debes mirar tu test A/B cada día (y qué hacer si ya lo hiciste)'
description: 'Mirar el resultado cada día y parar al primer «significativo» multiplica los falsos ganadores. Simúlalo con tus números y aprende a evitarlo.'
seoTitle: 'Mirar un test A/B cada día: el error del peeking, simulado'
seoDescription: 'Por qué parar un test A/B al primer resultado significativo dispara los falsos positivos. Simulación interactiva y tres formas de evitarlo.'
pilar: experimentacion
tipo: guia
interactivo: peeking
resumen: 'Si miras tu test A/B cada día y lo paras en cuanto sale «significativo», la probabilidad de declarar un ganador que no lo es pasa del 5 % prometido a cifras del 20 % o más. Para evitarlo, decide la duración antes de empezar y no pares antes, o usa un método pensado para mirar a menudo.'
date: 2026-12-12
sources:
  - label: 'Johari, Pekelis y Walsh (2017): Peeking at A/B Tests, KDD'
    url: 'https://dl.acm.org/doi/10.1145/3097983.3097992'
  - label: 'Armitage, McPherson y Rowe (1969): Repeated significance tests on accumulating data'
    url: 'https://doi.org/10.2307/2343787'
---

El panel de la herramienta de tests se actualiza en tiempo real y cuesta no mirarlo. El martes la versión nueva va ganando con un 96 % de confianza, la paras, la publicas y lo celebras. Ese 96 % no significa lo que parece.

## Qué promete el 95 % de confianza

Con un 95 % de confianza, la promesa es esta: si las dos versiones fueran exactamente iguales, solo 5 de cada 100 tests mostrarían una diferencia «significativa» por pura casualidad. Es el porcentaje de falsos ganadores que se acepta de entrada.

La promesa tiene una condición que casi nadie lee. Vale si miras el resultado una sola vez, al llegar al tamaño de muestra que decidiste antes de empezar.

## Qué pasa si miras cada día

Cada mirada le da al azar otra oportunidad de cruzar la línea del 95 %. Los primeros días, con pocas visitas, la diferencia entre versiones sube y baja mucho, y basta con que un día cruce la línea para parar el test y declarar un ganador.

Pasa lo mismo con una moneda. Sacar cinco caras seguidas es raro en una tanda, pero si haces muchas tandas y te quedas con la que te conviene, acaba saliendo. En estadística se llama *peeking* (mirar a escondidas) y se estudia desde los años sesenta, cuando apareció en los ensayos clínicos.

La simulación de más abajo genera muchos tests en los que las dos versiones son idénticas, así que cualquier ganador es falso. Con los valores que trae (3 % de conversión, 500 visitas al día por versión y 28 días) sale algo así:

- Mirando solo al final, alrededor de un 5 % de falsos ganadores. Lo prometido.
- Mirando cada día y parando al primer día significativo, entre un 20 % y un 30 %. De cuatro a seis veces más.

Las cifras cambian un poco en cada ejecución, porque son aleatorias. Y suben cuanto más dura el test, porque hay más ocasiones de mirar.

## Por qué importa en dinero

Un falso ganador no se queda en el informe. Se publica un cambio que no mejora nada (a veces empeora algo) y se deja de buscar lo que sí funcionaría, porque parece que ya se ha encontrado. Con 10 tests al año parados siempre al primer verde, es fácil que dos o tres de esas «victorias» sean ruido.

## Tres formas de evitarlo

**Decidir la duración antes de empezar y no parar antes.** La [calculadora de tests A/B](/data/herramientas/test-ab) dice cuántas visitas hacen falta. Conviene redondear a semanas completas, porque un lunes no se compra igual que un sábado, y mirar el resultado solo al final. Abrir el panel para comprobar que el test funciona no es problema; decidir con lo que se ve ahí, sí.

**Si hace falta poder parar antes, planificarlo.** Los tests secuenciales están pensados para mirar varias veces: se pactan de antemano, por ejemplo, tres miradas, y cada una exige más evidencia para parar. El error total sigue en el 5 %.

**Usar una herramienta que ya lo corrija.** Algunas plataformas calculan intervalos «siempre válidos», que se pueden consultar a diario sin inflar el error. Si la tuya no explica cómo lo hace, lo prudente es suponer que no lo corrige.

## Si ya paraste un test antes de tiempo

No hace falta tirarlo todo. Lo más limpio es repetir el test con la duración calculada de antemano: si el ganador era real, volverá a ganar.

Si no se puede repetir, mira el tamaño de la diferencia y su intervalo, no solo si salió significativo. Una mejora del 40 % en una página que llevaba años estable debería despertar sospechas. Y fíjate en cuándo se paró: si fue en los primeros días y con pocas conversiones, es una pista, no una conclusión.

La revisión de tests pasados forma parte del [servicio de experimentación](/data/servicios#experimentacion).
