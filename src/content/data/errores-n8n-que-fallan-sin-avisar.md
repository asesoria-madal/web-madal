---
slug: errores-n8n-que-fallan-sin-avisar
title: 'Seis errores de n8n que fallan sin avisar (y cómo detectarlos)'
description: 'Webhooks que responden 403 sin dejar rastro, nodos Code que pierden datos, credenciales de Google que caducan a los 7 días: errores de n8n que no avisan.'
seoTitle: 'Errores silenciosos en n8n: 6 casos y su solución'
seoDescription: 'Webhooks con 403 sin ejecución, nodos Code que devuelven un solo item, Postgres que pierde filas, OAuth de Google que caduca: errores de n8n que no avisan.'
pilar: automatizacion
tipo: guia
resumen: 'Los errores más caros de n8n son los que no dan error: un webhook que rechaza la llamada sin dejar ejecución, un nodo Code que devuelve un item de diez, una consulta sin filas que se lleva el item por delante o una credencial de Google que caduca a los 7 días. Aquí van seis, con cómo detectarlos y evitarlos.'
date: 2026-12-12
---

Los errores de n8n que salen en rojo son molestos, pero al menos se ven. Los que cuestan de verdad son los otros: la ejecución termina «bien» y el trabajo no se ha hecho. Estos seis son de los más frecuentes en flujos que ya están en producción.

## 1. El webhook que responde 403 y no deja ninguna ejecución

Cuando un webhook está protegido con una cabecera secreta (Header Auth) y la credencial del nodo no coincide con lo que envía quien llama, n8n responde **403 «Authorization data is wrong!»** y no crea ninguna ejecución. Desde n8n parece que no llega nada. Basta con elegir por error otra credencial en el desplegable del nodo.

Si un flujo con webhook lleva días sin ejecuciones y debería tenerlas, el problema puede estar antes de n8n. Hay que mirar el registro de respuestas del sistema que llama. En Supabase, por ejemplo, las respuestas de las llamadas HTTP que hace la base de datos se guardan en una tabla que se puede consultar, y ahí aparece el 403.

Ayuda poner a las credenciales de cabecera nombres que digan para qué son y desde dónde llaman, y probar de punta a punta después de tocar un webhook, no solo desde el editor.

## 2. El nodo Code que recibe diez items y devuelve uno

En el modo por defecto («Run Once for All Items»), un nodo Code que termina con `return [{ json: {...} }]` devuelve un solo item. Recibe diez, procesa el primero y los otros nueve desaparecen sin error.

Si el nodo tiene que transformar cada item, lo seguro es que empiece por `$input.all().map(...)`, o cambiar a propósito el modo a «Run Once for Each Item».

## 3. La consulta sin filas que se lleva el item

Un nodo Postgres con `select ... where id = $1` busca un dato para cada item. Si para alguno no hay fila, cero filas son cero items: ese item sale del flujo y los nodos siguientes reciben menos de los esperados, desalineados con el resto.

Cuando se espera «la fila o nada», la consulta tiene que devolver siempre una fila. Un `left join` contra una tabla de un solo valor lo consigue: `(values ($1::text)) as x(id)`. Así cada item de entrada tiene exactamente uno de salida.

## 4. El nodo de correo que no pasa los datos

Después de enviar un correo, lo normal es marcar el registro como «enviado». Si el nodo siguiente usa `$json`, falla: el nodo de envío de correo no propaga los datos que recibe.

Después de un envío, los datos se leen del nodo anterior por su nombre, con `$('Nombre del nodo').item.json`.

## 5. El flujo activo que deja de dispararse tras editarlo por API

Editar por la API de n8n (`PUT` del workflow) un flujo activo con disparador de horario puede dejarlo sin programar. Sigue apareciendo como activo, pero el horario no salta.

La solución es desactivarlo y volver a activarlo después de cada cambio por API, en el mismo paso.

## 6. La credencial de Google que caduca a los 7 días

Varios flujos dejan de funcionar a la vez (descargar archivos, actualizar hojas, enviar correos) porque la credencial de Google ha caducado. Se reconecta y a la semana vuelve a pasar. La causa habitual: la aplicación OAuth de Google Cloud está en estado «Prueba», y en ese estado Google invalida los permisos a los 7 días.

Hay que pasarla a «En producción» en Google Auth Platform. Piden rellenar los datos de la marca, pero para uso interno con pocos usuarios no hace falta verificación.

## En general

Un flujo de errores cubre la mitad del problema. n8n permite definir un flujo que recibe los fallos de todos los demás y avisa por correo o mensajería, y con eso los errores en rojo dejan de pasar desapercibidos.

Para la otra mitad, los silenciosos, hay que comprobar el resultado y no solo la ejecución: contar filas, comparar con el día anterior o avisar si un flujo diario no ha dejado rastro.

Y apuntar cada trampa con su diagnóstico. La segunda vez que aparece se resuelve en minutos.

Montar y mantener flujos así es lo que cubre el [servicio de automatización e IA](/data/servicios#automatizacion).
