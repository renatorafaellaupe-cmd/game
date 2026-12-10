// [GAMER-PWA-V1] Instalação do Presença Gamer no celular.
//  Arquivo separado de propósito: a CSP já libera 'self' em script-src,
//  então os hashes dos scripts internos do index não mudam.
(function () {
    'use strict';

    const CHAVE_ADIADO = 'pg_pwa_adiado_ate';
    const DIAS_ADIADO = 7;
    const ua = navigator.userAgent || '';
    const ehIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const ehAndroid = /Android/i.test(ua);
    const ehCelular = ehIOS || ehAndroid || /Mobi/i.test(ua) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);

    function jaInstalado() {
        return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    }
    function adiado() {
        try { return Number(localStorage.getItem(CHAVE_ADIADO) || 0) > Date.now(); } catch (e) { return false; }
    }
    function adiar() {
        try { localStorage.setItem(CHAVE_ADIADO, String(Date.now() + DIAS_ADIADO * 864e5)); } catch (e) { /* sem armazenamento */ }
    }

    // 1) Service worker (exigido pelo Android para oferecer "Instalar")
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function (e) {
                console.warn('[PWA] service worker não registrado:', e);
            });
        });
    }

    // 2) Aviso "Instalar" na tela de abertura (só no celular)
    let pedido = null; // evento beforeinstallprompt guardado

    function el(id) { return document.getElementById(id); }

    function mostrar(modo) {
        const caixa = el('pwaInstalar');
        if (!caixa || !ehCelular || jaInstalado() || adiado()) return;
        const texto = el('pwaTexto');
        const btn = el('pwaBtnInstalar');
        if (modo === 'prompt') {
            texto.textContent = 'Jogue direto da tela inicial do celular, como um aplicativo.';
            btn.hidden = false;
        } else if (modo === 'ios') {
            texto.innerHTML = 'Toque em <b>Compartilhar</b> <span aria-hidden="true">(□↑)</span> e depois em <b>Adicionar à Tela de Início</b>.';
            btn.hidden = true;
        } else {
            texto.innerHTML = 'Abra o menu <b>⋮</b> do navegador e toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.';
            btn.hidden = true;
        }
        caixa.hidden = false;
    }
    function esconder() { const c = el('pwaInstalar'); if (c) c.hidden = true; }

    window.addEventListener('beforeinstallprompt', function (ev) {
        ev.preventDefault();
        pedido = ev;
        mostrar('prompt');
    });

    window.addEventListener('appinstalled', function () {
        pedido = null;
        esconder();
    });

    document.addEventListener('DOMContentLoaded', function () {
        const btn = el('pwaBtnInstalar');
        const fechar = el('pwaBtnFechar');
        if (btn) btn.addEventListener('click', function () {
            if (!pedido) return;
            pedido.prompt();
            pedido.userChoice.then(function (r) {
                if (r && r.outcome === 'accepted') esconder();
                pedido = null;
            }).catch(function () { pedido = null; });
        });
        if (fechar) fechar.addEventListener('click', function () { adiar(); esconder(); });

        if (ehIOS) {
            mostrar('ios');
        } else if (ehAndroid) {
            // Navegadores sem o botão automático (Firefox etc.): mostra o caminho pelo menu
            setTimeout(function () { if (!pedido) mostrar('menu'); }, 4000);
        }
    });
})();
