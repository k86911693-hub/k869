import { supabase } from './supabase.js';

document.addEventListener('DOMContentLoaded', ladeStuebchen);

function formatDateDE(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  // Tag und Monat immer zweistellig
  const tag = String(d.getDate()).padStart(2, '0');
  const monat = String(d.getMonth() + 1).padStart(2, '0');
  const jahr = d.getFullYear();
  return `${tag}.${monat}.${jahr}`;
}

async function ladeStuebchen() {
    const { data, error } = await supabase
        .from('stuebchen_verkauf')
        .select('datum, preis, artikel, menge, id')
        .order('datum', { ascending: false });

    if (error) {
        alert('Fehler beim Laden der Daten!');
        return;
    }

    const tbody = document.querySelector('#stuebchen-tabelle tbody');
    tbody.innerHTML = '';

    data.forEach(eintrag => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${formatDateDE(eintrag.datum)}</td>
            <td>${formatCurrency(eintrag.preis)}</td>
            <td>${eintrag.artikel}</td>
            <td>${eintrag.menge}</td>
            <td><button class="btn-danger loesch-button" data-id="${eintrag.id}">Löschen</button></td>
        `;
        tbody.appendChild(tr);
    });

    // Alle Monate von Januar bis Dezember des aktuellen Jahres vorbereiten
    const now = new Date();
    const jahr = now.getFullYear();
    const monateDeutsch = [
        'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
        'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
    ];

    // Umsätze nach Monat initialisieren (alle Monate auf 0)
    const umsaetzeProMonat = {};
    for (let i = 0; i < 12; i++) {
        const monatKey = `${monateDeutsch[i]} ${jahr}`;
        umsaetzeProMonat[monatKey] = 0;
    }

    // Umsätze aus Daten eintragen
    data.forEach(row => {
        if (!row.datum) return;
        const date = new Date(row.datum);
        const monat = date.toLocaleString('de-DE', { month: 'long', year: 'numeric' });
        if (umsaetzeProMonat[monat] !== undefined) {
            umsaetzeProMonat[monat] += Number(row.preis) || 0;
        }
    });

    // Umsatz-Karte in die rechte Spalte einfügen
    let umsatzContainer = document.getElementById('umsatz-container');
    if (umsatzContainer) {
        // Karten für jeden Monat von Januar bis Dezember erzeugen
        let cardsHtml = '<div class="d-flex flex-wrap justify-content-center gap-3">';
        for (let i = 0; i < 12; i++) {
            const monatKey = `${monateDeutsch[i]} ${jahr}`;
            const betrag = umsaetzeProMonat[monatKey] || 0;
            // Monat und Jahr als Parameter für die Detailseite
            const monatParam = String(i + 1).padStart(2, '0');
            cardsHtml += `
                <a href="stuebchen_monat.html?monat=${monatParam}&jahr=${jahr}" style="text-decoration:none;">
                    <div class="card p-3 shadow mb-3" style="min-width:180px; background-color:#4b2560; color:#ffe066; cursor:pointer;">
                        <div class="fw-bold">${monatKey}</div>
                        <div style="font-size:1.3em;">${betrag.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}</div>
                    </div>
                </a>
            `;
        }
        cardsHtml += '</div>';

        umsatzContainer.innerHTML = `
            <div class="card p-3 shadow text-center" style="background-color:#4b2560;">
                <h5 class="mb-3" style="color:#ffe066;">Umsatz pro Monat (${jahr})</h5>
                ${cardsHtml}
            </div>
        `;
    }
}

// Funktion: Anzahl und Gesamtumsatz aus stuebchen_verkauf berechnen und anzeigen
async function berechneStuebchenVerkauf() {
  const { data, error } = await supabase
    .from('stuebchen_verkauf')
    .select('preis');

  if (error) {
    console.error('Fehler beim Abrufen:', error);
    document.getElementById('stuebchenErgebnis').innerHTML = 'Fehler beim Laden!';
    return;
  }

  const anzahl = data.length;
  const gesamtumsatz = data.reduce((sum, eintrag) => sum + (parseFloat(eintrag.preis) || 0), 0);

  document.getElementById('stuebchenErgebnis').innerHTML = `
    <p>Anzahl Verkäufe: <b>${anzahl}</b></p>
    <p>Gesamtumsatz: <b>${gesamtumsatz.toFixed(2)} €</b></p>
  `;
}

// Beim Laden der Seite berechnen
berechneStuebchenVerkauf();