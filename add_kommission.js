import { supabase } from './supabase.js';

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('add-kommission-form');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const kommissionsnummer = document.getElementById('kommissionsnummer').value.trim() || null;
        const name = document.getElementById('name').value.trim() || null;
        const nachname = document.getElementById('nachname').value.trim() || null;
        const straße = document.getElementById('straße').value.trim() || null;
        const hausnummer = document.getElementById('hausnummer').value.trim() || null;
        const postleitzahl = document.getElementById('postleitzahl').value.trim() || null;
        const ort = document.getElementById('ort').value.trim() || null;
        const telefonnummer = document.getElementById('telefonnummer').value.trim() || null;
        const email = document.getElementById('email').value.trim() || null;
        const prozentsatz = document.getElementById('prozentsatz').value ? parseFloat(document.getElementById('prozentsatz').value) : null;
        const info = document.getElementById('info').value.trim() || null;

        // Debugging-Ausgabe
        console.log('Daten, die an Supabase gesendet werden:', {
            kommissionsnummer,
            name,
            nachname,
            straße,
            hausnummer,
            postleitzahl,
            ort,
            telefonnummer,
            email,
            prozentsatz,
            info
        });

        const { error } = await supabase
            .from('kommissionen')
            .insert([{
                kommissionsnummer,
                name,
                nachname,
                straße,
                hausnummer,
                postleitzahl,
                ort,
                telefonnummer,
                email,
                prozentsatz,
                info
            }]);

        if (error) {
            console.error('Fehler beim Hinzufügen der Kommission:', error);
            alert(`Fehler beim Hinzufügen der Kommission: ${error.message}`);
        } else {
            alert('Kommission erfolgreich hinzugefügt.');
            window.location.href = 'kommission.html'; // Zurück zur Kommissionsübersicht
        }
    });
});