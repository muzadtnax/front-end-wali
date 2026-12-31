(() => {
    const config = window.WALI_API_CONFIG;
    const tokenKey = 'wali-api-token';

    function configuredBaseUrl() {
        const configuredUrl = config?.apiBaseUrl?.trim();
        if (!configuredUrl) {
            throw new Error('API belum diatur. Isi apiBaseUrl di api-config.js terlebih dahulu.');
        }

        let url;
        try {
            url = new URL(configuredUrl);
        } catch {
            throw new Error('apiBaseUrl harus berupa URL lengkap, misalnya https://api.contoh.id/v1.');
        }

        if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
            throw new Error('API harus menggunakan HTTPS, kecuali saat pengembangan di localhost.');
        }

        return url.toString().replace(/\/+$/, '');
    }

    async function request(endpoint, options = {}) {
        const baseUrl = configuredBaseUrl();
        const [path, query] = endpoint.split('?');
        const headers = { Accept: 'application/json' };
        const token = options.authenticated === false ? null : sessionStorage.getItem(tokenKey);
        const requestOptions = {
            method: options.method || 'GET',
            headers,
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        if (options.body !== undefined) {
            if (typeof FormData !== 'undefined' && options.body instanceof FormData) {
                requestOptions.body = options.body;
            } else {
                headers['Content-Type'] = 'application/json';
                requestOptions.body = JSON.stringify(options.body);
            }
        }

        const requestUrl = `${baseUrl}/${path.replace(/^\/+/, '')}${query ? `?${query}` : ''}`;
        const response = await fetch(requestUrl, requestOptions);
        const responseText = await response.text();
        let responseData = null;

        if (responseText) {
            try {
                responseData = JSON.parse(responseText);
            } catch {
                responseData = responseText;
            }
        }

        if (!response.ok) {
            if (response.status === 401) {
                sessionStorage.removeItem(tokenKey);
            }

            const validationMessage =
                responseData && typeof responseData === 'object' && responseData.errors
                    ? Object.values(responseData.errors).flat().find(Boolean)
                    : null;
            const message =
                validationMessage ||
                (responseData && typeof responseData === 'object' && responseData.message
                    ? responseData.message
                    : `Permintaan API gagal (HTTP ${response.status}).`);
            const error = new Error(message);
            error.status = response.status;
            throw error;
        }

        return responseData;
    }

    async function collection(endpoint) {
        const response = await request(endpoint);
        if (response?.success !== true || !Array.isArray(response.data)) {
            throw new Error(`Format data dari endpoint "${endpoint}" tidak sesuai.`);
        }

        return response.data;
    }

    window.WaliApi = Object.freeze({
        isConfigured: () => Boolean(config?.apiBaseUrl?.trim()),
        hasToken: () => Boolean(sessionStorage.getItem(tokenKey)),
        clearSession: () => sessionStorage.removeItem(tokenKey),
        login: async (email, password) => {
            const response = await request(config.endpoints.login, {
                method: 'POST',
                body: { email, password },
                authenticated: false,
            });

            const token = response?.data?.token;
            if (response?.success !== true || typeof token !== 'string' || token.length === 0) {
                throw new Error(response?.message || 'Respons login tidak berisi token API.');
            }

            sessionStorage.setItem(tokenKey, token);
            return response.data.user;
        },
        register: async (payload) => {
            const response = await request(config.endpoints.register, {
                method: 'POST',
                body: payload,
                authenticated: false,
            });

            const token = response?.data?.token;
            if (response?.success !== true || typeof token !== 'string' || token.length === 0) {
                throw new Error(response?.message || 'Respons register tidak berisi token API.');
            }

            sessionStorage.setItem(tokenKey, token);
            return response.data.user;
        },
        currentUser: async () => {
            const response = await request(config.endpoints.currentUser);
            if (response?.success !== true || !response.data) {
                throw new Error(response?.message || 'Data akun dari API tidak sesuai.');
            }

            return response.data;
        },
        logout: async () => {
            try {
                return await request(config.endpoints.logout, { method: 'POST' });
            } finally {
                sessionStorage.removeItem(tokenKey);
            }
        },
        topups: async () => collection(config.endpoints.topups),
        topupDigital: async (payload) => {
            const response = await request(config.endpoints.topupDigital, {
                method: 'POST',
                body: payload,
            });
            if (response?.success !== true) {
                throw new Error(response?.message || 'Top up digital gagal diproses.');
            }
            return response.data;
        },
        topupManual: async (formData) => {
            const response = await request(config.endpoints.topupManual, {
                method: 'POST',
                body: formData,
            });
            if (response?.success !== true) {
                throw new Error(response?.message || 'Top up manual gagal dikirim.');
            }
            return response.data;
        },
        requestWithdrawal: async (payload) => {
            const response = await request(config.endpoints.withdrawalRequestStore, {
                method: 'POST',
                body: payload,
            });
            if (response?.success !== true) {
                throw new Error(response?.message || 'Pengajuan penarikan gagal dikirim.');
            }
            return response.data;
        },
        dashboardData: async () => {
            const [guardians, balances, transactions, withdrawalRequests] = await Promise.all([
                collection(config.endpoints.guardians),
                collection(config.endpoints.balances),
                collection(config.endpoints.transactions),
                collection(config.endpoints.withdrawalRequests),
            ]);

            return { guardians, balances, transactions, withdrawalRequests };
        },
    });
})();
