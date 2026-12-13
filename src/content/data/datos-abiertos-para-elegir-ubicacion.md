---
slug: datos-abiertos-para-elegir-ubicacion
title: 'Datos públicos para elegir dónde abrir un negocio en España: qué hay y para qué sirve cada uno'
description: 'Renta por código postal y por sección censal, población, comercios y locales: las fuentes oficiales gratuitas para decidir una ubicación, y sus límites.'
seoTitle: 'Datos públicos para elegir ubicación de un negocio en España'
seoDescription: 'Renta por código postal (Agencia Tributaria), renta por sección censal (INE), población, comercios (OpenStreetMap) y Catastro: qué dice cada fuente.'
pilar: ubicacion
tipo: guia
resumen: 'Para elegir dónde abrir un negocio en España hay datos oficiales y gratuitos: la renta por código postal de la Agencia Tributaria, la renta por sección censal del INE, la población del Padrón, los comercios de OpenStreetMap y los locales del Catastro. Ninguno basta solo y todos llegan con uno o dos años de retraso, pero juntos dicen bastante de quién vive cerca, cuánto gana y quién compite.'
date: 2026-12-12
sources:
  - label: 'Agencia Tributaria: Estadística de declarantes del IRPF de los mayores municipios por código postal'
    url: 'https://sede.agenciatributaria.gob.es/Sede/datosabiertos/catalogo/hacienda/Estadistica_del_IRPF_por_codigo_postal.shtml'
  - label: 'INE: Atlas de Distribución de Renta de los Hogares (nota de prensa de los datos de 2024)'
    url: 'https://ine.es/dyngs/Prensa/ADRH2024.htm'
  - label: 'INE: metodología del Atlas de Distribución de Renta de los Hogares'
    url: 'https://ine.es/metodologia/metodologia_adrh.pdf'
---

Un local se suele elegir paseando por la zona, mirando cuánta gente pasa y preguntando el alquiler. Todo eso sirve. Pero hay preguntas que los datos públicos responden gratis y que el paseo no: cuánta gente vive cerca, cuánto gana, cómo ha cambiado el barrio y cuántos negocios parecidos hay ya.

En España hay fuentes oficiales muy buenas para esto. Están repartidas, en formatos poco amigables y con nombres que no ayudan. Esta guía las pone en orden.

## 1. Renta por código postal (Agencia Tributaria)

La *Estadística de declarantes del IRPF de los mayores municipios por código postal* sale de las declaraciones de la renta. Para cada código postal da la renta bruta media de los declarantes y otras variables fiscales.

Su ventaja es que el código postal lo entiende todo el mundo y que la serie tiene años suficientes para ver cómo evoluciona una zona. Sus límites: solo cubre municipios grandes (la Agencia Tributaria los elige por población o por número de declaraciones), un código postal solo aparece por separado si tiene más de 900 declaraciones (los demás se suman en una fila de «Resto») y mide declarantes, no hogares ni personas. Quien no declara no sale.

Sirve para comparar zonas de una ciudad grande con una unidad que los clientes reconocen.

## 2. Renta por sección censal (INE)

El *Atlas de Distribución de Renta de los Hogares* del INE cruza datos fiscales con el Padrón y publica la renta por persona y por hogar hasta el nivel de sección censal. La sección censal es la división más pequeña del territorio, pensada para el censo electoral, y no puede superar los 2.000 electores. Es mucho más fina que un código postal.

Trae renta neta y bruta media por persona y por hogar, renta media y mediana por unidad de consumo y medidas de desigualdad. Cubre todo el territorio y es la mejor fuente para dibujar un mapa de renta casi calle a calle. La última edición, publicada en octubre de 2026, trae los datos de 2024.

Hay que tener cuidado al comparar años, porque las secciones cambian de forma de vez en cuando. Y a ese nivel de detalle, un dato raro en una sección pequeña pesa mucho.

Sirve para encontrar, dentro de un barrio, las manzanas que encajan con un tipo de cliente.

## 3. Población (INE, Padrón continuo)

Cuánta gente vive en cada zona, con su edad, sexo y nacionalidad. Es la base para saber cuántos clientes posibles hay cerca. Una zona de familias jóvenes y otra con mucha población mayor pueden tener una renta parecida y necesitar negocios muy distintos.

## 4. Comercios y competencia (OpenStreetMap)

OpenStreetMap es un mapa abierto hecho por voluntarios. Incluye comercios, bares, gimnasios, farmacias o paradas de transporte, con su tipo y su ubicación, y se descarga gratis.

Con él se puede contar cuántos negocios parecidos hay en un radio y qué hay alrededor que atrae gente: mercados, estaciones, colegios. Depende de lo que hayan mapeado los voluntarios, eso sí. En las grandes ciudades está muy completo y en algunos pueblos bastante menos, así que antes de fiarse conviene comprobar una muestra de calles sobre el terreno.

## 5. Locales y superficies (Catastro y datos municipales)

El Catastro da la superficie y el uso de los inmuebles, útil para saber cuántos locales comerciales hay en una zona. Muchos ayuntamientos, como el de Barcelona, publican además censos de actividades comerciales y datos de afluencia en sus portales de datos abiertos.

## Cómo se combinan

Ninguna fuente responde sola a la pregunta de dónde abrir. Para una tienda de barrio, por ejemplo:

1. Población del Padrón en un radio de 10 minutos a pie: cuántos clientes posibles hay.
2. Renta del INE de esas secciones: si encajan con el precio.
3. Competencia en OpenStreetMap: entre cuántos negocios parecidos se reparte esa gente.
4. Evolución de la renta de la Agencia Tributaria en los últimos años: si la zona sube o baja.

Con eso sale una puntuación por zona que se puede comparar, en lugar de una impresión.

## Lo que hay que tener en cuenta

Los datos llegan con retraso. Los de renta tienen uno o dos años, y en barrios que cambian rápido eso se nota.

Donde vive la gente no es donde compra. Una zona de oficinas tiene poca población y mucha gente a mediodía, y para medir eso hacen falta datos de afluencia, que no siempre son públicos.

La media esconde mucho. Un código postal con renta media alta puede tener calles muy distintas entre sí, y por eso conviene bajar a sección censal.

Combinar estas fuentes para un caso concreto es lo que se hace en el [servicio de ubicación](/data/servicios#ubicacion).
