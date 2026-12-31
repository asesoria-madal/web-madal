import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { TEXTOS_ACEPTACION, type Idioma } from './aceptacion';

// Justificante de la aceptación del presupuesto: una hoja con quién, qué, cuándo y desde dónde, y detrás el
// presupuesto completo que ha aceptado. Ver src/lib/aceptacion.ts.
export type JustificanteDatos = {
  id: string; idioma: Idioma; fecha: Date; ip: string; navegador: string;
  nombre: string; nif: string; email: string; telefono: string; representante?: string;
  personalizado: boolean; resumen: [string, string][]; declaraciones: string[]; version: string; huella: string;
};

// Las fuentes estándar de PDF solo cubren WinAnsi: lo que no esté, sin diacrítico o fuera (igual que documentos-alta.ts).
const EXTRA: Record<string, string> = { ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i' };
export const winAnsi = (s: string) => [...s.replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/\s+/g, ' ')].map((c) => {
  if (/[\x20-\x7E\xA1-\xFF€]/.test(c)) return c;
  const base = EXTRA[c] ?? c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /^[\x20-\x7E\xA1-\xFF]*$/.test(base) ? base : '';
}).join('');

export async function justificantePdf(d: JustificanteDatos, presupuesto: Uint8Array): Promise<Uint8Array> {
  const t = TEXTOS_ACEPTACION[d.idioma];
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const verde = rgb(0.122, 0.29, 0.243), gris = rgb(0.42, 0.38, 0.33), tinta = rgb(0.16, 0.14, 0.13);
  const M = 56, ANCHO = 595.28 - M * 2;
  let page = pdf.addPage([595.28, 841.89]);
  let y = 780;

  const partir = (texto: string, size: number, ancho: number, f = normal) => {
    const lineas: string[] = [];
    let l = '';
    for (let p of winAnsi(texto).split(' ')) {
      // Una palabra más ancha que la línea (huella, navegador) se corta.
      while (f.widthOfTextAtSize(p, size) > ancho) {
        let n = p.length;
        while (f.widthOfTextAtSize(p.slice(0, n), size) > ancho) n--;
        if (l) { lineas.push(l); l = ''; }
        lineas.push(p.slice(0, n)); p = p.slice(n);
      }
      if (l && f.widthOfTextAtSize(l + ' ' + p, size) > ancho) { lineas.push(l); l = p; } else l = l ? l + ' ' + p : p;
    }
    if (l) lineas.push(l);
    return lineas;
  };
  const hueco = (alto: number) => { if (y - alto < 50) { page = pdf.addPage([595.28, 841.89]); y = 780; } };
  const parrafo = (texto: string, size = 10, color = tinta) => {
    for (const l of partir(texto, size, ANCHO)) { hueco(size * 1.4); page.drawText(l, { x: M, y, size, font: normal, color }); y -= size * 1.4; }
  };
  const seccion = (texto: string) => { hueco(44); y -= 12; page.drawText(winAnsi(texto), { x: M, y, size: 12, font: negrita, color: verde }); y -= 18; };
  const dato = (etiqueta: string, valor: string) => {
    if (!valor) return;
    const izq = partir(etiqueta, 9.5, 135), der = partir(valor, 9.5, ANCHO - 150);
    const n = Math.max(izq.length, der.length);
    hueco(n * 13);
    izq.forEach((l, i) => page.drawText(l, { x: M, y: y - i * 13, size: 9.5, font: normal, color: gris }));
    der.forEach((l, i) => page.drawText(l, { x: M + 150, y: y - i * 13, size: 9.5, font: normal, color: tinta }));
    y -= n * 13 + 2;
  };

  page.drawText('Asesoría Madal', { x: M, y, size: 11, font: negrita, color: verde }); y -= 30;
  page.drawText(winAnsi(t.pdfTitulo), { x: M, y, size: 18, font: negrita, color: verde }); y -= 20;
  parrafo(t.pdfMedio, 9.5, gris);

  seccion(t.pdfPrestador);
  parrafo('Hugo Madrid Rodríguez (Asesoría Madal), NIF 23845033J. Av. Madrid, 27, 08028 Barcelona. contacto@asesoriamadal.es');
  seccion(t.pdfCliente);
  dato('', '');
  dato(t.pdfCliente, `${d.nombre}, ${d.nif}`);
  dato(t.pdfRepresentante, d.representante ?? '');
  dato(t.pdfCorreo, d.email);
  dato(t.pdfTel, d.telefono);
  seccion(t.pdfContratado);
  for (const [a, b] of d.resumen) dato(a, b);
  seccion(t.pdfDeclara);
  for (const x of d.declaraciones) parrafo('"' + x + '"');
  seccion(t.pdfPrueba);
  const p = Object.fromEntries(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d.fecha).map((x) => [x.type, x.value]));
  dato(t.pdfFecha, `${p.day}-${p.month}-${p.year} ${p.hour}:${p.minute}:${p.second}`);
  dato(t.pdfIp, d.ip);
  dato(t.pdfNav, d.navegador);
  dato(t.pdfId, d.id);
  dato(t.pdfVersion, d.version);
  dato(t.pdfHuella, d.huella);
  y -= 8;
  parrafo(d.personalizado ? t.pdfAnexoPers : t.pdfAnexo, 9.5, gris);

  const anexo = await PDFDocument.load(presupuesto);
  for (const pag of await pdf.copyPages(anexo, anexo.getPageIndices())) pdf.addPage(pag);
  pdf.setTitle(winAnsi(t.pdfTitulo));
  pdf.setCreationDate(d.fecha);
  return pdf.save();
}
