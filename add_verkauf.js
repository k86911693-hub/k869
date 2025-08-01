import { supabase } from './supabase.js';
// IndexedDB Hilfsfunktionen: Nutze immer window.idbProm (siehe add_verkauf.html Head)
const idbProm = window.idbProm;
async function idbSet(store, key, value) {
    const db = await idbProm(store);
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
async function idbGet(store, key) {
    const db = await idbProm(store);
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}
// Für Arrays: hole alle Keys
async function idbGetAll(store) {
    const db = await idbProm(store);
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}
async function idbClear(store) {
    const db = await idbProm(store);
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
// Enter-Taste auf der gesamten Seite deaktivieren
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        return false;
    }
});



// Autovervollständigung für die Kundensuche (offlinefähig)
const suchfeld = document.getElementById('kundensuche');
const vorschlaegeListe = document.getElementById('vorschlaege');
const verkaufForm = document.getElementById('verkauf-form');
const verkaufTabelle = document.getElementById('verkauf-tabelle');
let aktuelleAuswahlIndex = -1; // Index für die aktuelle Auswahl im Dropdown


// Lade Kundenliste (aus IndexedDB oder Supabase)
let kundenCache = [];
let neueKundenOffline = [];

// Initialisiere KundenCache und Offline-Queue aus IndexedDB
async function initKundenCacheUndQueue() {
    kundenCache = (await idbGet('kundenCache', 'all')) || [];
    neueKundenOffline = (await idbGet('neueKundenOffline', 'all')) || [];
}
initKundenCacheUndQueue();

// Online-/Offline-Status anzeigen
// Online-/Offline-Status und Uhrzeit wurden entfernt

// Versuche, neue Kunden aus Offline-Queue zu synchronisieren, wenn online
async function syncNeueKundenOffline() {
    if (!navigator.onLine) return;
    neueKundenOffline = (await idbGet('neueKundenOffline', 'all')) || [];
    if (!neueKundenOffline.length) return;
    let nochOffen = [];
    for (const kunde of neueKundenOffline) {
        try {
            const { error } = await supabase.from('kunden').insert([kunde]);
            if (error) {
                nochOffen.push(kunde); // bleibt in der Queue
            }
        } catch (e) {
            nochOffen.push(kunde);
        }
    }
    neueKundenOffline = nochOffen;
    await idbSet('neueKundenOffline', 'all', neueKundenOffline);
}
window.addEventListener('online', syncNeueKundenOffline);
document.addEventListener('DOMContentLoaded', syncNeueKundenOffline);

// (initKundenCache entfällt, alles über IndexedDB)

// Beim Aktivieren des Feldes NameFB den bestehenden Namen löschen
suchfeld.addEventListener('focus', () => {
    suchfeld.value = '';
    vorschlaegeListe.style.display = 'none';
});

suchfeld.addEventListener('input', async () => {
    const suchbegriff = suchfeld.value.trim().toLowerCase();
    if (suchbegriff.length === 0) {
        vorschlaegeListe.style.display = 'none';
        return;
    }
    vorschlaegeListe.innerHTML = '';
    aktuelleAuswahlIndex = -1;
    let gefundeneKunden = [];
    try {
        // Supabase zuerst abfragen
        const { data, error } = await supabase
            .from('kunden')
            .select('namefb, anzeigename, nicht_zahler');
        if (error || !data) throw error;
        // Gesamte Tabelle in den lokalen Cache schreiben (Synchronisation)
        kundenCache = data;
        await idbSet('kundenCache', 'all', kundenCache);
        // Nur Namen, die mit dem Suchbegriff beginnen (online)
        gefundeneKunden = data.filter(k => {
            const anzeige = (k.anzeigename || '').toLowerCase();
            const namefb = (k.namefb || '').toLowerCase();
            return anzeige.startsWith(suchbegriff) || namefb.startsWith(suchbegriff);
        });
    } catch (err) {
        // Bei Fehler (offline) lokalen Cache aus IndexedDB verwenden
        kundenCache = (await idbGet('kundenCache', 'all')) || [];
        gefundeneKunden = kundenCache.filter(k => {
            const anzeige = (k.anzeigename || '').toLowerCase();
            const namefb = (k.namefb || '').toLowerCase();
            return anzeige.startsWith(suchbegriff) || namefb.startsWith(suchbegriff);
        });
    }
    if (gefundeneKunden.length > 0) {
        vorschlaegeListe.style.width = suchfeld.offsetWidth + 'px';
        vorschlaegeListe.style.position = 'absolute';
        vorschlaegeListe.style.left = suchfeld.offsetLeft + 'px';
        vorschlaegeListe.style.top = (suchfeld.offsetTop + suchfeld.offsetHeight) + 'px';
        gefundeneKunden.forEach((kunde, index) => {
            const li = document.createElement('li');
            li.className = 'list-group-item list-group-item-action';
            let info = kunde.anzeigename || kunde.namefb;
            if (kunde.nicht_zahler === true) {
                info += ' (NICHTZAHLER)';
            }
            li.textContent = info;
            li.addEventListener('click', () => {
                suchfeld.value = kunde.anzeigename || kunde.namefb;
                vorschlaegeListe.style.display = 'none';
            });
            vorschlaegeListe.appendChild(li);
        });
        vorschlaegeListe.style.display = 'block';
    } else {
        vorschlaegeListe.style.display = 'none';
    }
});

// Tab-Taste für NameFB prüfen und neuen Kunden speichern
suchfeld.addEventListener('keydown', async (event) => {
    if (event.key === 'Tab') {
        const eingegebenerNameFB = suchfeld.value.trim();
        if (eingegebenerNameFB.length === 0) return;
        // Prüfen, ob Vorschläge im Dropdown vorhanden sind
        const items = vorschlaegeListe.querySelectorAll('li');
        if (items.length > 0) {
            // Wenn Vorschläge vorhanden sind, keine Meldung anzeigen
            return;
        }
        // Prüfen, ob der NameFB bereits existiert (online oder offline)
        let existiert = false;
        if (navigator.onLine) {
            try {
                const { data, error } = await supabase
                    .from('kunden')
                    .select('namefb')
                    .eq('namefb', eingegebenerNameFB);
                if (!error && data && data.length > 0) existiert = true;
            } catch (e) {}
        } else {
            // Offline: im lokalen Cache suchen
            existiert = kundenCache.some(k => (k.namefb || '').toLowerCase() === eingegebenerNameFB.toLowerCase());
        }
        if (!existiert) {
            // Kunde existiert nicht, Meldung anzeigen
            const bestaetigung = confirm(`Kunde "${eingegebenerNameFB}" neu speichern?`);
            if (bestaetigung) {
                const originalName = eingegebenerNameFB; // mit Umlauten
                const namefb = originalName
                    .replace(/ä/g, "ae")
                    .replace(/ö/g, "oe")
                    .replace(/ü/g, "ue")
                    .replace(/ß/g, "ss");
                const neuerKunde = { namefb, anzeigename: originalName };
                if (navigator.onLine) {
                    // Direkt speichern
                    const { error: insertError } = await supabase
                        .from('kunden')
                        .insert([neuerKunde]);
                    if (insertError) {
                        console.error('Fehler beim Speichern des neuen Kunden:', insertError);
                    } else {
                        alert(`Kunde "${eingegebenerNameFB}" gespeichert.`);
                    }
                } else {
                    // Offline: in Queue speichern und in lokalen Cache aufnehmen (IndexedDB)
                    neueKundenOffline.push(neuerKunde);
                    await idbSet('neueKundenOffline', 'all', neueKundenOffline);
                    kundenCache.push(neuerKunde);
                    await idbSet('kundenCache', 'all', kundenCache);
                    alert(`Kunde "${eingegebenerNameFB}" wurde offline gespeichert und wird synchronisiert, sobald du wieder online bist.`);
                }
            } else {
                suchfeld.value = '';
            }
        }
    }
});

// Navigation im Dropdown mit Pfeiltasten und Übernahme mit Tab-Taste
suchfeld.addEventListener('keydown', (event) => {
    const items = vorschlaegeListe.querySelectorAll('li');
    if (items.length === 0) return;

    if (event.key === 'ArrowDown') {
        // Nach unten navigieren
        aktuelleAuswahlIndex = (aktuelleAuswahlIndex + 1) % items.length;
        items.forEach((item, i) => {
            item.classList.toggle('active', i === aktuelleAuswahlIndex);
        });
        event.preventDefault();
    } else if (event.key === 'ArrowUp') {
        // Nach oben navigieren
        aktuelleAuswahlIndex = (aktuelleAuswahlIndex - 1 + items.length) % items.length;
        items.forEach((item, i) => {
            item.classList.toggle('active', i === aktuelleAuswahlIndex);
        });
        event.preventDefault();
    } else if (event.key === 'Tab') {
        // Auswahl übernehmen
        if (aktuelleAuswahlIndex >= 0 && aktuelleAuswahlIndex < items.length) {
            suchfeld.value = items[aktuelleAuswahlIndex].textContent;
            vorschlaegeListe.style.display = 'none';
        }
    }
});

// Vorschläge ausblenden, wenn das Suchfeld den Fokus verliert
suchfeld.addEventListener('blur', () => {
    setTimeout(() => {
        vorschlaegeListe.style.display = 'none';
    }, 200);
});

// Funktion, um den ersten Buchstaben eines Strings groß zu schreiben
function korrigiereSchreibweise(text) {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// Funktion, um Artikel-Schreibweise zu korrigieren:
// - Erster Buchstabe groß, außer wenn das erste Wort ein Artikel ist (der, die, das, ...)
// - Nach "2x", "3x" usw. wird das nächste Wort groß geschrieben
// - Adjektive und Adverbien bleiben klein (Liste unten)
// - Wenn zwei Wörter: prüfen, ob das zweite Wort groß geschrieben werden muss (z.B. Substantiv)
function korrigiereArtikelSchreibweise(text) {
    if (!text) return '';
    const artikelWoerter = [
        'der', 'die', 'das', 'ein', 'eine', 'einer', 'eines', 'einem', 'einen',
        'dem', 'den', 'des', 'zur', 'zum', 'im', 'am', 'vom', 'auf', 'aus', 'mit', 'an'
    ];
    // Häufige Adjektive und Adverbien, die klein bleiben sollen
    const adjektiveAdverbien = [
        'kurze', 'kurzer', 'kurzes', 'kurzen', 'kurzem', 'kurz',
        'lange', 'langer', 'langes', 'langen', 'langem', 'lang',
        'schöne', 'schöner', 'schönes', 'schönen', 'schönem', 'schön',
        'neue', 'neuer', 'neues', 'neuen', 'neuem', 'neu',
        'alte', 'alter', 'altes', 'alten', 'altem', 'alt',
        'dicke', 'dicker', 'dickes', 'dicken', 'dickem', 'dick',
        'dünne', 'dünner', 'dünnes', 'dünnen', 'dünnem', 'dünn',
        'bunte', 'bunter', 'buntes', 'bunten', 'buntem', 'bunt',
        'weiße', 'weißer', 'weißes', 'weißen', 'weißem', 'weiß',
        'schwarze', 'schwarzer', 'schwarzes', 'schwarzen', 'schwarzem', 'schwarz',
        'blaue', 'blauer', 'blaues', 'blauen', 'blauem', 'blau',
        'rote', 'roter', 'rotes', 'roten', 'rotem', 'rot',
        'grüne', 'grüner', 'grünes', 'grünen', 'grünem', 'grün',
        'gelbe', 'gelber', 'gelbes', 'gelben', 'gelbem', 'gelb',
        'besser', 'bessere', 'besseres', 'besseren', 'besserem',
        'kleine', 'kleiner', 'kleines', 'kleinen', 'kleinem', 'klein',
        'große', 'großer', 'großes', 'großen', 'großem', 'groß',
        'doppelt', 'einfach', 'sehr', 'ganz', 'besonders', 'etwas', 'wenig', 'viel', 'mehr', 'weniger'
    ];
    const teile = text.trim().split(' ');
    let result = [];
    let nachX = false;

    for (let i = 0; i < teile.length; i++) {
        let wort = teile[i];
        // "2x", "3x" usw. bleibt wie eingegeben, danach nächstes Wort groß
        if (/^\d+x$/i.test(wort)) {
            result.push(wort);
            nachX = true;
            continue;
        }
        // Wenn erstes Wort ein Artikel ist, klein lassen
        if (i === 0 && artikelWoerter.includes(wort.toLowerCase())) {
            result.push(wort.toLowerCase());
            continue;
        }
        // Nach "2x" oder "3x" usw. das nächste Wort groß, außer es ist Adjektiv/Adverb
        if (nachX) {
            if (adjektiveAdverbien.includes(wort.toLowerCase())) {
                result.push(wort.toLowerCase());
            } else {
                result.push(wort.charAt(0).toUpperCase() + wort.slice(1));
            }
            nachX = false;
            continue;
        }
        // Adjektive/Adverbien immer klein
        if (adjektiveAdverbien.includes(wort.toLowerCase())) {
            result.push(wort.toLowerCase());
        } else if (i === 0) {
            result.push(wort.charAt(0).toUpperCase() + wort.slice(1));
        } else if (teile.length === 2 && i === 1) {
            // Wenn genau zwei Wörter und das zweite kein Adjektiv/Adverb ist, dann groß
            result.push(wort.charAt(0).toUpperCase() + wort.slice(1));
        } else {
            result.push(wort);
        }
    }
    return result.join(' ');
}

// Verkauf speichern und in die Tabelle einfügen
verkaufForm.addEventListener('keydown', async (event) => {
    if (event.key === 'Tab' && event.target.id === 'preis_kommission') {
        event.preventDefault(); // Standard-Tab-Verhalten verhindern

        const datum = document.getElementById('datum').value; // Datum bleibt unverändert
        const namefb = document.getElementById('kundensuche').value;
        const preis = document.getElementById('preis').value;
        const artikel = korrigiereArtikelSchreibweise(document.getElementById('artikel').value); // Schreibweise korrigieren
        const kommissionsnummer = document.getElementById('kommissionsnummer').value || '-'; // Optional

        // NEU: Wenn kein Wert eingegeben wurde, 0.00 speichern
        let preisKommission = document.getElementById('preis_kommission').value;
        if (preisKommission === '' || preisKommission === null) {
            preisKommission = '0.00';
            document.getElementById('preis_kommission').value = '0.00';
        }

        console.log('Preis:', preis, 'Preis Kommission:', preisKommission);

        const row = document.createElement('tr');
        // Beim Hinzufügen einer neuen Zeile:
        let datumDE = datum;
        if (/^\d{4}-\d{2}-\d{2}$/.test(datum)) {
            const [y, m, d] = datum.split('-');
            datumDE = `${d}.${m}.${y}`;
        }
        row.innerHTML = `
            <td>${datumDE}</td>
            <td>${namefb}</td>
            <td>${preis}</td>
            <td>${artikel}</td> <!-- Artikel mit korrigierter Schreibweise -->
            <td>${kommissionsnummer}</td>
            <td>${preisKommission}</td>
            <td><button class="btn btn-danger btn-sm loesch-button">X</button></td>
        `;
        verkaufTabelle.prepend(row); // Zeile oben in der Tabelle einfügen
        aktualisiereAnzahlVerkaeufe(); // Anzahl der Verkäufe aktualisieren

        speichereTabelle(); // Tabelle im localStorage speichern

        // Letzten NameFB übernehmen und Preisfeld aktivieren
        document.getElementById('kundensuche').value = namefb; // Letzter NameFB bleibt im Feld
        document.getElementById('preis').focus(); // Fokus auf das Preisfeld setzen

        // Formular zurücksetzen, aber Datum und NameFB beibehalten
        verkaufForm.reset();
        document.getElementById('datum').value = datum; // Datum bleibt unverändert
        document.getElementById('kundensuche').value = namefb; // NameFB erneut setzen

        // Nach dem Hinzufügen einer neuen Zeile:
        const aktuellerNamefb = document.getElementById('kundensuche').value;

        // Supabase-Abfrage, um den Anzeigenamen zu holen
        const { data, error } = await supabase
            .from('kunden')
            .select('anzeigename')
            .eq('namefb', aktuellerNamefb)
            .single();

        if (data && data.anzeigename) {
            // Die zuletzt hinzugefügte Zeile ist ganz oben (prepend)
            const ersteZeile = verkaufTabelle.querySelector('tr');
            if (ersteZeile) {
                // Setze den Anzeigenamen in die zweite Spalte (NameFB)
                ersteZeile.children[1].textContent = data.anzeigename;
            }
        }
    }
});

// Löschbutton-Funktionalität
verkaufTabelle.addEventListener('click', (event) => {
    if (event.target.classList.contains('loesch-button')) {
        const row = event.target.closest('tr');
        row.remove(); // Zeile aus der Tabelle entfernen
        speichereTabelle(); // Tabelle im localStorage aktualisieren
        aktualisiereAnzahlVerkaeufe(); // Anzahl der Verkäufe aktualisieren
    }
});

// Tabelle im localStorage speichern
function speichereTabelle() {
    const daten = [];
    verkaufTabelle.querySelectorAll('tr').forEach((row) => {
        const zellen = row.querySelectorAll('td');
        if (zellen.length > 0) {
            daten.push({
                datum: zellen[0].textContent,
                namefb: zellen[1].dataset.namefb || zellen[1].textContent,
                preis: zellen[2].textContent,
                artikel: zellen[3].textContent,
                kommissionsnummer: zellen[4].textContent,
                preisKommission: zellen[5].textContent,
            });
        }
    });
    localStorage.setItem('verkaufDaten', JSON.stringify(daten));
}

// Tabelle aus dem localStorage laden
function ladeTabelle() {
    const daten = JSON.parse(localStorage.getItem('verkaufDaten')) || [];
    daten.forEach((eintrag) => {
        const row = document.createElement('tr');
        // Datum ins deutsche Format umwandeln
        let datumDE = eintrag.datum;
        if (/^\d{4}-\d{2}-\d{2}$/.test(datumDE)) {
            const [y, m, d] = datumDE.split('-');
            datumDE = `${d}.${m}.${y}`;
        }
        row.innerHTML = `
            <td>${datumDE}</td>
            <td>${eintrag.namefb}</td>
            <td>${eintrag.preis}</td>
            <td>${eintrag.artikel}</td>
            <td>${eintrag.kommissionsnummer}</td>
            <td>${eintrag.preisKommission}</td>
            <td><button class="btn btn-danger btn-sm loesch-button">X</button></td>
        `;
        verkaufTabelle.appendChild(row);
    });
    aktualisiereAnzahlVerkaeufe(); // Anzahl der Verkäufe aktualisieren
}

// Formularwerte im localStorage speichern
function speichereFormular() {
    const formularDaten = {
        datum: document.getElementById('datum').value, // Datum speichern
        namefb: document.getElementById('kundensuche').value, // NameFB speichern
    };
    localStorage.setItem('formularDaten', JSON.stringify(formularDaten));
}

// Formularwerte aus dem localStorage laden
function ladeFormular() {
    // Immer aktuelles Tagesdatum setzen, nicht das gespeicherte!
    document.getElementById('datum').value = new Date().toISOString().split('T')[0];
    const formularDaten = JSON.parse(localStorage.getItem('formularDaten')) || {};
    document.getElementById('kundensuche').value = formularDaten.namefb || '';
    document.getElementById('preis').value = '';
    document.getElementById('artikel').value = '';
    document.getElementById('kommissionsnummer').value = '';
    document.getElementById('preis_kommission').value = '';
}

// Änderungen im Formular speichern
verkaufForm.addEventListener('input', speichereFormular);

// Datum speichern, wenn es geändert wird
document.getElementById('datum').addEventListener('change', speichereFormular);

// Tabelle editierbar machen
verkaufTabelle.addEventListener('dblclick', (event) => {
    const zelle = event.target;

    // Bearbeitung nur zulassen, wenn es sich nicht um den Löschbutton handelt
    if (zelle.tagName === 'BUTTON' || zelle.classList.contains('loesch-button')) {
        return; // Bearbeitung abbrechen, wenn der Löschbutton angeklickt wurde
    }

    const spaltenIndex = zelle.cellIndex;

    // Spaltenzuordnung (z. B. 1 = NameFB, 2 = Preis, etc.)
    if (spaltenIndex === 1) {
        macheZelleEditierbar(zelle, 'namefb'); // NameFB bearbeiten
    } else if (spaltenIndex === 2) {
        macheZelleEditierbar(zelle, 'preis'); // Preis bearbeiten
    } else if (spaltenIndex === 3) {
        macheZelleEditierbar(zelle, 'artikel'); // Artikel bearbeiten
    } else if (spaltenIndex === 4) {
        macheZelleEditierbar(zelle, 'kommissionsnummer'); // Kommissionsnummer bearbeiten
    } else if (spaltenIndex === 5) {
        macheZelleEditierbar(zelle, 'preis_kommission'); // Preis Kommission bearbeiten
    }
});

// Funktion zum Bearbeiten einer Zelle
function macheZelleEditierbar(zelle, feldName) {
    zelle.innerHTML = ''; // Zelle leeren, damit der Inhalt gelöscht wird

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control form-control-sm';

    // Autovervollständigung für namefb beim Bearbeiten
    if (feldName === 'namefb') {
        const vorschlaegeDropdown = document.createElement('ul');
        vorschlaegeDropdown.className = 'list-group position-absolute';
        vorschlaegeDropdown.style.zIndex = '1000';
        vorschlaegeDropdown.style.width = '100%';
        vorschlaegeDropdown.style.display = 'none';
        zelle.style.position = 'relative';
        zelle.appendChild(vorschlaegeDropdown);

        let aktuelleAuswahlIndexEdit = -1;

        input.addEventListener('input', async () => {
            const suchbegriff = input.value.trim();
            if (suchbegriff.length === 0) {
                vorschlaegeDropdown.style.display = 'none';
                vorschlaegeDropdown.innerHTML = '';
                return;
            }
            const { data, error } = await supabase
                .from('kunden')
                .select('namefb, anzeigename')
                .ilike('anzeigename', `%${suchbegriff}%`);
            vorschlaegeDropdown.innerHTML = '';
            aktuelleAuswahlIndexEdit = -1;
            if (data && data.length > 0) {
                data.forEach((kunde, index) => {
                    const li = document.createElement('li');
                    li.className = 'list-group-item list-group-item-action';
                    li.textContent = kunde.anzeigename || kunde.namefb; // Anzeigename anzeigen
                    li.dataset.namefb = kunde.namefb; // namefb als Attribut speichern
                    li.dataset.anzeigename = kunde.anzeigename || kunde.namefb; // anzeigename als Attribut speichern
                    li.addEventListener('mousedown', () => {
                        input.value = kunde.anzeigename || kunde.namefb; // Anzeigename ins Input
                        input.dataset.namefb = kunde.namefb; // namefb im Input speichern
                        input.dataset.anzeigename = kunde.anzeigename || kunde.namefb; // anzeigename im Input speichern
                        vorschlaegeDropdown.style.display = 'none';
                    });
                    vorschlaegeDropdown.appendChild(li);
                });
                vorschlaegeDropdown.style.display = 'block';
            } else {
                vorschlaegeDropdown.style.display = 'none';
            }
        });

        input.addEventListener('keydown', (event) => {
            const items = vorschlaegeDropdown.querySelectorAll('li');
            if (items.length === 0) return;

            if (event.key === 'ArrowDown') {
                aktuelleAuswahlIndexEdit = (aktuelleAuswahlIndexEdit + 1) % items.length;
                items.forEach((item, i) => {
                    item.classList.toggle('active', i === aktuelleAuswahlIndexEdit);
                });
                event.preventDefault();
            } else if (event.key === 'ArrowUp') {
                aktuelleAuswahlIndexEdit = (aktuelleAuswahlIndexEdit - 1 + items.length) % items.length;
                items.forEach((item, i) => {
                    item.classList.toggle('active', i === aktuelleAuswahlIndexEdit);
                });
                event.preventDefault();
            } else if (event.key === 'Tab' || event.key === 'Enter') {
                if (aktuelleAuswahlIndexEdit >= 0 && aktuelleAuswahlIndexEdit < items.length) {
                    input.value = items[aktuelleAuswahlIndexEdit].textContent;
                    vorschlaegeDropdown.style.display = 'none';
                }
                // Zelle nach Übernahme deaktivieren (Wert übernehmen)
    setTimeout(() => {
        zelle.textContent = input.value.trim();
    }, 0);
    // Kein preventDefault, damit Tab/Enter weiter funktioniert!
                    }
                });

                input.addEventListener('blur', () => {
                    setTimeout(() => {
                        vorschlaegeDropdown.style.display = 'none';
                        // Anzeigename anzeigen, aber namefb als Attribut speichern
                        const anzeigename = input.dataset.anzeigename || input.value.trim();
                        zelle.textContent = anzeigename;
                        if (input.dataset.namefb) {
                            zelle.dataset.namefb = input.dataset.namefb;
                        } else {
                            zelle.dataset.namefb = anzeigename;
                        }
                    }, 200);
                });
            } else {
                input.addEventListener('blur', () => {
                    let neuerWert = input.value.trim();
                    // Bei Artikel Schreibweise korrigieren
                    if (feldName === 'artikel') {
                        neuerWert = korrigiereArtikelSchreibweise(neuerWert);
                    }
                    zelle.textContent = neuerWert;
                    aktualisiereAnzahlVerkaeufe(); // <-- Summe und Anzahl nach Bearbeitung aktualisieren
                });
            }

            zelle.appendChild(input);
            input.focus(); // Fokus auf das Eingabefeld setzen
        }

        // Funktion zur Aktualisierung der Anzahl der Verkäufe und der Summe der Preise
        function aktualisiereAnzahlVerkaeufe() {
            const rows = verkaufTabelle.querySelectorAll('tr');
            document.getElementById('anzahl-verkaeufe').textContent = rows.length;

            // Summe der Preise berechnen
            let summe = 0;
            rows.forEach(row => {
                const preisZelle = row.querySelectorAll('td')[2];
                if (preisZelle) {
                    // Komma durch Punkt ersetzen, falls nötig, und in Zahl umwandeln
                    const preis = parseFloat(preisZelle.textContent.replace(',', '.').replace('€', '').replace(/\s/g, ''));
                    if (!isNaN(preis)) {
                        summe += preis;
                    }
                }
            });
            // Summe im gewünschten Format anzeigen
            document.getElementById('summe-preise').textContent = summe.toFixed(2).replace('.', ',') + ' €';
        }

        // Seite initialisieren
        document.addEventListener('DOMContentLoaded', () => {
            // Aktuelles Datum in der Datumsauswahl voreinstellen
            const datumFeld = document.getElementById('datum');
            if (datumFeld) {
                datumFeld.value = new Date().toISOString().split('T')[0];
            }
            ladeTabelle(); // Tabelle laden
            ladeFormular(); // Formular laden
        });

        function formatNumber(value) {
            return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(value);
        }

        // Beispiel: Hinzufügen eines neuen Verkaufs
        function addVerkauf(datum, nameFB, preis, artikel, kommissionsnummer, preisKommission) {
            const tabelle = document.getElementById('verkauf-tabelle');
            const neueZeile = document.createElement('tr');

            neueZeile.innerHTML = `
                <td>${datum}</td>
                <td>${nameFB}</td>
                <td>${formatNumber(preis)}</td>
                <td>${artikel}</td>
                <td>${kommissionsnummer}</td>
                <td>${formatNumber(preisKommission)}</td>
                <td>
                    <button class="btn btn-danger btn-sm">Löschen</button>
                </td>
            `;

            tabelle.appendChild(neueZeile);
        }

        // Tab-Verhalten für Preis und Artikel: Tab nur erlauben, wenn ein Wert eingegeben wurde
document.getElementById('preis').addEventListener('keydown', function(event) {
    if (event.key === 'Tab' && this.value.trim() === '') {
        event.preventDefault();
    }
});
document.getElementById('artikel').addEventListener('keydown', function(event) {
    if (event.key === 'Tab' && this.value.trim() === '') {
        event.preventDefault();
    }
});

// Hilfsfunktion: Wandelt "27.05.2025" nach "2025-05-27" um
function toISODate(datumDE) {
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(datumDE)) {
        const [d, m, y] = datumDE.split('.');
        return `${y}-${m}-${d}`;
    }
    return datumDE; // falls schon im ISO-Format
}

// Speichern-Button-Funktionalität
document.querySelector('button[form="verkauf-form"]').addEventListener('click', async (event) => {
    event.preventDefault(); // Standardverhalten verhindern

    const datenVerkauf = [];
    verkaufTabelle.querySelectorAll('tr').forEach((row) => {
        const cells = row.querySelectorAll('td');
        if (cells.length > 0) {
            // Mengen-Logik: Prüfen, ob Artikel mit Zahl beginnt
            let artikelText = cells[3].textContent.trim();
            let menge = 1;
            const mengeMatch = artikelText.match(/^(\d+)\s*x?\s+(.+)$/i);
            if (mengeMatch) {
                menge = parseInt(mengeMatch[1], 10);
                artikelText = mengeMatch[2];
            }

            const eintrag = {
                datum: toISODate(cells[0].textContent.trim()),
                namefb: cells[1].textContent.trim(),
                preis: parseFloat(cells[2].textContent.trim()) || 0,
                artikel: artikelText,
                menge: menge,
                kommissionsnummer: cells[4].textContent.trim(),
                preis_kommission: (
                    cells[4].textContent.trim() !== '-' && cells[4].textContent.trim() !== '' &&
                    (cells[5].textContent.trim() === '' || parseFloat(cells[5].textContent.trim()) === 0)
                )
                    ? parseFloat(cells[2].textContent.trim()) || 0
                    : parseFloat(cells[5].textContent.trim()),
                erstellt_von: localStorage.getItem('username') || ''
            };
            datenVerkauf.push(eintrag);
        }
    });

    if (datenVerkauf.length === 0) {
        alert('Die Tabelle ist leer. Es gibt nichts zu speichern.');
        return;
    }

    let fehler = false;
    let meldung = '';
    try {
        if (datenVerkauf.length > 0) {
            const { error } = await supabase.from('verkauf').insert(datenVerkauf);
            if (error) {
                fehler = true;
                meldung += 'Fehler beim Speichern der Verkäufe in "verkauf". ';
                console.error('Fehler beim Speichern in verkauf:', error);
            }
        }
        if (fehler) {
            alert(meldung + 'Die Tabelle bleibt unverändert.');
        } else {
            alert('Daten erfolgreich gespeichert!');
            verkaufTabelle.innerHTML = ''; // Tabelle zurücksetzen
            document.getElementById('anzahl-verkaeufe').textContent = '0';
            document.getElementById('summe-preise').textContent = '0,00 €';
            localStorage.removeItem('verkaufDaten');
        }
    } catch (err) {
        console.error('Unerwarteter Fehler:', err);
        alert('Ein unerwarteter Fehler ist aufgetreten. Die Tabelle bleibt unverändert.');
    }
});

// Aktuelles Datum in der Datumsauswahl voreinstellen

// --- Offline-Queue für Verkäufe entfernt: Verkäufe werden nur im localStorage gehalten, solange nicht gespeichert ---

