-- RETIRADO (2026-10-23): el simulador de precio se eliminó de la web. Las tablas
-- `quote_counters` y `presupuestos` y la función next_quote_number de este bloque ya no
-- se usan; se borran con supabase/retirar-simulador.sql (a mano, es irreversible). Se
-- dejan definidas aquí solo para poder recrear la base desde cero sin romper nada.
--
-- Ejecutar una vez en el SQL editor de Supabase (proyecto nuevo).
-- Guarda las respuestas del simulador de precio y genera un número de
-- presupuesto único y secuencial por año (CC-26-00001, CC-26-00002, ...).
--
-- Desde la incorporación del paso de email en el simulador, "email" y
-- "privacy_accepted_at" son opcionales: el visitante puede omitir ese paso
-- y ver su precio igualmente. Solo se guarda el correo si ha marcado la
-- casilla de aceptación de la Política de Privacidad — en ese caso,
-- privacy_accepted_at deja constancia de cuándo (principio de
-- responsabilidad proactiva del RGPD, art. 5.2).
--
-- "alta", "certificado", "actividad" y "fecha_inicio" solo se responden en
-- la rama del simulador para autónomos que todavía no están dados de alta
-- (ver Simulador.astro, branchSteps): certificado y actividad quedan NULL
-- para quien ya estaba de alta o es pyme, porque esas preguntas no se le
-- llegan a hacer.

create table if not exists quote_counters (
  year integer primary key,
  value integer not null default 0
);

-- presupuesto_enviado_at / recordatorio_enviado_at / respondido_at: soporte
-- para el workflow de n8n que envía el presupuesto por email al cliente (si
-- dejó su correo) y hace seguimiento. presupuesto_enviado_at se rellena al
-- mandar el email inicial; recordatorio_enviado_at, al mandar el recordatorio
-- si a los 5 días no hay respuesta. respondido_at la rellena automáticamente
-- otro flujo de n8n (lee la bandeja por IMAP y cruza el remitente con esta
-- tabla) en cuanto el cliente contesta — no hay marcado manual. Mientras
-- respondido_at sea null, el workflow de recordatorio sigue considerando el
-- presupuesto "sin respuesta". El recordatorio no usa threading real por
-- cabeceras (In-Reply-To/References) porque el nodo Send Email de n8n no
-- las expone — se manda con el mismo asunto prefijado "Re:", que Gmail
-- agrupa igualmente en el mismo hilo sin necesitar esas cabeceras.
create table if not exists presupuestos (
  id bigint generated always as identity primary key,
  quote_code text not null unique,
  regimen text not null,
  facturas text not null,
  reporting text not null,
  total numeric(10, 2) not null,
  alta text,
  certificado text,
  actividad text,
  fecha_inicio date,
  email text,
  privacy_accepted_at timestamptz,
  presupuesto_enviado_at timestamptz,
  recordatorio_enviado_at timestamptz,
  respondido_at timestamptz,
  created_at timestamptz not null default now()
);

-- Si la tabla ya existía de antes (proyecto ya en marcha), añade las
-- columnas nuevas sin tocar las filas existentes:
-- alter table presupuestos add column if not exists email text;
-- alter table presupuestos add column if not exists privacy_accepted_at timestamptz;
-- alter table presupuestos add column if not exists alta text;
-- alter table presupuestos add column if not exists certificado text;
-- alter table presupuestos add column if not exists actividad text;
-- alter table presupuestos add column if not exists fecha_inicio date;
-- alter table presupuestos add column if not exists presupuesto_enviado_at timestamptz;
-- alter table presupuestos add column if not exists recordatorio_enviado_at timestamptz;
-- alter table presupuestos add column if not exists respondido_at timestamptz;

-- Incremento atómico: aunque lleguen dos peticiones a la vez, cada una
-- recibe un número distinto (evita el problema de contar filas "a mano").
create or replace function next_quote_number(p_year integer)
returns integer
language sql
as $$
  insert into quote_counters (year, value) values (p_year, 1)
  on conflict (year) do update set value = quote_counters.value + 1
  returning value;
$$;

-- RLS: por defecto, activada y sin políticas (nadie puede leer/escribir
-- salvo con la service role key, que es la que usa nuestra función serverless
-- desde el servidor). No exponer nunca esa clave en el navegador.
alter table quote_counters enable row level security;
alter table presupuestos enable row level security;

-- ---------------------------------------------------------------------
-- Formulario "alta de autónomo": los datos que Edurne necesita para
-- tramitar el alta en Hacienda/Seguridad Social una vez el cliente ha
-- aceptado el presupuesto. Vive en una página suelta de la web (sin
-- enlazar desde el menú — se le manda el link directo al cliente tras la
-- llamada de venta), no en el simulador. Se guarda con la service role
-- key desde el endpoint del servidor, igual que "presupuestos" — RLS
-- activada y sin políticas, nadie puede leer/escribir esta tabla desde
-- el navegador.
--
-- El vínculo con el presupuesto/cliente ya no se hace por quote_code (se
-- quitó esa columna — ver migración más abajo): ahora se hace por NIF,
-- igual que el resto de flujos de este proyecto (ver clientes.id). El link
-- a este formulario se manda con ?nif=... y ese valor llega en nif_nie.
--
-- privacy_accepted_at es obligatorio aquí (a diferencia de
-- presupuestos, donde el email es opcional y el consentimiento solo se
-- pide si lo hay): este formulario sí o sí recoge NIF, IBAN y
-- domicilio, así que el consentimiento RGPD no puede faltar en
-- ninguna fila.
--
-- Los campos de texto con valores cerrados (identificacion_digital,
-- tipo_local, regimen_cotizacion, retencion_irpf) no llevan CHECK en
-- SQL: se validan en el endpoint, igual que regimen/facturas/reporting
-- en presupuesto.ts — mismo criterio ya usado en este proyecto.
--
-- Las columnas *_at del bloque final (pago_confirmado_at,
-- cita_aeat_solicitada_at, apoderamiento_aeat_at,
-- apoderamiento_seg_soc_at) no las rellena el formulario: son checklist
-- del equipo, igual que facturas_subidas.fecha_contabilizado — se
-- marcan a mano en el Table Editor de Supabase mientras no haya
-- automatización, y quedan NULL hasta que se completa ese paso.
create table if not exists alta_nuevos_autonomos (
  id bigint generated always as identity primary key,
  privacy_accepted_at timestamptz not null default now(),

  -- Identificación digital: si es 'ninguno', hay que pedirle cita AEAT
  -- (cita_aeat_solicitada_at, más abajo, trackea ese trámite).
  identificacion_digital text not null, -- 'certificado' | 'clave_pin' | 'ninguno'

  -- Datos básicos
  nombre_completo text not null,
  nif_nie text not null,
  email text not null,
  telefono text not null,
  domicilio_fiscal text not null,
  domicilio_notificaciones text, -- null = igual que domicilio_fiscal
  iban text not null,

  -- Datos de la actividad económica
  epigrafes_iae text not null, -- código(s) IAE si los conoce, o descripción libre de la actividad si no
  fecha_inicio_actividad date not null,
  tipo_local text not null, -- 'casa' | 'oficina' | 'sin_local'
  domicilio_local text, -- null si tipo_local = 'sin_local'
  multiples_locales boolean not null default false,
  detalle_locales_adicionales text, -- solo si multiples_locales = true
  profesion_colegiada boolean not null default false,
  regimen_cotizacion text, -- 'reta' | 'mutualidad', solo si profesion_colegiada = true

  -- Datos IVA
  operaciones_intracomunitarias boolean not null default false, -- para valorar alta en el ROI

  -- Datos IRPF
  retencion_irpf text not null default 'no_sabe', -- 'si' | 'no' | 'no_sabe'
  tendra_trabajadores boolean not null default false,

  -- Checklist del equipo (no lo rellena el formulario, ver comentario arriba)
  pago_confirmado_at timestamptz,
  cita_aeat_solicitada_at timestamptz,
  apoderamiento_aeat_at timestamptz,
  apoderamiento_seg_soc_at timestamptz,

  created_at timestamptz not null default now()
);

alter table alta_nuevos_autonomos enable row level security;

-- ---------------------------------------------------------------------
-- Formulario "traspaso desde otra gestoría" — para clientes que ya
-- estaban dados de alta en otro sitio y se cambian a nosotros. Se manda
-- manualmente (no automatizado) en cuanto el equipo da de alta al cliente,
-- momento en el que ya se sabe si es autónomo o SL — por eso son DOS
-- páginas (formulario-traspaso-autonomo y formulario-traspaso-sl, mismo
-- componente Astro con un prop `tipo`), pero UNA sola tabla: la columna
-- `tipo` ('autonomo' | 'sl') distingue el origen de cada fila, y las
-- columnas que solo aplican a un tipo quedan NULL en las filas del otro
-- en vez de crear dos tablas casi idénticas.
--
-- Columnas exclusivas de autónomo (NULL en filas tipo='sl', porque el
-- formulario de SL no las pregunta): fecha_alta_actividad,
-- epigrafes_iae_actuales, regimen_iva_actual, regimen_irpf_actual,
-- factura_con_retencion, porcentaje_retencion.
-- Columna exclusiva de SL: domicilio_social.
-- El resto de columnas son compartidas entre ambos tipos.
--
-- Los apartados "documentación a pedir a la gestoría anterior" y
-- "documentación a aportar por el cliente" del encargo original NO se
-- han convertido en columnas: son listas de qué reunir, no preguntas
-- con respuesta — este formulario no sube archivos (no se ha pedido esa
-- función), así que se muestran como texto informativo en la página y el
-- equipo gestiona la recogida real de esos documentos por email/Drive.
-- Por el mismo motivo, "revocar el apoderamiento anterior" y "apoderarnos
-- en AEAT/Seg. Social" tampoco son checkboxes que rellene el cliente
-- (no hay forma de verificar desde el formulario si los ha hecho): son
-- trámites que se explican como recordatorio en la página, igual que en
-- alta_nuevos_autonomos, y el equipo marca su fecha a mano cuando los
-- confirma (columnas *_at del bloque final).
create table if not exists traspasos_nuevos (
  id bigint generated always as identity primary key,
  tipo text not null, -- 'autonomo' | 'sl'
  privacy_accepted_at timestamptz not null default now(),

  -- Igual que en alta_nuevos_autonomos: si es 'ninguno', hay que
  -- gestionarle cita AEAT o renovación (cita_aeat_solicitada_at más abajo).
  identificacion_digital text not null, -- 'certificado' | 'clave_pin' | 'ninguno'

  -- Datos básicos. nombre_razon_social y nif_cif están unificados a
  -- propósito (en vez de columnas separadas "nombre_completo"/"nif_nie"
  -- para autónomo y "razon_social"/"cif" para SL): son el mismo dato de
  -- negocio bajo dos etiquetas distintas según el tipo, así que una sola
  -- columna evita duplicar el campo por tipo — el formulario decide qué
  -- etiqueta mostrar según el prop `tipo`.
  nombre_razon_social text not null,
  nif_cif text not null,
  email text not null,
  telefono text not null,
  domicilio_fiscal text not null,
  domicilio_social text, -- solo SL: domicilio social si es distinto del fiscal
  domicilio_notificaciones text, -- null = igual que domicilio fiscal
  iban text not null, -- para el cobro de honorarios

  -- Situación fiscal actual (autónomo): el cliente informa lo que ya
  -- tiene, no elige nada nuevo — ver comentario arriba sobre columnas
  -- exclusivas de autónomo.
  fecha_alta_actividad date,
  epigrafes_iae_actuales text,
  regimen_iva_actual text, -- 'general' | 'recargo_equivalencia' | 'simplificado' | 'exento' | otro (texto libre)
  regimen_irpf_actual text, -- 'directa_normal' | 'directa_simplificada' | 'modulos'
  factura_con_retencion boolean not null default false,
  porcentaje_retencion numeric(5, 2), -- solo si factura_con_retencion = true

  -- Situación fiscal actual (compartida autónomo/SL)
  tiene_trabajadores boolean not null default false,
  numero_trabajadores integer, -- solo si tiene_trabajadores = true
  operaciones_intracomunitarias boolean not null default false,

  -- Continuidad con la gestoría anterior (compartida)
  tiene_requerimientos_aeat boolean not null default false,
  detalle_requerimientos_aeat text, -- solo si tiene_requerimientos_aeat = true
  contacto_gestoria_anterior text not null, -- para poder reclamarle documentación
  autoriza_solicitar_historico boolean not null default false, -- consentimiento para pedir el histórico a la gestoría anterior en su nombre

  -- Checklist del equipo (no lo rellena el formulario, ver comentario arriba)
  revocacion_apoderamiento_anterior_at timestamptz,
  apoderamiento_aeat_at timestamptz,
  apoderamiento_seg_soc_at timestamptz,
  cita_aeat_solicitada_at timestamptz,

  created_at timestamptz not null default now()
);

alter table traspasos_nuevos enable row level security;

-- ---------------------------------------------------------------------
-- Portal de clientes (reporting/dashboards, fase 2 del roadmap).
-- Cada cliente inicia sesión con enlace mágico por email (Supabase Auth,
-- ya incluido en el proyecto, no requiere activación aparte). El alta de
-- cada fila la hace el equipo (con la service role key) cuando se
-- incorpora un cliente nuevo — el cliente no puede crearse ni editarse a
-- sí mismo, y solo un email ya dado de alta aquí puede llegar a tener
-- cuenta de Auth (ver api/portal-login.ts: el endpoint de login rechaza
-- silenciosamente cualquier email que no esté en esta tabla, así nadie
-- ajeno puede generarse una cuenta escribiendo un email cualquiera).
--
-- "id" es el NIF/NIE del cliente (texto, normalizado en mayúsculas por
-- quien lo inserta), no un uuid generado: el NIF ya es único de por sí, así
-- que usarlo como PK evita mantener un identificador redundante y permite
-- que el workflow de n8n que da de alta al cliente (al firmar el
-- presupuesto) y el que recibe las respuestas de los formularios busquen y
-- vinculen todo directamente por NIF. Se crea la fila del cliente (con
-- email + NIF) sin esperar a que inicie sesión por primera vez.
-- "auth_user_id" empieza vacío y se rellena solo — vía trigger, ver más
-- abajo — la primera vez que ese email inicia sesión. La política RLS usa
-- auth_user_id, no id: el login por magic link no depende en absoluto del
-- valor ni del tipo de "id" (ver migración más abajo).
--
-- Pendiente de definir con la socia: la tabla (o tablas) con los datos
-- financieros reales que verá cada cliente (facturación, gastos,
-- beneficio, periodo...). Cuando exista, debe llevar una columna
-- cliente_id references clientes(id) y su propia política RLS igual
-- que la de abajo (using (auth.uid() = (select auth_user_id from clientes where id = cliente_id))).
-- "tipo_persona" ('autonomo' | 'sl') decide, en el panel de Documentación
-- del portal, qué artículos de los modelos fiscales se le enlazan (antes, el PDF de presentación)
-- a cada cliente (ver Portal.astro; no confundir con el presupuesto
-- individual ya firmado, que se envía por otra vía). Igual que "reporting", lo rellena el equipo
-- a mano al dar de alta al cliente. Esta columna ya existía en el
-- proyecto de Supabase en marcha antes de este cambio (se añade aquí solo
-- para que el "create table if not exists" reproduzca el esquema real si
-- se recrea la base desde cero); queda NULL para clientes sin ese dato
-- marcado, y el portal muestra un aviso en vez de un enlace mientras tanto.
create table if not exists clientes (
  id text primary key, -- NIF/NIE, en mayúsculas (ver comentario arriba)
  auth_user_id uuid unique references auth.users (id) on delete set null,
  nombre text not null,
  empresa text,
  email text,
  reporting boolean not null default false,
  tipo_persona text,
  created_at timestamptz not null default now()
);

-- Emails duplicados (con distinta mayúscula/minúscula incluida) romperían
-- el vínculo automático de abajo, porque no sabríamos a qué fila enlazar.
create unique index if not exists clientes_email_lower_idx on clientes (lower(email));

-- alta_hecha: para la automatización de onboarding de n8n (trigger AFTER
-- INSERT en esta tabla -> webhook cliente-nuevo). Solo aplica a
-- tipo_persona = 'autonomo' (columna ya existente, ver más arriba) —
-- para 'sl' se ignora y queda NULL sin que eso sea un error.
--
-- Interpretación que usa el workflow de n8n:
--   tipo_persona NULL                     -> falta por rellenar (incompleto)
--   tipo_persona = 'autonomo', alta_hecha NULL  -> falta por rellenar (incompleto)
--   tipo_persona = 'autonomo', alta_hecha true  -> necesita alta (la tramitamos nosotros)
--   tipo_persona = 'autonomo', alta_hecha false -> ya estaba dado de alta (traspaso)
--   tipo_persona = 'sl'                   -> SL (alta_hecha no aplica, se ignora)
alter table clientes add column if not exists alta_hecha boolean;

-- Modelos fiscales que presenta cada cliente (2026-08-26). Se rellena a mano
-- en el Table Editor, igual que alta_hecha/reporting — no hay endpoint que
-- escriba este campo. Sirve para dos cosas: (1) que el portal solo muestre
-- "próximos impuestos a pagar" de los modelos que le tocan a cada cliente
-- (a alguien sin retenciones de alquiler no se le avisa del 115), y (2) de
-- base para una futura sincronización con Cegid (ver ARQUITECTURA.md),
-- que sabrá qué estimar por cliente a partir de esta misma lista.
--
-- Primer campo multivalor del esquema: se usa text[] (no jsonb) porque es
-- una lista plana de códigos y encaja mejor con filtros SQL (`'130' = any(modelos)`)
-- sin parsear JSON. Sigue el mismo criterio del resto del proyecto de no
-- llevar CHECK en SQL para valores cerrados — los códigos válidos hoy son:
-- 130, 131 (IRPF trimestral, estimación directa/módulos — mutuamente excluyentes)
-- 111 (retenciones IRPF), 115 (retenciones alquiler), 123 (retenciones capital mobiliario), 303 (IVA trimestral),
-- 349 (operaciones intracomunitarias), 202 (pago fraccionado IS, solo SL),
-- 347 (operaciones con terceros, anual), 390 (resumen anual IVA),
-- 190 (resumen anual retenciones IRPF), 180 (resumen anual retenciones alquiler),
-- 200 (Impuesto de Sociedades anual, solo SL).
alter table clientes add column if not exists modelos text[] not null default '{}';

-- cegid_empresa_codigo: código de la empresa del cliente en Cegid (el ERP de
-- contabilidad). Columna renombrada en producción el 2026-11-04. Lo escribe
-- el workflow n8n "Acceso Cegid" cuando el equipo rellena «Código Cegid» en
-- el deal de HubSpot, y también se puede poner a mano en el Table Editor.
--
-- Para qué se usa: es el flag de "cliente ya configurado en Cegid".
-- El workflow n8n "Descarga de facturas" solo baja una factura del Storage
-- a la carpeta de Drive del cliente si este ya tiene NIF Y
-- cegid_empresa_codigo (nodo "¿Cliente listo?"). Si falta alguno de
-- los dos, la factura se queda en el Storage y se reintenta cada 12 h
-- hasta que el equipo complete el alta — deliberado: no se archiva en
-- Drive la factura de un cliente que todavía no está montado en Cegid.
--
-- NO lo usa la sincronización de dashboards (dashboard_periodos, etc.):
-- esa vincula cada empresa del programa de contabilidad anterior con su cliente comparando el CIF
-- de EMPRESA.DBF (normalizado) directamente contra clientes.id, que desde
-- la migración a NIF ES el NIF. Una nota anterior de este archivo (y del
-- bloque dashboard_periodos, más abajo) decía que la columna "ya no la usa
-- nada": eso valía solo para ese sincronizador — el pipeline de facturas
-- sí la usa.
alter table clientes add column if not exists cegid_empresa_codigo text;

alter table clientes enable row level security;

-- Un cliente autenticado solo puede leer su propia fila, nunca las de
-- otros. No hay política de insert/update/delete: esas operaciones solo
-- las puede hacer el equipo con la service role key.
create policy "clientes ven su propia fila"
  on clientes for select
  using (auth.uid() = auth_user_id);

-- Vínculo automático: en cuanto Supabase Auth crea la cuenta de un email
-- que ya estaba dado de alta (fila en clientes con auth_user_id todavía
-- vacío), esta función lo rellena sola. Corre con permisos elevados
-- (security definer) pero solo toca esta tabla y solo cuando el email
-- coincide — no expone la service role key en ningún sitio.
create or replace function public.vincular_cliente_nuevo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.clientes
  set auth_user_id = new.id
  where lower(email) = lower(new.email) and auth_user_id is null;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.vincular_cliente_nuevo();

-- El trigger anterior solo actúa al crear la cuenta. Si la ficha se crea o
-- recrea cuando la cuenta ya existe, quedaba sin vínculo: el portal entraba por
-- la política de email, pero Storage y facturas_subidas rechazaban la subida
-- por RLS. Este la vincula al crear la ficha o cambiar su email (2026-11-04).
create or replace function public.vincular_ficha_con_cuenta()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.auth_user_id is null and new.email is not null then
    select u.id into new.auth_user_id
    from auth.users u
    where lower(trim(u.email)) = lower(trim(new.email))
      and not exists (select 1 from public.clientes c where c.auth_user_id = u.id and c.id <> new.id)
    limit 1;
  end if;
  return new;
end;
$$;

drop trigger if exists vincular_ficha_con_cuenta on public.clientes;
create trigger vincular_ficha_con_cuenta
  before insert or update of email on public.clientes
  for each row execute function public.vincular_ficha_con_cuenta();

-- ---------------------------------------------------------------------
-- MIGRACIÓN para el proyecto de Supabase ya en marcha (la tabla clientes
-- ya existía con id referenciando auth.users directamente, y ya tenía
-- columnas email/reporting añadidas a mano). Ejecutar UNA VEZ, después
-- de lo de arriba (el "create table if not exists" no toca una tabla que
-- ya existe, así que esto añade lo que falta):
--
-- alter table clientes add column if not exists auth_user_id uuid unique references auth.users (id) on delete set null;
-- update clientes set auth_user_id = id where auth_user_id is null;
-- alter table clientes drop constraint if exists clientes_id_fkey;
-- alter table clientes alter column id set default gen_random_uuid();
-- create unique index if not exists clientes_email_lower_idx on clientes (lower(email));
-- drop policy if exists "clientes ven su propia fila" on clientes;
-- create policy "clientes ven su propia fila"
--   on clientes for select
--   using (auth.uid() = auth_user_id);
--
-- "tipo_persona" ya existía en el proyecto de Supabase en marcha antes del
-- panel de Documentación del portal (ver Portal.astro) — no hace falta
-- ningún alter table para esto, solo rellenarla por cliente si algún
-- cliente todavía la tiene NULL:
-- update clientes set tipo_persona = 'autonomo' where id = '...'; -- (o 'sl')

-- Si ya habéis ejecutado el bloque de facturas_subidas de más abajo (antes
-- de este cambio), sus políticas también asumían cliente_id = auth.uid()
-- directamente — hay que corregirlas también, en este mismo momento:
--
-- drop policy if exists "cliente ve sus facturas subidas" on facturas_subidas;
-- create policy "cliente ve sus facturas subidas"
--   on facturas_subidas for select
--   using (cliente_id in (select id from clientes where auth_user_id = auth.uid()));
--
-- drop policy if exists "cliente registra su propia subida" on facturas_subidas;
-- create policy "cliente registra su propia subida"
--   on facturas_subidas for insert
--   with check (
--     fecha_contabilizado is null
--     and cliente_id in (select id from clientes where auth_user_id = auth.uid())
--   );

-- ---------------------------------------------------------------------
-- MIGRACIÓN (2026-08-25): clientes.id pasa de uuid aleatorio a NIF/NIE
-- (texto). Motivo: el NIF ya es único de por sí, así que un uuid aparte es
-- redundante y obliga a un lookup extra en los workflows de n8n; con
-- id = NIF, tanto el workflow de alta (presupuesto firmado -> crea cliente)
-- como el que recibe las respuestas de los 3 formularios pueden
-- buscar/crear la fila directamente por NIF, sin paso intermedio.
--
-- Comprobado antes de hacer esto: el login por magic link NO depende de
-- id. La política RLS de clientes usa auth_user_id (columna aparte,
-- rellenada por el trigger vincular_cliente_nuevo cuando el email
-- coincide), y api/portal-login.ts solo comprueba si existe una fila por
-- email (usa el resultado como boolean, nunca lee el valor de id). El
-- único punto que sí dependía del tipo de id era la FK de
-- facturas_subidas.cliente_id.
--
-- Ejecutar UNA VEZ, en este orden. A fecha de esta migración solo había 2
-- clientes de prueba sin facturas reales asociadas, así que el camino
-- elegido es borrar y recrear en vez de migrar valores fila a fila (mucho
-- más simple con datos de prueba). Si para cuando ejecutes esto ya hay
-- clientes reales dados de alta, NO uses los DELETE de abajo tal cual:
-- hace falta primero anotar el NIF real de cada cliente y hacer un UPDATE
-- fila a fila en vez de borrar.

-- 1. Quitar la FK mientras cambiamos el tipo de columna en ambos lados.
alter table facturas_subidas drop constraint if exists facturas_subidas_cliente_id_fkey;

-- 1b. Postgres no deja cambiar el tipo de una columna mientras una policy
--     la referencia — y las dos policies de facturas_subidas referencian
--     clientes.id en su subconsulta (cliente_id in (select id from
--     clientes ...)). Hay que quitarlas y recrearlas idénticas más abajo
--     (paso 5), después del cambio de tipo.
drop policy if exists "cliente ve sus facturas subidas" on facturas_subidas;
drop policy if exists "cliente registra su propia subida" on facturas_subidas;

-- 2. Borrar los clientes de prueba (y cualquier factura de prueba que
--    dependa de ellos). Anota antes su nombre/email si los quieres
--    recrear igual, con el NIF real en vez de un valor inventado.
delete from facturas_subidas;
delete from clientes;

-- 3. Cambiar el tipo de columna: quitamos el default aleatorio de
--    clientes.id (a partir de ahora siempre lo pone quien inserta la fila:
--    el workflow de n8n) y pasamos ambas columnas a text.
alter table clientes alter column id drop default;
alter table clientes alter column id type text using id::text;
alter table facturas_subidas alter column cliente_id type text using cliente_id::text;

-- 4. Recrear la FK. "on update cascade" es nuevo a propósito: con un uuid
--    random nadie lo escribía a mano así que nunca hacía falta corregirlo,
--    pero un NIF sí se puede teclear mal — con cascade, corregir el NIF de
--    un cliente ya dado de alta es un UPDATE en clientes.id y se propaga
--    solo a facturas_subidas, sin migración manual.
alter table facturas_subidas
  add constraint facturas_subidas_cliente_id_fkey
  foreign key (cliente_id) references clientes (id)
  on delete cascade on update cascade;

-- 5. Recrear las dos políticas borradas en el paso 1b, idénticas a como
--    estaban (la comparación cliente_id in (select id from ...) sigue
--    funcionando igual, ahora comparando text con text en vez de uuid).
create policy "cliente ve sus facturas subidas"
  on facturas_subidas for select
  using (cliente_id in (select id from clientes where auth_user_id = auth.uid()));

create policy "cliente registra su propia subida"
  on facturas_subidas for insert
  with check (
    fecha_contabilizado is null
    and cliente_id in (select id from clientes where auth_user_id = auth.uid())
  );

-- 6. Recrear los clientes de prueba con NIF real como id (ejemplo — pon
--    los datos y NIFs de prueba que quieras usar):
-- insert into clientes (id, nombre, email, tipo_persona) values
--   ('12345678A', 'Cliente Prueba Uno', 'prueba1@example.com', 'autonomo'),
--   ('87654321B', 'Cliente Prueba Dos', 'prueba2@example.com', 'autonomo');
--
-- 6b. IMPORTANTE si alguno de esos emails YA tenía cuenta de Auth de antes
--     (ej. clientes de prueba reutilizados): el trigger vincular_cliente_nuevo
--     solo rellena auth_user_id al INSERTAR en auth.users (primer login), no
--     al insertar en clientes — así que una fila de clientes recreada para un
--     email que ya tenía cuenta se queda con auth_user_id en null para
--     siempre, y con eso todo lo que dependa de auth_user_id = auth.uid()
--     (RLS de facturas_subidas y de storage.objects, ver más abajo) falla en
--     silencio (insert rechazado por RLS, sin fila ni error visible para el
--     cliente). Repite este backfill cada vez que recrees clientes para
--     emails que puedan ya tener cuenta:
-- update clientes c
-- set auth_user_id = u.id
-- from auth.users u
-- where lower(c.email) = lower(u.email) and c.auth_user_id is null;

-- 7. quote_code deja de usarse para vincular alta_nuevos_autonomos con el
--    presupuesto — ese vínculo pasa a hacerse por NIF, como todo lo demás
--    (ver comentario junto a la tabla, más arriba). Se asume que a fecha de
--    esta migración no hay ninguna fila real de alta_nuevos_autonomos que
--    dependa de este dato para no perder nada; si ya hay alguna, anota su
--    quote_code antes de borrar la columna.
alter table alta_nuevos_autonomos drop column if exists quote_code;

-- ---------------------------------------------------------------------
-- Storage: bucket "facturas" (subida de facturas desde el portal).
-- Cada archivo se guarda en la ruta `${NIF}/archivo.pdf` (ver Portal.astro:
-- el NIF del cliente, mismo valor que facturas_subidas.cliente_id), así que
-- las políticas de storage.objects restringen a cada cliente a su propia
-- carpeta — nadie puede listar ni subir en la carpeta de otro cliente. Se
-- comprueba vía subconsulta a `clientes` (igual que las políticas de
-- facturas_subidas más abajo), no comparando directamente contra auth.uid()
-- como antes de la migración a NIF (ver más abajo). Ya están creadas en el
-- dashboard de Supabase (Storage → Policies), se documentan aquí solo como
-- referencia; si el bucket se recrea desde cero, hay que volver a crearlas a
-- mano:
--
-- create policy "facturas listar carpeta propia"
--   on storage.objects for select
--   to authenticated
--   using (
--     bucket_id = 'facturas'
--     and (storage.foldername(name))[1] in (select id from clientes where auth_user_id = auth.uid())
--   );
--
-- create policy "facturas subir en carpeta propia"
--   on storage.objects for insert
--   to authenticated
--   with check (
--     bucket_id = 'facturas'
--     and (storage.foldername(name))[1] in (select id from clientes where auth_user_id = auth.uid())
--   );
--
-- MIGRACIÓN (2026-08-25, junto con clientes.id -> NIF): si el bucket ya
-- tenía las políticas antiguas (comparando contra auth.uid()::text), hay que
-- reemplazarlas por las de arriba:
--
-- drop policy if exists "facturas listar carpeta propia" on storage.objects;
-- drop policy if exists "facturas subir en carpeta propia" on storage.objects;
-- (y luego crear las dos de arriba)
--
-- Los archivos ya subidos bajo la carpeta antigua (nombrada con el uid de
-- sesión) dejan de ser accesibles con las políticas nuevas: no había
-- facturas reales todavía en el bucket a fecha de este cambio, solo pruebas,
-- así que no hace falta migrarlos — si alguna vez hay que hacerlo, es un
-- storage.objects.update de la ruta (mover de carpeta) por cada archivo.

-- ---------------------------------------------------------------------
-- Registro de facturas subidas (metadatos, independiente del Storage).
--
-- Por qué existe: la automatización de n8n (ver n8n-workflows/CLAUDE.md) baja
-- cada factura del Storage a Drive compartido y, pasados unos días de
-- margen (pensado 7, por si falla la sincronización o el cliente necesita
-- recuperarla), borra el archivo del Storage para ahorrar espacio. Si el
-- portal siguiera listando directo desde storage.objects (como hacía
-- antes), el cliente perdería el registro de lo que subió en cuanto se
-- borrara el archivo. Esta tabla guarda ese registro aparte, para siempre.
--
-- fecha_contabilizado se rellena cuando el equipo confirma que la factura
-- ya está bajada a Drive (a mano en el Table Editor de Supabase, mientras
-- no exista la automatización; luego lo hará ella misma). No tiene por
-- qué coincidir con el borrado del Storage: "contabilizada" = ya está en
-- Drive; storage_path a null = ya se borró del Storage. Son dos pasos
-- independientes.
create table if not exists facturas_subidas (
  id bigint generated always as identity primary key,
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  nombre_archivo text not null,
  storage_path text,
  fecha_subida timestamptz not null default now(),
  fecha_contabilizado timestamptz
);

alter table facturas_subidas enable row level security;

-- cliente_id apunta al id propio de clientes (no a auth.uid() directamente
-- — ver el bloque de más arriba sobre clientes.auth_user_id), así que la
-- comprobación pasa por la fila de clientes vinculada a la sesión actual.
create policy "cliente ve sus facturas subidas"
  on facturas_subidas for select
  using (cliente_id in (select id from clientes where auth_user_id = auth.uid()));

-- Un cliente solo puede crear una fila propia, y solo como "pendiente"
-- (no puede marcarse a sí mismo como contabilizada). No hay política de
-- update ni delete para clientes: fecha_contabilizado y storage_path los
-- toca solo el equipo (service role) o, en el futuro, la automatización.
create policy "cliente registra su propia subida"
  on facturas_subidas for insert
  with check (
    fecha_contabilizado is null
    and cliente_id in (select id from clientes where auth_user_id = auth.uid())
  );

-- fecha_descargado / drive_file_id / drive_carpeta_pendientes_id: estados
-- del pipeline de contabilización automática (OCR del programa de contabilidad). El
-- ciclo de una fila es:
--   fecha_subida        -> el cliente sube la factura desde el portal
--   fecha_descargado     -> n8n la baja de Storage y la sube a la carpeta
--                           de Drive del cliente correspondiente
--                           (1-contabilidad/<año>/<trimestre>/Pendientes),
--                           solo si el cliente ya tiene NIF y
--                           cegid_empresa_codigo asignados. Guarda a
--                           la vez drive_file_id (el archivo subido) y
--                           drive_carpeta_pendientes_id (la carpeta
--                           Pendientes en la que se dejó), para poder
--                           comprobar más tarde si alguien lo movió sin
--                           tener que recalcular año/trimestre otra vez.
--   fecha_contabilizado  -> un segundo workflow detecta que
--                           drive_file_id ya no vive en
--                           drive_carpeta_pendientes_id (alguien lo
--                           movió a Contabilizadas tras pasar el OCR del
--                           programa de contabilidad) y marca la fecha sola.
-- Los tres quedan NULL hasta completar ese paso — no hace falta editarlos
-- a mano en el Table Editor.
--
-- (fecha_revisado se planteó en un diseño anterior con una tercera
-- carpeta "Revisadas" que ya no existe — solo hay Pendientes y
-- Contabilizadas — así que se ha quitado. Si ya la creaste en el
-- proyecto de Supabase en marcha, hay que borrarla a mano una vez:
--   alter table facturas_subidas drop column if exists fecha_revisado;)
alter table facturas_subidas add column if not exists fecha_descargado timestamptz;
alter table facturas_subidas add column if not exists drive_file_id text;
alter table facturas_subidas add column if not exists drive_carpeta_pendientes_id text;

-- Carpetas de la pestaña Documentación del portal (2026-11-12, pedido por Edurne).
-- El cliente elige la carpeta al subir. Valores (se validan en el portal, sin CHECK,
-- mismo criterio que el resto del proyecto):
--   contabilidad:  emitidas, recibidas, simplificadas, tickets, banco (solo SL), tarjeta
--   documentación: escrituras, contratos, prestamos, seguros, vehiculos, subvenciones,
--                  notificaciones, certificados, laboral, otros
--   null: subidas anteriores a este cambio (se tratan como facturas sin carpeta).
-- n8n ("Descarga de facturas") decide con ella dónde se guarda en Drive:
--   facturas y tickets   -> 1-contabilidad/<año>/<trimestre>/Pendientes, con el tipo en el nombre
--   banco / tarjeta      -> 1-contabilidad/<año>/Bancos o Tarjetas, con nombre
--                           "Cuenta 1234 - 01-01-2027 a 31-03-2027" (cuenta_digitos y periodo)
--   documentación        -> 0-documentos/<carpeta>
-- Solo las facturas y tickets pasan por Pendientes y acaban marcadas como contabilizadas.
-- cuenta_digitos / periodo_desde / periodo_hasta: solo en extractos; los escribe el cliente.
-- EJECUTAR UNA VEZ en el SQL editor de Supabase (añade columnas, no toca datos):
alter table facturas_subidas add column if not exists carpeta text;
alter table facturas_subidas add column if not exists cuenta_digitos text;
alter table facturas_subidas add column if not exists periodo_desde date;
alter table facturas_subidas add column if not exists periodo_hasta date;

-- ---------------------------------------------------------------------
-- dashboard_periodos / dashboard_pendientes
-- ---------------------------------------------------------------------
-- Alimentadas una vez por semana por el sincronizador Java que lee los
-- .DBF del programa de contabilidad anterior (contabilidad@SOB-MARIO) y hace
-- upsert aquí con la service role key — no hay política de insert/update/delete,
-- igual que el resto de tablas de este proyecto. Retirado el 2026-11-04: los
-- clientes ven esa información en Cegid, así que no se va a rehacer contra él.
--
-- cliente_id es "text", igual que clientes.id — que desde la migración a
-- NIF (ver más arriba) es directamente el NIF/CIF del cliente en
-- mayúsculas. El vínculo entre cada empresa de ese programa y su cliente en
-- Supabase se hace comparando el CIF de EMPRESA.DBF (normalizado:
-- trim + mayúsculas) directamente contra clientes.id — este sincronizador
-- no necesita la columna clientes.cegid_empresa_codigo. (Esa columna
-- sí sigue viva y en uso, pero para otra cosa: es el flag de
-- "cliente ya configurado en Cegid" que usa el workflow "Descarga de
-- facturas" — ver la nota junto a la columna, más arriba.)
--
-- "on update cascade" por el mismo motivo que en facturas_subidas: si se
-- corrige a mano un NIF mal tecleado, se propaga solo.
create table if not exists dashboard_periodos (
  id uuid primary key default gen_random_uuid(),
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  periodo date not null, -- primer día del mes, p.ej. 2026-08-01
  ingresos numeric,
  gastos numeric,
  tesoreria numeric,
  iva_repercutido numeric,
  iva_soportado numeric,
  iva_resultado numeric,
  iva_a_compensar numeric,
  base_111 numeric,
  retenido_111 numeric,
  base_115 numeric,
  retenido_115 numeric,
  pago_fraccionado_130_anteriores numeric,
  pago_fraccionado_130 numeric,
  ingresos_ytd numeric,
  gastos_ytd numeric,
  retenciones_soportadas_ytd numeric,
  sincronizado_at timestamptz not null default now(),
  unique (cliente_id, periodo)
);

-- Si la tabla ya existía de antes de estas columnas (2026-08-26, junto con
-- el panel de finanzas del portal y el desglose de gastos por categoría):
alter table dashboard_periodos add column if not exists iva_a_compensar numeric;
alter table dashboard_periodos add column if not exists ingresos_ytd numeric;
alter table dashboard_periodos add column if not exists gastos_ytd numeric;
-- pago_fraccionado_130_anteriores (2026-08-26, segunda vuelta del mismo día):
-- suma de M130CAB.DBF (modelo 130 ya presentado en el programa anterior) de trimestres
-- anteriores del mismo ejercicio — se resta del 20% acumulado para no pedir
-- de más al cliente lo que ya pagó en un trimestre previo.
alter table dashboard_periodos add column if not exists pago_fraccionado_130_anteriores numeric;
alter table dashboard_periodos add column if not exists retenciones_soportadas_ytd numeric;

alter table dashboard_periodos enable row level security;

create policy "cliente ve sus propios periodos"
  on dashboard_periodos for select
  using (cliente_id in (select id from clientes where auth_user_id = auth.uid()));

-- Desglose de gastos por subcuenta del mes (ver DashboardData.gastosMes en
-- el Java) — igual que dashboard_pendientes, cada sincronización borra y
-- reinserta las filas del cliente para ese periodo, no es histórico
-- acumulativo dentro de un mismo mes (sí lo es entre meses, vía "periodo").
create table if not exists dashboard_gastos_categoria (
  id uuid primary key default gen_random_uuid(),
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  periodo date not null,
  categoria text not null,
  importe numeric not null,
  sincronizado_at timestamptz not null default now(),
  unique (cliente_id, periodo, categoria)
);

alter table dashboard_gastos_categoria enable row level security;

create policy "cliente ve sus propios gastos por categoria"
  on dashboard_gastos_categoria for select
  using (cliente_id in (select id from clientes where auth_user_id = auth.uid()));

-- No hay ids estables en COBROS.DBF/PAGOS.DBF del programa anterior, así que cada
-- sincronización borra y reinserta de golpe todas las filas del cliente
-- (ver SupabaseSync.java) — esta tabla siempre refleja el estado exacto
-- del último sync, no un histórico.
create table if not exists dashboard_pendientes (
  id uuid primary key default gen_random_uuid(),
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  tipo text not null, -- 'cobro' | 'pago' — sin CHECK a propósito, se valida en el Java antes de enviarlo
  nombre text,
  fecha_vencimiento date,
  importe numeric,
  sincronizado_at timestamptz not null default now()
);

alter table dashboard_pendientes enable row level security;

create policy "cliente ve sus propios pendientes"
  on dashboard_pendientes for select
  using (cliente_id in (select id from clientes where auth_user_id = auth.uid()));

-- ---------------------------------------------------------------------
-- Acceso de administrador al portal (2026-08-30)
-- ---------------------------------------------------------------------
-- El equipo (Hugo, Edurne) necesita entrar al portal y ver el área de
-- CUALQUIER cliente — sin esto, un panel de reporting por cliente no
-- sirve para dar soporte. Es una capa por encima del login normal: cada
-- miembro del equipo sigue entrando con su enlace mágico a su propio
-- email; lo único que cambia es que tener fila en portal_admins le da
-- permiso de SELECT sobre todas las filas.
--
-- Es SOLO LECTURA a propósito: no se añade ninguna política de
-- insert/update/delete. Un admin no sube facturas ni edita datos de
-- clientes desde el portal (el frontend le oculta el formulario de
-- subida, y aunque lo forzara, la política de insert de facturas_subidas
-- exige una fila propia en clientes que un admin no tiene).
--
-- Alta/baja de un admin = insertar/borrar su fila aquí a mano en el
-- Table Editor. El auth_user_id de cada persona aparece en
-- Authentication -> Users después de su primer login por enlace mágico.
create table if not exists portal_admins (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  created_at timestamptz not null default now()
);

alter table portal_admins enable row level security;

-- Cada uno puede comprobar si él mismo es admin (lo usa el portal para
-- decidir si enseña el selector de clientes). Nadie ve las filas de los
-- demás ni puede añadirse: el alta la hace el equipo con la service role.
create policy "cada uno ve su propia fila de admin"
  on portal_admins for select
  using (auth.uid() = auth_user_id);

-- Políticas de admin: SELECT sobre todo. Son ADITIVAS respecto a las
-- políticas "cliente ve lo suyo" de arriba — Postgres combina las
-- políticas permisivas con OR, así que un cliente normal no se ve
-- afectado. El subselect a portal_admins queda limitado por su propia
-- RLS ("tu fila si eres admin"), así que basta con esto y no hace falta
-- una función SECURITY DEFINER.
create policy "admin ve todos los clientes"
  on clientes for select
  using (auth.uid() in (select auth_user_id from portal_admins));

create policy "admin ve todas las facturas subidas"
  on facturas_subidas for select
  using (auth.uid() in (select auth_user_id from portal_admins));

create policy "admin ve todos los periodos"
  on dashboard_periodos for select
  using (auth.uid() in (select auth_user_id from portal_admins));

create policy "admin ve todos los gastos por categoria"
  on dashboard_gastos_categoria for select
  using (auth.uid() in (select auth_user_id from portal_admins));

create policy "admin ve todos los pendientes"
  on dashboard_pendientes for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- Storage: para que el botón "Descargar" funcione con cualquier factura
-- (createSignedUrl necesita SELECT sobre storage.objects). Igual que el
-- resto de políticas de storage.objects de este proyecto, hay que
-- crearla A MANO en el dashboard (Storage -> Policies) — aquí solo queda
-- documentada:
--
-- create policy "admin lista y descarga cualquier factura"
--   on storage.objects for select
--   to authenticated
--   using (
--     bucket_id = 'facturas'
--     and auth.uid() in (select auth_user_id from portal_admins)
--   );

-- Alta de los admins actuales (ejecutar UNA VEZ, con el auth_user_id real
-- de cada uno — de Authentication -> Users tras su primer login):
-- insert into portal_admins (auth_user_id, nombre) values
--   ('00000000-0000-0000-0000-000000000000', 'Hugo'),
--   ('00000000-0000-0000-0000-000000000000', 'Edurne');


-- Sincronización con HubSpot (2026-10-23; ver n8n-workflows/hubspot/README.md).
-- Se rellenan en el alta del portal de admin (api/alta-cliente) o a mano.
--   plan                'debut' | 'esencial' | 'crece' | 'total' | 'sl' (el precio vive en la web, no aquí)
--   telefono            contacto del cliente, formato libre
--   hubspot_contact_id  lo escribe el workflow n8n "Sync HubSpot"; no tocar a mano
--   hubspot_synced_at   idem: última sincronización, decide quién gana en plan/telefono
alter table clientes add column if not exists plan text;
alter table clientes add column if not exists telefono text;
alter table clientes add column if not exists hubspot_contact_id text;
create unique index if not exists clientes_hubspot_contact_idx on clientes (hubspot_contact_id);
alter table clientes add column if not exists hubspot_synced_at timestamptz;

-- Contacto por WhatsApp (2026-11-03): no todos los planes lo incluyen (ver
-- src/i18n/ui.ts, sección precios — los planes de autónomo sí, los de SL
-- solo email), y puede haber excepciones puntuales por cliente. A propósito
-- NO se deriva de `plan` en el código: la fuente real es una propiedad en
-- HubSpot (grupo "Cliente Madal"), para que el equipo la pueda activar o
-- desactivar por cliente sin tocar código. Pendiente: el workflow n8n "Sync
-- HubSpot" todavía no la sincroniza (hacerlo igual que `plan`/`telefono`) ni
-- existe la propiedad en HubSpot todavía. Hasta entonces, false por defecto
-- y se rellena a mano si hace falta probarlo.
alter table clientes add column if not exists contacto_whatsapp boolean not null default false;

-- Fecha real de alta de actividad (2026-11-05): a diferencia de
-- `created_at` (cuándo se creó la FICHA en nuestro sistema, es decir cuándo
-- empezó a ser cliente nuestro), esta es la fecha de alta en el RETA/
-- Hacienda del autónomo, o de constitución si es SL — la fecha que de
-- verdad cuenta para contar "6 meses"/"11 meses" de actividad en los
-- avisos del plan Debut (ver más abajo). Mismo nombre y sentido que
-- `traspasos_nuevos.fecha_alta_actividad` (la fecha que el cliente ya
-- declaró si viene de otra gestoría) — a propósito, aunque hoy no se copia
-- automáticamente de ahí a `clientes`. Para un alta nueva que tramitamos
-- nosotros (`alta_hecha = true`), no hay ningún formulario que la recoja
-- todavía: el equipo la rellena a mano en el Table Editor en cuanto RETA/
-- Hacienda confirma el alta. NULL hasta entonces — los workflows que la
-- usan caen entonces a `created_at` como aproximación (ver más abajo).
alter table clientes add column if not exists fecha_alta_actividad date;

-- Revisión del plan Debut a los 6 y 11 meses (2026-11-05; workflows n8n
-- "Debut: revisar facturación 6 meses" y "Debut: aviso cambio a Esencial 11
-- meses"). Ambos miden el plazo desde `coalesce(fecha_alta_actividad,
-- created_at)` — la fecha real de alta de actividad si ya se rellenó a
-- mano, si no la fecha de alta como cliente (aproximación, hasta que se
-- rellene la real) — y solo avisan a clientes con plan='debut' y
-- tipo_persona='autonomo'; se marcan DESPUÉS de mandar el correo a
-- contacto@, para no repetirlo si el cliente cambia de plan o nunca se
-- revisa. No los rellena ningún endpoint ni se borran al cambiar de plan —
-- si un cliente vuelve a Debut, hay que vaciarlos a mano para que se
-- vuelva a avisar.
--   debut_aviso_6m_enviado_at   aviso de "revisar si ha facturado más de 12.500 €"
--   debut_aviso_11m_enviado_at  aviso de "el mes que viene pasa a Esencial, con el borrador para el cliente"
alter table clientes add column if not exists debut_aviso_6m_enviado_at timestamptz;
alter table clientes add column if not exists debut_aviso_11m_enviado_at timestamptz;

-- Correo de "qué tal con nosotros" (2026-11-05; workflow n8n "Opinión del
-- cliente"): a los 6 meses, al año y luego cada año desde `created_at`, se
-- manda un correo en el idioma del cliente pidiendo su opinión del
-- servicio (sin formulario ni tabla propia: el cliente contesta
-- directamente al correo). Para no repetirlo, esta columna guarda el
-- último hito (en meses: 6, 12, 24, 36...) ya avisado; el workflow solo
-- manda el siguiente hito cuando `opinion_aviso_meses` es null o menor que
-- el hito que toca hoy, y lo actualiza DESPUÉS de enviar. Si un cliente se
-- da de baja y vuelve, hay que vaciarla a mano si se quiere que empiece a
-- contar de cero.
alter table clientes add column if not exists opinion_aviso_meses integer;

-- Idioma del cliente (2026-10-23): 'es' | 'ca' | 'en'. Se elige en el alta manual del portal
-- y decide en qué idioma salen los correos automáticos de n8n (onboarding, etc.).
-- Los clientes anteriores quedan en 'es' por el default.
alter table clientes add column if not exists idioma text not null default 'es';

-- Correo del formulario en el onboarding (2026-10-27): casilla del alta manual del portal.
-- true  = el workflow n8n "Onboarding" envía el correo con el formulario (comportamiento de siempre).
-- false = no sale ningún correo en el alta: el formulario lo manda el equipo a mano (el portal
--         muestra el enlace al crear el cliente). Desde el 2026-11-02 el acceso al área de
--         cliente siempre lo manda "Responden formulario" al recibir el primer formulario.
-- n8n lo lee del registro del webhook (nodo "Preparar caso"); si falta, se trata como true.
-- Los clientes anteriores quedan en true por el default.
alter table clientes add column if not exists enviar_formulario boolean not null default true;

-- Idioma de la página del formulario (2026-11-04): 'es' | 'ca' | 'en' (el catalán, desde el 2026-11-11).
-- Si el formulario llega antes que el alta manual, el workflow n8n "Responden formulario" crea la
-- ficha en `clientes` y usa este dato como clientes.idioma. Las filas anteriores quedan en 'es'.
alter table alta_nuevos_autonomos add column if not exists idioma text not null default 'es';
alter table traspasos_nuevos add column if not exists idioma text not null default 'es';

-- Formulario de alta de autónomo nuevo (2026-11-11, en es/ca/en): pregunta mucho más que las
-- columnas de arriba. Todas las respuestas van en `respuestas` (el estado del formulario tal
-- cual, valores en castellano) y el texto legible en `resumen`; las columnas de siempre se
-- siguen rellenando desde ellas en /api/alta-autonomo, para no romper lo que las lee.
--   sera_cliente: true si quiere que le llevemos la gestoría después del alta, false si solo
--                 quiere el alta. Decide si "Responden formulario" le manda el enlace de
--                 GoCardless (solo a quien será cliente).
--   plan:         'debut' | 'esencial' | 'crece' | 'total' | null (no lo sabe o no será cliente).
--   mandato_ss_enviado_at: cuándo el workflow n8n "Mandato Seguridad Social" le mandó el
--                 mandato de domiciliación de la cuota (TC 1/15-3). Solo se envía a filas con
--                 `respuestas` (las del formulario nuevo).
alter table alta_nuevos_autonomos add column if not exists respuestas jsonb;
alter table alta_nuevos_autonomos add column if not exists resumen text;
alter table alta_nuevos_autonomos add column if not exists sera_cliente boolean;
alter table alta_nuevos_autonomos add column if not exists plan text;
alter table alta_nuevos_autonomos add column if not exists mandato_ss_enviado_at timestamptz;

-- Formularios de traspaso revisados (2026-11-11, Edurne), ahora también en catalán:
--   - Ya no piden IBAN: la cuota se cobra con el mandato de GoCardless, que recoge la cuenta.
--     `iban` deja de ser obligatoria (las filas anteriores lo conservan).
--   - La gestoría anterior es opcional: hay autónomos que se lo llevaban solos.
--     tiene_gestoria: true si le llevaba una gestoría; solo entonces se piden
--     contacto_gestoria_anterior (deja de ser obligatoria), la autorización y los modelos.
--   modelos:          modelos que le presentaba la gestoría ('303', '130', '111', '115', '349', '390',
--                     '347' y, en SL, '200'). null con tiene_gestoria = true = "no lo sé".
--                     "Responden formulario" los copia a clientes.modelos si la ficha no tiene.
--   plan:             plan elegido: autónomo 'debut' | 'esencial' | 'crece' | 'total'; SL 'esencial' |
--                     'equipo' | 'expansion'; null = no lo sabe. En la ficha, una SL queda como 'sl'.
--   admin_nombre, admin_dni: administrador de la SL (para la representación).
--   identificacion_digital en SL: 'certificado' (tiene certificado de representante de la
--                     sociedad vigente) | 'ninguno'. El Cl@ve personal no sirve para una SL.
--   cierre_ejercicio: sin uso: se quitó la pregunta el mismo día (Edurne). La columna queda vacía.
--   sii:              'si' | 'no' | 'no_sabe' (solo SL).
--   regimen_iva_actual se pregunta ahora también a las SL.
alter table traspasos_nuevos alter column iban drop not null;
alter table traspasos_nuevos alter column contacto_gestoria_anterior drop not null;
alter table traspasos_nuevos add column if not exists tiene_gestoria boolean;
alter table traspasos_nuevos add column if not exists modelos text[];
alter table traspasos_nuevos add column if not exists plan text;
alter table traspasos_nuevos add column if not exists admin_nombre text;
alter table traspasos_nuevos add column if not exists admin_dni text;
alter table traspasos_nuevos add column if not exists cierre_ejercicio text;
alter table traspasos_nuevos add column if not exists sii text;

-- Segunda revisión del 2026-11-11 (presupuestos nuevos):
--   quien_lleva (traspasos): quién le llevaba la contabilidad: 'gestoria' (otra gestoría) |
--                 'propia' (él mismo o la propia sociedad) | 'empieza' (acaba de empezar).
--                 tiene_gestoria sigue rellenándose (= quien_lleva = 'gestoria').
--   programa_facturacion (traspasos y altas): si quiere el programa de facturación,
--                 5 € + IVA/mes opcional en todos los planes de autónomo y en el Esencial de SL:
--                 'si' | 'no' | 'no_sabe'. Se pregunta siempre: en los planes de SL Equipo y
--                 Expansión va incluido, pero solo se activa si el cliente lo pide.
alter table traspasos_nuevos add column if not exists quien_lleva text;
alter table traspasos_nuevos add column if not exists programa_facturacion text;
alter table alta_nuevos_autonomos add column if not exists programa_facturacion text;

-- ---------------------------------------------------------------------
-- Formulario "alta de trabajador" (2026-11-02): /formulario-alta-trabajador.
-- Lo rellena NUESTRO cliente (la empresa o el autónomo que contrata) con los
-- datos que le pide a su trabajador; el enlace se manda a mano con
-- ?nif=<NIF del cliente>&email=<su email>. Una fila por trabajador a dar de
-- alta. Lo inserta api/alta-trabajador con la service role (sin políticas
-- RLS para anon/authenticated: nadie más lee ni escribe esta tabla).
--
-- empresa_nif NO es una foreign key a clientes.id a propósito: el formulario
-- no exige que el cliente ya esté en `clientes` (puede ser un cliente aún sin
-- ficha, o un NIF provisional), y un insert rechazado perdería los datos. Se
-- cruza a mano con clientes.id.
--
-- Datos sensibles: grado_discapacidad es un dato de salud (art. 9 RGPD) y el
-- bloque del modelo 145 es situación familiar. Por eso la tabla no se expone a
-- la Data API salvo a service_role (ver GRANT al final).
--
-- Columnas de valores cerrados (sexo, nivel_estudios, datos_145,
-- situacion_familiar, tipo_contrato, jornada) sin CHECK en SQL: se validan en
-- el endpoint, mismo criterio que alta_nuevos_autonomos.
--
-- Los documentos (DNI/NIE, permiso de trabajo, certificado de discapacidad,
-- plan formativo) NO se suben aquí: se piden por correo y van a Drive.
--
-- tramitado_at: checklist del equipo, se marca a mano en el Table Editor al
-- terminar el alta (igual que las columnas *_at de alta_nuevos_autonomos).
create table if not exists altas_trabajadores (
  id bigint generated always as identity primary key,
  privacy_accepted_at timestamptz not null default now(),

  -- Empresa (nuestro cliente)
  empresa_nombre text not null,
  empresa_nif text not null,
  empresa_email text not null,
  ccc text,                       -- código de cuenta de cotización; null = aún no tiene (lo solicitamos)
  centro_trabajo text not null,
  convenio text,                  -- null = no lo sabe, lo determina la gestoría

  -- Trabajador
  nombre_completo text not null,
  nif_nie text not null,
  fecha_nacimiento date not null,
  sexo text not null,             -- 'mujer' | 'hombre'
  nacionalidad text not null,
  domicilio text not null,
  telefono text not null,
  email text not null,
  nuss text,                      -- 12 dígitos; null = no tiene, se solicita en el alta
  extracomunitario boolean not null default false,
  vigencia_permiso date,          -- solo si extracomunitario
  iban text not null,
  nivel_estudios text not null,   -- 'sin_estudios' | 'primaria' | 'eso' | 'bachillerato' | 'fp_grado_medio' | 'fp_grado_superior' | 'universitarios' | 'master_doctorado'
  titulacion text,
  grado_discapacidad integer,     -- null = sin discapacidad >= 33 %

  -- IRPF (modelo 145). datos_145 = 'no_facilita' -> resto null/false y se aplica la retención mínima
  datos_145 text not null,        -- 'facilita' | 'no_facilita'
  situacion_familiar text,        -- '1' | '2' | '3' (las tres situaciones del modelo 145)
  detalle_descendientes text,
  detalle_ascendientes text,
  detalle_pensiones text,         -- pensión compensatoria / anualidades por alimentos, con importe anual
  prestamo_vivienda_anterior_2013 boolean not null default false,
  movilidad_geografica boolean not null default false,

  -- Contrato
  fecha_inicio date not null,
  tipo_contrato text not null,    -- 'indefinido' | 'fijo_discontinuo' | 'temporal_produccion' | 'temporal_sustitucion' | 'formativo_alternancia' | 'formativo_practica'
  fecha_fin date,                 -- obligatoria en temporal_produccion; opcional en sustitución
  causa_temporal text,            -- obligatoria en temporales (mín. 30 caracteres)
  tutor text,                     -- solo formativos
  plan_formativo text,            -- solo formativos
  jornada text not null,          -- 'completa' | 'parcial'
  horas_semanales numeric(4,1),   -- obligatoria en parcial
  distribucion_jornada text,      -- obligatoria en parcial
  puesto text not null,
  funciones text not null,
  categoria text,
  grupo_cotizacion integer,       -- 1..11; null = no lo sabe, lo asigna la gestoría
  cno text,                       -- null = no lo sabe, lo asigna la gestoría

  -- Retribución y condiciones
  salario_bruto_anual numeric(12,2) not null,
  complementos text,
  numero_pagas integer not null,
  pagas_prorrateadas boolean not null default false,
  periodo_prueba text,
  vacaciones text,
  bonificaciones text,
  observaciones text,

  -- Checklist del equipo (no lo rellena el formulario)
  tramitado_at timestamptz,

  created_at timestamptz not null default now()
);

alter table altas_trabajadores enable row level security;

-- Tabla nueva tras el 30-oct-2026: Supabase ya no da acceso automático a la
-- Data API. Solo la service role (el endpoint y n8n); ni anon ni authenticated.
grant all on altas_trabajadores to service_role;

-- Aviso al equipo de cada alta de trabajador (2026-11-03): el workflow n8n
-- "Alta de trabajador" mira cada 5 minutos las filas con notificado_at null,
-- manda un correo a contacto@ y la marca. Se marca después de enviar: si el
-- correo falla, se reintenta en la siguiente vuelta.
alter table altas_trabajadores add column if not exists notificado_at timestamptz;

-- Seguimiento de negocios de HubSpot sin respuesta (2026-11-05; workflow n8n
-- "Seguimiento de negocios"): son leads en el pipeline "Venta" de HubSpot (no
-- clientes todavía, no viven en `clientes`), así que el dedup no puede ir en
-- esa tabla. Se guarda aquí, por id de negocio de HubSpot, en vez de escribir
-- propiedades nuevas en HubSpot (que es un recurso compartido con Hugo y el
-- CRM comercial) para no tocar su esquema.
create table if not exists seguimiento_negocios (
  hubspot_deal_id text primary key,
  aviso_1_at timestamptz,  -- primer aviso (negocio sin contacto hace >= 3 días)
  aviso_2_at timestamptz,  -- segundo aviso (7 días después del primero)
  aviso_3_at timestamptz,  -- tercer y último aviso (7 días después del segundo, solo entre semana)
  created_at timestamptz not null default now()
);

alter table seguimiento_negocios enable row level security;
grant all on seguimiento_negocios to service_role;

-- Solicitudes de la web (2026-11-06; endpoint api/lead, formulario LeadForm.astro):
-- contacto general y constitución de SL. Aparte de `clientes` porque quien escribe
-- todavía no es cliente y no tiene NIF. Los valores cerrados se validan en el endpoint,
-- sin CHECK, como en el resto. Los datos personales llevan constancia del
-- consentimiento en privacy_accepted_at. Solo service role: no los ve el portal.
-- notificado_at, alerta_24h_at y las columnas hubspot_* las rellena n8n. Lo de quien
-- no llega a ser cliente se conserva hasta 12 meses (ver la política de privacidad).
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,          -- 'contacto' | 'constituir_sl'
  idioma text not null default 'es',
  nombre text not null,
  email text not null,
  telefono text,
  perfil text,                 -- contacto: 'empezar' | 'autonomo' | 'sl' | 'constituir_sl' | 'otra'
  mensaje text,
  comunidad text,              -- SL; Canarias, País Vasco y Navarra se rechazan: no constituimos allí
  actividad text,
  denominacion text,
  plazo text,                  -- cuándo quiere empezar: 'ya' | 'este_mes' | '1_3_meses' | 'mas_adelante'
  origen text,                 -- desde dónde se envió, p. ej. 'blog:<slug>'
  pagina text,
  privacy_accepted_at timestamptz not null,
  notificado_at timestamptz,
  alerta_24h_at timestamptz,
  hubspot_contact_id text,
  hubspot_deal_id text,
  created_at timestamptz not null default now()
);

alter table leads enable row level security;
grant all on leads to service_role;

-- Formulario completo de constitución de SL (2026-11-07; endpoint api/constitucion,
-- FormularioConstitucion.astro). Lleva datos personales de socios y administradores
-- (DNI, IBAN, cónyuges), por eso solo service role. Cada envío es una fila: se puede
-- corregir y reenviar. `resumen` es el texto legible y `datos` el formulario entero.
-- notificado_at lo rellena n8n ("Formulario de constitución").
create table if not exists constituciones_formulario (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  idioma text not null default 'es',
  nombre text not null,
  email text not null,
  telefono text,
  denominacion text,
  resumen text not null,
  datos jsonb not null,
  privacy_accepted_at timestamptz not null,
  notificado_at timestamptz,
  created_at timestamptz not null default now()
);

alter table constituciones_formulario enable row level security;
grant all on constituciones_formulario to service_role;

-- Subir documentos en nombre de un cliente desde el portal en modo administrador (2026-11-12,
-- pedido por Edurne). Hasta ahora solo el propio cliente podía subir (carpeta propia en Storage y
-- fila propia en facturas_subidas), y el portal escondía la subida al admin. Políticas aditivas:
-- quien esté en portal_admins puede crear la fila y el archivo de cualquier cliente.
-- EJECUTAR UNA VEZ en el SQL editor de Supabase:
create policy "admin registra subidas de cualquier cliente"
  on facturas_subidas for insert
  with check (fecha_contabilizado is null and auth.uid() in (select auth_user_id from portal_admins));
create policy "admin sube a cualquier carpeta de facturas"
  on storage.objects for insert
  with check (bucket_id = 'facturas' and auth.uid() in (select auth_user_id from portal_admins));
-- Cuenta para domiciliar los impuestos (2026-11-12, pedido por Edurne). Obligatoria en los
-- formularios de alta y de traspaso, guardada sin espacios y en mayúsculas, y con el dígito de
-- control comprobado (src/lib/iban.ts). En el alta puede ser la misma de la cuota de autónomos
-- (`iban`) u otra; en el traspaso es la única cuenta que se pide, y se guarda también en `iban`,
-- que es la que leen la hoja de clientes y la Empresa de HubSpot.
-- EJECUTAR UNA VEZ en el SQL editor de Supabase (añade columnas, no toca datos):
alter table alta_nuevos_autonomos add column if not exists iban_impuestos text;
alter table traspasos_nuevos add column if not exists iban_impuestos text;

-- ---------------------------------------------------------------------------
-- 2026-11-13 · Alta de autónomo tramitada (Edurne)
-- ---------------------------------------------------------------------------
-- Hasta ahora nada marcaba que el alta en Hacienda y Seguridad Social ya estaba hecha:
-- clientes.fecha_alta_actividad la rellena el formulario (fecha en que quiere empezar), no
-- el trámite. alta_tramitada_at es otro paso del checklist del equipo (como
-- pago_confirmado_at): se marca a mano en el Table Editor cuando el alta está hecha.
-- La lee n8n ("Tareas del equipo en HubSpot"): cada día laborable a las 18:00 crea una tarea
-- para el día siguiente con las altas que no lo tienen.
-- EJECUTAR UNA VEZ en el SQL editor de Supabase:
alter table alta_nuevos_autonomos add column if not exists alta_tramitada_at timestamptz;
-- Gani Yalinalp ya está dado de alta (Mike Maddox y Mónica Eusebio siguen pendientes):
update alta_nuevos_autonomos set alta_tramitada_at = now() where id = 11;

-- ---------------------------------------------------------------------------
-- 2026-11-17 · Referencia de cada documento subido (Edurne)
-- ---------------------------------------------------------------------------
-- Cada fila de facturas_subidas recibe al insertarse una referencia AM-AAAA-NNNNNN
-- (año de subida, número continuo que no se reinicia al cambiar de año). Es la que irá en
-- el concepto de la factura en Cegid (y en el Justificante en sociedades), en el nombre del
-- archivo en Drive y en el portal, para encontrar el documento desde un asiento y al revés.
-- La pone siempre el trigger (aunque el insert traiga otra: el cliente inserta con su
-- sesión y no debe poder elegirla). security definer: el rol del cliente no necesita
-- permiso sobre la secuencia.
-- Ejecutado por n8n el 2026-11-17 (Edurne no toca Supabase); se puede repetir sin efecto.
create sequence if not exists facturas_referencia_seq;
alter table facturas_subidas add column if not exists referencia text;
create unique index if not exists facturas_subidas_referencia_key on facturas_subidas (referencia);

create or replace function asignar_referencia_factura() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.referencia := 'AM-' || to_char(coalesce(new.fecha_subida, now()) at time zone 'Europe/Madrid', 'YYYY')
    || '-' || lpad(nextval('facturas_referencia_seq')::text, 6, '0');
  return new;
end $$;

drop trigger if exists facturas_subidas_referencia on facturas_subidas;
create trigger facturas_subidas_referencia before insert on facturas_subidas
  for each row execute function asignar_referencia_factura();

-- Las filas que ya existían, por orden de subida.
do $$
declare r record;
begin
  for r in select id, fecha_subida from facturas_subidas where referencia is null order by id loop
    update facturas_subidas
      set referencia = 'AM-' || to_char(r.fecha_subida at time zone 'Europe/Madrid', 'YYYY')
        || '-' || lpad(nextval('facturas_referencia_seq')::text, 6, '0')
      where id = r.id;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2026-11-17 · Acceso al portal con correo y contraseña (Edurne)
-- ---------------------------------------------------------------------------
-- El portal pasa de "solo enlace por correo" a correo + contraseña, con dos opciones:
-- "¿Has olvidado tu contraseña?" (tipo 'contrasena') y "Entrar sin contraseña" (tipo 'entrar').
-- api/portal-login.ts apunta aquí cada petición y n8n ("Accesos del portal", cada minuto)
-- genera el enlace con la API de administración de Supabase y lo manda en el idioma del
-- cliente. Así los correos de acceso salen como el resto (idioma, marca, copia oculta) y no
-- con la plantilla única de Supabase. Solo se envía a correos de una ficha de cliente o de un
-- administrador del portal; el resto se marca como descartado sin avisar a nadie.
-- Solo la service role la usa: RLS activo y sin políticas.
-- Ejecutado por n8n el 2026-11-17.
create table if not exists portal_accesos (
  id bigint generated always as identity primary key,
  email text not null,
  tipo text not null,        -- 'entrar' | 'contrasena' (se valida en el endpoint, sin CHECK)
  idioma text,               -- idioma de la página desde la que se pidió (si la ficha no tiene)
  created_at timestamptz not null default now(),
  enviado_at timestamptz,
  resultado text             -- 'enviado' | 'descartado' | 'repetido'
);
alter table portal_accesos enable row level security;
grant all on portal_accesos to service_role;
create index if not exists portal_accesos_pendientes on portal_accesos (created_at) where enviado_at is null;

-- ---------------------------------------------------------------------------
-- 2026-11-17 · Lectura automática de facturas (fase 1 de la contabilización automática, Edurne)
-- ---------------------------------------------------------------------------
-- n8n ("Lectura de facturas", cada noche) saca el texto de cada factura o ticket subido
-- (PDF con texto; las fotos todavía no) y lo lee con reglas: NIF, nombre, número, fecha,
-- líneas de IVA, retención y total. Clasifica:
--   verde   = está todo y cuadra (base + IVA - retención = total)
--   naranja = se ha leído pero falta algo o no cuadra (motivos dice qué)
--   roja    = no se ha podido leer (foto, escaneo sin texto…)
-- datos (jsonb): { tipo, emisor{nif,nombre}, receptor{nif,nombre}, numero, fecha, fecha_contable,
--   nota_fecha, aviso, lineas[{base,pct,cuota}], base, cuota_iva, retencion{pct,cuota}, total,
--   sin_iva, vies{valido,fecha} }. fecha_contable: el 1.er día del trimestre abierto si la
--   factura es de uno cerrado (Edurne, 2026-11-17), con nota_fecha "(julio)" para el concepto.
-- revisado_*: lo rellenará la pantalla de revisión. contabilizado_at: cuando se meta en Cegid.
-- El cliente ve la lectura de sus facturas (tabla del portal); escribir, solo la service role.
-- Ejecutado por n8n el 2026-11-17.
create table if not exists facturas_lectura (
  factura_id bigint primary key references facturas_subidas (id) on delete cascade,
  estado text not null,                -- 'verde' | 'naranja' | 'roja' (sin CHECK, como el resto)
  motivos jsonb not null default '[]',
  datos jsonb not null default '{}',
  texto text,
  leido_at timestamptz not null default now(),
  revisado_at timestamptz,
  revisado_por text,
  contabilizado_at timestamptz
);
alter table facturas_lectura enable row level security;
grant all on facturas_lectura to service_role;
grant select on facturas_lectura to authenticated;
drop policy if exists "cliente ve la lectura de sus facturas" on facturas_lectura;
create policy "cliente ve la lectura de sus facturas" on facturas_lectura for select
  using (factura_id in (select f.id from facturas_subidas f join clientes c on c.id = f.cliente_id where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todas las lecturas" on facturas_lectura;
create policy "admin ve todas las lecturas" on facturas_lectura for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- Plantillas por proveedor: expresiones propias para leer las facturas de un NIF concreto
-- cuando las reglas generales fallan (se crean desde la pantalla de revisión). Las usa
-- "Lectura de facturas" en una segunda pasada, una vez sabe el NIF del emisor.
create table if not exists lectura_plantillas (
  nif text primary key,
  nombre text,
  numero text,    -- regex con un grupo: el número de factura
  fecha text,     -- regex de la etiqueta de la fecha
  total text,     -- regex de la etiqueta del total
  notas text,
  actualizado_at timestamptz not null default now()
);
alter table lectura_plantillas enable row level security;
grant all on lectura_plantillas to service_role;
-- 2026-12-06 (Edurne): el equipo guarda plantillas desde /portal/revision («Guardar como plantilla de este proveedor»).
-- Ejecutado el mismo día.
grant select, insert, update on lectura_plantillas to authenticated;
drop policy if exists "admin gestiona plantillas" on lectura_plantillas;
create policy "admin gestiona plantillas" on lectura_plantillas for all
  using (auth.uid() in (select auth_user_id from portal_admins))
  with check (auth.uid() in (select auth_user_id from portal_admins));

-- ---------------------------------------------------------------------------
-- 2026-11-17 · Revisión y contabilización de facturas por el equipo (Edurne)
-- ---------------------------------------------------------------------------
-- La pantalla de revisión del portal (solo admins) guarda aquí la decisión del equipo:
--   decision = 'contabilizar'    -> n8n ("Contabilizar en Cegid", cada 5 min) la mete en Cegid
--   decision = 'no_contabilizar' -> no se mete; motivo_no (código) + motivo_detalle se muestran
--                                   al cliente en su tabla de facturas
-- datos_revisados: los datos corregidos por el equipo (si es null, valen los leídos en `datos`).
-- grupo: grupo de gastos/ingresos de Cegid (empresas de autónomo; clave de dos cifras).
-- cegid: resultado { empresa, ejercicio, registro, proveedor }. error_cegid: por qué no entró
-- (se borra al volver a pedir la contabilización).
-- Motivos (sin CHECK; la lista vive en el portal): sin_nif, otro_titular, no_factura,
-- no_actividad, duplicada, ilegible, iva_incorrecto, otro.
-- Ejecutado por n8n el 2026-11-17.
alter table facturas_lectura add column if not exists decision text;
alter table facturas_lectura add column if not exists motivo_no text;
alter table facturas_lectura add column if not exists motivo_detalle text;
alter table facturas_lectura add column if not exists datos_revisados jsonb;
alter table facturas_lectura add column if not exists grupo text;
alter table facturas_lectura add column if not exists cegid jsonb;
alter table facturas_lectura add column if not exists error_cegid text;
grant update on facturas_lectura to authenticated;
drop policy if exists "admin revisa las lecturas" on facturas_lectura;
create policy "admin revisa las lecturas" on facturas_lectura for update
  using (auth.uid() in (select auth_user_id from portal_admins))
  with check (auth.uid() in (select auth_user_id from portal_admins));

-- Las dos ya contabilizadas a mano el 2026-11-17 (Hugo, empresa 1) y las tres que Edurne
-- decidió no contabilizar (no llevan el NIF de Hugo).
update facturas_lectura set decision = 'contabilizar', grupo = '18',
  cegid = datos->'cegid', revisado_at = coalesce(revisado_at, now()), revisado_por = 'Edurne'
  where factura_id in (29, 30) and decision is null;
update facturas_lectura set decision = 'no_contabilizar', motivo_no = 'sin_nif',
  revisado_at = coalesce(revisado_at, now()), revisado_por = 'Edurne'
  where factura_id in (28, 31, 32) and decision is null;

-- 2026-11-20 (Hugo): día del mes en que se cobra a cada cliente su factura por GoCardless
-- (1 a 28). Null = día 5 por defecto. Lo lee el workflow "Envío de facturas por correo"
-- (plan de cobro) y se mantiene en paralelo a la propiedad de Empresa de HubSpot `dia_de_cobro`
-- (manda la de HubSpot si está rellena). No hace falta GRANT: es una columna de una tabla existente.
alter table clientes add column if not exists dia_cobro smallint check (dia_cobro between 1 and 28);

-- 2026-11-30 (Edurne): los formularios de alta de autónomo y de traspaso preguntan qué día del mes
-- quiere el cliente que le cobremos la cuota (del 1 al 15). n8n (`Responden formulario`) lo copia a
-- clientes.dia_cobro si la ficha no lo tiene, y `Sync Empresas HubSpot` lo lleva a la Empresa (`dia_de_cobro`).
-- Ya ejecutado el 2026-11-30 desde n8n.
alter table alta_nuevos_autonomos add column if not exists dia_cobro smallint check (dia_cobro between 1 and 15);
alter table traspasos_nuevos add column if not exists dia_cobro smallint check (dia_cobro between 1 and 15);

-- 2026-11-30 (Edurne): número de la Seguridad Social (NAF, 12 cifras). El traspaso de autónomo lo pide
-- (obligatorio) y el de SL, el del administrador (opcional); el alta de autónomo ya lo pedía en respuestas.f.naf.
-- `Responden formulario` lo copia a clientes.nss si está vacío; la hoja de clientes lo muestra y deja editarlo.
-- Ya ejecutado el 2026-11-30 desde n8n, con el relleno de clientes.nss desde las altas anteriores.
alter table clientes add column if not exists nss text;
alter table alta_nuevos_autonomos add column if not exists nss text;
alter table traspasos_nuevos add column if not exists nss text;

-- 2026-11-30 (Edurne): Sistema RED (autorización 362673, titular Hugo). El traspaso pide el CCC si tiene
-- trabajadores (`ccc`, 11 o 15 cifras) y `Responden formulario` lo copia a clientes.ccc. Las cuatro casillas
-- de la Empresa de HubSpot (apoderamiento AEAT y Seguridad Social, NAF y CCC asignados en RED) se copian
-- a clientes para mostrarlas en la hoja de clientes (solo lectura: se marcan en HubSpot). Ya ejecutado.
alter table clientes add column if not exists ccc text;
alter table traspasos_nuevos add column if not exists ccc text;
alter table clientes add column if not exists apoderamiento_aeat boolean;
alter table clientes add column if not exists apoderamiento_seg_social boolean;
alter table clientes add column if not exists naf_asignado_red boolean;
alter table clientes add column if not exists ccc_asignado_red boolean;

-- 2026-11-20: altas_trabajadores con los datos que pide la API de DiezNom (Cegid
-- nóminas) para dar de alta al empleado sin pasar por un texto libre. Ejecutar
-- ANTES de desplegar el formulario nuevo: el endpoint ya inserta estas columnas.
-- Las columnas de siempre (nombre_completo, domicilio, detalle_*, periodo_prueba)
-- se siguen rellenando con un texto compuesto, así que las filas antiguas y el
-- correo de aviso no cambian. Sin GRANT: son columnas de una tabla existente.
alter table altas_trabajadores
  add column if not exists nombre text,
  add column if not exists apellido1 text,
  add column if not exists apellido2 text,
  add column if not exists estado_civil text,          -- 'soltero' | 'casado' | 'viudo' | 'divorciado'
  add column if not exists tipo_via text,              -- 'calle' | 'avenida' | 'plaza' | 'paseo' | 'camino' | 'carretera' | 'travesia' | 'ronda' | 'urbanizacion' | 'otro'
  add column if not exists nombre_via text,
  add column if not exists numero_via text,
  add column if not exists escalera text,
  add column if not exists piso text,
  add column if not exists puerta text,
  add column if not exists codigo_postal text,
  add column if not exists poblacion text,
  add column if not exists provincia text,
  add column if not exists nif_conyuge text,           -- solo situación familiar 2 del modelo 145
  add column if not exists pension_compensatoria numeric(12,2),  -- € al año
  add column if not exists anualidades_alimentos numeric(12,2),  -- € al año
  add column if not exists descendientes jsonb,        -- [{anioNacimiento, anioAdopcion|null, discapacidad: 'no'|'d33'|'d33_ayuda'|'d65', porEntero}]
  add column if not exists ascendientes jsonb,         -- [{anioNacimiento, discapacidad, compartidoCon}]
  add column if not exists periodo_prueba_cantidad integer,
  add column if not exists periodo_prueba_unidad text, -- 'meses' | 'dias'
  -- Resultado de la carga automática en Cegid (workflow n8n "Alta de trabajador en Cegid"):
  add column if not exists cegid_enviado_at timestamptz,   -- empleado dado de alta en DiezNom (y, si pudo, incidencia en DiezFac)
  add column if not exists cegid_error text,               -- motivo del fallo; el workflow no reintenta mientras haya texto: vaciarlo para reintentar
  add column if not exists cegid_empleado_codigo integer,  -- código del empleado en DiezNom (dentro de la empresa del cliente)
  add column if not exists cegid_incidencia integer,       -- nº de incidencia de cobro creada en DiezFac
  add column if not exists cegid_resultado jsonb;          -- {porRevisar:[…], avisos:[…], resumen:{…}}

-- ---------------------------------------------------------------------------
-- 2026-11-20 · Previsión fiscal del portal (Edurne)
-- ---------------------------------------------------------------------------
-- n8n ("Previsión fiscal", cada noche) entra en Cegid con la empresa de cada cliente
-- (clientes.cegid_empresa_codigo) y calcula con lo contabilizado lo que le tocará pagar del
-- trimestre en curso: 303, 111, 115 y, en autónomos, 130. El portal solo lee esta tabla.
-- Lo ven todos los clientes de momento (Edurne, 2026-11-20), aunque el precio decidido es
-- 10 € + IVA al mes, incluido en Total y Expansión.
-- modelos (jsonb): [{ modelo: '303'|'130'|'111'|'115', importe, resultado: 'pagar'|'compensar'|
--   'devolver'|'cero', detalle: {...} }]. resumen: { facturas, ultimaFecha, incompleto }.
-- error: si Cegid falla esa noche, se guarda el motivo y se conservan las cifras anteriores.
-- Escribe solo la service role; el cliente ve las suyas y los admins todas.
-- Ejecutado por n8n el 2026-11-20.
create table if not exists prevision_fiscal (
  cliente_id text not null references clientes (id) on delete cascade,
  anio int not null,
  trimestre int not null,
  modelos jsonb not null default '[]',
  resumen jsonb not null default '{}',
  error text,
  calculado_at timestamptz,
  intentado_at timestamptz not null default now(),
  primary key (cliente_id, anio, trimestre)
);
alter table prevision_fiscal enable row level security;
grant all on prevision_fiscal to service_role;
grant select on prevision_fiscal to authenticated;
drop policy if exists "cliente ve su prevision fiscal" on prevision_fiscal;
create policy "cliente ve su prevision fiscal" on prevision_fiscal for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todas las previsiones" on prevision_fiscal;
create policy "admin ve todas las previsiones" on prevision_fiscal for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- ---------------------------------------------------------------------------
-- 2026-11-20 · Modelos de impuestos de cada cliente, para el portal (Edurne)
-- ---------------------------------------------------------------------------
-- Copia de las hojas de campaña de "Impuestos trimestrales" (carpeta Impuestos de Drive, pestaña
-- Seguimiento), que rellena el equipo: una fila por cliente, modelo y periodo. La mantiene n8n
-- ("Modelos del portal", cada hora); las hojas mandan, aquí no se edita nada a mano.
-- El portal lo enseña en Previsión fiscal → "Modelos presentados" (año, periodo, modelo, importe,
-- estado y descarga del justificante, que entrega n8n "Justificante del portal" desde Drive).
-- periodo: el texto de la hoja ('1T 2026', 'Anual 2025', '1P 2026', 'Ejercicio 2025').
-- importe: el de la hoja convertido a número (importe_texto guarda lo escrito tal cual).
-- justificante_drive_id: sacado del enlace de la columna "Justificante en Drive".
-- Ejecutado por n8n el 2026-11-20.
create table if not exists modelos_fiscales (
  id bigserial primary key,
  cliente_id text not null references clientes (id) on delete cascade,
  modelo text not null,
  periodo text not null,
  anio int,
  trimestre int,
  estado text,
  resultado text,
  forma_pago text,
  importe numeric,
  importe_texto text,
  presentado_el date,
  justificante_drive_id text,
  hoja text,
  actualizado_at timestamptz not null default now(),
  unique (cliente_id, modelo, periodo)
);
alter table modelos_fiscales enable row level security;
grant all on modelos_fiscales to service_role;
grant usage, select on sequence modelos_fiscales_id_seq to service_role;
grant select on modelos_fiscales to authenticated;
drop policy if exists "cliente ve sus modelos" on modelos_fiscales;
create policy "cliente ve sus modelos" on modelos_fiscales for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todos los modelos" on modelos_fiscales;
create policy "admin ve todos los modelos" on modelos_fiscales for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- 2026-11-20: "Queda a compensar" de las hojas de impuestos (solo 303), la usa la previsión fiscal. Ejecutado por n8n.
alter table modelos_fiscales add column if not exists queda_compensar numeric;

-- 2026-11-21 (Edurne): programa de facturación de Cegid activado. Lo copia n8n ("Facturación Cegid desde HubSpot", cada 15 min)
-- desde la casilla de Empresa "Programa de facturación activado" (programa_facturacion_activo). Solo con true ve el portal
-- la pestaña de Cegid. Ejecutado por n8n.
alter table clientes add column if not exists facturacion_cegid boolean not null default false;

-- =============================================================================
-- 2026-11-21: apartado Laboral del portal (incidencias mensuales, altas y bajas)
-- =============================================================================
-- Diseño (Hugo, 2026-11-21): cada mes el cliente descarga una plantilla Excel con sus trabajadores,
-- la rellena y la sube al portal antes del día 15. El navegador la valida y guarda una carga
-- (incidencias_cargas) con sus filas (incidencias_lineas); n8n ("Incidencias laborales a Cegid")
-- las pasa a DiezNom. Los trabajadores de la plantilla salen de empleados_nomina, que n8n
-- ("Empleados de Cegid") copia de DiezNom cada noche. Las bajas de trabajador se piden desde el
-- portal (bajas_trabajadores). Todo lo escribe n8n con la service role; el cliente solo inserta
-- sus cargas, sus filas y sus bajas (RLS por clientes.auth_user_id, como facturas_subidas).
-- Tablas nuevas tras el 30-oct-2026: GRANT explícito en cada una.

-- Trabajadores de cada cliente en DiezNom (copia de solo lectura para el portal).
create table if not exists empleados_nomina (
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  codigo_empleado integer not null,        -- código del empleado dentro de la empresa de DiezNom
  nif text,
  nombre text not null,
  fecha_alta date,
  fecha_baja date,                         -- null = en activo
  actualizado_at timestamptz not null default now(),
  primary key (cliente_id, codigo_empleado)
);
alter table empleados_nomina enable row level security;
grant all on empleados_nomina to service_role;
grant select on empleados_nomina to authenticated;
drop policy if exists "cliente ve sus empleados" on empleados_nomina;
create policy "cliente ve sus empleados" on empleados_nomina for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todos los empleados" on empleados_nomina;
create policy "admin ve todos los empleados" on empleados_nomina for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- Una carga = una plantilla subida para la nómina de un mes.
create table if not exists incidencias_cargas (
  id bigint generated always as identity primary key,
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  anio integer not null,
  mes integer not null check (mes between 1 and 12),
  nombre_archivo text,
  estado text not null default 'pendiente',  -- subiendo (el navegador aún inserta las filas) | pendiente (lista para n8n) | cargada | con_errores | sustituida | regularizar (mes ya cerrado: no se toca DiezNom, va en la nómina siguiente)
  resumen jsonb,                             -- lo que escribe n8n: cargadas, errores, por revisar
  created_at timestamptz not null default now(),
  procesada_at timestamptz,
  notificada_at timestamptz
);
create index if not exists incidencias_cargas_cliente_mes on incidencias_cargas (cliente_id, anio, mes);
alter table incidencias_cargas enable row level security;
grant all on incidencias_cargas to service_role;
grant usage, select on sequence incidencias_cargas_id_seq to service_role, authenticated;
grant select, insert on incidencias_cargas to authenticated;
drop policy if exists "cliente ve sus cargas" on incidencias_cargas;
create policy "cliente ve sus cargas" on incidencias_cargas for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "cliente sube su carga" on incidencias_cargas;
-- El navegador crea la carga en 'subiendo', inserta las filas y solo entonces la pasa a 'pendiente': así n8n
-- nunca carga una plantilla a medias si el envío se corta. Solo se puede tocar el estado, y solo de subiendo a pendiente.
create policy "cliente sube su carga" on incidencias_cargas for insert
  with check (estado = 'subiendo' and cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
grant update (estado) on incidencias_cargas to authenticated;
drop policy if exists "cliente cierra su carga" on incidencias_cargas;
create policy "cliente cierra su carga" on incidencias_cargas for update
  using (estado = 'subiendo' and cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()))
  with check (estado = 'pendiente' and cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todas las cargas" on incidencias_cargas;
create policy "admin ve todas las cargas" on incidencias_cargas for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- Las filas de la plantilla. tipo = clave del catálogo (src/lib/incidenciasLaborales.ts).
create table if not exists incidencias_lineas (
  id bigint generated always as identity primary key,
  carga_id bigint not null references incidencias_cargas (id) on delete cascade,
  fila integer not null,                     -- fila del Excel (para decirle al cliente cuál falla)
  trabajador_codigo integer not null,
  tipo text not null,
  desde date,
  hasta date,
  unidades numeric,                          -- horas, días, km, dietas… según el tipo
  importe numeric,                           -- importe unitario; opcional si el convenio lo trae
  comentario text,
  estado text not null default 'pendiente',  -- pendiente | cargada | revisar | error
  detalle text,                              -- error o aviso, en una línea
  cegid_ref jsonb,                           -- clave con la que quedó en DiezNom (para borrarla si se vuelve a subir)
  created_at timestamptz not null default now()
);
create index if not exists incidencias_lineas_carga on incidencias_lineas (carga_id);
alter table incidencias_lineas enable row level security;
grant all on incidencias_lineas to service_role;
grant usage, select on sequence incidencias_lineas_id_seq to service_role, authenticated;
grant select, insert on incidencias_lineas to authenticated;
drop policy if exists "cliente ve sus lineas" on incidencias_lineas;
create policy "cliente ve sus lineas" on incidencias_lineas for select
  using (carga_id in (select i.id from incidencias_cargas i where i.cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid())));
drop policy if exists "cliente sube sus lineas" on incidencias_lineas;
create policy "cliente sube sus lineas" on incidencias_lineas for insert
  with check (carga_id in (select i.id from incidencias_cargas i where i.estado = 'subiendo' and i.cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid())));
drop policy if exists "admin ve todas las lineas" on incidencias_lineas;
create policy "admin ve todas las lineas" on incidencias_lineas for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- Bajas de trabajador pedidas desde el portal. n8n ("Bajas de trabajador en Cegid") pone la fecha y
-- la causa en el contrato de DiezNom y crea la incidencia de cobro; la baja oficial (Seguridad
-- Social, Contrat@) la tramita el equipo y marca tramitado_at.
create table if not exists bajas_trabajadores (
  id bigint generated always as identity primary key,
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  trabajador_codigo integer not null,
  trabajador_nombre text,
  trabajador_nif text,
  fecha_baja date not null,                  -- último día trabajado
  causa text not null,                       -- voluntaria | fin_contrato | prueba_no_superada | mutuo_acuerdo | despido | fallecimiento | otra
  observaciones text,
  created_at timestamptz not null default now(),
  cegid_enviado_at timestamptz,
  cegid_error text,
  cegid_incidencia integer,
  cegid_resultado jsonb,
  notificado_at timestamptz,
  tramitado_at timestamptz
);
alter table bajas_trabajadores enable row level security;
grant all on bajas_trabajadores to service_role;
grant usage, select on sequence bajas_trabajadores_id_seq to service_role, authenticated;
grant select, insert on bajas_trabajadores to authenticated;
drop policy if exists "cliente ve sus bajas" on bajas_trabajadores;
create policy "cliente ve sus bajas" on bajas_trabajadores for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "cliente pide sus bajas" on bajas_trabajadores;
create policy "cliente pide sus bajas" on bajas_trabajadores for insert
  with check (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todas las bajas" on bajas_trabajadores;
create policy "admin ve todas las bajas" on bajas_trabajadores for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- El portal enseña al cliente el estado de las altas que ha enviado por el formulario: solo estas
-- columnas (nada de IBAN ni datos del trabajador) y solo las de su empresa (NIF de la ficha).
grant select (id, nombre_completo, fecha_inicio, created_at, tramitado_at, cegid_enviado_at, cegid_error, empresa_nif)
  on altas_trabajadores to authenticated;
drop policy if exists "cliente ve el estado de sus altas" on altas_trabajadores;
create policy "cliente ve el estado de sus altas" on altas_trabajadores for select
  using (upper(trim(empresa_nif)) in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve todas las altas" on altas_trabajadores;
create policy "admin ve todas las altas" on altas_trabajadores for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- 2026-11-22: formulario de baja de trabajador (/formulario-laboral-baja, es/ca/en).
-- Lo rellena el cliente (desde el portal o por enlace); el endpoint api/baja-trabajador lo guarda con la
-- service role. n8n («Baja de trabajador») crea la incidencia de cobro en la facturación de Cegid (concepto 19)
-- y avisa al equipo. NO toca DiezNom: la baja en nómina y la oficial (Seguridad Social, Contrat@) las hace el equipo.
alter table bajas_trabajadores
  alter column cliente_id drop not null,          -- la ficha se busca por NIF; si no existe, n8n lo avisa
  alter column trabajador_codigo drop not null,   -- solo viene si la baja se pide desde el portal
  add column if not exists empresa_nombre text,
  add column if not exists empresa_nif text,
  add column if not exists empresa_email text,
  add column if not exists comunicante_nombre text,
  add column if not exists comunicante_cargo text,
  add column if not exists comunicante_telefono text,
  add column if not exists vacaciones_pendientes numeric,
  add column if not exists situaciones text[],     -- baja_medica | embarazo | excedencia | reduccion_jornada | representante
  add column if not exists detalle jsonb,          -- respuestas propias de cada causa (preaviso, hechos del despido, indemnización…)
  add column if not exists privacy_accepted_at timestamptz,
  add column if not exists facturada_at timestamptz,        -- incidencia de cobro creada en DiezFac
  add column if not exists facturacion_error text,          -- vaciarlo para que n8n reintente
  add column if not exists facturacion_incidencia integer;
-- Ya no se pide la baja con un insert directo desde el navegador: todo pasa por el endpoint.
drop policy if exists "cliente pide sus bajas" on bajas_trabajadores;
revoke insert on bajas_trabajadores from authenticated;

-- 2026-11-27 (ya ejecutado por n8n). Obligaciones del certificado de situación censal de cada cliente (2026-11-27, Edurne). Lo escribe n8n
-- "Certificados censales" al leer el PDF que el equipo guarda en 3-impuestos de su carpeta. Una fila por cliente:
-- la del último certificado. modelos = modelos que salen de sus obligaciones periódicas (303, 390, 111, 190...);
-- datos = todo lo leído (obligaciones con su texto, regímenes de IVA, ROI, método de IRPF, actividades, no reconocidas);
-- avisos = cosas que mirar. Solo la usa n8n (service role); sin políticas para el navegador.
create table if not exists obligaciones_censales (
  cliente_id text primary key references clientes(id) on delete cascade,
  drive_file_id text not null,
  nombre_archivo text,
  modificado_drive timestamptz,
  fecha_certificado date,
  modelos text[] not null default '{}',
  datos jsonb not null default '{}',
  avisos jsonb not null default '[]',
  leido_at timestamptz not null default now()
);
alter table obligaciones_censales enable row level security;
grant all on obligaciones_censales to service_role;

-- 2026-11-27 (ya ejecutado por n8n). Envíos de borradores al cliente (2026-11-27, Edurne). Una fila por envío: la crea n8n "Enviar borradores" (botón de la
-- Revisión de impuestos) con los modelos del trimestre leídos de los PDF de borrador, y manda al cliente un correo con un
-- enlace a /borradores?t=<token>. El cliente responde allí (api/borrador): por modelo, domiciliar, aplazar (meses), de
-- acuerdo o «veo algo mal», con un comentario. n8n "Respuestas de borradores" pasa la respuesta a la hoja de la campaña
-- y avisa a contacto@ (procesado_at). Solo vale el envío más reciente de cada cliente y trimestre.
-- modelos: [{ modelo, importe, resultado: ingresar|devolver|compensar|cero, aplazable, archivo }]
-- respuesta: { modelos: [{ modelo, opcion: domiciliar|aplazar|conforme|mal, meses, comentario }], comentario }
create table if not exists borradores_envios (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  cliente_id text not null references clientes(id) on delete cascade,
  anio int not null,
  trimestre int not null,
  idioma text not null default 'es',
  modelos jsonb not null default '[]',
  enviado_at timestamptz not null default now(),
  enviado_por text,
  respuesta jsonb,
  respondido_at timestamptz,
  procesado_at timestamptz
);
create index if not exists borradores_envios_cliente on borradores_envios (cliente_id, anio, trimestre, enviado_at desc);
alter table borradores_envios enable row level security;
grant all on borradores_envios to service_role;

-- 2026-11-30 (Edurne): marca lo que sube el equipo desde el portal. Lo pone un trigger (security definer): true si
-- quien inserta es un administrador del portal (portal_admins). `Descarga de facturas` no baja a Drive lo marcado,
-- salvo facturas y tickets, que necesitan estar en Drive para el OCR. Ya ejecutado el 2026-11-30 desde n8n.
alter table facturas_subidas add column if not exists subido_por_equipo boolean not null default false;
create or replace function marcar_subido_por_equipo() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.subido_por_equipo := coalesce(new.subido_por_equipo, false) or exists (select 1 from portal_admins a where a.auth_user_id = auth.uid());
  return new;
end $$;
drop trigger if exists facturas_subidas_equipo on facturas_subidas;
create trigger facturas_subidas_equipo before insert on facturas_subidas for each row execute function marcar_subido_por_equipo();

-- 2026-12-02 (Edurne): avisos del área de clientes. Salen en un recuadro arriba del todo, en el idioma en que el
-- cliente tenga abierto el portal (si falta el texto en catalán o inglés, sale el castellano).
--   * Generales (cliente_id NULL): los escribe el equipo desde /portal/avisos. `para` = todos | autonomo | sl
--     (contra clientes.tipo_persona). El cliente puede cerrarlos (se recuerda en su navegador).
--   * Individuales (cliente_id con valor): de otro color y sin botón de cerrar, para que no los descarten sin
--     leerlos. Los escribe el equipo o n8n («Avisos de certificados y apoderamientos», origen 'certificados',
--     con `clave` para no duplicar y borrar el aviso cuando se renueva y cambia la fecha en la hoja).
-- Los avisos por calendario (facturas del mes, trimestres, renta, diciembre) NO están aquí: se calculan en el
-- portal (src/scripts/portalAvisos.ts) y salen solos cada año.
-- `nivel` (info | recordatorio | urgente) y `para` se validan en la pantalla, sin CHECK (criterio del proyecto).
-- Ya ejecutado el 2026-12-02 desde n8n.
create table if not exists avisos_portal (
  id uuid primary key default gen_random_uuid(),
  cliente_id text references clientes(id) on delete cascade,
  para text not null default 'todos',
  nivel text not null default 'info',
  titulo_es text not null,
  titulo_ca text,
  titulo_en text,
  texto_es text,
  texto_ca text,
  texto_en text,
  enlace text,
  desde date not null default current_date,
  hasta date not null,
  origen text not null default 'equipo',
  clave text unique,
  creado_por text,
  created_at timestamptz not null default now()
);
create index if not exists avisos_portal_fechas on avisos_portal (hasta, desde);
alter table avisos_portal enable row level security;
grant all on avisos_portal to service_role;
grant select, insert, update, delete on avisos_portal to authenticated;
drop policy if exists "cliente ve sus avisos y los generales" on avisos_portal;
create policy "cliente ve sus avisos y los generales"
  on avisos_portal for select to authenticated
  using (cliente_id is null or cliente_id in (select id from clientes where auth_user_id = auth.uid()));
drop policy if exists "admin gestiona los avisos" on avisos_portal;
create policy "admin gestiona los avisos"
  on avisos_portal for all to authenticated
  using (auth.uid() in (select auth_user_id from portal_admins))
  with check (auth.uid() in (select auth_user_id from portal_admins));

-- 2026-12-03 (Edurne): quitar el acceso al área de clientes. true = n8n «Accesos del portal» no le manda enlaces y el
-- portal no le deja entrar aunque le quede sesión. Lo cambia el equipo en el portal (modo administrador, botón
-- «Quitar acceso» / «Devolver acceso», endpoint api/acceso-portal, que además borra su usuario de Auth al quitarlo) y
-- lo pone n8n «Responden formulario» a quien marca «No, solo quiero el alta». Ya ejecutado el 2026-12-03 desde n8n.
alter table clientes add column if not exists sin_acceso_portal boolean not null default false;

-- ---------------------------------------------------------------------------
-- 2026-12-04 · Comentario del cliente y años en la página de Facturas (Edurne)
-- ---------------------------------------------------------------------------
-- comentario: lo que escribe el cliente al subir un archivo (opcional, máximo 500 caracteres; lo comprueba el
-- portal, sin CHECK, mismo criterio que el resto). Lo ve el equipo en /portal/revision y el cliente en su lista.
-- Las políticas de facturas_subidas no cambian: el cliente lo escribe al insertar su fila y no lo puede editar después.
alter table facturas_subidas add column if not exists comentario text;

-- portal_config: ajustes del portal que cambia el equipo desde el propio portal. De momento uno:
--   anio_abierto = último año que ven los clientes en Facturas. Cada factura va al año de su fecha (la leída o la
--   corregida en la revisión); las de años posteriores no se ven hasta que el equipo abre el año (botón «Abrir AAAA»
--   del modo administrador, a finales de febrero, cuando está cerrado el anterior). Ver Portal.astro (anioDe).
-- Ya ejecutado el 2026-12-04 desde n8n.
create table if not exists portal_config (
  clave text primary key,
  valor text not null,
  actualizado_at timestamptz not null default now(),
  actualizado_por text
);
alter table portal_config enable row level security;
grant all on portal_config to service_role;
grant select, insert, update on portal_config to authenticated;
drop policy if exists "todos leen la config del portal" on portal_config;
create policy "todos leen la config del portal" on portal_config for select to authenticated using (true);
drop policy if exists "admin cambia la config del portal" on portal_config;
create policy "admin cambia la config del portal" on portal_config for all to authenticated
  using (auth.uid() in (select auth_user_id from portal_admins))
  with check (auth.uid() in (select auth_user_id from portal_admins));
insert into portal_config (clave, valor) values ('anio_abierto', '2026') on conflict (clave) do nothing;

-- ---------------------------------------------------------------------------
-- 2026-12-05 · Comentario por factura, desde la lista (Edurne)
-- ---------------------------------------------------------------------------
-- El comentario deja de escribirse antes de subir (una caja por carpeta que valía para toda la subida, incómoda) y
-- pasa a la lista de Facturas: cada fila tiene «Comentar» y el cliente lo pone o lo cambia cuando quiera.
-- No se abre una política de update sobre facturas_subidas (dejaría tocar fecha_contabilizado, storage_path...):
-- una función SECURITY DEFINER que cambia SOLO comentario, y solo de una factura del propio cliente o, si quien
-- llama está en portal_admins, de cualquiera. Vacío = borrar el comentario. Máximo 500 caracteres (lo corta aquí).
-- EJECUTAR UNA VEZ en el SQL editor de Supabase:
create or replace function comentar_factura(p_id bigint, p_comentario text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update facturas_subidas
     set comentario = nullif(left(btrim(coalesce(p_comentario, '')), 500), '')
   where id = p_id
     and (cliente_id in (select id from clientes where auth_user_id = auth.uid())
          or auth.uid() in (select auth_user_id from portal_admins));
  if not found then raise exception 'factura no encontrada'; end if;
end $$;
revoke all on function comentar_factura(bigint, text) from public, anon;
grant execute on function comentar_factura(bigint, text) to authenticated;

-- 2026-12-11 (Edurne): inicio de nuestro servicio. YA EJECUTADO en Supabase el 2026-12-11.
-- Desde cuándo llevamos los impuestos del cliente. Una presentación, cierre o renta cuyo periodo terminó antes sale solo si vence
-- como mucho 5 días antes de esta fecha, con nota y tarea para preguntar si lo hacemos nosotros o su gestoría anterior (si no, NA a mano).
-- Vacía = sin nota. La leen «Impuestos trimestrales» (Planificar), «Cierres de sociedades» y «Rentas»; se edita en la hoja de clientes
-- (columna «Inicio de nuestro servicio»). Distinta de created_at (cuándo se creó la ficha) y de fecha_alta_actividad (alta en Hacienda).
alter table clientes add column if not exists inicio_servicio date;

-- 2026-12-11 (Edurne): avisos fiscales al cliente desde la revisión de facturas. YA EJECUTADO en Supabase el 2026-12-11.
-- La pantalla /portal/revision propone un correo (asunto y texto en el idioma del cliente, editables) cuando una factura
-- tiene algo que el cliente debe saber o corregir (alquiler sin retención, proveedor de la UE que cobra IVA, factura a una
-- empresa de la UE con IVA, proveedor extranjero...). El equipo lo revisa y pulsa «Enviar correo al cliente»: lo manda n8n
-- («Aviso fiscal al cliente», webhook POST aviso-fiscal) con la factura adjunta y deja aquí constancia.
create table if not exists avisos_fiscales (
  id bigserial primary key,
  factura_id bigint references facturas_subidas(id) on delete set null,
  cliente_id text not null,
  tipo text not null,            -- alquiler_sin_retencion, alquiler_115, ue_con_iva, emitida_ue_con_iva, extranjero_216
  asunto text not null,
  cuerpo text not null,
  enviado_a text,
  enviado_at timestamptz,
  enviado_por text,
  error text,
  created_at timestamptz not null default now()
);
alter table avisos_fiscales enable row level security;
grant all on avisos_fiscales to service_role;
grant usage, select on sequence avisos_fiscales_id_seq to service_role;
grant select on avisos_fiscales to authenticated;
drop policy if exists "admin ve los avisos fiscales" on avisos_fiscales;
create policy "admin ve los avisos fiscales" on avisos_fiscales for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- Proveedores extranjeros de cada cliente, clasificados una sola vez (Edurne, 2026-12-11: propuesta del modelo 216).
-- tipo: servicio (normalmente sin retención si hay convenio y certificado de residencia), canon (licencias, derechos),
-- alquiler (inmueble en España), interes, otro. retiene = si hay que retener e ingresar con el 216.
-- Lo rellena la pantalla de revisión la primera vez que aparece ese proveedor en el cliente.
create table if not exists proveedores_extranjeros (
  cliente_id text not null,
  nif text not null,
  nombre text,
  tipo text not null,
  retiene boolean not null default false,
  notas text,
  decidido_at timestamptz not null default now(),
  decidido_por text,
  primary key (cliente_id, nif)
);
alter table proveedores_extranjeros enable row level security;
grant all on proveedores_extranjeros to service_role;
grant select, insert, update on proveedores_extranjeros to authenticated;
drop policy if exists "admin gestiona proveedores extranjeros" on proveedores_extranjeros;
create policy "admin gestiona proveedores extranjeros" on proveedores_extranjeros for all
  using (auth.uid() in (select auth_user_id from portal_admins))
  with check (auth.uid() in (select auth_user_id from portal_admins));

-- 2026-12-13 (Edurne): actividades de cada cliente (EJECUTADO el 13-12-2026) (las de Cegid). Las copia n8n («Actividades de Cegid», cada noche) sin tocar
-- «exenta», que el equipo marca UNA vez en la pantalla de revisión y vale para todas las facturas de esa actividad.
-- principal = la de código más bajo; es la que se usa si el cliente no elige otra al subir la factura.
create table if not exists actividades_cliente (
  cliente_id text not null references clientes(id) on update cascade on delete cascade,
  codigo integer not null,
  nombre text,
  epigrafe text,
  principal boolean not null default false,
  exenta boolean not null default false,
  exenta_marcada_at timestamptz,
  exenta_marcada_por text,
  actualizado_at timestamptz not null default now(),
  primary key (cliente_id, codigo)
);
alter table actividades_cliente enable row level security;
grant all on actividades_cliente to service_role;
grant select, update on actividades_cliente to authenticated;
drop policy if exists "cliente ve sus actividades" on actividades_cliente;
create policy "cliente ve sus actividades" on actividades_cliente for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin gestiona actividades" on actividades_cliente;
create policy "admin gestiona actividades" on actividades_cliente for all
  using (auth.uid() in (select auth_user_id from portal_admins))
  with check (auth.uid() in (select auth_user_id from portal_admins));
-- Actividad que el cliente elige al subir la factura (null = la principal).
alter table facturas_subidas add column if not exists actividad integer;

-- 2026-12-13 (Edurne, EJECUTADO el 13-12-2026): ejercicio elegido al subir una factura arrastrándola en el panel del equipo
-- (/portal/equipo → Documentos: cliente, año y tipo). Null = lo de siempre (el año sale de fecha_subida). Lo usan el panel
-- (año del documento) y n8n «Descarga de facturas» (carpeta 1-contabilidad/<año> de Drive: un año anterior va a su 4T).
alter table facturas_subidas add column if not exists ejercicio integer;

-- 2026-12-19 (Edurne, EJECUTADO el 19-12-2026): «Ayudas y financiación» del área de clientes. Préstamos, avales y ayudas
-- generales que valen para casi cualquier autónomo o pyme (ICO, CERSA…). Las elige cada jueves n8n «Ayudas para clientes»
-- (Gemini, el apartado «Financiación para cualquier cliente» del correo interno) y las sustituye todas de una vez.
-- No es información de ningún cliente: la ven todos los usuarios con sesión. Descripción en los tres idiomas del portal;
-- el título es el oficial de la BDNS (solo en castellano).
create table if not exists ayudas_portal (
  num_bdns text primary key,
  titulo text not null,
  organismo text,
  plazo text,
  fecha_fin date,
  descripcion_es text,
  descripcion_ca text,
  descripcion_en text,
  ficha_url text,
  bases_url text,
  orden integer not null default 0,
  actualizado_at timestamptz not null default now()
);
alter table ayudas_portal enable row level security;
grant all on ayudas_portal to service_role;
grant select on ayudas_portal to authenticated;
drop policy if exists "usuarios con sesión ven las ayudas" on ayudas_portal;
create policy "usuarios con sesión ven las ayudas" on ayudas_portal for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- 2026-12-21 (Edurne) — clientes.datos_hoja: lo que el equipo escribe en la hoja de clientes y solo existe como
-- columna en los formularios (IBAN, domicilio, epígrafes…), para clientes sin formulario. Antes la hoja lo borraba.
-- Lo lee y escribe n8n («Clientes a Google Sheets»); si llega un formulario, manda el dato del formulario.
-- No se crea una fila en traspasos_nuevos porque su webhook manda el correo de bienvenida con el mandato SEPA.
-- Ejecutado en producción el 2026-12-21.
-- ---------------------------------------------------------------------------
alter table clientes add column if not exists datos_hoja jsonb;

-- ---------------------------------------------------------------------------
-- Revisión de impuestos: casilla «Revisado» de cada comprobación (Edurne, 2026-12-24).
-- Solo la lee y escribe n8n ("Marcar revisión de impuestos"), por eso no tiene políticas. Ejecutada el 2026-12-24.
create table if not exists revision_impuestos_checks (
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  anio int not null,
  trimestre int not null,
  seccion text not null,
  revisado_por uuid,
  revisado_at timestamptz not null default now(),
  primary key (cliente_id, anio, trimestre, seccion)
);
alter table revision_impuestos_checks enable row level security;
grant all on revision_impuestos_checks to service_role;

-- ---------------------------------------------------------------------------
-- 2026-12-26 (Edurne): aceptar el presupuesto al enviar el formulario de traspaso. EJECUTAR UNA VEZ, ANTES de publicar
-- la web (sin la tabla, el formulario de traspaso da error a quien elige plan).
-- Una fila por aceptación, con la prueba completa: texto aceptado, resumen, IP, navegador, huella del PDF del
-- presupuesto y el justificante en PDF. La escribe api/traspaso y la lee n8n («Responden formulario»). Sin políticas:
-- solo service role. No se borra al borrar la ficha: es la prueba del contrato.
-- traspasos_nuevos.aceptacion_id: null = eligió «No lo sé» (no ha aceptado nada) o formulario anterior a esta fecha.
-- plan: el elegido, o 'personalizado' (presupuesto a medida; la cuota la escribe el cliente en importe_personalizado).
create table if not exists aceptaciones_presupuesto (
  id uuid primary key,
  nif text not null,
  nombre text not null,
  email text not null,
  tipo text not null,
  idioma text not null,
  plan text not null,
  importe_personalizado numeric(10, 2),
  inicio text not null, -- AAAA-MM
  resumen jsonb not null,
  declaraciones jsonb not null,
  presupuesto_url text not null,
  presupuesto_sha256 text not null,
  ip text,
  navegador text,
  aceptado_at timestamptz not null,
  pdf_base64 text not null
);
alter table aceptaciones_presupuesto enable row level security;
grant all on aceptaciones_presupuesto to service_role;
alter table traspasos_nuevos add column if not exists aceptacion_id uuid;

-- ---------------------------------------------------------------------------
-- 2026-12-30 (Edurne): bancos de las sociedades (/portal/bancos). EJECUTADO por n8n el 30-12-2026.
-- ---------------------------------------------------------------------------
-- El equipo lee el Excel del banco, revisa la propuesta de asiento de cada movimiento y n8n («Bancos en Cegid») lo mete en
-- la serie de tesorería. Solo administradores: el cliente no ve nada de esto (solo sus extractos, en facturas_subidas).
-- banco_cuentas: cada cuenta del cliente y su subcuenta 572 de Cegid.
create table if not exists banco_cuentas (
  id bigint generated always as identity primary key,
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  nombre text not null,
  iban text,
  subcuenta text not null,
  creado_at timestamptz not null default now(),
  unique (cliente_id, subcuenta)
);
-- banco_plantillas: qué es cada columna en el Excel de cada banco. firma = los títulos de las columnas juntos; así vale para
-- cualquier cliente con el mismo banco, y si un cliente lo descarga de otra manera, es otra plantilla.
create table if not exists banco_plantillas (
  firma text primary key,
  nombre text,
  columnas jsonb not null,
  actualizado_at timestamptz not null default now()
);
-- banco_reglas: «si el concepto contiene este texto, a esta cuenta». cliente_id null = para todos los clientes.
-- signo: -1 cargos, 1 abonos. cuenta: la subcuenta entera en las de un cliente; tres o cuatro cifras en las generales.
create table if not exists banco_reglas (
  id bigint generated always as identity primary key,
  cliente_id text references clientes (id) on delete cascade on update cascade,
  texto text not null,
  signo smallint,
  cuenta text not null,
  creado_at timestamptz not null default now()
);
create unique index if not exists banco_reglas_unica on banco_reglas (coalesce(cliente_id, ''), texto, coalesce(signo, 0));
-- banco_movimientos: clave evita repetirlos al subir extractos que se solapan. importe con el signo del banco.
--   decision: null = por revisar · contabilizar · no_contabilizar · ya_estaba (alguien lo había metido a mano en Cegid)
--   lineas: contrapartidas [{ cuenta, importe, registro, numero, nombre, cuenta_nombre }]; suman el importe.
--   reservado_at: n8n lo está metiendo (evita que dos personas lo metan a la vez). cegid: { ejercicio, serie, documento, registro }.
create table if not exists banco_movimientos (
  id bigint generated always as identity primary key,
  cuenta_id bigint not null references banco_cuentas (id) on delete cascade,
  cliente_id text not null references clientes (id) on delete cascade on update cascade,
  extracto_id bigint references facturas_subidas (id) on delete set null,
  fecha date not null,
  fecha_valor date,
  concepto text not null default '',
  importe numeric(14, 2) not null,
  saldo numeric(14, 2),
  orden int not null,
  clave text not null,
  decision text,
  motivo text,
  lineas jsonb,
  cegid jsonb,
  error_cegid text,
  reservado_at timestamptz,
  contabilizado_at timestamptz,
  revisado_at timestamptz,
  revisado_por text,
  creado_at timestamptz not null default now(),
  unique (cuenta_id, clave)
);
create index if not exists banco_movimientos_cliente on banco_movimientos (cliente_id, fecha);
alter table banco_cuentas enable row level security;
alter table banco_plantillas enable row level security;
alter table banco_reglas enable row level security;
alter table banco_movimientos enable row level security;
grant all on banco_cuentas, banco_plantillas, banco_reglas, banco_movimientos to service_role;
grant select, insert, update, delete on banco_cuentas, banco_plantillas, banco_reglas, banco_movimientos to authenticated;
drop policy if exists "admin gestiona cuentas de banco" on banco_cuentas;
create policy "admin gestiona cuentas de banco" on banco_cuentas for all
  using (auth.uid() in (select auth_user_id from portal_admins)) with check (auth.uid() in (select auth_user_id from portal_admins));
drop policy if exists "admin gestiona plantillas de banco" on banco_plantillas;
create policy "admin gestiona plantillas de banco" on banco_plantillas for all
  using (auth.uid() in (select auth_user_id from portal_admins)) with check (auth.uid() in (select auth_user_id from portal_admins));
drop policy if exists "admin gestiona reglas de banco" on banco_reglas;
create policy "admin gestiona reglas de banco" on banco_reglas for all
  using (auth.uid() in (select auth_user_id from portal_admins)) with check (auth.uid() in (select auth_user_id from portal_admins));
drop policy if exists "admin gestiona movimientos de banco" on banco_movimientos;
create policy "admin gestiona movimientos de banco" on banco_movimientos for all
  using (auth.uid() in (select auth_user_id from portal_admins)) with check (auth.uid() in (select auth_user_id from portal_admins));

-- ============================================================================
-- 2026-12-31: auditoría de seguridad (ver ../AUDITORIA-SEGURIDAD-2026-12-31.md, M2). YA EJECUTADO en producción.
-- Antes, `anon` tenía GRANT de lectura en todas las tablas y solo RLS impedía leerlas. Ahora:
--  - sin sesión (`anon`) no hay ningún permiso sobre las tablas de `public` (el portal siempre trabaja con sesión
--    y los formularios públicos escriben por los endpoints con la service role);
--  - las tablas internas solo las usa `service_role` (n8n y los endpoints).
-- altas_trabajadores y bajas_trabajadores NO van en la lista: las lee el portal con sesión (portalLaboral.ts).
revoke all on table
  public.leads, public.borradores_envios, public.constituciones_formulario,
  public.seguimiento_negocios, public.obligaciones_censales,
  public.portal_accesos, public.alta_nuevos_autonomos, public.traspasos_nuevos
from anon, authenticated;
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------------
-- 2026-12-31 (Hugo): contrato de encargado del tratamiento aceptado en el apartado Laboral del portal.
-- ---------------------------------------------------------------------------
-- Una fila por cliente y versión del contrato (src/lib/encargoTratamiento.ts). La inserta solo api/encargo-tratamiento
-- con la service role, después de comprobar que la sesión es la del propio cliente. El cliente (y los administradores)
-- la leen para saber si ya está aceptado y descargar el justificante. Sin clave ajena a clientes a propósito: es la
-- prueba de lo aceptado y no debe desaparecer si se borra la ficha.
create table if not exists aceptaciones_encargo (
  id uuid primary key,
  cliente_id text not null,
  nombre_cliente text not null,
  version text not null,
  idioma text not null,
  firmante text not null,
  dni text not null,
  usuario text not null,
  auth_user_id uuid not null,
  declaraciones jsonb not null,
  texto_sha256 text not null,
  ip text,
  navegador text,
  aceptado_at timestamptz not null,
  pdf_base64 text not null,
  unique (cliente_id, version)
);
alter table aceptaciones_encargo enable row level security;
revoke all on aceptaciones_encargo from anon, authenticated;
grant all on aceptaciones_encargo to service_role;
grant select on aceptaciones_encargo to authenticated;
drop policy if exists "cliente ve su encargo" on aceptaciones_encargo;
create policy "cliente ve su encargo" on aceptaciones_encargo for select
  using (cliente_id in (select c.id from clientes c where c.auth_user_id = auth.uid()));
drop policy if exists "admin ve los encargos" on aceptaciones_encargo;
create policy "admin ve los encargos" on aceptaciones_encargo for select
  using (auth.uid() in (select auth_user_id from portal_admins));

-- ---------------------------------------------------------------------------
-- 2027-01-02 (Edurne): a qué se dedica el cliente, en los formularios de traspaso (autónomo y SL). EJECUTADO por n8n el 02-01-2027.
-- ---------------------------------------------------------------------------
-- Obligatoria en el formulario; null en los traspasos anteriores. La usa «Ayudas para clientes» (las SL no tienen epígrafes).
alter table traspasos_nuevos add column if not exists descripcion_actividad text;
