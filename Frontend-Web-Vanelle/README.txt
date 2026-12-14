VANELLE - IMPLEMENTASI 04: CONTACT + BACKEND FOUNDATION

ACUAN: Mockup Web Vanilla.pdf, keputusan desain terakhir, dan ANTISLOP-ID.md.

APA YANG BARU
1. Contact didesain ulang dengan dua jenis inquiry: customer dan business. Form menampilkan kolom tambahan hanya untuk business.
2. POST /api/inquiries memvalidasi form dan menyimpan pesan ke database PostgreSQL (Neon) jika DATABASE_URL telah dikonfigurasi.
3. POST /api/orders memvalidasi item, menghitung harga dari katalog sisi server (bukan percaya total dari browser), dan menyimpan order tanpa memproses pembayaran.
4. POST /api/orders/lookup memeriksa nomor order dan email, lalu mengembalikan rincian terbatas (tanpa membocorkan alamat lengkap).
5. Checkout mencoba server lebih dahulu. Jika database BELUM dikonfigurasi dan Anda sedang menjalankan npm run dev, checkout tetap bisa didemokan secara lokal. Di Vercel production tidak ada fallback diam-diam.
6. Track Order mengecek API lebih dahulu dan, jika tidak tersedia, dapat menemukan order lokal dari browser yang sama.
7. CSS Contact mendukung desktop dan mobile. Navbar/hero/homepage/shop tidak didesain ulang.

MEMASANG KE PROJECT LAMA (C:\Users\drest\website-vanilla)
1. BACKUP folder app, lib dan public dari project lama Anda.
2. Extract ZIP, lalu salin folder app, lib, public/vanelle, dan folder database (database berisi schema.sql) ke project lama.
3. Buka terminal di project lama, jalankan: npm install @neondatabase/serverless
4. Jalankan: npm run dev
5. Buka http://localhost:3000/contact untuk melihat Contact yang baru.

MEMBUAT BACKEND DATABASE SUNGGUHAN (WAJIB untuk penyimpanan lintas perangkat)
1. Buat database PostgreSQL pada Neon (bisa melalui integrasi Neon di Vercel).
2. Masuk ke SQL Editor database itu. Tempel dan jalankan isi database/schema.sql tepat satu kali.
3. Buat file .env.local pada ROOT proyek Next.js (sejajar package.json) dan isi:
   DATABASE_URL="postgresql://..."
   Isi dengan connection string REAL dari Neon. Jangan membagikan password atau file ini kepada orang lain.
4. Restart npm run dev. Di Vercel, tambahkan DATABASE_URL ke Environment Variables project dan deploy ulang.
5. Uji Contact: isi form, kirim, lalu di Neon SQL Editor jalankan:
   SELECT inquiry_type, subject, created_at FROM vanelle_inquiries ORDER BY created_at DESC LIMIT 5;
6. Uji order: tambah produk -> Cart -> Checkout. Pastikan order tercatat:
   SELECT id, email, total_cents, created_at FROM vanelle_orders ORDER BY created_at DESC LIMIT 5;
7. Uji /track-order dengan nomor order dan email persis dari checkout.

PENTING
- Tanpa DATABASE_URL, API membalas pesan error, BUKAN berpura-pura bahwa inquiry telah terkirim.
- Menjalankan preview-contact.html hanya melihat tampilan STATIS. Form yang menyimpan data harus diuji lewat npm run dev.
- Belum ada email notification, akun autentikasi, dashboard admin, atau sistem pembayaran/kargo asli.
- My Account masih melihat order browser lokal. Guest tracking dapat mengambil order server dari email dan nomor pesanan.
- Biaya pengiriman dan harga produk saat ini masih angka contoh untuk demonstrasi desain, belum tarif nyata.
- Pembayaran tidak terjadi, status hanya Recorded. Jangan menguji dengan data pribadi pelanggan sungguhan sampai privacy/security siap.
- Untuk deployment publik jangka panjang, butuh rate limiting berbasis IP, CAPTCHA/anti-abuse, kebijakan privasi, backup & retensi data, dan login yang aman. Panggilannya belum boleh disebut backend penuh produksi.
- Database dibuat di akun Anda, bukan otomatis oleh ZIP. Kredensial harus dikonfigurasi sendiri.
- Karena instalasi dependency gagal di lingkungan pembuatan (akses npm registry diblokir), Next.js build dan end-to-end API DATABASE_URL belum berhasil diuji di sini. Pemeriksaan sintaks TSX dan pemeriksaan statis telah dijalankan.

URUTAN BERIKUTNYA
- Hubungkan Neon, uji POST inquiry dan orders sungguhan.
- Implementasikan autentikasi dan profil yang aman, lalu account history lintas perangkat.
- Tambahkan notifikasi email hanya setelah workflow email/izin pengiriman dikonfigurasi.
- Audit aksesibilitas, keamanan, kegagalan jaringan, dan kondisi form.
