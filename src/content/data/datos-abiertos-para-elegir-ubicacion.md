---
slug: datos-abiertos-para-elegir-ubicacion
title: 'Datos públicos para elegir dónde abrir un negocio en España: qué hay y para qué sirve cada uno'
description: 'Renta por código postal y por sección censal, población, comercios y locales: las fuentes oficiales gratuitas para decidir una ubicación, y sus límites.'
seoTitle: 'Datos públicos para elegir ubicación de un negocio en España'
seoDescription: 'Renta por código postal (Agencia Tributaria), renta por sección censal (INE), población, comercios (OpenStreetMap) y Catastro: qué dice cada fuente.'
pilar: ubicacion
tipo: guia
resumen: 'Para elegir dónde abrir un negocio en España hay datos oficiales y gratuitos: la renta por código postal de la Agencia Tributaria, la renta por sección censal del INE, la población del Padrón, los comercios de OpenStreetMap y los locales del Catastro. Ninguno basta solo, y todos llevan uno o dos años de retraso, pero combinados responden bien a quién vive cerca, cuánto gana y quién compite contigo.'
date: 2026-12-12
sources:
  - label: 'Agencia Tributaria: Estadística de declarantes del IRPF de los mayores municipios por código postal'
    url: 'https://sede.agenciatributaria.gob.es/Sede/datosabiertos/catalogo/hacienda/Estadistica_del_IRPF_por_codigo_postal.shtml'
  - label: 'INE: Atlas de Distribución de Renta de los Hogares (nota de prensa de los datos de 2024)'
    url: 'https://ine.es/dyngs/Prensa/ADRH2024.htm'
  - label: 'INE: metodología del Atlas de Distribución de Renta de los Hogares'
    url: 'https://ine.es/metodologia/metodologia_adrh.pdf'
---

Elegir un local suele hacerse paseando por la zona, mirando cuánta gente pasa y preguntando el alquiler. Todo eso sirve, pero deja fuera preguntas que los datos públicos responden gratis: cuánta gente vive cerca, cuánto gana, cómo ha cambiado el barrio y cuántos negocios como el tuyo hay ya.

En España hay fuentes oficiales muy buenas para esto. El problema es que están repartidas, en formatos poco amigables y con nombres que no ayudan. Esta guía las ordena.

## 1. Renta por código postal (Agencia Tributaria)

**Qué es:** la *Estadística de declarantes del IRPF de los mayores municipios por código postal*. A partir de las declaraciones de la renta, da por cada código postal la renta bruta media de los declarantes y otras variables fiscales.

**Lo bueno:** el código postal es una unidad que todo el mundo entiende, y la serie tiene años suficientes para ver la evolución de una zona.

**Los límites:**

- Solo cubre los **municipios grandes**. La Agencia Tributaria los elige por tamaño de población o por número de declaraciones.
- Un código postal solo sale por separado si agrupa **más de 900 declaraciones**. Los demás se suman en una fila de «Resto».
- Mide **declarantes**, no hogares ni personas. Quien no declara no aparece.

**Para qué sirve:** comparar zonas de una ciudad grande con una unidad que tus clientes reconocen.

## 2. Renta por sección censal (INE)

**Qué es:** el *Atlas de Distribución de Renta de los Hogares*. El INE cruza datos fiscales con el Padrón y publica la renta por persona y por hogar hasta el nivel de **sección censal**, la división más pequeña del territorio. Es una subdivisión del municipio pensada para el censo electoral y no debe superar los 2.000 electores, así que es mucho más fina que un código postal.

**Qué indicadores trae:** renta neta y bruta media por persona y por hogar, renta media y mediana por unidad de consumo, y medidas de desigualdad.

**Lo bueno:** cubre todo el territorio con un detalle muy fino y es la mejor fuente para dibujar un mapa de renta calle a calle. La última edición, publicada por el INE en octubre de 2026, trae los datos de 2024.

**Los límites:** las secciones cambian de forma de vez en cuando, y comparar años exige cuidado. Además, a ese nivel de detalle cualquier dato raro de una sección pequeña pesa mucho.

**Para qué sirve:** encontrar dentro de un barrio las manzanas que encajan con tu cliente.

## 3. Población (INE, Padrón continuo)

Cuánta gente vive en cada zona, con su edad, sexo y nacionalidad. Es la base para saber cuántos clientes potenciales tienes cerca: no es lo mismo una zona de familias jóvenes que una con mucha población mayor, aunque la renta sea parecida.

## 4. Comercios y competencia (OpenStreetMap)

OpenStreetMap es un mapa abierto hecho por voluntarios. Incluye comercios, bares, gimnasios, farmacias o paradas de transporte, con su tipo y ubicación, y se puede descargar de forma gratuita.

**Lo bueno:** permite contar cuántos negocios como el tuyo hay en un radio y qué hay alrededor que atrae gente, como mercados, estaciones o colegios.

**Los límites:** depende de lo que hayan mapeado los voluntarios. En las grandes ciudades está muy completo; en algunos pueblos, menos. Antes de fiarte, compruébalo en el terreno con una muestra de calles.

## 5. Locales y superficies (Catastro y datos municipales)

El Catastro da superficie y uso de los inmuebles, útil para saber cuántos locales comerciales hay en una zona. Muchos ayuntamientos, como el de Barcelona, publican además censos de actividades comerciales y datos de afluencia en sus portales de datos abiertos.

## Cómo se combinan

Ninguna fuente responde sola a la pregunta de dónde abrir. Un ejemplo de cómo se juntan para una tienda de barrio:

1. **Población del Padrón** en un radio de 10 minutos a pie: cuántos clientes posibles hay.
2. **Renta del INE** de esas secciones: si encajan con tu precio.
3. **Competencia en OpenStreetMap**: cuántos negocios parecidos se reparten esa gente.
4. **Evolución de la renta** de la Agencia Tributaria en los últimos años: si la zona sube o baja.

El resultado es una puntuación por zona que se puede comparar, en lugar de una impresión.

## Lo que hay que tener en cuenta siempre

- **Los datos llegan con retraso.** Los de renta tienen uno o dos años; en barrios que cambian rápido, eso importa.
- **Dónde vive la gente no es dónde compra.** Una zona de oficinas tiene poca población y mucha gente a mediodía. Para eso hacen falta datos de afluencia, que no siempre son públicos.
- **La media esconde mucho.** Un código postal con renta media alta puede tener calles muy distintas. Por eso conviene bajar a sección censal.

Estamos montando un mapa de zonas de España con estas fuentes, empezando por Barcelona. Mientras tanto, si estás decidiendo dónde abrir, lo hacemos en el [servicio de ubicación](/data/servicios#ubicacion).
