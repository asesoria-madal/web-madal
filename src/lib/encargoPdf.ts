import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { winAnsi } from './aceptacionPdf';
import { TEXTOS_ENCARGO, VERSION_ENCARGO, type IdiomaEncargo } from './encargoTratamiento';

// Justificante de la aceptación del contrato de encargado del tratamiento: quién, cuándo, desde dónde y, detrás,
// el texto completo que aceptó. Mismo aspecto que el de la aceptación del presupuesto (aceptacionPdf.ts).

export type DatosEncargo = {
  id: string; idioma: IdiomaEncargo; fecha: Date; ip: string; navegador: string;
  cliente: string; nif: string; firmante: string; dni: string; usuario: string;
  declaraciones: string[]; huella: string;
};

export async function justificanteEncargoPdf(d: DatosEncargo): Promise<Uint8Array> {
  const t = TEXTOS_ENCARGO[d.idioma];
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
  const parrafo = (texto: string, size = 10, color = tinta, f = normal) => {
    for (const l of partir(texto, size, ANCHO, f)) { hueco(size * 1.4); page.drawText(l, { x: M, y, size, font: f, color }); y -= size * 1.4; }
    y -= 3;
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
  for (const l of partir(t.pdfTitulo, 16, ANCHO, negrita)) { page.drawText(l, { x: M, y, size: 16, font: negrita, color: verde }); y -= 20; }
  parrafo(t.pdfMedio, 9.5, gris);

  seccion(t.pdfDatos);
  const fecha = d.fecha.toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'medium' });
  dato(t.pdfCliente, `${d.cliente} (${d.nif})`);
  dato(t.pdfFirmante, `${d.firmante} (${d.dni})`);
  dato(t.pdfUsuario, d.usuario);
  dato(t.pdfFecha, fecha);
  dato(t.pdfIp, d.ip);
  dato(t.pdfNav, d.navegador);
  dato(t.pdfId, d.id);
  dato(t.pdfVersion, VERSION_ENCARGO);
  dato(t.pdfHuella, d.huella);

  seccion(t.pdfDeclaraciones);
  for (const x of d.declaraciones) parrafo('[X] ' + x);

  seccion(t.pdfTexto);
  parrafo(t.titulo, 11, tinta, negrita);
  parrafo(t.partes);
  for (const c of t.clausulas) {
    y -= 4;
    parrafo(c.titulo, 10, verde, negrita);
    for (const p of c.texto) parrafo(p, 9.5);
  }
  return pdf.save();
}
