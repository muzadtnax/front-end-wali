const state = {
    user: null,
    guardian: null,
    students: [],
    balances: [],
    transactions: [],
    withdrawalRequests: [],
    selectedStudentId: null,
    activeTab: 'home',
    topupMode: 'digital',
    topupFilter: 'all',
    confirmingLogout: false,
};

const navigationItems = [
    ['home', 'Beranda', 'home'],
    ['topup', 'Top Up', 'up'],
    ['tarik', 'Penarikan', 'down'],
    ['riw', 'Riwayat', 'history'],
    ['prof', 'Profil', 'user'],
];

const iconPaths = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
    up: '<path d="M12 19V5m-6 6l6-6 6 6"/>',
    down: '<path d="M12 5v14m-6-6l6 6 6-6"/>',
    history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
    logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
};

const statusStyles = {
    berhasil: ['success', 'Berhasil'],
    success: ['success', 'Berhasil'],
    pending: ['pending', 'Menunggu'],
    diproses: ['pending', 'Diproses'],
    disetujui: ['success', 'Disetujui'],
    gagal: ['failed', 'Gagal'],
    failed: ['failed', 'Gagal'],
    dibatalkan: ['rejected', 'Dibatalkan'],
    ditolak: ['rejected', 'Ditolak'],
};

const statusElement = document.querySelector('#api-status');
const statusText = document.querySelector('#api-status-text');
const loginLink = document.querySelector('#api-login-link');
const studentSelect = document.querySelector('#sel');
const messageElement = document.querySelector('#msg');
const mainElement = document.querySelector('#m');
const navElement = document.querySelector('#nav');

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => {
        const replacements = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        };
        return replacements[character];
    });
}

function icon(name) {
    return `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name]}</svg>`;
}

function formatRupiah(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return '—';
    return `Rp ${amount.toLocaleString('id-ID')}`;
}

function parseRupiahValue(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits ? Number(digits) : NaN;
}

function mediaUrl(path) {
    if (!path) return '';
    const base = (window.WALI_API_CONFIG?.apiBaseUrl || '').replace(/\/api\/?$/, '');
    return `${base}/${String(path).replace(/^\/+/, '')}`;
}

function displayValue(value) {
    return value === null || value === undefined || value === '' ? '—' : escapeHtml(value);
}

function formatDate(value) {
    if (!value) return 'Tanggal tidak tersedia';

    const date = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return escapeHtml(value);

    return escapeHtml(date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }));
}

function badge(status) {
    const value = String(status || '').toLowerCase();
    const [className, label] = statusStyles[value] || ['', status || 'Status tidak tersedia'];
    return `<span class="bd ${className}">${escapeHtml(label)}</span>`;
}

function setApiStatus(message, kind = 'error') {
    statusText.textContent = message;
    statusElement.className = `api-notice api-${kind}`;
    loginLink.hidden = kind === 'live';
}

function setMessage(message, kind = 'ok') {
    messageElement.textContent = message;
    messageElement.className = message ? (kind === 'error' ? 'msg err' : 'msg') : '';
}

function initials(name) {
    return String(name || 'W')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}

function studentTransactions(studentId) {
    return state.transactions.filter((transaction) => Number(transaction.santri_id) === Number(studentId));
}

function renderTransaction(transaction) {
    const kind = transaction.jenis === 'penarikan'
        ? 'Penarikan'
        : transaction.jenis === 'top_up'
            ? 'Top up'
            : transaction.jenis === 'transfer_manual'
                ? 'Transfer manual'
                : transaction.jenis;
    const method = transaction.metode || transaction.nama_gateway || '—';
    const isWithdrawal = transaction.jenis === 'penarikan';
    const iconName = isWithdrawal ? 'down' : 'up';
    const sign = isWithdrawal ? '−' : '+';

    return `
        <div class="row">
            <div class="tx">
                <i class="ci ${isWithdrawal ? 'ou' : ''}">${icon(iconName)}</i>
                <span>${escapeHtml(kind)}<small>${escapeHtml(method)} - ${formatDate(transaction.created_at)}</small></span>
            </div>
            <div class="transaction-value">
                ${sign}${formatRupiah(transaction.nominal)}<br>${badge(transaction.status)}
            </div>
        </div>`;
}

function renderTransactions(transactions) {
    if (transactions.length === 0) return '<small>Belum ada transaksi.</small>';
    return transactions.map(renderTransaction).join('');
}

function renderHome() {
    const student = state.students.find((item) => Number(item.id) === Number(state.selectedStudentId));
    if (!student) {
        return '<div class="c"><h3>Belum ada data santri</h3><p>Data santri dan saldo belum tersedia untuk akun ini.</p></div>';
    }

    const balance = state.balances.find((item) => Number(item.santri_id) === Number(student.id));
    const transactions = studentTransactions(student.id).slice(0, 3);
    const className = student.kelas ? `Kelas ${escapeHtml(student.kelas)}` : 'Kelas belum diatur';

    return `
        <div class="hero">
            <small>Saldo aktif ${escapeHtml(student.nama_santri)}</small>
            <b>${formatRupiah(balance?.saldo_aktif)}</b>
            <small>NIS ${displayValue(student.nis)} - ${className}</small>
        </div>
        <div class="qa">
            <button type="button" data-tab="topup">${icon('up')}Top Up</button>
            <button type="button" data-tab="tarik">${icon('down')}Penarikan</button>
            <button type="button" data-tab="riw">${icon('history')}Riwayat</button>
        </div>
        <div class="c">
            <h3>Limit jajan</h3>
            <div class="row"><span>Limit yang diatur</span><b>${formatRupiah(student.limit_jajan)}</b></div>
        </div>
        <div class="c">
            <h3>Transaksi terakhir</h3>
            ${renderTransactions(transactions)}
        </div>`;
}

function renderTopUpForm(student) {
    if (state.topupMode === 'manual') {
        return `
            <form id="topup-manual-form" class="topup-form" enctype="multipart/form-data">
                <label for="topup-manual-nominal">Nominal transfer</label>
                <input id="topup-manual-nominal" name="nominal" type="text" inputmode="numeric" pattern="[0-9.]+" data-rupiah autocomplete="off" maxlength="19" placeholder="Contoh: 100.000" required>
                <label for="topup-manual-proof">Bukti transfer</label>
                <input id="topup-manual-proof" name="bukti_transfer" type="file" accept="image/*,application/pdf" required>
                <p id="topup-proof-name" class="topup-hint">Format JPG, PNG, WEBP, atau PDF maksimal 4 MB.</p>
                <div id="topup-proof-preview" class="proof-preview" hidden></div>
                <label for="topup-manual-note">Catatan (opsional)</label>
                <input id="topup-manual-note" name="keterangan" type="text" maxlength="255" placeholder="Contoh: transfer BCA a.n. Muza">
                <button class="b" type="submit">Kirim Top Up Manual</button>
                <p class="topup-hint">Status pembayaran akan <b>pending</b> sampai admin memverifikasi bukti transfer.</p>
            </form>`;
    }

    return `
        <form id="topup-digital-form" class="topup-form">
            <label for="topup-digital-nominal">Nominal top up</label>
            <input id="topup-digital-nominal" name="nominal" type="text" inputmode="numeric" pattern="[0-9.]+" data-rupiah autocomplete="off" maxlength="19" placeholder="Contoh: 100.000" required>
            <label for="topup-digital-method">Metode pembayaran</label>
            <select id="topup-digital-method" name="metode" required>
                <option value="qris">QRIS</option>
                <option value="virtual_account">Virtual Account</option>
                <option value="ewallet">E-Wallet</option>
            </select>
            <button class="b" type="submit">Top Up Sekarang</button>
            <p class="topup-hint">Top up digital di aplikasi langsung menambah saldo ${escapeHtml(student.nama_santri)}.</p>
        </form>`;
}

function renderTopUpItem(transaction) {
    const isManual = transaction.jenis === 'transfer_manual';
    const proofLink = isManual && transaction.bukti_transfer
        ? `<a class="proof-link" href="${escapeHtml(mediaUrl(transaction.bukti_transfer))}" target="_blank" rel="noopener">Lihat bukti</a>`
        : '';
    const methodLabel = isManual
        ? (transaction.metode === 'transfer' ? 'Transfer manual' : displayValue(transaction.metode))
        : displayValue(transaction.metode || transaction.payment_method || transaction.nama_gateway || 'Digital');

    return `
        <div class="row">
            <div>
                <span>Top up ${isManual ? 'Manual' : 'Digital'}</span>
                <small>${methodLabel} - ${formatDate(transaction.created_at)} ${proofLink ? `- ${proofLink}` : ''}</small>
            </div>
            <div class="transaction-value">
                +${formatRupiah(transaction.nominal)}<br>${badge(transaction.status)}
            </div>
        </div>`;
}

function renderTopUp() {
    const student = state.students.find((item) => Number(item.id) === Number(state.selectedStudentId));
    if (!student) {
        return '<div class="c"><h3>Belum ada data santri</h3><p>Data santri belum tersedia untuk akun ini.</p></div>';
    }

    const balance = state.balances.find((item) => Number(item.santri_id) === Number(student.id));
    const topups = state.transactions
        .filter((transaction) => ['top_up', 'transfer_manual'].includes(transaction.jenis))
        .filter((transaction) => Number(transaction.santri_id) === Number(student.id));
    const filteredTopups = topups.filter((transaction) => {
        if (state.topupFilter === 'digital') return transaction.jenis === 'top_up';
        if (state.topupFilter === 'manual') return transaction.jenis === 'transfer_manual';
        return true;
    });
    const history = filteredTopups.length
        ? filteredTopups.map(renderTopUpItem).join('')
        : '<small>Belum ada riwayat top up untuk filter ini.</small>';

    return `
        <div class="c">
            <h3>Top Up Saldo ${escapeHtml(student.nama_santri)}</h3>
            <div class="row">
                <span>Saldo aktif</span>
                <b>${formatRupiah(balance?.saldo_aktif)}</b>
            </div>
            <div class="topup-tabs">
                <button type="button" data-topup-mode="digital" class="${state.topupMode === 'digital' ? 'on' : ''}">Digital Aplikasi</button>
                <button type="button" data-topup-mode="manual" class="${state.topupMode === 'manual' ? 'on' : ''}">Manual Transfer</button>
            </div>
            ${renderTopUpForm(student)}
        </div>
        <div class="c">
            <h3>Riwayat Top Up</h3>
            <select id="topup-filter" aria-label="Filter jenis top up">
                <option value="all" ${state.topupFilter === 'all' ? 'selected' : ''}>Semua transaksi</option>
                <option value="digital" ${state.topupFilter === 'digital' ? 'selected' : ''}>Digital (Aplikasi)</option>
                <option value="manual" ${state.topupFilter === 'manual' ? 'selected' : ''}>Manual (Bukti Transfer)</option>
            </select>
            ${history}
        </div>`;
}

const withdrawalMethodLabels = {
    manual: 'Tunai / Manual',
    bank: 'Transfer Bank',
    ewallet: 'E-Wallet',
};

const withdrawalDestinationPlaceholders = {
    bank: 'Contoh: BCA 1234567890 a.n. Muza',
    ewallet: 'Contoh: GoPay 08123456789 a.n. Muza',
};

function updateWithdrawDestinationField(method) {
    const field = document.querySelector('#withdraw-destination-field');
    const input = document.querySelector('#withdraw-destination');
    if (!field || !input) return;

    const needsDestination = method === 'bank' || method === 'ewallet';
    field.hidden = !needsDestination;
    input.required = needsDestination;

    if (needsDestination) {
        input.placeholder = withdrawalDestinationPlaceholders[method] || 'Detail tujuan';
    } else {
        input.value = '';
    }
}

function renderWithdrawalRow(item) {
    const meta = [
        withdrawalMethodLabels[item.metode] || displayValue(item.metode),
        displayValue(item.tujuan),
        formatDate(item.created_at),
    ].join(' - ');
    const adminNote = item.catatan_admin
        ? `<small>Catatan admin: ${escapeHtml(item.catatan_admin)}</small>`
        : '';

    return `
        <div class="row">
            <div>
                <span>${displayValue(item.nama_jenis || 'Penarikan')}</span>
                <small>${displayValue(item.deskripsi)}</small>
                <small>${meta}</small>
                ${adminNote}
            </div>
            <div class="transaction-value">-${formatRupiah(item.nominal)}<br>${badge(item.status)}</div>
        </div>`;
}

function renderWithdrawals() {
    const student = state.students.find((item) => Number(item.id) === Number(state.selectedStudentId));
    if (!student) {
        return '<div class="c"><h3>Belum ada data santri</h3><p>Data santri belum tersedia untuk akun ini.</p></div>';
    }

    const balance = state.balances.find((item) => Number(item.santri_id) === Number(student.id));
    const requests = state.withdrawalRequests.filter(
        (item) => Number(item.santri_id) === Number(student.id),
    );
    const rows = requests.length
        ? requests.map(renderWithdrawalRow).join('')
        : '<small>Belum ada pengajuan penarikan.</small>';

    return `
        <div class="c">
            <h3>Ajukan Penarikan ${escapeHtml(student.nama_santri)}</h3>
            <div class="row">
                <span>Saldo aktif</span>
                <b>${formatRupiah(balance?.saldo_aktif)}</b>
            </div>
            <form id="withdraw-form" class="withdraw-form">
                <label for="withdraw-nominal">Nominal penarikan</label>
                <input id="withdraw-nominal" name="nominal" type="text" inputmode="numeric" pattern="[0-9.]+" data-rupiah autocomplete="off" maxlength="19" placeholder="Minimal Rp 10.000" required>

                <label for="withdraw-description">Deskripsi / alasan penarikan</label>
                <textarea id="withdraw-description" name="deskripsi" rows="3" maxlength="500" placeholder="Contoh: kebutuhan sekolah santri" required></textarea>

                <label for="withdraw-type">Jenis penarikan</label>
                <select id="withdraw-type" name="jenis_penarikan" required>
                    <option value="pribadi">Pribadi</option>
                    <option value="keperluan_wali">Keperluan Wali</option>
                </select>

                <label for="withdraw-method">Tujuan penarikan</label>
                <select id="withdraw-method" name="metode" required>
                    <option value="manual">Tunai / Manual</option>
                    <option value="bank">Transfer Bank</option>
                    <option value="ewallet">E-Wallet</option>
                </select>

                <div id="withdraw-destination-field" hidden>
                    <label for="withdraw-destination">Detail tujuan</label>
                    <input id="withdraw-destination" name="tujuan" type="text" maxlength="150" placeholder="${withdrawalDestinationPlaceholders.bank}">
                </div>

                <p class="topup-hint">Minimal penarikan Rp 10.000. Status pengajuan akan pending sampai disetujui admin.</p>
                <button class="b" type="submit">Kirim Pengajuan Penarikan</button>
            </form>
        </div>
        <div class="c"><h3>Riwayat Penarikan</h3>${rows}</div>`;
}

function renderHistory() {
    const transactions = studentTransactions(state.selectedStudentId);
    return `<div class="c"><h3>Riwayat Transaksi</h3>${renderTransactions(transactions)}</div>`;
}

function renderProfile() {
    const guardian = state.guardian;
    const children = state.students.length
        ? state.students.map((student) => {
            const balance = state.balances.find((item) => Number(item.santri_id) === Number(student.id));
            return `
                <div class="row">
                    <span>${escapeHtml(student.nama_santri)}<small>${escapeHtml(student.kelas || 'Kelas belum diatur')} - NIS ${displayValue(student.nis)}</small></span>
                    <b>${formatRupiah(balance?.saldo_aktif)}</b>
                </div>`;
        }).join('')
        : '<small>Belum ada data santri.</small>';

    return `
        <div class="c pc">
            <span class="av big">${escapeHtml(initials(guardian?.nama_wali || state.user?.name))}</span>
            <b>${displayValue(guardian?.nama_wali || state.user?.name)}</b>
            <small>${icon('user')}Akun wali</small>
        </div>
        <div class="c">
            <h3>Informasi akun</h3>
            <div class="row"><span>${icon('user')}Email</span><b>${displayValue(state.user?.email)}</b></div>
            <div class="row"><span>Nomor HP</span><b>${displayValue(guardian?.no_hp)}</b></div>
            <div class="row"><span>Alamat</span><span>${displayValue(guardian?.alamat)}</span></div>
        </div>
        <div class="c"><h3>Santri saya</h3>${children}</div>
        <button class="b out" type="button" data-action="confirm-logout">${icon('logout')}Keluar</button>`;
}

function renderLogoutDialog() {
    if (!state.confirmingLogout) return '';

    return `
        <div class="md">
            <div class="cd">
                <h3>Keluar dari akun?</h3>
                <p>Token sesi akan dihapus dan kamu perlu masuk kembali.</p>
                <div class="ac">
                    <button class="b gh" type="button" data-action="cancel-logout">Batal</button>
                    <button class="b out" type="button" data-action="logout">Keluar</button>
                </div>
            </div>
        </div>`;
}

function render() {
    const welcomeName = document.querySelector('#welcome-name');
    const profileButton = document.querySelector('#profile-button');
    const selectedStudent = state.students.find(
        (item) => Number(item.id) === Number(state.selectedStudentId),
    );

    welcomeName.textContent = `Assalamualaikum, ${state.user?.name || 'Wali'}`;
    profileButton.textContent = initials(state.guardian?.nama_wali || state.user?.name);

    studentSelect.innerHTML = state.students.map((student) => `
        <option value="${escapeHtml(student.id)}" ${Number(student.id) === Number(state.selectedStudentId) ? 'selected' : ''}>
            ${escapeHtml(student.nama_santri)}
        </option>`).join('');
    studentSelect.hidden = state.activeTab === 'prof' || state.students.length === 0;

    navElement.innerHTML = navigationItems.map(([key, label, iconName]) => `
        <button type="button" data-tab="${key}" class="${state.activeTab === key ? 'on' : ''}">
            ${icon(iconName)}${label}
        </button>`).join('');

    const views = {
        home: renderHome,
        topup: renderTopUp,
        tarik: renderWithdrawals,
        riw: renderHistory,
        prof: renderProfile,
    };
    mainElement.innerHTML = views[state.activeTab]();
    document.querySelector('#ov').innerHTML = renderLogoutDialog();

    if (!selectedStudent && state.activeTab !== 'prof') {
        studentSelect.hidden = true;
    }
}

function setTab(tab) {
    if (!navigationItems.some(([key]) => key === tab)) return;
    state.activeTab = tab;
    state.confirmingLogout = false;
    setMessage('');
    render();
}

async function logout() {
    const logoutButton = document.querySelector('[data-action="logout"]');
    if (logoutButton) logoutButton.disabled = true;

    try {
        await window.WaliApi.logout();
        window.location.replace('./login.html');
    } catch (error) {
        state.confirmingLogout = false;
        state.user = null;
        state.guardian = null;
        state.students = [];
        state.balances = [];
        state.transactions = [];
        state.withdrawalRequests = [];
        document.querySelector('#welcome-name').textContent = 'Sesi berakhir';
        document.querySelector('#profile-button').textContent = 'W';
        studentSelect.hidden = true;
        navElement.replaceChildren();
        setApiStatus(
            `Token lokal sudah dihapus, tetapi API gagal mengakhiri sesi: ${
                error instanceof Error ? error.message : 'kesalahan tidak diketahui'
            }`,
            'error',
        );
        mainElement.innerHTML = `
            <div class="c">
                <h3>Sesi lokal sudah dihapus</h3>
                <p>Masuk kembali setelah koneksi API pulih. Jika token server belum dicabut, hubungi administrator.</p>
                <a href="./login.html">Kembali ke halaman login</a>
            </div>`;
        document.querySelector('#ov').replaceChildren();
    }
}

function applyDashboard(dashboard) {
    state.guardian = dashboard.guardians[0] || null;
    state.balances = dashboard.balances;
    state.students = dashboard.balances.map((balance) => ({
        id: balance.santri_id,
        nis: balance.nis,
        nama_santri: balance.nama_santri,
        kelas: balance.kelas,
        kamar: balance.kamar,
        limit_jajan: balance.limit_jajan,
    }));
    state.transactions = dashboard.transactions;
    state.withdrawalRequests = dashboard.withdrawalRequests;

    if (!state.students.some((item) => Number(item.id) === Number(state.selectedStudentId))) {
        state.selectedStudentId = state.students[0]?.id ?? null;
    }
}

async function refreshDashboard() {
    const dashboard = await window.WaliApi.dashboardData();
    applyDashboard(dashboard);
    render();
}

async function submitDigitalTopup(form) {
    const studentId = Number(state.selectedStudentId);
    const nominal = parseRupiahValue(form.querySelector('#topup-digital-nominal')?.value);
    const metode = form.querySelector('#topup-digital-method')?.value;
    const button = form.querySelector('button[type="submit"]');

    if (!studentId) {
        setMessage('Pilih santri terlebih dahulu.', 'error');
        return;
    }

    if (!Number.isFinite(nominal) || nominal <= 0) {
        setMessage('Nominal top up tidak valid.', 'error');
        return;
    }

    if (nominal < 1000) {
        setMessage('Minimal top up adalah Rp 1.000.', 'error');
        return;
    }

    button.disabled = true;
    button.textContent = 'Memproses...';

    try {
        await window.WaliApi.topupDigital({ santri_id: studentId, nominal, metode });
        await refreshDashboard();
        setMessage(`Top up digital ${formatRupiah(nominal)} berhasil. Saldo sudah ditambahkan.`);
    } catch (error) {
        setMessage(
            error instanceof Error ? error.message : 'Top up digital gagal diproses.',
            'error',
        );
        if (button.isConnected) {
            button.disabled = false;
            button.textContent = 'Top Up Sekarang';
        }
    }
}

async function submitManualTopup(form) {
    const studentId = Number(state.selectedStudentId);
    const nominalInput = form.querySelector('#topup-manual-nominal');
    const proofInput = form.querySelector('#topup-manual-proof');
    const button = form.querySelector('button[type="submit"]');
    const nominal = parseRupiahValue(nominalInput?.value);

    if (!studentId) {
        setMessage('Pilih santri terlebih dahulu.', 'error');
        return;
    }

    if (!Number.isFinite(nominal) || nominal <= 0) {
        setMessage('Nominal transaksi tidak valid.', 'error');
        return;
    }

    if (nominal < 1000) {
        setMessage('Minimal top up adalah Rp 1.000.', 'error');
        return;
    }

    if (!proofInput?.files?.[0]) {
        setMessage('Bukti transfer wajib dipilih.', 'error');
        return;
    }

    const formData = new FormData(form);
    formData.set('santri_id', String(studentId));
    button.disabled = true;
    button.textContent = 'Mengirim...';

    try {
        await window.WaliApi.topupManual(formData);
        state.topupFilter = 'manual';
        await refreshDashboard();
        setMessage('Top up manual berhasil dikirim. Status pembayaran pending menunggu verifikasi admin.');
    } catch (error) {
        setMessage(
            error instanceof Error ? error.message : 'Top up manual gagal dikirim.',
            'error',
        );
        if (button.isConnected) {
            button.disabled = false;
            button.textContent = 'Kirim Top Up Manual';
        }
    }
}

async function submitWithdrawal(form) {
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const studentId = Number(state.selectedStudentId);
    const nominal = parseRupiahValue(form.querySelector('#withdraw-nominal')?.value);
    const deskripsi = String(form.querySelector('#withdraw-description')?.value || '').trim();
    const jenisPenarikan = form.querySelector('#withdraw-type')?.value;
    const metode = form.querySelector('#withdraw-method')?.value;
    const tujuan = String(form.querySelector('#withdraw-destination')?.value || '').trim();
    const button = form.querySelector('button[type="submit"]');

    if (!studentId) {
        setMessage('Pilih santri terlebih dahulu.', 'error');
        return;
    }

    if (!Number.isFinite(nominal) || nominal < 10000) {
        setMessage('Minimal penarikan adalah Rp 10.000.', 'error');
        return;
    }

    button.disabled = true;
    button.textContent = 'Mengirim...';

    try {
        await window.WaliApi.requestWithdrawal({
            santri_id: studentId,
            nominal,
            deskripsi,
            jenis_penarikan: jenisPenarikan,
            metode,
            tujuan: metode === 'manual' ? null : tujuan,
        });
        await refreshDashboard();
        setMessage('Pengajuan penarikan berhasil dikirim. Status pending menunggu persetujuan admin.');
    } catch (error) {
        setMessage(
            error instanceof Error ? error.message : 'Pengajuan penarikan gagal dikirim.',
            'error',
        );
        if (button.isConnected) {
            button.disabled = false;
            button.textContent = 'Kirim Pengajuan Penarikan';
        }
    }
}

document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const topupModeButton = event.target.closest('button[data-topup-mode]');
    if (topupModeButton) {
        state.topupMode = topupModeButton.dataset.topupMode;
        setMessage('');
        render();
        return;
    }

    const tabButton = event.target.closest('button[data-tab]');
    if (tabButton) {
        setTab(tabButton.dataset.tab);
        return;
    }

    const actionButton = event.target.closest('button[data-action]');
    if (!actionButton) return;

    if (actionButton.dataset.action === 'confirm-logout') {
        state.confirmingLogout = true;
        render();
    } else if (actionButton.dataset.action === 'cancel-logout') {
        state.confirmingLogout = false;
        render();
    } else if (actionButton.dataset.action === 'logout') {
        void logout();
    }
});

document.addEventListener('change', (event) => {
    if (!(event.target instanceof Element)) return;

    if (event.target.id === 'topup-filter') {
        state.topupFilter = event.target.value;
        render();
        return;
    }

    if (event.target.id === 'withdraw-method') {
        updateWithdrawDestinationField(event.target.value);
        return;
    }

    if (event.target.id === 'topup-manual-proof') {
        const file = event.target.files?.[0];
        const nameElement = document.querySelector('#topup-proof-name');
        const previewElement = document.querySelector('#topup-proof-preview');
        if (!nameElement) return;

        if (!file) {
            nameElement.textContent = 'Format JPG, PNG, WEBP, atau PDF maksimal 4 MB.';
            if (previewElement) {
                previewElement.hidden = true;
                previewElement.replaceChildren();
            }
            return;
        }

        nameElement.textContent = `${file.name} (${Math.ceil(file.size / 1024)} KB)`;
        if (previewElement) {
            previewElement.replaceChildren();
            if (file.type.startsWith('image/')) {
                const image = document.createElement('img');
                image.src = URL.createObjectURL(file);
                image.alt = 'Pratinjau bukti transfer';
                previewElement.appendChild(image);
                previewElement.hidden = false;
            } else {
                previewElement.hidden = true;
            }
        }
    }
});

document.addEventListener('submit', (event) => {
    if (event.target.id === 'topup-digital-form') {
        event.preventDefault();
        void submitDigitalTopup(event.target);
    } else if (event.target.id === 'topup-manual-form') {
        event.preventDefault();
        void submitManualTopup(event.target);
    } else if (event.target.id === 'withdraw-form') {
        event.preventDefault();
        void submitWithdrawal(event.target);
    }
});

document.querySelector('#profile-button').addEventListener('click', () => setTab('prof'));
studentSelect.addEventListener('change', () => {
    state.selectedStudentId = Number(studentSelect.value);
    render();
});

async function startDashboard() {
    if (!window.WaliApi.isConfigured()) {
        setApiStatus('API belum dikonfigurasi. Atur URL backend untuk membuka dashboard.', 'error');
        return;
    }

    if (!window.WaliApi.hasToken()) {
        window.location.replace('./login.html');
        return;
    }

    try {
        const [user, dashboard] = await Promise.all([
            window.WaliApi.currentUser(),
            window.WaliApi.dashboardData(),
        ]);

        if (user.role !== 'wali') {
            window.WaliApi.clearSession();
            window.location.replace('./login.html');
            return;
        }

        state.user = user;
        applyDashboard(dashboard);

        setApiStatus('Terhubung ke API. Saldo, transaksi, dan profil dimuat dari backend.', 'live');
        render();
    } catch (error) {
        if (error?.status === 401) {
            window.WaliApi.clearSession();
            window.location.replace('./login.html');
            return;
        }

        setApiStatus(
            error instanceof Error ? error.message : 'Tidak dapat memuat data dari API.',
            'error',
        );
        mainElement.innerHTML = `
            <div class="c">
                <h3>Data belum dapat dimuat</h3>
                <p>Periksa koneksi API, konfigurasi CORS, dan endpoint di Laravel.</p>
            </div>`;
    }
}

void startDashboard();
