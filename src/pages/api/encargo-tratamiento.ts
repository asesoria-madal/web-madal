import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';
import { nifValido } from '../../lib/nif';
import { TEXTOS_ENCARGO, VERSION_ENCARGO, textoContrato, type IdiomaEncargo } from '../../lib/encargoTratamiento';
import { justificanteEncargoPdf } from '../../lib/encargoPdf';

export const prerender = false;

// Aceptación del contrato de encargado del tratamiento desde el apartado Laboral del portal (src/lib/encargoTratamiento.ts).
// Solo el propio cliente (el usuario de la sesión es el auth_user_id de la ficha): un administrador no puede aceptar
// por él. La service role se salta RLS, así que esta comprobación es la que cuenta. Guarda la prueba en
// aceptaciones_encargo (una por cliente y versión) con el PDF justificante; si ya estaba aceptada, devuelve la existente.

const IDIOMAS: IdiomaEncargo[] = ['es', 'ca', 'en'];

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) return json({ error: 'Supabase no está configurado.' }, 503);

  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return json({ error: 'Sesión no válida' }, 401);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return json({ error: 'Sesión no válida' }, 401);
  const user = userData.user;

  let b: Record<string, any>;
  try {
    b = await request.json();
  } catch {
    return json({ error: 'JSON inválido' }, 400);
  }
  const idioma = (IDIOMAS.includes(b?.idioma) ? b.idioma : 'es') as IdiomaEncargo;
  const t = TEXTOS_ENCARGO[idioma];
  const clienteId = typeof b?.cliente_id === 'string' ? b.cliente_id.trim().toUpperCase() : '';
  const firmante = typeof b?.firmante === 'string' ? b.firmante.trim().replace(/\s+/g, ' ') : '';
  const dni = typeof b?.dni === 'string' ? b.dni.trim().toUpperCase().replace(/[\s.-]/g, '') : '';
  if (!clienteId || firmante.length < 3 || firmante.length > 120 || !dni || b?.acepto !== true || b?.representa !== true) {
    return json({ error: t.errorCampos }, 400);
  }
  if (!nifValido(dni)) return json({ error: t.errorDni }, 400);

  const { data: cliente } = await supabase.from('clientes').select('id, nombre, auth_user_id').eq('id', clienteId).maybeSingle();
  if (!cliente || cliente.auth_user_id !== user.id) return json({ error: 'No puedes aceptar el contrato de este cliente.' }, 403);

  const { data: previa } = await supabase.from('aceptaciones_encargo')
    .select('id, firmante, aceptado_at').eq('cliente_id', clienteId).eq('version', VERSION_ENCARGO).maybeSingle();
  if (previa) return json({ ok: true, ...previa });

  const huella = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(textoContrato(idioma))))]
    .map((x) => x.toString(16).padStart(2, '0')).join('');
  const id = crypto.randomUUID();
  const fecha = new Date();
  const ip = clientAddress ?? '';
  const navegador = (request.headers.get('user-agent') ?? '').slice(0, 300);
  const declaraciones = [t.acepto, t.representa];
  const usuario = user.email ?? user.id;
  const pdf = Buffer.from(await justificanteEncargoPdf({
    id, idioma, fecha, ip, navegador, cliente: cliente.nombre ?? clienteId, nif: clienteId, firmante, dni, usuario, declaraciones, huella,
  })).toString('base64');

  const { error } = await supabase.from('aceptaciones_encargo').insert({
    id, cliente_id: clienteId, nombre_cliente: cliente.nombre ?? '', version: VERSION_ENCARGO, idioma, firmante, dni,
    usuario, auth_user_id: user.id, declaraciones, texto_sha256: huella, ip, navegador, aceptado_at: fecha.toISOString(), pdf_base64: pdf,
  });
  if (error) {
    // Dos clics a la vez: la otra petición ya la guardó (unique cliente_id + version).
    const { data: otra } = await supabase.from('aceptaciones_encargo')
      .select('id, firmante, aceptado_at').eq('cliente_id', clienteId).eq('version', VERSION_ENCARGO).maybeSingle();
    if (otra) return json({ ok: true, ...otra });
    console.error('aceptaciones_encargo', error.message);
    return json({ error: t.errorServidor }, 500);
  }
  return json({ ok: true, id, firmante, aceptado_at: fecha.toISOString() });
};
