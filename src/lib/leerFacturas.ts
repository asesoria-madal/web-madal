// Botón «Leer facturas nuevas» de las pantallas del equipo (Edurne, 2026-12-30): lanza ya la lectura de las facturas
// subidas (n8n «Lectura de facturas», webhook lectura-facturas, solo administradores; hasta 50 por vez) y, al cabo de
// 1 y 3 minutos, dice cuántas se han leído y cómo han salido. El mensaje enlaza con la revisión de facturas.
import type { SupabaseClient } from '@supabase/supabase-js';
const URL_LECTURA = 'https://n8n.asesoriamadal.es/webhook/lectura-facturas';

export function botonLeerFacturas(supabase: SupabaseClient, boton: HTMLButtonElement, msg: HTMLElement, alRefrescar?: () => void) {
  const decir = (t: string, enlace = false) => {
    msg.hidden = false; msg.textContent = t;
    if (enlace) { const a = document.createElement('a'); a.href = '/portal/revision'; a.textContent = 'Ver la revisión de facturas'; msg.append(' ', a); }
  };
  boton.addEventListener('click', async () => {
    boton.disabled = true; decir('Lanzando la lectura…');
    const desde = new Date(Date.now() - 5_000).toISOString();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(URL_LECTURA, { headers: { Authorization: `Bearer ${session?.access_token}` } });
      const r = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(r.error || 'No se ha podido lanzar la lectura.');
      decir(r.mensaje || 'Lectura en marcha. Tarda un par de minutos.');
    } catch (e) { decir((e as Error).message); boton.disabled = false; return; }
    const contar = async (ultima: boolean) => {
      const { data, error } = await supabase.from('facturas_lectura').select('estado').gte('leido_at', desde);
      if (error) decir('La lectura está lanzada, pero no se ha podido comprobar el resultado.', true);
      else if (data?.length) {
        const n = (e: string) => data.filter((x) => x.estado === e).length;
        decir(`${data.length === 1 ? 'Leída 1 factura' : `Leídas ${data.length} facturas`}: ${n('verde')} en verde, ${n('naranja')} en naranja y ${n('roja')} en rojo.`, true);
      } else if (ultima) decir('No había facturas nuevas que leer. Las recién subidas tardan hasta 10 minutos en poder leerse.', true);
      alRefrescar?.();
      if (ultima) boton.disabled = false;
    };
    setTimeout(() => void contar(false), 60_000);
    setTimeout(() => void contar(true), 180_000);
  });
}
