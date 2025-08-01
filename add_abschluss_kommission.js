import { supabase } from './supabase.js';

document.addEventListener('DOMContentLoaded', () => {
    // Wenn Enter im Startdatum-Feld gedrückt wird, Datumsauswahl öffnen
    // Datumsauswahl für Start- und Enddatum per Enter öffnen (sofern unterstützt)
    ['startdatum', 'enddatum'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    if (typeof input.showPicker === 'function') {
                        input.showPicker();
                    } else {
                        input.blur();
                        setTimeout(() => input.focus(), 10);
                    }
                } else if (event.key === 'Tab' && !event.shiftKey && id === 'startdatum') {
                    // Wenn Tab auf Enddatum, Picker für Enddatum öffnen
                    setTimeout(() => {
                        const enddatumInput = document.getElementById('enddatum');
                        if (enddatumInput && document.activeElement === enddatumInput && typeof enddatumInput.showPicker === 'function') {
                            enddatumInput.showPicker();
                        }
                    }, 0);
                }
            });
        }
    });
    const kommissionContainer = document.getElementById('kommission-container');
    const kommissionsnummerInput = document.getElementById('kommissionsnummer');
    const suggestionsList = document.getElementById('kommissionsnummer-suggestions');
    const rechnungForm = document.getElementById('rechnung-form');



    let auswahlIndex = -1;

    kommissionsnummerInput.addEventListener('keydown', (event) => {
        const items = suggestionsList.querySelectorAll('li');
        const startdatumInput = document.getElementById('startdatum');
        if (event.key === 'Enter') {
            if (suggestionsList.style.display !== 'block') {
                event.preventDefault();
                kommissionsnummerInput.dispatchEvent(new Event('input'));
                suggestionsList.style.display = 'block';
                auswahlIndex = -1;
            } else if (items.length > 0 && auswahlIndex >= 0 && auswahlIndex < items.length) {
                event.preventDefault();
                kommissionsnummerInput.value = items[auswahlIndex].textContent;
                suggestionsList.style.display = 'none';
                auswahlIndex = -1;
                startdatumInput.focus();
                if (typeof startdatumInput.showPicker === 'function') {
                    setTimeout(() => startdatumInput.showPicker(), 0);
                }
            }
        } else if (suggestionsList.style.display === 'block' && items.length > 0) {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                auswahlIndex = (auswahlIndex + 1) % items.length;
                items.forEach((li, idx) => li.classList.toggle('active', idx === auswahlIndex));
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                auswahlIndex = (auswahlIndex - 1 + items.length) % items.length;
                items.forEach((li, idx) => li.classList.toggle('active', idx === auswahlIndex));
            } else if (event.key === 'Tab') {
                if (auswahlIndex >= 0 && auswahlIndex < items.length) {
                    event.preventDefault();
                    kommissionsnummerInput.value = items[auswahlIndex].textContent;
                    suggestionsList.style.display = 'none';
                    auswahlIndex = -1;
                    startdatumInput.focus();
                    if (typeof startdatumInput.showPicker === 'function') {
                        setTimeout(() => startdatumInput.showPicker(), 0);
                    }
                }
            } else {
                auswahlIndex = -1;
                items.forEach(li => li.classList.remove('active'));
            }
        }
    });

    kommissionsnummerInput.addEventListener('input', async () => {
        const query = kommissionsnummerInput.value.trim();

        if (query.length === 0) {
            suggestionsList.style.display = 'none';
            return;
        }

        const { data: komms, error } = await supabase
            .from('verkauf')
            .select('kommissionsnummer')
            .ilike('kommissionsnummer', `%${query}%`)
            .neq('kommissionsnummer', '')
            .neq('kommissionsnummer', null);

        if (error) {
            console.error('Fehler bei der Autovervollständigung:', error);
            return;
        }

        // Nur eindeutige Kommissionsnummern vorschlagen
        const uniqueKomms = [...new Set(komms.map(k => k.kommissionsnummer))];

        suggestionsList.innerHTML = '';
        auswahlIndex = -1;
        if (uniqueKomms.length > 0) {
            uniqueKomms.forEach((kommission, idx) => {
                const li = document.createElement('li');
                li.className = 'list-group-item list-group-item-action';
                li.textContent = kommission;
                li.addEventListener('click', () => {
                    kommissionsnummerInput.value = kommission;
                    suggestionsList.style.display = 'none';
                    auswahlIndex = -1;
                    const startdatumInput = document.getElementById('startdatum');
                    startdatumInput.focus();
                    if (typeof startdatumInput.showPicker === 'function') {
                        setTimeout(() => startdatumInput.showPicker(), 0);
                    }
                });
                suggestionsList.appendChild(li);
            });
            suggestionsList.style.display = 'block';
        } else {
            suggestionsList.style.display = 'none';
        }
    });

    kommissionsnummerInput.addEventListener('blur', () => {
        setTimeout(() => {
            suggestionsList.style.display = 'none';
        }, 200);
    });

    rechnungForm.addEventListener('submit', async (event) => {
        event.preventDefault();


        const kommissionsnummer = kommissionsnummerInput.value.trim();
        const startdatum = document.getElementById('startdatum').value;
        const enddatum = document.getElementById('enddatum').value;

        if (!kommissionsnummer) {
            alert('Bitte wählen Sie eine Kommissionsnummer aus.');
            return;
        }

        let query = supabase
            .from('verkauf')
            .select('kommissionsnummer, artikel, preis, preis_kommission, menge')
            .gte('datum', startdatum)
            .lte('datum', enddatum)
            .eq('kommissionsnummer', kommissionsnummer); // Immer nach Kommissionsnummer filtern

        const { data: verkaufDaten, error: verkaufError } = await query;

        if (verkaufError) {
            console.error('Fehler beim Abrufen der Verkäufe:', verkaufError);
            alert('Fehler beim Abrufen der Verkäufe.');
            return;
        }

        if (verkaufDaten.length === 0) {
            alert('Keine Verkäufe im angegebenen Zeitraum gefunden.');
            return;
        }

        // --- Nur eine Kommission verarbeiten ---
        let prozentsatz = null;
        for (const v of verkaufDaten) {
            if (v.prozentsatz !== undefined && v.prozentsatz !== null) {
                prozentsatz = Number(v.prozentsatz);
                break;
            }
        }
        if (prozentsatz === null) {
            const { data: kommData, error: kommError } = await supabase
                .from('kommissionen')
                .select('prozentsatz')
                .eq('kommissionsnummer', kommissionsnummer)
                .single();
            if (kommError) {
                console.error(`Fehler beim Laden des Prozentsatzes aus kommissionen für Kommission ${kommissionsnummer}:`, kommError);
                prozentsatz = 0;
            } else {
                prozentsatz = Number(kommData?.prozentsatz) || 0;
            }
        }
        let summeBrutto = 0;
        verkaufDaten.forEach(verkauf => {
            // Nur preis_kommission verwenden, falls vorhanden, sonst 0
            const preis = Number(verkauf.preis_kommission) || 0;
            summeBrutto += preis;
        });
        let abzug = summeBrutto * prozentsatz / 100;
        let summeNetto = summeBrutto - abzug;
        const betrag = summeNetto;

        // Generiere die nächste Rechnungsnummer
        const { data: letzteRechnung, error: rechnungError } = await supabase
            .from('abschluss_kommission')
            .select('rechnungsnummer')
            .order('rechnungsnummer', { ascending: false })
            .limit(1);

        if (rechnungError) {
            console.error('Fehler beim Abrufen der letzten Rechnungsnummer:', rechnungError);
            alert('Fehler beim Generieren der Rechnungsnummer.');
            return;
        }

        let neueRechnungsnummer = 'KOMM1001';
        if (letzteRechnung && letzteRechnung.length > 0) {
            const letzteNummer = parseInt(letzteRechnung[0].rechnungsnummer.replace('KOMM', ''), 10);
            neueRechnungsnummer = `KOMM${letzteNummer + 1}`;
        }

        // Abschluss in Tabelle speichern
        const payload = {
            rechnungsnummer: neueRechnungsnummer,
            kommissionsnummer: kommissionsnummer,
            gesamtbetrag: betrag,
            prozentsatz: prozentsatz,
            brutto: summeBrutto,
            datum: new Date().toISOString().split('T')[0],
            status: 'offen',
        };
        console.log('PDF-Parameter:', {
            kommissionsnummer: kommissionsnummer,
            rechnungsnummer: neueRechnungsnummer,
            startdatum,
            enddatum,
            summeBrutto,
            prozentsatz,
            abzug,
            summeNetto,
            datum: payload.datum
        });

        const { error } = await supabase
            .from('abschluss_kommission')
            .insert([payload]);

        if (error) {
            console.error(`Fehler beim Erstellen des Abschlusses für Kommission ${kommissionsnummer}:`, error);
            alert(`Fehler beim Erstellen des Abschlusses für Kommission ${kommissionsnummer}.`);
            return;
        }

        // PDF für Kommissionsabschluss erzeugen und speichern
        await generateKommissionsabschlussPDF({
            kommissionsnummer: kommissionsnummer,
            rechnungsnummer: neueRechnungsnummer,
            startdatum,
            enddatum,
            summeBrutto,
            prozentsatz,
            abzug,
            summeNetto,
            datum: payload.datum,
            artikelTabelle: verkaufDaten // <-- Artikel-Array übergeben
        }).then(async (doc) => {
            const pdfBlob = doc.output('blob');
            const fileName = `${kommissionsnummer}_${neueRechnungsnummer}.pdf`;
            const filePath = `kommi/${fileName}`;
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('invoices')
                .upload(filePath, pdfBlob, {
                    contentType: 'application/pdf',
                    upsert: true
                });
            if (uploadError) {
                alert('Fehler beim Hochladen der Kommissionsabschluss-PDF!');
                return;
            }
            const { data: urlData, error: urlError } = await supabase.storage
                .from('invoices')
                .createSignedUrl(filePath, 60 * 60 * 24 * 14);
            if (urlError) {
                alert('Fehler beim Erstellen des PDF-Links!');
                return;
            }
            const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
            const { error: linkError } = await supabase
                .from('pdflinks')
                .insert([{ link: urlData.signedUrl, expires_at: expiresAt }]);
            if (linkError) {
                alert('Fehler beim Speichern des PDF-Links!');
                return;
            }
        });

        alert('Kommissionsabschluss und PDF erfolgreich gespeichert!');
        window.location.href = 'pdf_links.html';
    });

    // Startdatum: Enter zur Auswahl, Tab zur Bestätigung und weiter zu Enddatum
    const startdatumInput = document.getElementById('startdatum');
    const enddatumInput = document.getElementById('enddatum');

    startdatumInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            startdatumInput.blur();
        } else if (event.key === 'Tab') {
            setTimeout(() => {
                enddatumInput.focus();
            }, 0);
        }
    });

    enddatumInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            enddatumInput.blur();
        }
    });
}); // <-- schließt document.addEventListener('DOMContentLoaded', ...)

// --- PDF-Generierung für Kommissionsabschluss ---
function generateKommissionsabschlussPDF({
    kommissionsnummer,
    rechnungsnummer,
    startdatum,
    enddatum,
    summeBrutto,
    prozentsatz,
    abzug,
    summeNetto,
    datum,
    artikelTabelle
}) {
    return new Promise((resolve) => {
        const jsPDF = window.jspdf ? window.jspdf.jsPDF : window.jsPDF;
        if (!jsPDF) {
            alert('jsPDF ist nicht geladen! Bitte binde die Bibliothek korrekt ein.');
            throw new Error('jsPDF ist nicht geladen!');
        }
        const doc = new jsPDF();
        const primaryColor = [58, 29, 69];
        const accentColor = [233, 213, 245];
        const borderColor = [180, 180, 180];
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(...primaryColor);
        doc.text("Zwerg & Muppi", 105, 18, { align: "center" });
        const logoImg = new Image();
        logoImg.src = "logo/logo.png";
        logoImg.onload = function() {
            doc.addImage(logoImg, "PNG", 15, 12, 35, 20);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(13);
            doc.setTextColor(...primaryColor);
            doc.text("Kommissionsabschluss", 195, 16, { align: "right" });
            doc.setFontSize(10);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(80, 80, 80);
            doc.text(`Rechnungsnummer: ${rechnungsnummer}`, 15, 55);
            doc.text(`Kommissionsnummer: ${kommissionsnummer}`, 15, 62);
            doc.text(`Abschlussdatum: ${datum.split('-').reverse().join('.')}`, 195, 55, { align: "right" });
            doc.text(`Zeitraum: ${startdatum} – ${enddatum}`, 15, 69);

            // --- Artikeltabelle ---
            const tableRows = artikelTabelle.map(v => [
                v.artikel || "-",
                (v.menge || 1).toString(),
                (parseFloat(v.preis) || 0).toFixed(2) + " €"
            ]);
            doc.autoTable({
                startY: 80,
                head: [["Artikel", "Menge", "Verkaufspreis"]],
                body: tableRows,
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
            let y = doc.lastAutoTable ? doc.lastAutoTable.finalY + 10 : 100;
            doc.setFontSize(11);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(...primaryColor);
            doc.text("Bruttoumsatz:", 15, y);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0);
            doc.text(`${summeBrutto.toFixed(2).replace('.', ',')} €`, 80, y);
            y += 7;
            doc.setFont("helvetica", "bold");
            doc.setTextColor(...primaryColor);
            doc.text("Prozentsatz:", 15, y);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0);
            doc.text(`${prozentsatz.toFixed(2)} %`, 80, y);
            y += 7;
            doc.setFont("helvetica", "bold");
            doc.setTextColor(...primaryColor);
            doc.text("Abzug:", 15, y);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0);
            doc.text(`${abzug.toFixed(2).replace('.', ',')} €`, 80, y);
            y += 7;
            doc.setFont("helvetica", "bold");
            doc.setTextColor(...primaryColor);
            doc.text("Nettoauszahlung:", 15, y);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0);
            doc.text(`${summeNetto.toFixed(2).replace('.', ',')} €`, 80, y);
            y += 15;
            doc.setFontSize(10);
            doc.setTextColor(80, 80, 80);
            doc.text("Bitte bewahren Sie diesen Abschluss für Ihre Unterlagen auf.", 15, y);
            resolve(doc);
        };
        if (logoImg.complete) logoImg.onload();
    });
}
