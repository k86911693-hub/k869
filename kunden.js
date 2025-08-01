// kunden.js
import { supabase } from './supabase.js';

async function ladeGesamtKundenAnzahl() {
  const { count, error } = await supabase
    .from('kunden')
    .select('*', { count: 'exact', head: true });
  if (!error) {
    document.getElementById('gesamt-kunden').textContent = count;
  }
}

async function ladeKunden() {
  const { data, error } = await supabase
    .from('kunden')
    .select('*')
    .neq('nicht_zahler', true);
  if (error) {
    console.error(error);
    return;
  }

  const tbody = document.querySelector('tbody');
  const bearbeitenKundenElement = document.getElementById('bearbeiten-kunden');

  tbody.innerHTML = '';
  bearbeitenKundenElement.textContent = data.length;

  data.forEach(kunde => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${kunde.kundennummer}</td>
      <td>${kunde.anzeigename || kunde.namefb || '-'}</td>
      <td>${kunde.name || '-'}</td>
      <td>${kunde.nachname || '-'}</td>
      <td><a href="edit_kunde.html?kundennummer=${kunde.kundennummer}" class="btn btn-warning btn-sm">Bearbeiten</a></td>
    `;
    tbody.appendChild(row);
  });
}

function setupSuche() {
  const suchfeld = document.getElementById('kundensuche');
  const vorschlaegeListe = document.getElementById('vorschlaege');
  let aktuelleAuswahlIndex = -1;

  suchfeld.addEventListener('input', async () => {
    const suchbegriff = suchfeld.value.trim();
    if (suchbegriff === '') {
      vorschlaegeListe.style.display = 'none';
      return;
    }

    const { data, error } = await supabase
      .from('kunden')
      .select('kundennummer, anzeigename, name, nachname')
      .or(`anzeigename.ilike.%${suchbegriff}%,name.ilike.%${suchbegriff}%,nachname.ilike.%${suchbegriff}%`)
      .neq('nicht_zahler', true);

    if (error) return console.error(error);

    vorschlaegeListe.innerHTML = '';
    aktuelleAuswahlIndex = -1;

    data.forEach((kunde) => {
      const li = document.createElement('li');
      li.className = 'list-group-item list-group-item-action';
      li.textContent = kunde.anzeigename || kunde.name || kunde.nachname || '-';
      li.dataset.kundennummer = kunde.kundennummer;
      li.addEventListener('click', () => {
        window.location.href = `kunde_detail.html?kundennummer=${kunde.kundennummer}`;
      });
      vorschlaegeListe.appendChild(li);
    });

    vorschlaegeListe.style.display = data.length > 0 ? 'block' : 'none';
  });

  suchfeld.addEventListener('keydown', (event) => {
    const items = vorschlaegeListe.querySelectorAll('li');
    if (items.length === 0) return;

    if (event.key === 'ArrowDown') {
      aktuelleAuswahlIndex = (aktuelleAuswahlIndex + 1) % items.length;
      items.forEach((item, i) => item.classList.toggle('active', i === aktuelleAuswahlIndex));
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      aktuelleAuswahlIndex = (aktuelleAuswahlIndex - 1 + items.length) % items.length;
      items.forEach((item, i) => item.classList.toggle('active', i === aktuelleAuswahlIndex));
      event.preventDefault();
    } else if (event.key === 'Enter' && aktuelleAuswahlIndex >= 0) {
      const selectedItem = items[aktuelleAuswahlIndex];
      const kundennummer = selectedItem.dataset.kundennummer;
      window.location.href = `kunde_detail.html?kundennummer=${kundennummer}`;
    }
  });

  suchfeld.addEventListener('blur', () => {
    setTimeout(() => (vorschlaegeListe.style.display = 'none'), 200);
  });
}

ladeGesamtKundenAnzahl();
ladeKunden();
setupSuche();
