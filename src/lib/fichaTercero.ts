// Lo que se sabe de cada proveedor o cliente por sus facturas ya revisadas (Edurne, 2026-12-30): al detectar su NIF o su
// nombre en /portal/revision se proponen la misma cuenta o grupo, el IVA y la retención de la última vez.
// No hay tabla aparte: sale de `facturas_lectura`. Manda la última factura del mismo cliente nuestro; si no hay, la última
// de cualquier otro del mismo tipo (autónomo o sociedad, porque unos usan grupos y las otras cuentas).
export type FichaTercero = { nif: string; nombre: string; grupo: string; ivaPct: number | null; sinIva: string; retPct: number | null; referencia: string; facturaId?: number };
export type OrigenFicha = { clienteId: string; sl: boolean; emitida: boolean };

export const normNif = (s?: string | null) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
// «Suministros Pérez, S.L.U.» y «SUMINISTROS PEREZ SL» son el mismo.
export const normNombre = (s?: string | null) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  .replace(/\./g, '').replace(/[^A-Z0-9]+/g, ' ').trim().replace(/ (SLU|SLP|SLL|SL|SAU|SA|SCP|SCCL|CB)$/, '');

export class FichasTerceros {
  private porCliente = new Map<string, FichaTercero>();
  private porTipo = new Map<string, FichaTercero>();
  vaciar() { this.porCliente.clear(); this.porTipo.clear(); }
  private grupo(o: OrigenFicha) { return `${o.sl ? 'sl' : 'a'}:${o.emitida ? 'e' : 'r'}:`; }
  // Se llama de la más antigua a la más nueva: la última es la que queda.
  aprender(o: OrigenFicha, f: FichaTercero) {
    const nif = normNif(f.nif); if (!nif || !f.grupo) return;
    const ficha = { ...f, nif }, g = this.grupo(o);
    this.porCliente.set(g + o.clienteId + ':' + nif, ficha); this.porTipo.set(g + nif, ficha);
  }
  porNif(o: OrigenFicha, nif?: string | null): FichaTercero | null {
    const n = normNif(nif), g = this.grupo(o);
    const propia = this.porCliente.get(g + o.clienteId + ':' + n), otra = this.porTipo.get(g + n);
    if (!n || propia || !otra) return (n && propia) || null;
    // De otra sociedad solo vale la cuenta de 3 cifras: sus subcuentas pueden no existir en esta empresa, o ser otra cosa.
    return o.sl ? { ...otra, grupo: otra.grupo.slice(0, 3) } : otra;
  }
  // Por nombre, solo si apunta a un único NIF (los recibos sin NIF no cuentan).
  porNombre(o: OrigenFicha, nombre?: string | null): FichaTercero | null {
    const n = normNombre(nombre); if (n.length < 3) return null;
    const nifs = new Set(this.lista(o).filter((f) => f.nif !== 'SINNIF' && normNombre(f.nombre) === n).map((f) => f.nif));
    return nifs.size === 1 ? this.porNif(o, [...nifs][0]) : null;
  }
  lista(o: OrigenFicha): FichaTercero[] { const g = this.grupo(o); return [...this.porTipo].filter(([k]) => k.startsWith(g)).map(([, f]) => f); }
}
