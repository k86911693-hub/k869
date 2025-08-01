
import { supabase } from './supabase.js';

// IndexedDB öffnen/initialisieren
function openDB() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open('pwa-db', 2);
        req.onupgradeneeded = function(e) {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('kunden')) db.createObjectStore('kunden', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('verkauf')) db.createObjectStore('verkauf', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('bezahlt')) db.createObjectStore('bezahlt', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('storno')) db.createObjectStore('storno', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('stuebchen_verkauf')) db.createObjectStore('stuebchen_verkauf', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('gutschrift')) db.createObjectStore('gutschrift', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('kommissionen')) db.createObjectStore('kommissionen', { keyPath: 'id' });
        };
        req.onsuccess = function(e) { resolve(e.target.result); };
        req.onerror = function(e) { reject(e.target.error); };
    });
}

// Synchronisiere beliebige Tabelle in IndexedDB
export async function syncTableToIndexedDB(table) {
    if (!navigator.onLine) return;
    let allRows = [];
    let from = 0;
    const pageSize = 1000;
    while (true) {
        const { data, error } = await supabase
            .from(table)
            .select('*')
            .range(from, from + pageSize - 1);
        if (error) {
            console.error('Fehler beim Sync von', table, error);
            break;
        }
        if (data && data.length > 0) {
            allRows = allRows.concat(data);
            if (data.length < pageSize) break;
            from += pageSize;
        } else {
            break;
        }
    }
    if (allRows.length > 0) {
        const db = await openDB();
        const tx = db.transaction(table, 'readwrite');
        const store = tx.objectStore(table);
        await store.clear();
        for (const row of allRows) await store.put(row);
        await tx.done;
        db.close();
    }
}

// Synchronisiere Kunden explizit (Komfortfunktion)
export async function syncKundenCacheToIndexedDB() {
    await syncTableToIndexedDB('kunden');
}
