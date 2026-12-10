// [GAMER-PWA-V1] Service worker do Presença Gamer
//  - Permite instalar o jogo no celular (Android/Chrome exige um service worker).
//  - Página: busca SEMPRE na rede primeiro (deploy novo aparece na hora);
//    sem internet, abre a última cópia guardada.
//  - NÃO intercepta nada de fora do site (Firebase, CDNs): dados de alunos
//    nunca passam por este cache (LGPD).
//  Ao publicar uma versão nova deste arquivo, troque VERSAO.
const VERSAO = 'presenca-gamer-v1';
const ARQUIVOS = [
    './',
    './manifest.webmanifest',
    './pwa.js',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
];

self.addEventListener('install', (ev) => {
    ev.waitUntil(
        caches.open(VERSAO)
            .then((c) => Promise.all(ARQUIVOS.map((u) => c.add(u).catch(() => null))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (ev) => {
    ev.waitUntil(
        caches.keys()
            .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (ev) => {
    const req = ev.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return; // Firebase e CDNs seguem direto

    // Página (index): rede primeiro, cópia guardada só se estiver sem internet
    if (req.mode === 'navigate') {
        ev.respondWith(
            fetch(req).then((res) => {
                if (res.ok && res.type === 'basic') {
                    const copia = res.clone();
                    caches.open(VERSAO).then((c) => c.put('./', copia));
                }
                return res;
            }).catch(() => caches.match('./').then((r) => r || Response.error()))
        );
        return;
    }

    // Ícones, manifesto, pwa.js: usa o guardado e atualiza em segundo plano
    ev.respondWith(
        caches.open(VERSAO).then((c) => c.match(req).then((guardado) => {
            const daRede = fetch(req).then((res) => {
                if (res.ok && res.type === 'basic') c.put(req, res.clone());
                return res;
            }).catch(() => guardado);
            return guardado || daRede;
        }))
    );
});
