import jsPDF from "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.es.min.js";
import autoTable from "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.mjs";

// Plugin an jsPDF binden!
autoTable(jsPDF);

function formatEuro(betrag) {
  return !isNaN(Number(betrag))
    ? Number(betrag).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
    : '-';
}

/**
 * Erzeugt ein PDF für eine Rechnung mit jsPDF und autoTable.
 * @param {Object} options - Die Rechnungsdaten.
 * @param {string} options.kunde - Kundenname/Adresse.
 * @param {string} options.datum - Rechnungsdatum.
 * @param {string} options.rechnungsnummer - Rechnungsnummer (optional, kann leer sein).
 * @param {string} options.kundennummer - Kundennummer (optional).
 * @param {Array}  options.artikel - Array von Artikeln: [{name, menge, preis}]
 * @param {number} options.zwischensumme - Zwischensumme der Artikel.
 * @param {number} options.gutschrift - Gutschriftbetrag.
 * @param {number} options.versand - Versandkosten.
 * @param {function} [options.onReady] - Optionaler Callback, erhält das jsPDF-Objekt.
 * @returns {Promise<Blob>} Das erzeugte PDF als Blob.
 */
export async function erstelleRechnungPDF({
  kunde,
  datum,
  rechnungsnummer = '',
  kundennummer = '',
  artikel = [],
  zwischensumme = 0,
  gutschrift = 0,
  versand = 0,
  onReady
}) {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  });

  // Logo (links oben)
  const logoUrl = './logo/logo.png';
  const logoWidth = 90;
  const logoHeight = 40;
  let logoLoaded = false;
  try {
    const img = new Image();
    img.src = logoUrl;
    await new Promise((resolve, reject) => {
      img.onload = () => { logoLoaded = true; resolve(); };
      img.onerror = reject;
    });
    if (logoLoaded) {
      pdf.addImage(img, 'PNG', 40, 40, logoWidth, logoHeight);
    }
  } catch (e) {}

  // Firmenadresse (oben rechts, fett und farbig)
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor('#4B2991');
  pdf.text('Zwerg & Muppi', 420, 50);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor('#222');
  pdf.text('Wustermarker Allee 37', 420, 70);
  pdf.text('14656 Brieselang', 420, 90);
  pdf.text('info@zwergundmuppi.de', 420, 110);

  // Kundenanschrift (unter Logo, mit Abstand)
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.setTextColor('#4B2991');
  pdf.text('Rechnung an:', 40, 120 + logoHeight);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor('#222');
  const kundeLines = pdf.splitTextToSize(kunde, 250);
  pdf.text(kundeLines, 40, 140 + logoHeight);

  // Rechnungsdaten (in einem hellen Kasten unter Firmenadresse)
  const boxX = 400;
  const boxY = 130;
  const boxW = 170;
  const boxH = 60;
  pdf.setFillColor(242, 240, 250); // #F2F0FA
  pdf.roundedRect(boxX, boxY, boxW, boxH, 8, 8, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor('#4B2991');
  pdf.text('Rechnungsdaten', boxX + 10, boxY + 18);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor('#222');
  pdf.text(`Datum: ${datum}`, boxX + 10, boxY + 35);
  pdf.text(`Rechnungsnr.: ${rechnungsnummer || '-'}`, boxX + 10, boxY + 50);
  pdf.text(`Kundennr.: ${kundennummer || '-'}`, boxX + 10, boxY + 65);

  // Titel (groß, farbig, mit Abstand)
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor('#4B2991');
  pdf.text('Rechnung', 40, boxY + boxH + 40);

  // Tabelle: Nur Artikel, Menge, Einzelpreis
  pdf.autoTable({
    head: [['Artikel', 'Menge', 'Preis']],
    body: (artikel || []).map(a => [
      a.name,
      a.menge,
      formatEuro(a.preis)
    ]),
    startY: boxY + boxH + 60,
    theme: 'grid',
    headStyles: {
      fillColor: [210, 230, 255],
      textColor: 40,
      fontStyle: 'bold',
      fontSize: 12,
      halign: 'center',
      valign: 'middle'
    },
    bodyStyles: {
      textColor: 34,
      fontSize: 11,
      halign: 'center',
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [235, 245, 255]
    },
    styles: {
      font: 'helvetica',
      cellPadding: 7,
      lineColor: [200, 220, 245],
      lineWidth: 0.5,
      overflow: 'linebreak'
    },
    columnStyles: {
      0: { halign: 'left', cellWidth: 180 }, // Artikel
      1: { cellWidth: 90 },                  // Menge
      2: { cellWidth: 100 }                  // Preis
    },
    tableWidth: 'auto',
    margin: { left: 40, right: 40 }
  });

  // Summenblock (rechtsbündig, hervorgehoben)
  let sumY = pdf.lastAutoTable.finalY + 25;
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor('#4B2991');
  pdf.text('Zwischensumme:', 350, sumY);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor('#222');
  pdf.text(formatEuro(zwischensumme), 480, sumY);

  sumY += 18;
  if (gutschrift > 0) {
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor('#4B2991');
    pdf.text('Gutschrift:', 350, sumY);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor('#222');
    pdf.text(`- ${formatEuro(gutschrift)}`, 480, sumY);
    sumY += 18;
  }
  if (versand > 0) {
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor('#4B2991');
    pdf.text('Versandkosten:', 350, sumY);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor('#222');
    pdf.text(formatEuro(versand), 480, sumY);
    sumY += 18;
  }

  // MwSt. nur im Summenbereich
  const endbetrag = zwischensumme - gutschrift + versand;
  const mwst = endbetrag * 19 / 119;
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor('#4B2991');
  pdf.text('enthaltene MwSt. (19%):', 350, sumY);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor('#222');
  pdf.text(formatEuro(mwst), 480, sumY);

  sumY += 18;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.setTextColor('#4B2991');
  pdf.text('Gesamtbetrag:', 350, sumY + 10);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor('#222');
  pdf.text(formatEuro(endbetrag), 480, sumY + 10);

  // Fußzeile (dezent, mittig)
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(12);
  pdf.setTextColor('#4B2991');
  pdf.text('Vielen Dank für Ihren Einkauf bei Zwerg & Muppi!', 297, sumY + 50, { align: 'center' });

  if (typeof onReady === 'function') {
    onReady(pdf);
  }

  // PDF als Blob exportieren
  return await pdf.output('blob');
}

/**
 * @deprecated Bitte verwenden Sie erstelleRechnungPDF stattdessen.
 */
export function createRechnungPDF(rechnung) {
  // Beispiel-Implementierung:
  alert('PDF für Rechnung ' + rechnung.rechnungsnummer + ' wird erstellt!');
  // Hier kommt dein echter PDF-Code hin
}