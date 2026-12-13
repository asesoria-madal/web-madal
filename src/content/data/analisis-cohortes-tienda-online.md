---
slug: analisis-cohortes-tienda-online
title: 'Análisis de cohortes para tiendas online, paso a paso con tu exportación de pedidos'
description: 'Cómo montar una tabla de cohortes de recompra con la exportación de pedidos de Shopify o WooCommerce y una hoja de cálculo, con las fórmulas.'
seoTitle: 'Análisis de cohortes en Shopify o WooCommerce, paso a paso'
seoDescription: 'Monta una tabla de cohortes de recompra con la exportación de pedidos de tu tienda y una hoja de cálculo. Fórmulas, ejemplo y cómo leerla.'
pilar: clientes
tipo: guia
resumen: 'Un análisis de cohortes agrupa a los clientes por el mes de su primera compra y mira qué porcentaje vuelve a comprar en los meses siguientes. Se monta con la exportación de pedidos de Shopify o WooCommerce y unas pocas columnas en una hoja de cálculo, y enseña si los clientes nuevos son mejores o peores que los de antes, algo que la recompra media esconde.'
date: 2026-12-12
---

A la pregunta «¿mis clientes repiten?» se suele contestar con una cifra: el porcentaje de clientes con más de un pedido. Esa cifra mezcla clientes de hace tres años con los de la semana pasada, que aún no han tenido tiempo de repetir. Si la tienda crece, la media baja aunque nada vaya mal. Si deja de crecer, sube aunque nada vaya mejor.

El análisis de cohortes compara a cada grupo de clientes en el mismo momento de su vida como clientes: un mes después de su primera compra, dos meses después, y así.

## Qué hace falta

Una exportación de pedidos con al menos tres columnas: identificador del cliente (mejor el correo o el identificador interno que el nombre), fecha del pedido y estado del pedido, para quitar cancelados y devueltos.

En Shopify está en Pedidos → Exportar (CSV). En WooCommerce, en Pedidos, con la exportación integrada o con un plugin. Con dos años de pedidos ya se ve mucho.

Antes de trabajar con el archivo conviene sustituir el correo por un código (un número por cliente, por ejemplo) y borrar nombres y direcciones. Para este análisis no hacen falta, y así el archivo deja de tener datos personales.

## Paso 1: limpiar y ordenar

Fuera los pedidos cancelados, devueltos y de prueba. Se ordena por cliente y por fecha. Dos pedidos del mismo cliente el mismo día cuentan como uno: suele ser un olvido, no una recompra.

## Paso 2: el mes de la primera compra

Hacen falta dos columnas nuevas: el mes del pedido y el mes de la primera compra del cliente, que es su cohorte. Con el cliente en la columna A y la fecha en la B:

```
Mes del pedido (D2):   =FECHA(AÑO(B2); MES(B2); 1)
Cohorte (E2):          =MIN.SI.CONJUNTO(D:D; A:A; A2)
```

Todos los pedidos de un cliente llevan la misma cohorte. Las fórmulas están en español; con la hoja en inglés son `DATE`, `YEAR`, `MONTH` y `MINIFS`, con comas en lugar de punto y coma.

## Paso 3: meses desde la primera compra

```
Mes de vida (F2):      =(AÑO(D2)-AÑO(E2))*12 + MES(D2)-MES(E2)
```

El primer pedido de cada cliente tiene mes de vida 0. Uno tres meses después, mes de vida 3.

## Paso 4: la tabla

Una tabla dinámica con la cohorte en filas, el mes de vida en columnas y, como valor, el recuento de clientes distintos. La columna 0 es el tamaño de cada cohorte. Al dividir cada celda entre la columna 0 de su fila sale el porcentaje de clientes que compran en cada mes de vida.

## Cómo se lee

Un ejemplo ilustrativo:

| Cohorte | Clientes | Mes 1 | Mes 3 | Mes 6 |
|---|---|---|---|---|
| Enero | 400 | 9 % | 6 % | 5 % |
| Abril | 520 | 7 % | 5 % | 4 % |
| Julio | 610 | 5 % | 4 % | |

Una fila enseña cómo se apaga un grupo de clientes con el tiempo. Una columna compara cohortes en el mismo momento, y aquí cada cohorte nueva repite menos que la anterior en el mes 1: entran más clientes, pero peores. Pasa mucho cuando se sube la publicidad o se lanzan descuentos agresivos.

Las celdas vacías no son ceros. Son meses que esa cohorte todavía no ha vivido.

## Tres errores frecuentes

Comparar porcentajes de cohortes muy pequeñas. En una cohorte de 30 clientes, que repitan 3 da un 10 %, y que repitan 2, un 7 %. Con pocos clientes es mejor agrupar por trimestres.

Olvidar la temporada. Los clientes de Navidad o del Black Friday suelen repetir menos, porque compran regalos. Diciembre se compara con el diciembre anterior, no con marzo.

Contar pedidos en vez de clientes. Un cliente con cuatro pedidos en un mes no son cuatro clientes que vuelven.

## Lo siguiente

Con la misma tabla y la suma de ventas como valor sale el valor acumulado de cada cohorte, que es la base para saber cuánto se puede gastar en captar un cliente. Y separando las cohortes según si el primer pedido llevaba [código de descuento](/data/guias/coste-real-codigo-descuento) se ve si quien llega con descuento repite igual que el resto.

Este análisis, hecho con los datos de una tienda concreta, forma parte del [servicio de clientes y margen](/data/servicios#clientes).
