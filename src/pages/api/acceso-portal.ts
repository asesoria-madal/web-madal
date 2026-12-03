import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

export const prerender = false;

// Quitar o devolver el acceso al área de clientes desde el modo administrador del portal (Edurne, 2026-12-03).
//   sinAcceso = true  -> clientes.sin_acceso_portal = true y, si ya tenía cuenta, se borra su usuario de Supabase
//                        Auth (no puede entrar ni con una sesión abierta). n8n «Accesos del portal» no le manda
//                        enlaces mientras esté marcada. Su ficha, facturas y documentos no se tocan
//                        (clientes.auth_user_id pasa a null por el ON DELETE SET NULL).
//   sinAcceso = false -> se desmarca; puede volver a entrar pidiendo «¿Has olvidado tu contraseña?».
// Autorización: igual que api/alta-cliente: token de sesión validado contra Supabase Auth y usuario en
// portal_admins. Nunca se borra la cuenta de un administrador.

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

export const POST: APIRoute = async ({ request }) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) return json({ error: 'Supabase no está configurado.' }, 503);

  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Sesión no válida' }, 401);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return json({ error: 'Sesión no válida' }, 401);
  const { data: admin } = await supabase.from('portal_admins').select('auth_user_id').eq('auth_user_id', userData.user.id).maybeSingle();
  if (!admin) return json({ error: 'No tienes permisos de administrador' }, 403);

  let body: { clienteId?: unknown; sinAcceso?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON inválido' }, 400);
  }
  if (typeof body?.clienteId !== 'string' || !body.clienteId.trim() || body.clienteId.length > 40 || typeof body.sinAcceso !== 'boolean') {
    return json({ error: 'Datos no válidos' }, 400);
  }
  const clienteId = body.clienteId.trim();
  const sinAcceso = body.sinAcceso;

  const { data: cliente, error: errCliente } = await supabase.from('clientes').select('id, auth_user_id').eq('id', clienteId).maybeSingle();
  if (errCliente) return json({ error: 'No se ha podido leer la ficha' }, 500);
  if (!cliente) return json({ error: 'No existe ese cliente' }, 404);

  const { error: errUpd } = await supabase.from('clientes').update({ sin_acceso_portal: sinAcceso }).eq('id', clienteId);
  if (errUpd) return json({ error: 'No se ha podido guardar' }, 500);

  let usuarioBorrado = false;
  if (sinAcceso && cliente.auth_user_id) {
    const { data: esAdmin } = await supabase.from('portal_admins').select('auth_user_id').eq('auth_user_id', cliente.auth_user_id).maybeSingle();
    if (!esAdmin) {
      const { error: errDel } = await supabase.auth.admin.deleteUser(cliente.auth_user_id);
      if (errDel) return json({ error: 'Marcado sin acceso, pero no se ha podido borrar su usuario: ' + errDel.message }, 500);
      usuarioBorrado = true;
    }
  }
  return json({ ok: true, sinAcceso, usuarioBorrado });
};
