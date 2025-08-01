import { supabase } from './supabase.js';

export async function generateAndUploadPdf({ 
    pdfHtml, 
    kunde, 
    datum, 
    rechnungsnummer, 
    kundennummer, 
    artikel, 
    gutschrift, 
    versand, 
    gesamtbetrag 
}) {
    const jsPDF = window.jspdf.jsPDF; // <-- Korrekt!

    // 1. PDF aus HTML erzeugen
    const pdfContainer = document.createElement('div');
    pdfContainer.innerHTML = pdfHtml;
    document.body.appendChild(pdfContainer);
    pdfContainer.style.position = 'fixed';
    pdfContainer.style.left = '-9999px';

    const canvas = await html2canvas(pdfContainer, { backgroundColor: null });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4'
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);

    document.body.removeChild(pdfContainer);

    // 2. PDF als Blob exportieren
    const pdfBlob = await pdf.output('blob');

    // 3. Datei-Name und Upload (Ordner: kommi)
    const safeKunde = kunde.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeDatum = datum.replace(/[^0-9.-]/g, '');
    const fileName = `kommi/RE_${safeKunde}_${safeDatum}.pdf`;

    // Upload zur Supabase
    const { data: uploadData, error: uploadError } = await supabase.storage
        .from('invoices')
        .upload(fileName, pdfBlob, { upsert: true });

    if (uploadError) {
        throw new Error('Fehler beim PDF-Upload: ' + uploadError.message);
    }

    // Link generieren
    const { data: urlData, error: urlError } = await supabase
        .storage
        .from('invoices')
        .getPublicUrl(fileName);

    if (urlError) {
        throw new Error('Fehler beim Link-Generieren: ' + urlError.message);
    }

    // Ablaufdatum (14 Tage ab jetzt)
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

    // In Tabelle pdflinks speichern
    const { error: insertError } = await supabase
        .from('pdflinks')
        .insert([{ link: urlData.publicUrl, expires_at: expiresAt }]);

    if (insertError) {
        throw new Error('Fehler beim Speichern des Links: ' + insertError.message);
    }

    return urlData.publicUrl;
}