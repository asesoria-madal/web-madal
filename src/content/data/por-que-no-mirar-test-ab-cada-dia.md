---
slug: por-que-no-mirar-test-ab-cada-dia
title: 'Por qué no debes mirar tu test A/B cada día (y qué hacer si ya lo hiciste)'
description: 'Mirar el resultado cada día y parar al primer «significativo» multiplica los falsos ganadores. Simúlalo con tus números y aprende a evitarlo.'
seoTitle: 'Mirar un test A/B cada día: el error del peeking, simulado'
seoDescription: 'Por qué parar un test A/B al primer resultado significativo dispara los falsos positivos. Simulación interactiva y tres formas de evitarlo.'
pilar: experimentacion
tipo: guia
interactivo: peeking
resumen: 'Si miras tu test A/B cada día y lo paras en cuanto sale «significativo», la probabilidad de declarar un ganador que no lo es pasa del 5 % prometido a cifras del 20 % o más. Decide la duración antes de empezar y no pares antes, o usa un método pensado para mirar a menudo.'
date: 2026-12-12
sources:
  - label: 'Johari, Pekelis y Walsh (2017): Peeking at A/B Tests, KDD'
    url: 'https://dl.acm.org/doi/10.1145/3097983.3097992'
  - label: 'Armitage, McPherson y Rowe (1969): Repeated significance tests on accumulating data'
    url: 'https://doi.org/10.2307/2343787'
---

El panel de tu herramienta de tests se actualiza en tiempo real y es muy tentador mirarlo. El martes la versión nueva va ganando con un 96 % de confianza, la paras, la publicas y lo celebras. El problema es que ese 96 % no significa lo que parece.

## Qué promete el 95 % de confianza

Un test A/B con un 95 % de confianza promete esto: **si las dos versiones fueran exactamente iguales, solo en 5 de cada 100 tests verías una diferencia «significativa» por casualidad**. Es el porcentaje de falsos ganadores que aceptas.

Pero esa promesa tiene una condición que casi nadie lee: que mires el resultado **una sola vez**, al final del tamaño de muestra que decidiste antes de empezar.

## Qué pasa si miras cada día

Cada vez que miras, le das al azar otra oportunidad de cruzar la línea del 95 %. Al principio del test, con pocas visitas, la diferencia entre versiones sube y baja mucho. Basta con que un día cruce la línea para que la pares y declares un ganador.

Es como tirar una moneda: sacar cinco caras seguidas en una tanda es raro, pero si haces muchas tandas y te quedas con la que te conviene, acabará saliendo. En estadística se llama **mirar a escondidas** (*peeking*) y está estudiado desde los años sesenta en los ensayos clínicos.

Más abajo tienes una simulación. Genera muchos tests en los que **las dos versiones son idénticas**, así que cualquier ganador es falso. Con los valores por defecto (3 % de conversión, 500 visitas al día por versión y 28 días) verás algo así:

- **Mirando solo al final**, alrededor de un **5 %** de falsos ganadores, lo prometido.
- **Mirando cada día** y parando al primer día significativo, entre un **20 % y un 30 %**. Entre cuatro y seis veces más.

Las cifras cambian un poco en cada ejecución porque son aleatorias, y suben cuantos más días dura el test, porque hay más ocasiones de mirar.

## Por qué importa en dinero

Un falso ganador no es solo un error en un informe. Publicas un cambio que no mejora nada, a veces lo empeora un poco, y además **dejas de buscar** lo que sí funcionaría, porque crees que ya lo has encontrado. Si en un año haces 10 tests y paras siempre al primer verde, es probable que dos o tres de tus «victorias» sean ruido.

## Tres formas de evitarlo

1. **Decide la duración antes de empezar y no pares antes.** Calcula cuántas visitas necesitas con la [calculadora de tests A/B](/data/herramientas/test-ab), redondea a semanas completas (los lunes no se compra igual que los sábados) y mira el resultado solo al final. Mirar el panel para comprobar que el test funciona está bien. Decidir con él, no.
2. **Si necesitas poder parar antes, planifícalo.** Hay métodos pensados para mirar varias veces, llamados **tests secuenciales**, que reparten el 5 % de error entre las miradas, por ejemplo con 3 miradas pactadas de antemano. Cada mirada exige más evidencia para parar, y el error total sigue siendo el 5 %.
3. **Usa una herramienta que ya lo corrija.** Algunas plataformas calculan intervalos «siempre válidos», que puedes consultar a diario sin inflar el error. Si la tuya no explica cómo lo hace, asume que no lo corrige.

## Si ya paraste un test antes de tiempo

No hace falta tirarlo todo:

- **Repite el test** con la duración calculada de antemano. Si el ganador era real, volverá a ganar.
- Si no puedes repetirlo, **mira el tamaño de la diferencia y su intervalo**, no solo si fue significativo. Una mejora de un 40 % en una página que llevaba años estable debería despertar sospechas.
- **Revisa cuándo lo paraste.** Si fue en los primeros días y con pocas conversiones, trátalo como una pista, no como una conclusión.

Revisamos tests pasados dentro del [servicio de experimentación](/data/servicios#experimentacion): te decimos cuáles de tus ganadores aguantan y cuáles probablemente eran ruido.
