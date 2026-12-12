---
slug: publicar-linkedin-n8n-ia
title: 'Cómo publicamos en LinkedIn con n8n e IA sin que se invente nada'
description: 'Una cola de posts generados por IA a partir de nuestros artículos, que se publica sola dos días por semana. Cómo está hecha y qué falló por el camino.'
seoTitle: 'Publicar en LinkedIn con n8n e IA: nuestro caso real'
seoDescription: 'Cola de posts generados con IA a partir del blog y publicados solos en LinkedIn con n8n: API, permisos, cómo evitar duplicados y los errores que tuvimos.'
pilar: automatizacion
tipo: caso
resumen: 'Publicamos en la página de empresa de LinkedIn sin tocar nada: cada semana un modelo de IA escribe 4 posts a partir del texto de nuestros artículos, con la prohibición de añadir datos, y n8n los publica dos días por semana con un comentario que enlaza al artículo. Lo que más trabajo dio fueron los permisos de la API, los duplicados y un formato de texto que cortaba los posts.'
date: 2026-12-12
---

Queríamos publicar en LinkedIn con regularidad a partir de los artículos del blog, sin dedicarle horas cada semana y sin el riesgo de siempre con la IA: que se invente una cifra, una norma o un cliente. Este es el flujo que tenemos funcionando, con lo que salió mal.

## Cómo funciona

El sistema tiene dos partes, las dos en n8n:

**1. El generador (los lunes por la mañana).**

- Busca los artículos del blog que todavía no tienen posts.
- Coge el **texto completo** de hasta dos de ellos, no solo el título.
- Se lo pasa a un modelo de IA con una instrucción clara: escribir 4 posts **usando solo la información del artículo**, sin añadir cifras, normas ni ejemplos que no estén en él.
- Guarda los posts en una **cola**, una tabla de n8n con su estado: pendiente, publicando o publicado.

**2. El publicador (martes y jueves a las 8:00).**

- Coge el post pendiente más antiguo.
- Lo publica en la página de empresa.
- Añade un **comentario con el enlace** al artículo, en lugar de ponerlo en el texto, porque así el post se lee entero en LinkedIn.

La cola se puede revisar en cualquier momento: quitar un post, cambiarle el texto o cambiar el orden.

## Lo que costó: los permisos de LinkedIn

Publicar en una página de empresa exige una aplicación en LinkedIn Developers con acceso a la **Community Management API**.

- Arranca en el nivel **Development**, que basta para publicar en tu propia página. Para pasar al nivel Standard LinkedIn pide, entre otras cosas, un vídeo de demostración, y una solicitud rechazada puede dejar la aplicación inservible. No lo hemos pedido porque no lo necesitamos.
- La credencial es un **OAuth2 genérico** en n8n con los permisos de publicar en la organización (`w_organization_social` y `w_organization_social_feed`). **Sin OpenID**: una aplicación con la Community Management API no puede tener a la vez el producto de inicio de sesión, y al pedirlo la autorización fallaba.
- El token caduca a los **60 días**. Tenemos apuntado en el propio flujo cuándo renovarlo.

## Lo que salió mal

**Los posts se cortaban en el primer paréntesis.** La API de publicaciones de LinkedIn usa un formato de texto propio en el que algunos caracteres, como paréntesis, corchetes o asteriscos, tienen significado. Si no se escapan, el post se publica cortado justo ahí, sin dar error. Ahora el flujo los escapa antes de enviar.

**El modelo de IA dejaba de responder.** Usábamos el alias del modelo «más reciente» en el plan gratuito y, en horas de mucha demanda, la API devolvía errores de sobrecarga y el generador fallaba entero. Ahora usa un **modelo fijo** y, si falla tras tres intentos, pasa a un **modelo de reserva** más ligero. Si fallan los dos, la cola tiene posts de sobra para semanas, así que nadie lo nota.

**El riesgo de publicar dos veces.** Si el flujo publica el post y falla justo después, antes de marcarlo como publicado, la siguiente ejecución lo publicaría otra vez. Para evitarlo, el post se marca como **«publicando» antes de llamar a LinkedIn**. Si algo falla a mitad, se queda en ese estado y se revisa a mano, pero nunca se duplica.

## Por qué la IA no se inventa nada

No hay truco: el modelo recibe el artículo entero y la instrucción explícita de no añadir información. Como los artículos de la gestoría ya están revisados contra las fuentes oficiales, si el post solo reformula el artículo, hereda esa revisión. Y como todo pasa por una cola, cualquiera del equipo puede leer los posts antes de que salgan.

## Lo que cuesta mantenerlo

No pagamos nada: el modelo es del plan gratuito, la API de LinkedIn no tiene coste en el nivel Development y n8n corre en nuestro propio servidor. El mantenimiento es renovar el token cada 60 días y echar un vistazo a la cola de vez en cuando.

Si quieres algo parecido para tu empresa, ya sea en LinkedIn u otro canal, es el tipo de flujo que montamos en el [servicio de automatización e IA](/data/servicios#automatizacion). Y si usas n8n, puede que te ahorre tiempo nuestra lista de [errores que fallan sin avisar](/data/guias/errores-n8n-que-fallan-sin-avisar).
