# Vanelle Backend

Backend API Vanelle menggunakan Node.js 20+, Express, dan PostgreSQL Supabase. Frontend Next.js meneruskan request `/api/*` ke backend lokal melalui rewrite, sehingga browser tetap memakai satu origin dan cookie sesi dapat digunakan.

## Menjalankan aplikasi lokal

### Persiapan pertama kali

1. Pastikan Node.js versi 20 atau lebih baru sudah terpasang.
2. Pastikan file `Backend-Web-Vanelle/.env` sudah ada. Jika belum, buka PowerShell di folder utama project lalu jalankan:

   ```powershell
   Copy-Item .\Backend-Web-Vanelle\.env.example .\Backend-Web-Vanelle\.env
   ```

3. Isi `DATABASE_URL` di `.env` dengan connection string PostgreSQL Supabase. Isi `FRONTEND_ORIGINS` dengan `http://localhost:3000`. Jangan bagikan atau commit file `.env`.
4. Pasang dependency jika belum tersedia:

   ```powershell
   cd C:\Users\lenovo\Downloads\WEB_VANELLE_1\Backend-Web-Vanelle
   npm install
   ```

`DIRECT_URL` bersifat opsional dan belum dipakai migration runner. Migration menggunakan `DATABASE_URL`.

### Jalankan migration

Dari folder `Backend-Web-Vanelle`:

```powershell
npm run migrate
```

Migration dapat dijalankan ulang dengan aman; script mencatat migration yang sudah diterapkan. Untuk memastikan tidak ada perubahan tambahan saat dijalankan ulang, jalankan perintah itu sekali lagi. Jangan menjalankan migration sebelum `DATABASE_URL` terisi dengan benar.

### Jalankan backend dan frontend

Buka **dua terminal PowerShell** dan biarkan keduanya tetap berjalan.

Terminal 1 — backend:

```powershell
cd C:\Users\lenovo\Downloads\WEB_VANELLE_1\Backend-Web-Vanelle
npm run dev
```

Backend tersedia di `http://localhost:4000`. Cek koneksi database dengan membuka `http://localhost:4000/api/health`; respons `{"status":"ok"}` berarti koneksi database berhasil.

Terminal 2 — frontend:

```powershell
cd C:\Users\lenovo\Downloads\WEB_VANELLE_1\Frontend-Web-Vanelle
npm run dev
```

Buka `http://localhost:3000`. Frontend memproxy `/api/*` ke backend di `http://localhost:4000`; variabel `BACKEND_URL` hanya perlu diatur jika backend berjalan di alamat lain. Cek proxy dengan membuka `http://localhost:3000/api/health`.

Untuk menghentikan tiap server, fokuskan terminal yang menjalankan server tersebut lalu tekan **Ctrl+C**.

### Tes dan build

Backend:

```powershell
cd C:\Users\lenovo\Downloads\WEB_VANELLE_1\Backend-Web-Vanelle
npm test
```

Build frontend:

```powershell
cd C:\Users\lenovo\Downloads\WEB_VANELLE_1\Frontend-Web-Vanelle
npm run build
```

## Ringkasan backend

- **Akun:** register menyimpan pengguna dan password hash bcrypt. Setelah membuat akun, pengguna harus sign in secara terpisah. Sesi memakai cookie HTTP-only; token sesi mentah tidak disimpan di database.
- **Order:** server memvalidasi produk, ukuran, grade, kuantitas, negara, dan metode kirim. Harga dan ongkir dihitung dari katalog server; data order dan item disimpan bersama dalam transaksi.
- **Order akun:** daftar dan detail hanya mengembalikan order dengan `user_id` dari sesi login. Order tamu tidak otomatis diklaim ke akun.
- **Lookup tamu:** pencarian menggunakan nomor order dan email. Respons tidak memuat alamat lengkap atau telepon.
- **Inquiry:** pesan disimpan di PostgreSQL; honeypot diabaikan tanpa disimpan.
- **Database:** migration membuat tabel `vanelle_*`, index, constraint, dan Row Level Security tanpa policy untuk akses anon. Akses database dilakukan backend memakai `DATABASE_URL`; jangan letakkan kredensial database di frontend.
- **Keamanan:** query SQL menggunakan parameter, password di-hash, cookie sesi HTTP-only, validasi input, pemeriksaan origin, Helmet, dan rate limit.

## Endpoint utama

| Method | Path | Fungsi |
|---|---|---|
| `GET` | `/api/health` | Cek koneksi database tanpa mengungkap detail koneksi |
| `POST` | `/api/auth/register` | Membuat akun; tidak otomatis login |
| `POST` | `/api/auth/login` | Login dan membuat sesi |
| `POST` | `/api/auth/logout` | Menghapus sesi |
| `GET` | `/api/auth/me` | Memeriksa sesi aktif |
| `POST` | `/api/orders` | Mencatat order guest atau order akun |
| `POST` | `/api/orders/lookup` | Lookup order dengan ID dan email |
| `GET` | `/api/account/orders` | Daftar order milik user yang sedang login |
| `GET` | `/api/account/orders/:id` | Detail order milik user yang sedang login |
| `POST` | `/api/inquiries` | Menyimpan inquiry customer atau bisnis |

## Batasan saat ini

- Harga dan ongkir masih estimasi/demo, bukan penawaran final.
- Tidak ada transaksi pembayaran sungguhan. Order baru berstatus belum dibayar; tombol simulasi di frontend tidak mengonfirmasi pembayaran ke backend.
- Belum ada integrasi email, kurir, pelacakan pengiriman, atau stok real.
- Migration Supabase tidak memindahkan data lama dari Neon secara otomatis. Backup, pemetaan, dan verifikasi data Neon perlu dilakukan terpisah sebelum database lama dihentikan.
- Belum ada tabel alamat tersimpan khusus; informasi alamat akun berasal dari data order.
- Rate limit tersimpan per proses; deployment dengan beberapa instance perlu penyimpanan rate limit bersama.
