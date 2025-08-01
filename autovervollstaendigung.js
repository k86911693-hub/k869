import { supabase } from './supabase.js';

document.addEventListener('DOMContentLoaded', () => {
    const namefbInput = document.getElementById('namefb');
    const suggestionsList = document.getElementById('namefb-suggestions');

    namefbInput.addEventListener('input', async () => {
        const query = namefbInput.value.trim();

        if (query.length === 0) {
            suggestionsList.style.display = 'none';
            return;
        }

        // Kunden basierend auf NameFB suchen
        const { data: kunden, error } = await supabase
            .from('kunden')
            .select('namefb')
            .ilike('namefb', `%${query}%`);

        if (error) {
            console.error('Fehler bei der Autovervollständigung:', error);
            return;
        }

        // Vorschläge anzeigen
        suggestionsList.innerHTML = '';
        if (kunden.length > 0) {
            kunden.forEach(kunde => {
                const li = document.createElement('li');
                li.className = 'list-group-item list-group-item-action';
                li.textContent = kunde.namefb;
                li.addEventListener('click', () => {
                    namefbInput.value = kunde.namefb;
                    suggestionsList.style.display = 'none';
                });
                suggestionsList.appendChild(li);
            });
            suggestionsList.style.display = 'block';
        } else {
            suggestionsList.style.display = 'none';
        }
    });

    // Vorschläge ausblenden, wenn das Eingabefeld den Fokus verliert
    namefbInput.addEventListener('blur', () => {
        setTimeout(() => {
            suggestionsList.style.display = 'none';
        }, 200);
    });
});