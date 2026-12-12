---
slug: analisis-cohortes-tienda-online
title: 'Análisis de cohortes para tiendas online, paso a paso con tu exportación de pedidos'
description: 'Cómo montar una tabla de cohortes de recompra con la exportación de pedidos de Shopify o WooCommerce y una hoja de cálculo, con las fórmulas.'
seoTitle: 'Análisis de cohortes en Shopify o WooCommerce, paso a paso'
seoDescription: 'Monta una tabla de cohortes de recompra con la exportación de pedidos de tu tienda y una hoja de cálculo. Fórmulas, ejemplo y cómo leerla.'
pilar: clientes
tipo: guia
resumen: 'Un análisis de cohortes agrupa a tus clientes por el mes de su primera compra y mira qué porcentaje vuelve a comprar en los meses siguientes. Se monta con la exportación de pedidos de Shopify o WooCommerce y cuatro columnas en una hoja de cálculo, y dice si tus clientes nuevos son mejores o peores que los de antes, cosa que la recompra media esconde.'
date: 2026-12-12
---

La pregunta «¿mis clientes repiten?» suele contestarse con una sola cifra: el porcentaje de clientes con más de un pedido. Esa cifra mezcla clientes de hace tres años con los de la semana pasada, que aún no han tenido tiempo de repetir. Si la tienda crece, la media baja aunque nada vaya mal, y si deja de crecer, sube aunque nada vaya mejor.

El análisis de cohortes lo arregla comparando a cada grupo de clientes **en el mismo momento de su vida**: un mes después de su primera compra, dos meses después, etcétera.

## Qué necesitas

Una exportación de pedidos con, como mínimo, tres columnas:

- **Identificador del cliente.** Mejor el correo o el identificador interno que el nombre.
- **Fecha del pedido.**
- **Estado del pedido**, para quitar los cancelados y devueltos.

En **Shopify** está en Pedidos → Exportar (CSV). En **WooCommerce**, en Pedidos con la exportación integrada o con un plugin de exportación. Con dos años de pedidos ya se ve mucho.

Por privacidad, antes de trabajar con el archivo, sustituye el correo por un código (por ejemplo, un número por cliente) y borra nombres y direcciones. Para este análisis no hacen falta.

## Paso 1: limpia y ordena

Quita los pedidos cancelados, devueltos y de prueba. Ordena por cliente y por fecha. Si un cliente hace dos pedidos el mismo día, cuéntalos como uno: suele ser un olvido, no una recompra.

## Paso 2: el mes de la primera compra (la cohorte)

Añade una columna con el **mes del pedido** y otra con el **mes de la primera compra de ese cliente**. Si el cliente está en la columna A y el mes del pedido en la D, en Google Sheets o Excel:

```
Mes del pedido (D2):   =FECHA(AÑO(B2); MES(B2); 1)
Cohorte (E2):          =MIN.SI.CONJUNTO(D:D; A:A; A2)
```

La cohorte de un cliente es el mes de su primer pedido, y todos sus pedidos llevan la misma. Las fórmulas están en español; con la hoja en inglés son `DATE`, `YEAR`, `MONTH` y `MINIFS`, con comas en lugar de punto y coma.

## Paso 3: cuántos meses después de la primera compra

```
Mes de vida (F2):      =(AÑO(D2)-AÑO(E2))*12 + MES(D2)-MES(E2)
```

El primer pedido de cada cliente tiene mes de vida 0. Un pedido tres meses después, mes de vida 3.

## Paso 4: la tabla

Crea una tabla dinámica con:

- **Filas:** cohorte.
- **Columnas:** mes de vida.
- **Valores:** clientes únicos (recuento distinto del identificador de cliente).

La columna 0 es el tamaño de cada cohorte. Divide cada celda entre la columna 0 de su fila y tendrás el **porcentaje de clientes que compran en cada mes de vida**.

## Cómo se lee

Un ejemplo ilustrativo, no de un cliente real:

| Cohorte | Clientes | Mes 1 | Mes 3 | Mes 6 |
|---|---|---|---|---|
| Enero | 400 | 9 % | 6 % | 5 % |
| Abril | 520 | 7 % | 5 % | 4 % |
| Julio | 610 | 5 % | 4 % | |

- **Leyendo una fila** ves cómo se apaga un grupo de clientes con el tiempo.
- **Leyendo una columna** comparas cohortes en el mismo momento. Aquí, cada cohorte nueva repite menos que la anterior en el mes 1: estás captando más clientes, pero peores. Es habitual cuando se aumenta la publicidad o se lanzan descuentos agresivos.
- **Las celdas vacías** no son ceros: son meses que esa cohorte aún no ha vivido.

## Tres errores frecuentes

1. **Comparar porcentajes de cohortes muy pequeñas.** Una cohorte de 30 clientes en la que repiten 3 da un 10 %, pero con 2 sería un 7 %. Junta meses en trimestres si tienes pocos clientes.
2. **Olvidar la temporada.** Los clientes de Navidad o del Black Friday suelen repetir menos: compran regalos, no para ellos. Compara diciembre con el diciembre anterior, no con marzo.
3. **Contar pedidos en vez de clientes.** Un cliente con cuatro pedidos en el mismo mes no son cuatro clientes que vuelven.

## Lo siguiente

Con la misma tabla, cambiando los valores a la suma de ventas por cliente, tienes el **valor acumulado de cada cohorte**, la base para saber cuánto puedes gastar en captar un cliente. Y si separas las cohortes por si el primer pedido llevaba [código de descuento](/data/guias/coste-real-codigo-descuento), verás si los clientes que llegan con descuento repiten igual que los demás.

Estamos preparando un analizador que hace todo esto en tu navegador, subiendo la exportación y sin que los datos salgan de tu ordenador. Mientras tanto, lo hacemos con tus datos en el [servicio de clientes y margen](/data/servicios#clientes).
