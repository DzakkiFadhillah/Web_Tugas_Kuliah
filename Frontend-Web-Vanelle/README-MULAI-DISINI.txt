VANELLE | REVISI 15
=====================

Perbaikan:
- For Business: gambar foto vanilla beans baru yang bersih; tidak lagi dari crop screenshot
  dan tidak ada strip putih. File: public/vanelle/business.webp.
- Account: Sign In/Create Account, form field, layout dan responsif dibuat konsisten
  antara website Next.js dan file HTML interaktif.

PREVIEW LANGSUNG
Buka Vanelle-Website-Interaktif.html di browser (atau file HTML Revisi 15 terpisah).
Uji menu Account, kemudian kembali ke Home dan scroll ke bagian For Business.

JALANKAN WEBSITE NEXT.JS
1. Extract ZIP, buka folder Vanelle-Implementasi-15 di VS Code.
2. Jalankan npm install, lalu npm run dev.
3. Akses http://localhost:3000.

UPDATE PROJECT LAMA (BACKUP DULU)
- Salin app/globals.css
- Salin public/vanelle/business.webp
- Untuk demo HTML: ganti Vanelle-Website-Interaktif.html dengan versi ini.
Bisa juga jalankan folder revisi sebagai project baru tanpa mencampur file versi lama.

CATATAN TEKNIS
- File HTML interaktif bukan login online. Data akun bersifat lokal pada browser.
  Jangan isi password sungguhan di preview.
- Fitur akun Next.js memerlukan backend dan database yang dikonfigurasi dengan benar.
- Pengujian tampilan HTML desktop/mobile berhasil. Build Next.js penuh belum diuji.
