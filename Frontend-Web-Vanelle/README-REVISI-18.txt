VANELLE — REVISI 18 / MOTION & MICROINTERACTIONS

Revisi ini adalah kelanjutan dari Revisi 17. Semua alur belanja, pembayaran uji,
produk, formulir, dan database mengikuti versi 17. Shipping dan payment gateway
sungguhan belum ditambahkan.

APA YANG BERUBAH
- Hero: tipografi dan dua CTA masuk bertahap dengan motion ringan.
- Scroll reveal: Brand Story, Our Collection, For Business, katalog, dan bagian
  halaman lain muncul perlahan sewaktu terlihat di viewport.
- Produk: hover gambar pelan, kartu sedikit naik, panah memberi respons.
- Detail: pergantian gambar dan tab lebih halus; kontrol pilihan dan tombol responsif.
- Cart: counter item dan status tambah produk memberi feedback.
- Account, Contact, Checkout: input fokus, tombol, dan pesan status mempunyai
  transisi ringan; navigasi antarhalaman memberi animasi pendek.
- Aksesibilitas: prefers-reduced-motion dihormati, keyboard focus tetap jelas,
  dan tidak ada animasi wajib sebelum bisa mengakses isi halaman.
- Tidak ada animasi loop, auto-playing slider, parallax berat, atau scroll hijacking.

CARA COBA TANPA INSTALASI
Buka Vanelle-Website-Interaktif.html. Semua gambar, CSS, dan JS sudah tertanam.
File ini adalah demo HTML interaktif, bukan server database atau payment gateway.

CARA COBA DI NEXT.JS
1. Backup folder project lama.
2. Buka folder Vanelle-Implementasi-18 dalam VS Code.
3. Jalankan "npm install" dan "npm run dev" di terminal.
4. Buka http://localhost:3000.
5. Jika ingin memasang pada project yang sudah ada, pindahkan folder app/, lib/,
   public/, database/, dan konfigurasi yang sesuai (setelah backup).

FILE PERUBAHAN MOTION NEXT.JS
- app/components/MotionEffects.tsx (baru)
- app/layout.tsx (memasang MotionEffects)
- app/globals.css (motion design system)
- app/components/ProductDetail.tsx (animasi pergantian galeri/tab)
- app/components/Chrome.tsx (feedback angka cart)

STATUS VERIFIKASI
- HTML diuji menggunakan Chromium pada desktop 1440px dan HP 390px.
- Home, Shop, Detail, Add to Cart, Checkout, dan Reduced Motion diuji.
- Total 12 route pada desktop dan HP diperiksa untuk error/overflow.
- 34 file TypeScript/TSX berhasil diperiksa sintaksnya.
- npm install tidak dapat diselesaikan di lingkungan ini karena DNS registry npm.
  Karena itu full Next.js build belum terverifikasi. Jalankan npm run build di
  perangkat Anda sebelum deploy ke Vercel.

Jangan menggunakan kata sandi pribadi atau data pembayaran asli pada file demo
HTML. Pengujian HTML menyimpan data di browser lokal, bukan akun server online.
