window.WALI_API_CONFIG = Object.freeze({
    apiBaseUrl: 'http://127.0.0.1:8000/api',
    endpoints: Object.freeze({
        login: 'auth/login',
        register: 'auth/register',
        currentUser: 'auth/me',
        logout: 'auth/logout',
        topups: 'topup?per_page=100',
        topupDigital: 'topup/digital',
        topupManual: 'topup/manual',
        guardians: 'wali-santri?per_page=100',
        balances: 'saldo?per_page=100',
        transactions: 'transaksi?per_page=100',
        withdrawalRequests: 'request-penarikan?per_page=100',
        withdrawalRequestStore: 'request-penarikan',
    }),
});
