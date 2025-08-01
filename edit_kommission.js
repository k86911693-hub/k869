// Supabase muss vorher im HTML eingebunden und initialisiert sein!

const urlParams = new URLSearchParams(window.location.search);
const kommissionsnummer = urlParams.get('nummer') || urlParams.get('kommissionsnummer');

const form = document.getElementById('edit-kommission-form');
const feldKommissionsnummer = document.getElementById('kommissionsnummer');
const feldName = document.getElementById('name');
const feldNachname = document.getElementById('nachname');
const feldStrasse = document.getElementById('straße');
const feldHausnummer = document.getElementById('hausnummer');
const feldPLZ = document.getElementById('postleitzahl');
const feldOrt = document.getElementById('ort');
const feldTelefon = document.getElementById('telefonnummer');
const feldEmail = document.getElementById('email');
const feldProzentsatz = document.getElementById('prozentsatz');
const feldInfo = document.getElementById('info');

// Daten beim Laden holen
document.addEventListener('DOMContentLoaded', () => {
    if (kommissionsnummer) {
        ladeKommission(kommissionsnummer);
    }
});

async function ladeKommission(nummer) {
    const { data, error } = await supabase
        .from('kommissionen')
        .select('*')
        .eq('kommissionsnummer', nummer)
        .single();

    if (error || !data) {
        alert('Kommission nicht gefunden!');
        return;
    }

    feldKommissionsnummer.value = data.kommissionsnummer ?? '';
    feldName.value = data.name ?? '';
    feldNachname.value = data.nachname ?? '';
    feldStrasse.value = data.straße ?? '';
    feldHausnummer.value = data.hausnummer ?? '';
    feldPLZ.value = data.postleitzahl ?? '';
    feldOrt.value = data.ort ?? '';
    feldTelefon.value = data.telefonnummer ?? '';
    feldEmail.value = data.email ?? '';
    feldProzentsatz.value = data.prozentsatz ?? '';
    feldInfo.value = data.info ?? '';
}

// Speichern-Handler
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const neueNummer = feldKommissionsnummer.value.trim();

    const { error } = await supabase
        .from('kommissionen')
        .update({
            kommissionsnummer: neueNummer,
            name: feldName.value.trim(),
            nachname: feldNachname.value.trim(),
            straße: feldStrasse.value.trim(),
            hausnummer: feldHausnummer.value.trim(),
            postleitzahl: feldPLZ.value.trim(),
            ort: feldOrt.value.trim(),
            telefonnummer: feldTelefon.value.trim(),
            email: feldEmail.value.trim(),
            prozentsatz: feldProzentsatz.value ? Number(feldProzentsatz.value) : null,
            info: feldInfo.value.trim()
        })
        .eq('kommissionsnummer', kommissionsnummer);

    if (error) {
        alert('Fehler beim Speichern!');
        return;
    }

    alert('Kommission gespeichert!');
    window.location.href = 'kommission.html';
});

// Button und Modal für Kommissionsabschlüsse einfügen
function createAbschlussButton() {
    const btn = document.createElement('button');
    btn.textContent = 'Abschlüsse anzeigen';
    btn.className = 'btn btn-info mb-3';
    btn.type = 'button';
    btn.onclick = async () => {
        if (!kommissionsnummer) return alert('Keine Kommissionsnummer!');
        const { data, error } = await supabase
            .from('abschluss_kommission')
            .select('*')
            .eq('kommissionsnummer', kommissionsnummer)
            .order('datum', { ascending: false });
        if (error || !data || data.length === 0) {
            alert('Keine Abschlüsse gefunden!');
            return;
        }
        showAbschlussListe(data);
    };
    form.parentNode.insertBefore(btn, form);
}

function showAbschlussListe(abschluesse) {
    let list = document.getElementById('abschluss-liste');
    if (!list) {
        list = document.createElement('div');
        list.id = 'abschluss-liste';
        list.style.marginBottom = '1em';
        form.parentNode.insertBefore(list, form);
    }
    list.innerHTML = '<b>Kommissionsabschlüsse:</b><ul style="list-style:none;padding-left:0;">' +
        abschluesse.map(a => `<li><a href="#" class="abschluss-link" data-id="${a.id}">${a.rechnungsnummer} (${a.datum})</a></li>`).join('') + '</ul>';
    list.querySelectorAll('.abschluss-link').forEach(link => {
        link.onclick = (e) => {
            e.preventDefault();
            const abschluss = abschluesse.find(a => a.id == link.dataset.id);
            if (abschluss) showAbschlussPopup(abschluss);
        };
    });
}

function showAbschlussPopup(abschluss) {
    let modal = document.getElementById('abschluss-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'abschluss-modal';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100vw';
        modal.style.height = '100vh';
        modal.style.background = 'rgba(0,0,0,0.5)';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.zIndex = '9999';
        document.body.appendChild(modal);
    }
    modal.innerHTML = `<div style="background:#fff;color:#222;padding:2em;border-radius:10px;min-width:300px;max-width:90vw;max-height:90vh;overflow:auto;">
        <h4>Kommissionsabschluss</h4>
        <b>Rechnungsnummer:</b> ${abschluss.rechnungsnummer}<br>
        <b>Datum:</b> ${abschluss.datum}<br>
        <b>Brutto:</b> ${abschluss.brutto} €<br>
        <b>Prozentsatz:</b> ${abschluss.prozentsatz} %<br>
        <b>Abzug:</b> ${(abschluss.brutto * abschluss.prozentsatz / 100).toFixed(2)} €<br>
        <b>Netto:</b> ${abschluss.gesamtbetrag} €<br>
        <b>Status:</b> ${abschluss.status || ''}<br>
        <button id="abschluss-modal-close" class="btn btn-secondary mt-3">Schließen</button>
    </div>`;
    document.getElementById('abschluss-modal-close').onclick = () => modal.remove();
}

// Button beim Laden einfügen
if (form) createAbschlussButton();

