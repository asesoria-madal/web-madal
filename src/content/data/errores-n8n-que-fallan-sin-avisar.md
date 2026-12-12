---
slug: errores-n8n-que-fallan-sin-avisar
title: 'Seis errores de n8n que fallan sin avisar (y cómo los detectamos)'
description: 'Webhooks que responden 403 sin dejar rastro, nodos Code que pierden datos, credenciales que caducan a los 7 días: errores reales de nuestros flujos de n8n.'
seoTitle: 'Errores silenciosos en n8n: 6 casos reales y su solución'
seoDescription: 'Webhooks con 403 sin ejecución, nodos Code que devuelven un solo item, Postgres que pierde filas, OAuth de Google que caduca: errores de n8n que no avisan.'
pilar: automatizacion
tipo: caso
resumen: 'Los errores más caros de n8n no son los que dan error, sino los que no lo dan: un webhook que rechaza la llamada sin dejar ejecución, un nodo Code que devuelve un item de diez, una consulta que no encuentra fila y hace desaparecer el item o una credencial de Google que caduca a los 7 días. Los seis casos salen de nuestros flujos en producción, con cómo detectarlos y evitarlos.'
date: 2026-12-12
---

En nuestra gestoría funcionan a diario decenas de automatizaciones con n8n: altas de clientes, facturación, avisos de impuestos o publicaciones en LinkedIn. Los errores que nos han costado más tiempo no son los que se ponen en rojo. Son los que no dicen nada: el flujo termina «bien» y el trabajo no se ha hecho.

Estos son seis, tal y como nos pasaron.

## 1. El webhook que responde 403 y no deja ninguna ejecución

**Qué pasó:** los avisos de la base de datos a n8n van protegidos con una cabecera secreta. Un flujo tenía puesta, por error, la credencial de otro servicio en el nodo Webhook. n8n respondía **403 «Authorization data is wrong!»** y no creaba ninguna ejecución. Desde n8n parecía que, simplemente, no llegaba nada.

**Cómo detectarlo:** si un flujo con webhook lleva días sin ejecuciones y debería tenerlas, el problema puede estar antes de n8n. Mira el registro de respuestas en el sistema que llama. En Supabase, por ejemplo, las respuestas de las llamadas HTTP de la base de datos quedan en una tabla que se puede consultar, y ahí aparecía el 403.

**Cómo evitarlo:** pon nombres claros a las credenciales de cabecera (para qué y desde dónde) y, después de tocar un webhook, haz una prueba de punta a punta, no solo desde el editor de n8n.

## 2. El nodo Code que recibe diez items y devuelve uno

**Qué pasó:** un nodo Code en el modo por defecto, «Run Once for All Items», terminaba con `return [{ json: {...} }]`. Recibía los diez negocios del CRM, procesaba el primero y devolvía **un solo item**. Los otros nueve desaparecían sin error.

**Cómo evitarlo:** si un nodo Code tiene que transformar cada item, que empiece por `$input.all().map(...)`, o cambia el modo a «Run Once for Each Item» a propósito. No des por hecho que funciona por item.

## 3. La consulta que no encuentra fila y se lleva el item

**Qué pasó:** un nodo Postgres con `select ... where id = $1` buscaba datos de seguimiento de cada negocio. Para los negocios nuevos no había fila todavía, y **cero filas son cero items**: el negocio desaparecía del flujo y los nodos siguientes recibían menos items de los esperados, desalineados con los demás.

**Cómo evitarlo:** si esperas «la fila o nada», haz que la consulta devuelva siempre una fila, por ejemplo con un `left join` contra una tabla de un solo valor: `(values ($1::text)) as x(id)`. Así cada item de entrada tiene exactamente uno de salida.

## 4. El nodo de correo que no pasa los datos

**Qué pasó:** después de enviar un correo, el siguiente nodo tenía que marcar el registro como «enviado». Usaba `$json`, pero el nodo de envío de correo **no propaga los datos de entrada**: el marcado no encontraba lo que buscaba.

**Cómo evitarlo:** después de un nodo de envío, lee los datos del nodo anterior por su nombre, con `$('Nombre del nodo').item.json`, nunca con `$json`.

## 5. El flujo activo que deja de dispararse tras editarlo por API

**Qué pasó:** editamos por la API de n8n (`PUT` del workflow) un flujo activo con disparador horario. Seguía apareciendo como activo, pero **el horario no se disparó**: el resumen del día siguiente no salió.

**Cómo evitarlo:** después de cada cambio por API a un flujo activo, desactívalo y vuelve a activarlo. Lo hacemos siempre, como parte del mismo paso.

## 6. La credencial de Google que caduca a los 7 días

**Qué pasó:** varios flujos dejaron de funcionar a la vez: descargar facturas, actualizar hojas de cálculo, mandar avisos. La credencial de Google estaba caducada. Volvimos a conectarla y, una semana después, otra vez. La causa: la aplicación de Google Cloud estaba en estado **«Prueba»**, y en ese estado Google invalida los permisos **a los 7 días**.

**Cómo evitarlo:** si usas una aplicación OAuth propia de Google con n8n, pásala a **«En producción»** en Google Auth Platform. Hay que rellenar los datos de la marca, pero no hace falta verificación si es de uso interno con pocos usuarios.

## Lo que hemos aprendido en general

- **Un flujo de avisos de errores.** n8n permite definir un flujo de errores que recibe cualquier fallo de los demás. El nuestro nos avisa en cuanto algo falla. Con eso, los errores «en rojo» dejan de pasar desapercibidos.
- **Comprobar el resultado, no solo la ejecución.** Para los errores silenciosos, la única defensa es mirar si el trabajo se hizo: contar filas, comparar con el día anterior o avisar si un flujo diario no ha dejado rastro.
- **Documentar cada trampa.** Mantenemos una lista con cada error que nos ha costado tiempo y cómo se diagnostica. La mitad de esta guía sale de ahí.

Montamos y mantenemos automatizaciones así para otras empresas en el [servicio de automatización e IA](/data/servicios#automatizacion). Más ejemplos de lo que tenemos funcionando en [casos](/data/casos).
