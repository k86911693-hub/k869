import { supabase } from './supabase.js';

async function ladeArchivVerkaeufe() {
    const { data, error } = await supabase
        .from('verkauf_archiv')
        .select('id, datum, artikel, menge, preis, kommissionsnummer, preis_kommission, namefb, geloescht_von') // geloescht_von ergänzt!
        .order('datum', { ascending: false });

    const tbody = document.querySelector('#archiv-tabelle tbody');
    tbody.innerHTML = '';

    if (error) {
        tbody.innerHTML = `<tr><td colspan="9" class="text-danger">Fehler beim Laden!</td></tr>`;
        return;
    }

    if (!data || data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9">Keine archivierten Verkäufe gefunden.</td></tr>`;
        return;
    }

    data.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.datum ?? ''}</td>
            <td>${row.artikel ?? ''}</td>
            <td>${row.menge !== undefined ? row.menge : 1}</td>
            <td>${row.preis !== undefined && row.preis !== null ? Number(row.preis).toFixed(2) + ' €' : ''}</td>
            <td>${row.kommissionsnummer ?? ''}</td>
            <td>${row.preis_kommission !== undefined && row.preis_kommission !== null ? Number(row.preis_kommission).toFixed(2) + ' €' : ''}</td>
            <td>${row.namefb ?? ''}</td>
            <td>${row.geloescht_von ?? ''}</td> <!-- geloescht_von anzeigen -->
            <td>
                <button class="btn btn-success btn-sm wiederherstellen-btn" data-id="${row.id}">Wiederherstellen</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    // Event Listener für alle Wiederherstellen-Buttons
    document.querySelectorAll('.wiederherstellen-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = btn.getAttribute('data-id');
            const row = data.find(r => r.id == id);
            if (!row) return;

            // 1. In verkauf einfügen
            const { error: insertError } = await supabase
                .from('verkauf')
                .insert([{
                    datum: row.datum,
                    artikel: row.artikel,
                    preis: row.preis,
                    kommissionsnummer: row.kommissionsnummer,
                    preis_kommission: row.preis_kommission,
                    namefb: row.namefb
                }]);
            if (insertError) {
                alert('Fehler beim Wiederherstellen: ' + insertError.message);
                return;
            }

            // 2. Aus verkauf_archiv löschen
            const { error: deleteError } = await supabase
                .from('verkauf_archiv')
                .delete()
                .eq('id', id);
            if (deleteError) {
                alert('Fehler beim Löschen aus dem Archiv: ' + deleteError.message);
                return;
            }

            // Zeile aus der Tabelle entfernen
            btn.closest('tr').remove();
        });
    });
}

ladeArchivVerkaeufe();