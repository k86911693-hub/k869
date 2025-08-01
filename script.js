function zeigeErgebnisse(verkaeufe) {
    const ergebnisseDiv = document.getElementById('ergebnisse');
    ergebnisseDiv.innerHTML = '';
    if (verkaeufe.length === 0) {
        ergebnisseDiv.innerHTML = '<p>Keine Ergebnisse gefunden.</p>';
        return;
    }
    const table = document.createElement('table');
    table.innerHTML = `
        <thead>
            <tr>
                <th>Datum</th>
                <th>Artikel</th>
                <th>Preis</th>
            </tr>
        </thead>
        <tbody>
            ${verkaeufe.map(v => `
                <tr>
                    <td>${v.datum}</td>
                    <td>${v.artikel}</td>
                    <td>${v.preis} €</td>
                </tr>
            `).join('')}
        </tbody>
    `;
    ergebnisseDiv.appendChild(table);
}

// Beispiel-Daten für Umsätze
const jahresumsatz = [
    { jahr: 2023, umsatz: 50000 },
    { jahr: 2024, umsatz: 60000 },
    { jahr: 2025, umsatz: 70000 },
];

const monatsumsatz = [
    { monat: 'Januar', umsatz: 5000 },
    { monat: 'Februar', umsatz: 4500 },
    { monat: 'März', umsatz: 4800 },
];

// Funktion, um Jahresumsätze in die Liste einzufügen
function ladeJahresumsatz() {
    const jahresumsatzListe = document.getElementById('jahresumsatz-liste');
    jahresumsatzListe.innerHTML = ''; // Liste leeren
    jahresumsatz.forEach((eintrag) => {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = `${eintrag.jahr}: ${eintrag.umsatz} €`;
        jahresumsatzListe.appendChild(li);
    });
}

// Funktion, um Monatsumsätze in die Liste einzufügen
function ladeMonatsumsatz() {
    const monatsumsatzListe = document.getElementById('monatsumsatz-liste');
    monatsumsatzListe.innerHTML = ''; // Liste leeren
    monatsumsatz.forEach((eintrag) => {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = `${eintrag.monat}: ${eintrag.umsatz} €`;
        monatsumsatzListe.appendChild(li);
    });
}

// Inhalte laden, wenn die Seite vollständig geladen ist
document.addEventListener('DOMContentLoaded', () => {
    ladeJahresumsatz();
    ladeMonatsumsatz();
});

// Event-Listener für die Navigation
document.addEventListener('DOMContentLoaded', () => {
    console.log('Seite geladen. Navigation ist bereit.');
    // Beispiel: Navigationselemente hervorheben
    const navLinks = document.querySelectorAll('.navbar a');
    navLinks.forEach(link => {
        link.addEventListener('mouseover', () => {
            link.style.color = '#ffffff'; // Farbe ändern beim Hover
        });
        link.addEventListener('mouseout', () => {
            link.style.color = '#e9d5f5'; // Ursprüngliche Farbe wiederherstellen
        });
    });

    // Beispiel: Begrüßungsnachricht in der Konsole
    console.log('Willkommen zur Verkaufsverwaltung bei Zwerg und Muppi!');
});

document.addEventListener('DOMContentLoaded', () => {
    const filterForm = document.getElementById('filterForm');
    if (filterForm) {
        filterForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const namefb = document.getElementById('namefb').value.trim();
            const startdatum = document.getElementById('startdatum').value;
            const enddatum = document.getElementById('enddatum').value;
            try {
                const response = await fetch('/api/verkaeufe', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ namefb, startdatum, enddatum }),
                });
                const data = await response.json();
                if (response.ok) {
                    zeigeErgebnisse(data);
                } else {
                    alert(data.error || 'Fehler beim Abrufen der Verkäufe.');
                }
            } catch (err) {
                console.error('Fehler:', err);
                alert('Ein unerwarteter Fehler ist aufgetreten.');
            }
        });
    } else {
        console.warn('Das Element mit der ID "filterForm" wurde nicht gefunden.');
    }
});