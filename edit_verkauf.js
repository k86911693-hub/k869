import { supabase } from './supabase.js';

// Elemente abrufen
const form = document.getElementById('edit-verkauf-form');
const saveButton = document.getElementById('save');

// Verkauf laden (z. B. über URL-Parameter)
const urlParams = new URLSearchParams(window.location.search);
const verkaufId = urlParams.get('id');

// Verkauf laden und Formular vorbefüllen
async function ladeVerkauf() {
    if (!verkaufId) return;

    const { data, error } = await supabase
        .from('verkauf')
        .select('*')
        .eq('id', verkaufId)
        .single();

    if (error) {
        console.error('Fehler beim Laden des Verkaufs:', error);
        return;
    }

    // Formular mit den Daten vorbefüllen
    document.getElementById('namefb').value = data.namefb || '';
    document.getElementById('artikel').value = data.artikel || '';
    document.getElementById('preis').value = data.preis || '';
    document.getElementById('datum').value = data.datum || '';
    document.getElementById('preis_kommission').value = data.preis_kommission || '';
    document.getElementById('kommissionsnummer').value = data.kommissionsnummer || '';
}

// Verkauf speichern
async function speichereVerkauf() {
    const verkauf = {
        namefb: document.getElementById('namefb').value,
        artikel: document.getElementById('artikel').value,
        preis: parseFloat(document.getElementById('preis').value),
        datum: document.getElementById('datum').value,
        preis_kommission: parseFloat(document.getElementById('preis_kommission').value) || null,
        kommissionsnummer: document.getElementById('kommissionsnummer').value || null,
    };

    const { error } = await supabase
        .from('verkauf')
        .update(verkauf)
        .eq('id', verkaufId);

    if (error) {
        console.error('Fehler beim Speichern des Verkaufs:', error);
        alert('Fehler beim Speichern des Verkaufs.');
        return false;
    }

    alert('Verkauf erfolgreich gespeichert!');
    return true;
}

// Event-Listener für "Speichern"
saveButton.addEventListener('click', async () => {
    const success = await speichereVerkauf();
    if (success) {
        // Zurück zur vorherigen Seite (Auflistung bleibt erhalten)
        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = 'suche_verkauf.html';
        }
    }
});

// Verkauf beim Laden der Seite abrufen
ladeVerkauf();