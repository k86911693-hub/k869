// Online/Offline-Indikator für Zwerg&Muppi PWA
export function updateOnlineIndicator(targetId = 'online-indicator') {
    const el = document.getElementById(targetId);
    if (!el) return;
    if (navigator.onLine) {
        el.innerHTML = '<span style="color:#7fff7f;font-weight:bold;"><i class="fa fa-wifi"></i> Online</span>';
    } else {
        el.innerHTML = '<span style="color:#ff7675;font-weight:bold;"><i class="fa fa-plug"></i> Offline</span>';
    }
}

export function registerOnlineIndicator(targetId = 'online-indicator') {
    function handler() { updateOnlineIndicator(targetId); }
    window.addEventListener('online', handler);
    window.addEventListener('offline', handler);
    handler();
}
