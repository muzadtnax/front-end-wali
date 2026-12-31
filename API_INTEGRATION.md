# Integrasi API Wali

## Backend yang digunakan

Backend Laravel ditemukan di `http://127.0.0.1:8000`. URL admin yang dibagikan:

```text
/admin/database/data?table=wali_santri&page=1
```

adalah halaman HTML admin dan membutuhkan sesi admin; itu bukan endpoint untuk aplikasi wali. Frontend menggunakan base API `http://127.0.0.1:8000/api`, yang dapat diubah di `public/wali/api-config.js`.

## Login dan autentikasi

- `POST /api/auth/login` menerima JSON `{"email":"...","password":"..."}`.
- Respons sukses mengembalikan token di `data.token`.
- Frontend mengirim token berikutnya sebagai `Authorization: Bearer <token>`.
- `GET /api/auth/me` memeriksa token dan memuat profil.
- `POST /api/auth/logout` menghapus token di backend.

Token disimpan di `sessionStorage`, bukan `localStorage`, sehingga dibersihkan saat tab ditutup atau saat logout. Token tetap dapat diakses JavaScript di browser; untuk produksi yang lebih kuat, pertimbangkan session cookie `HttpOnly` atau backend-for-frontend.

Login hanya mengizinkan akun dengan role `wali`.

## Data dashboard yang sudah dihubungkan

Semua endpoint berikut memerlukan Bearer token. Backend membatasi hasil wali berdasarkan akun yang login:

- `GET /api/wali-santri?per_page=100` — profil wali
- `GET /api/saldo?per_page=100` — saldo dan data santri
- `GET /api/transaksi?per_page=100` — riwayat transaksi
- `GET /api/request-penarikan?per_page=100` — daftar pengajuan penarikan

Data dashboard tidak lagi menggunakan nilai contoh. Bila endpoint gagal atau token tidak valid, aplikasi menampilkan error atau mengarahkan kembali ke login.

## Top up wali

- `GET /api/topup?per_page=100` — riwayat top up wali (opsional `kategori=digital|manual`).
- `POST /api/topup/digital` — top up aplikasi (`santri_id`, `nominal`, `metode: qris|virtual_account|ewallet`); langsung menambah saldo dan tercatat di `detail_saldo`.
- `POST /api/topup/manual` — top up manual multipart (`santri_id`, `nominal`, `bukti_transfer`, `keterangan` opsional); status transaksi `pending` sampai admin menyetujui lewat `POST /api/transaksi/{id}/approve`.

## Penarikan wali

- `GET /api/request-penarikan?per_page=100` — riwayat pengajuan penarikan wali.
- `POST /api/request-penarikan` — wali mengajukan penarikan (`santri_id`, `nominal`, `deskripsi`, `jenis_penarikan: pribadi|keperluan_wali`, `metode: manual|bank|ewallet`, `tujuan` hanya wajib untuk bank/ewallet). Minimal penarikan Rp 10.000 dan nominal tidak boleh melebihi saldo tersedia. Status awal `pending`.
- Kolom `metode` dan `tujuan` disimpan di tabel `request_penarikan` melalui migration `2026_12_31_000001_add_metode_and_tujuan_to_request_penarikan_table`.
- Admin menyetujui/menolak lewat `POST /api/request-penarikan/{id}/decision`; saat disetujui saldo berkurang dan transaksi penarikan dicatat sebagai bukti.

## CORS untuk pengembangan lokal

Konfigurasi Laravel saat ini sudah mengizinkan origin `http://127.0.0.1:3000` dan `http://localhost:3000`, serta header `Authorization`. Frontend dan API menggunakan port berbeda, sehingga keduanya harus berjalan. Untuk API yang dipindahkan ke host lain, tambahkan origin frontend ke `FRONTEND_URLS` pada backend.

Jangan menaruh API key, password, atau rahasia server di file `public`; file di sana dapat dibaca pengunjung. Untuk laporan bug, bagikan URL dan respons contoh yang sudah disamarkan—jangan kirim password atau token aktif.
