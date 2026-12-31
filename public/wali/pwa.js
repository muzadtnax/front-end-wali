(() => {
    const isStandalone = () =>
        window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        });
    }

    if (isStandalone()) return;

    let deferredPrompt = null;

    const isLoggedIn = Boolean(document.querySelector('nav'))
        && Boolean(sessionStorage.getItem('wali-api-token'));
    const downloadIcon = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = `pwa-install-button${isLoggedIn ? ' pwa-install-button--fab' : ''}`;
    button.setAttribute('aria-label', 'Pasang aplikasi Portal Wali Santri');
    button.title = 'Pasang aplikasi Wali Santri';
    button.innerHTML = isLoggedIn
        ? downloadIcon
        : `${downloadIcon}<span>Pasang Aplikasi Wali</span>`;

    document.body.appendChild(button);

    function showButton() {
        button.classList.add('is-visible');
    }

    function hideButton() {
        button.classList.remove('is-visible');
    }

    setTimeout(() => {
        if (!isStandalone()) showButton();
    }, 1200);

    function showInstructions() {
        if (document.querySelector('.pwa-install-modal')) return;

        const modal = document.createElement('div');
        modal.className = 'pwa-install-modal';
        modal.innerHTML = `
            <div class="pwa-install-dialog" role="dialog" aria-modal="true" aria-labelledby="pwa-install-title">
                <h3 id="pwa-install-title">Pasang Aplikasi Wali</h3>
                <p>Ikuti langkah berikut agar aplikasi bisa dibuka dari layar utama HP:</p>
                <ul>
                    <li><b>Android Chrome:</b> buka menu (titik tiga) lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".</li>
                    <li><b>iPhone Safari:</b> ketuk tombol Bagikan lalu pilih "Tambahkan ke Layar Utama".</li>
                    <li><b>Desktop:</b> klik ikon instal di address bar browser.</li>
                </ul>
                <button type="button" class="pwa-install-close">Tutup</button>
            </div>`;

        document.body.appendChild(modal);

        modal.addEventListener('click', (event) => {
            if (event.target === modal || event.target.classList.contains('pwa-install-close')) {
                modal.remove();
            }
        });
    }

    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        deferredPrompt = event;
        showButton();
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideButton();
    });

    button.addEventListener('click', async () => {
        if (deferredPrompt) {
            const promptEvent = deferredPrompt;
            deferredPrompt = null;
            promptEvent.prompt();

            try {
                const choice = await promptEvent.userChoice;
                if (choice.outcome === 'accepted') {
                    hideButton();
                }
            } catch {
                showInstructions();
            }
            return;
        }

        if (isStandalone()) {
            hideButton();
            return;
        }

        showInstructions();
    });
})();
