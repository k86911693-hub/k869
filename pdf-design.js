// PDF-Design für Rechnungen (ohne Speichern/Download)
// Funktion: generateInvoicePDF({ ... }) => gibt jsPDF-Instanz zurück

export function generateInvoicePDF({
    kunde,
    namefb,
    startdatum,
    enddatum,
    verkaeufe,
    gesamtbetragVerkaeufe,
    gutschriftBetrag,
    versand,
    rechnungsnummer,
    gutschrift
}) {
    const artikelRows = verkaeufe.map((v) => [
        v.artikel || "Artikel",
        v.menge || 1,
        (parseFloat(v.preis) || 0).toFixed(2) + " €"
    ]);

    const bruttobetrag = gesamtbetragVerkaeufe.toFixed(2);
    const netto = (gesamtbetragVerkaeufe / 1.19).toFixed(2);
    const mwst = (gesamtbetragVerkaeufe - netto).toFixed(2);

    const doc = new window.jspdf.jsPDF();

    const primaryColor = [58, 29, 69];
    const accentColor = [233, 213, 245];
    const borderColor = [180, 180, 180];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...primaryColor);
    doc.text("Zwerg & Muppi", 105, 18, { align: "center" });

    const logoImg = new Image();
    logoImg.src = "logo/logo.png";
    // Der Aufrufer muss das Bild laden und dann doc.save() oder doc.output() aufrufen!
    logoImg.onload = function() {
        doc.addImage(logoImg, "PNG", 15, 12, 35, 20);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(...primaryColor);
        doc.text("Zwerg & Muppi", 195, 16, { align: "right" });

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 80, 80);
        doc.text("Wustermarker Allee 37 · 14656 Brieselang", 195, 22, { align: "right" });
        doc.text("Steuernummer: 05128108574", 195, 27, { align: "right" });

        doc.setDrawColor(...primaryColor);
        doc.setLineWidth(1.2);
        doc.line(15, 34, 195, 34);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(...primaryColor);
        doc.text("RECHNUNG", 15, 48);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 80, 80);
        doc.text(`Rechnungsnummer: ${rechnungsnummer}`, 15, 55);
        doc.text(`Datum: ${enddatum.split('-').reverse().join('.')}`, 195, 55, { align: "right" });

        // Adressblock links
        let empfaengerY = 65;
        doc.setDrawColor(180, 180, 180);
        doc.setLineWidth(0.5);
        doc.roundedRect(15, empfaengerY - 7, 90, 32, 2, 2, 'S');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text("Rechnung an:", 18, empfaengerY);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        empfaengerY += 6;
        doc.text((kunde?.anzeigename || namefb), 18, empfaengerY);
        if (kunde?.straße) {
            empfaengerY += 5;
            doc.text(kunde.straße, 18, empfaengerY);
        }
        if (kunde?.postleitzahl || kunde?.ort) {
            empfaengerY += 5;
            doc.text(`${kunde?.postleitzahl || ""} ${kunde?.ort || ""}`, 18, empfaengerY);
        }
        if (kunde?.kundennummer) {
            empfaengerY += 8;
            doc.setFont("helvetica", "bold");
            doc.setTextColor(...primaryColor);
            doc.text(`Kundennummer: ${kunde.kundennummer}`, 18, empfaengerY);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0);
        }

        // Leistungszeitraum rechts unter Datum
        let leistungszeitraumY = 62;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("Leistungszeitraum:", 120, leistungszeitraumY);
        doc.text(
            `${startdatum.split('-').reverse().join('.')} – ${enddatum.split('-').reverse().join('.')}`,
            120, leistungszeitraumY + 5
        );

        // Tabelle darunter mit Abstand
        const tableStartY = Math.max(empfaengerY, leistungszeitraumY + 10) + 10;
        doc.autoTable({
            startY: tableStartY,
            head: [["Artikel / Leistung", "Menge", "Gesamtpreis (inkl. MwSt.)"]],
            body: artikelRows,
            theme: "grid",
            headStyles: {
                fillColor: accentColor,
                textColor: primaryColor,
                fontStyle: "bold",
                halign: "center",
                lineWidth: 0.5,
                lineColor: borderColor
            },
            styles: {
                font: "helvetica",
                fontSize: 10,
                lineColor: borderColor,
                cellPadding: 2
            },
            alternateRowStyles: { fillColor: [255, 255, 255] }
        });

        let y = doc.lastAutoTable.finalY + 12;
        doc.setFillColor(245, 240, 250);
        let sumBlockLines = 4;
        if (gutschriftBetrag > 0) sumBlockLines++;
        if (versand > 0) sumBlockLines++;
        let sumBlockHeight = sumBlockLines * 6 + 8;
        doc.roundedRect(15, y - 4, 180, sumBlockHeight, 2, 2, 'F');
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 80, 80);

        let sumY = y + 2;
        doc.text("Nettobetrag:", 150, sumY, { align: "right" });
        doc.text(`${netto.replace('.', ',')} €`, 195, sumY, { align: "right" });
        sumY += 6;
        doc.text("zzgl. 19 % MwSt.:", 150, sumY, { align: "right" });
        doc.text(`${mwst.replace('.', ',')} €`, 195, sumY, { align: "right" });
        sumY += 6;
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text("Bruttobetrag:", 150, sumY, { align: "right" });
        doc.text(`${bruttobetrag.replace('.', ',')} €`, 195, sumY, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        sumY += 6;

        if (gutschriftBetrag > 0) {
            doc.setTextColor(200, 0, 0);
            let gutschriftText = "abzgl. Gutschrift";
            if (gutschrift?.nummer) {
                gutschriftText += ` (Nr.: ${gutschrift.nummer}`;
                if (gutschrift?.grund) {
                    gutschriftText += ` Grund: ${gutschrift.grund}`;
                }
                gutschriftText += ")";
            }
            doc.text(gutschriftText, 150, sumY, { align: "right" });
            doc.text(`-${gutschriftBetrag.toFixed(2).replace('.', ',')} €`, 195, sumY, { align: "right" });
            doc.setTextColor(0, 0, 0);
            sumY += 6;
        }

        if (versand > 0) {
            doc.text("Versand:", 150, sumY, { align: "right" });
            doc.text(`${versand.toFixed(2).replace('.', ',')} €`, 195, sumY, { align: "right" });
            sumY += 6;
        }

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        const gesamtbetragFinal = (gesamtbetragVerkaeufe - gutschriftBetrag + versand).toFixed(2);
        doc.text("Gesamtbetrag:", 150, sumY, { align: "right" });
        doc.text(`${gesamtbetragFinal.replace('.', ',')} €`, 195, sumY, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);

        let infoY = sumY + 18;
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.setFillColor(245, 240, 250);
        doc.roundedRect(15, infoY - 7, 180, 18, 2, 2, 'F');
        doc.text("Bitte überweisen Sie den Gesamtbetrag sofort ohne Abzug auf das untenstehende Konto oder bezahlen Sie per PayPal.", 18, infoY, { maxWidth: 175 });

        infoY += 16;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(...primaryColor);
        doc.text("Bankverbindung:", 15, infoY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        doc.text("Inhaber: Yves Thureaux", 15, infoY + 5);
        doc.text("IBAN: DE33 1005 0000 1076 5677 34", 15, infoY + 10);
        doc.text(`Verwendungszweck: ${rechnungsnummer}`, 15, infoY + 15);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(...primaryColor);
        doc.text("PayPal:", 110, infoY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        doc.text("Bitte senden Sie den Betrag an:", 110, infoY + 5);
        doc.text("Ythureaux@yahoo.de", 110, infoY + 10);
        doc.text(`(Verwendungszweck: ${rechnungsnummer})`, 110, infoY + 15);

        infoY += 30;
        const footerBlockHeight = 21;
        const pageHeight = doc.internal.pageSize.getHeight();
        if (infoY + footerBlockHeight > pageHeight - 15) {
            doc.addPage();
            infoY = 30;
        }

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...primaryColor);
        doc.text("Für Rückfragen stehen wir Ihnen jederzeit gerne zur Verfügung.", 105, infoY, { align: "center" });
        infoY += 7;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.text("Mit freundlichen Grüßen", 105, infoY, { align: "center" });
        infoY += 7;
        doc.text("Ihr Zwerg & Muppi Team", 105, infoY, { align: "center" });
    };

    if (logoImg.complete) {
        logoImg.onload();
    }

    return doc;
}
