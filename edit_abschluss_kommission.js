import { supabase } from './supabase.js';
import { generateAndUploadPdf } from './pdf_utils.js';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable"; // ggf. importieren, falls du ein Bundler nutzt

// Hilfsfunktion, um die Rechnungsnummer aus der URL zu holen
function getRechnungsnummerFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('rechnungsnummer');
}

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('edit-abschluss-form');
    if (!form) {
        alert('Formular nicht gefunden!');
        return;
    }
    const rechnungsnummer = getRechnungsnummerFromUrl();

    if (!rechnungsnummer) {
        alert('Keine Rechnungsnummer angegeben!');
        window.location.href = 'abschluss_kommission.html';
        return;
    }

    // Abschluss laden
    const { data, error } = await supabase
        .from('abschluss_kommission')
        .select('*')
        .eq('rechnungsnummer', rechnungsnummer)
        .single();

    if (error || !data) {
        alert('Kommissionsabschluss nicht gefunden!');
        window.location.href = 'abschluss_kommission.html';
        return;
    }

    // Felder befüllen
    const rechnungsnummerInput = document.getElementById('rechnungsnummer');
    const kommissionsnummerInput = document.getElementById('kommissionsnummer');
    const gesamtbetragInput = document.getElementById('gesamtbetrag');
    const prozentsatzInput = document.getElementById('prozentsatz');
    const datumInput = document.getElementById('datum');

    if (rechnungsnummerInput) rechnungsnummerInput.value = data.rechnungsnummer || '';
    if (kommissionsnummerInput) kommissionsnummerInput.value = data.kommissionsnummer || '';
    if (gesamtbetragInput) gesamtbetragInput.value = data.gesamtbetrag !== null ? Number(data.gesamtbetrag).toFixed(2) : '';
    if (prozentsatzInput) prozentsatzInput.value = data.prozentsatz !== null ? Number(data.prozentsatz).toFixed(2) : '';
    if (datumInput) datumInput.value = data.datum || '';

    // Prüfe Prozentsatz in kommissionen
    if (data.kommissionsnummer) {
        const { data: kommData, error: kommError } = await supabase
            .from('kommissionen')
            .select('prozentsatz')
            .eq('kommissionsnummer', data.kommissionsnummer)
            .single();

        if (!kommError && kommData && kommData.prozentsatz !== null && kommData.prozentsatz > 0) {
            if (prozentsatzInput) prozentsatzInput.value = Number(kommData.prozentsatz).toFixed(2);
            const gesamtbetragAlt = parseFloat(gesamtbetragInput.value.replace(',', '.')) || 0;
            const neuerBetrag = gesamtbetragAlt * (1 - kommData.prozentsatz / 100);
            if (gesamtbetragInput) gesamtbetragInput.value = neuerBetrag.toFixed(2);
        }
    }

    // Artikel laden und anzeigen
    const artikelContainer = document.createElement('div');
    artikelContainer.className = 'mt-4';

    const { data: artikel, error: artikelError } = await supabase
        .from('verkauf')
        .select('datum, artikel, menge, preis, preis_kommission')
        .eq('kommissionsnummer', data.kommissionsnummer);

    if (artikelError || !artikel || artikel.length === 0) {
        artikelContainer.innerHTML = '<div class="alert alert-warning">Keine Artikel gefunden.</div>';
    } else {
        let html = `<table class="table table-sm table-bordered" style="background:#fff;color:#222;">
            <thead>
                <tr>
                    <th>Datum</th>
                    <th>Artikel</th>
                    <th>Menge</th>
                    <th>Preis</th>
                    <th>Preis Kommission</th>
                </tr>
            </thead>
            <tbody>`;
        artikel.forEach(row => {
            html += `<tr>
                <td>${row.datum ? new Date(row.datum).toLocaleDateString('de-DE') : ''}</td>
                <td>${row.artikel}</td>
                <td>${row.menge ?? 1}</td>
                <td>${row.preis !== null ? Number(row.preis).toFixed(2) + ' €' : ''}</td>
                <td>${row.preis_kommission !== null ? Number(row.preis_kommission).toFixed(2) + ' €' : ''}</td>
            </tr>`;
        });
        html += '</tbody></table>';
        artikelContainer.innerHTML = html;
    }
    document.querySelector('.card').appendChild(artikelContainer);

    // Speichern
    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const gesamtbetrag = parseFloat(gesamtbetragInput.value.replace(',', '.'));
        const prozentsatz = parseFloat(prozentsatzInput.value.replace(',', '.'));

        const { error: updateError } = await supabase
            .from('abschluss_kommission')
            .update({
                gesamtbetrag: isNaN(gesamtbetrag) ? null : gesamtbetrag,
                prozentsatz: isNaN(prozentsatz) ? null : prozentsatz
            })
            .eq('rechnungsnummer', rechnungsnummer);

        if (updateError) {
            alert('Fehler beim Speichern!');
            return;
        }

        // PDF generieren und hochladen
        try {
            // PDF erzeugen
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'pt',
                format: 'a4'
            });

            // Kopfbereich
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(18);
            pdf.setTextColor('#4B2991');
            pdf.text('Kommissionsabschluss', 40, 50);

            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(12);
            pdf.setTextColor('#222');
            pdf.text(`Rechnungsnummer: ${data.rechnungsnummer}`, 40, 80);
            pdf.text(`Kommissionsnummer: ${data.kommissionsnummer}`, 40, 100);
            pdf.text(`Datum: ${data.datum ? new Date(data.datum).toLocaleDateString('de-DE') : ''}`, 40, 120);
            pdf.text(`Gesamtbetrag: ${gesamtbetrag.toFixed(2)} €`, 40, 140);
            pdf.text(`Prozentsatz: ${prozentsatz.toFixed(2)} %`, 40, 160);

            // Tabelle mit autoTable
            pdf.autoTable({
                startY: 190,
                head: [['Datum', 'Artikel', 'Menge', 'Preis', 'Preis Kommission']],
                body: (artikel || []).map(row => [
                    row.datum ? new Date(row.datum).toLocaleDateString('de-DE') : '',
                    row.artikel,
                    row.menge ?? 1,
                    row.preis !== null ? Number(row.preis).toFixed(2) + ' €' : '',
                    row.preis_kommission !== null ? Number(row.preis_kommission).toFixed(2) + ' €' : ''
                ]),
                theme: 'grid',
                headStyles: {
                    fillColor: [210, 230, 255],
                    textColor: 40,
                    fontStyle: 'bold',
                    fontSize: 12,
                    halign: 'center'
                },
                bodyStyles: {
                    textColor: 34,
                    fontSize: 11,
                    halign: 'center'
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
                    0: { halign: 'left', cellWidth: 80 },   // Datum
                    1: { halign: 'left', cellWidth: 180 },  // Artikel
                    2: { cellWidth: 60 },                   // Menge
                    3: { cellWidth: 80 },                   // Preis
                    4: { cellWidth: 100 }                   // Preis Kommission
                },
                tableWidth: 'auto',
                margin: { left: 40, right: 40 }
            });

            // PDF als Blob exportieren
            const pdfBlob = await pdf.output('blob');

            // Upload wie gehabt (ggf. anpassen)
            await generateAndUploadPdf({
                pdfBlob,
                kunde: data.kommissionsnummer,
                datum: data.datum ? new Date(data.datum).toLocaleDateString('de-DE') : '',
                rechnungsnummer: data.rechnungsnummer,
                kundennummer: data.kommissionsnummer,
                artikel,
                gutschrift: '',
                versand: '',
                gesamtbetrag: gesamtbetrag.toFixed(2)
            });

        } catch (err) {
            alert('Fehler beim PDF-Upload: ' + err.message);
        }

        alert('Kommissionsabschluss erfolgreich gespeichert!');
        window.location.href = 'abschluss_kommission.html';
    });
});