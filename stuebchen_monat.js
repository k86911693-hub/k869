const supabaseUrl = 'https://mibyeyujimmgucfgashg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1pYnlleXVqaW1tZ3VjZmdhc2hnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NTU2NzU2MiwiZXhwIjoyMDYxMTQzNTYyfQ.g0cUyzQcmuZ9lLjRnag5wawi0qp_Y9KoZMHSC2864YY';
const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);

document.addEventListener('DOMContentLoaded', ladeMonatsdaten);

async function ladeMonatsdaten() {
    const params = new URLSearchParams(window.location.search);
    const monat = params.get('monat');
    const jahr = params.get('jahr');
    const headline = document.getElementById('headline');
    const monateDeutsch = [
        'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
        'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
    ];
    headline.textContent = `Artikel im ${monateDeutsch[Number(monat)-1]} ${jahr}`;

    // Filtere alle Einträge für den gewünschten Monat und das Jahr
    const { data, error } = await supabase
        .from('stuebchen_verkauf')
        .select('datum, preis, artikel, menge, id')
        .gte('datum', `${jahr}-${monat}-01`)
        .lt('datum', `${jahr}-${String(Number(monat)+1).padStart(2, '0')}-01`)
        .order('datum', { ascending: false });

    if (error) {
        alert('Fehler beim Laden der Daten!');
        return;
    }

    const tbody = document.querySelector('#monat-tabelle tbody');
    tbody.innerHTML = '';
    let gesamt = 0;

    data.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.artikel ?? ''}</td>
            <td>${row.preis != null ? Number(row.preis).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }) : ''}</td>
            <td>${row.namefb ?? ''}</td>
        `;
        tbody.appendChild(tr);
        gesamt += Number(row.preis) || 0;
    });

    document.getElementById('gesamtumsatz').textContent = `Gesamtumsatz: ${gesamt.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}`;
}

// Beispiel für das Einfügen eines neuen Datensatzes
async function neuerDatensatz(datum, preis, artikel, menge) {
    const { error } = await supabase
        .from('stuebchen_verkauf')
        .insert([
            { datum, preis: parseFloat(preis), artikel, menge: parseInt(menge) }
        ]);

    if (error) {
        console.error('Fehler beim Einfügen:', error);
    } else {
        ladeMonatsdaten(); // Daten neu laden
    }
}

// Beispiel für das Löschen eines Datensatzes
async function loescheDatensatz(id) {
    const { error } = await supabase
        .from('stuebchen_verkauf')
        .delete()
        .eq('id', id);

    if (error) {
        console.error('Fehler beim Löschen:', error);
    } else {
        ladeMonatsdaten(); // Daten neu laden
    }
}