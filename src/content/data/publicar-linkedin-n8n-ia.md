---
slug: publicar-linkedin-n8n-ia
title: 'Cómo publicar en LinkedIn con n8n e IA sin que se invente nada'
description: 'Una cola de posts generados por IA a partir de los artículos de un blog, que se publica sola. Cómo se monta con n8n y qué suele fallar.'
seoTitle: 'Publicar en LinkedIn con n8n e IA, paso a paso'
seoDescription: 'Cola de posts generados con IA a partir de un blog y publicados solos en LinkedIn con n8n: API, permisos, cómo evitar duplicados y errores frecuentes.'
pilar: automatizacion
tipo: guia
resumen: 'Se puede publicar en una página de empresa de LinkedIn sin tocar nada: un modelo de IA escribe posts a partir del texto de los artículos de un blog, con la prohibición de añadir datos, y n8n los publica desde una cola con un comentario que enlaza al artículo. Lo que más guerra da son los permisos de la API, los duplicados y un formato de texto que corta los posts.'
date: 2026-12-12
---

Publicar en LinkedIn con regularidad a partir de los artículos de un blog lleva tiempo, y delegarlo en una IA tiene un riesgo conocido: que se invente una cifra, una norma o un cliente. Con n8n se puede montar un flujo que evita las dos cosas. Así suele quedar, y esto es lo que suele fallar.

## Cómo se organiza

Son dos flujos.

El generador se ejecuta una vez por semana. Busca los artículos del blog que todavía no tienen posts y coge el texto completo de uno o dos, no solo el título. Se los pasa a un modelo de IA con una instrucción clara: escribir varios posts usando solo la información del artículo, sin añadir cifras, normas ni ejemplos que no estén en él. Los posts se guardan en una cola (una Data Table de n8n basta) con su estado: pendiente, publicando o publicado.

El publicador sale los días que se elijan. Coge el post pendiente más antiguo, lo publica en la página de empresa y añade un comentario con el enlace al artículo. El enlace va en el comentario y no en el texto para que el post se lea entero dentro de LinkedIn.

La cola se puede revisar en cualquier momento para quitar un post, cambiarle el texto o reordenarlos.

## Los permisos de LinkedIn

Publicar en una página de empresa exige una aplicación en LinkedIn Developers con acceso a la Community Management API.

La aplicación arranca en el nivel Development, que basta para publicar en la página propia. El nivel Standard exige, entre otras cosas, un vídeo de demostración, y una solicitud rechazada puede dejar la aplicación inservible, así que no conviene pedirlo si no hace falta.

En n8n, la credencial es un OAuth2 genérico con los permisos de publicar en la organización (`w_organization_social` y `w_organization_social_feed`) y sin OpenID: una aplicación con la Community Management API no puede tener también el producto de inicio de sesión, y si se piden los dos la autorización falla.

El token caduca a los 60 días. Lo práctico es dejar la fecha de renovación apuntada en las notas del propio flujo.

## Lo que suele fallar

**Posts cortados en el primer paréntesis.** La API de publicaciones usa un formato de texto propio en el que paréntesis, corchetes, asteriscos y otros caracteres tienen significado. Sin escaparlos, el post se publica cortado justo ahí y sin dar error. El flujo tiene que escaparlos antes de enviar.

**Un modelo de IA que deja de responder.** Los alias del tipo «el modelo más reciente» en planes gratuitos devuelven errores de sobrecarga en horas de mucha demanda, y el generador falla entero. Funciona mejor un modelo fijo con reintentos y un modelo de reserva más ligero si fallan. Con la cola bien llena, una semana sin posts nuevos no se nota.

**Publicar dos veces.** Si el flujo publica y falla justo después, antes de marcar el post como publicado, la siguiente ejecución lo vuelve a publicar. Se evita marcándolo como «publicando» antes de llamar a LinkedIn. Si algo falla a mitad, el post se queda en ese estado para revisarlo a mano, pero no se duplica.

## Por qué la IA no se inventa nada

No hay truco. El modelo recibe el artículo entero y la instrucción explícita de no añadir información, así que el post solo reformula lo que ya estaba escrito. Si el artículo estaba revisado, el post hereda esa revisión. Y como todo pasa por la cola, se puede leer antes de que salga.

## Lo que cuesta

Con un modelo de plan gratuito, la API de LinkedIn en nivel Development y n8n en un servidor propio, el coste es el del servidor. El mantenimiento se reduce a renovar el token cada 60 días y vigilar la cola de vez en cuando.

Flujos como este forman parte del [servicio de automatización e IA](/data/servicios#automatizacion). Para quien ya use n8n, está también la lista de [errores que fallan sin avisar](/data/guias/errores-n8n-que-fallan-sin-avisar).
