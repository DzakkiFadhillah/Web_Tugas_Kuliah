VANELLE / REV 19 — EDITORIAL EXPERIENCE

Ini merupakan lanjutan dari Revisi 18 dan tidak mengganti struktur, harga,
jenis produk, metode pembayaran, konten, atau alur checkout yang ada.

MOTION YANG DITINGKATKAN
- Hero: kamera bergerak maksimum 14px mengikuti scroll desktop, tanpa crop agresif.
- Foto Our Story dan For Business: editorial wipe/reveal sekali saat terlihat,
  bukan sekadar mengulang fade-up di semua elemen.
- Penekanan kata italic pada heading menjadi gerakan kedua yang singkat.
- Garis tipis di hero masuk bersamaan dengan label, tanpa menambah ornamen asing.
- Kartu produk: hover dan keyboard-focus punya feedback yang sama.
- Progress membaca 2px di tepi paling atas sebagai orientasi pada halaman panjang.
- Tombol Top muncul setelah scroll jauh pada halaman eksplorasi saja.
- Form error: masuk halus tanpa menggoyang form atau memindahkan fokus.

YANG TIDAK DIPAKAI
- Efek glow berwarna, parallax berat, auto slider, animasi loop.
- Animasi wajib sebelum pengguna dapat membaca, klik, atau checkout.
- Perubahan sistem pembayaran / shipping yang masih perlu diputuskan kemudian.

COBA DEMO TANPA INSTALASI
Buka Vanelle-Website-Interaktif.html secara langsung di browser.
Gambar, CSS, dan JavaScript sudah ada di satu file.

COBA NEXT.JS
1. Backup project lama.
2. Buka folder Vanelle-Implementasi-19 di VS Code.
3. npm install
4. npm run dev
5. Buka http://localhost:3000

FILE MOTION NEXT.JS BARU
- app/components/ExperienceEnhancements.tsx
- app/experience.css
- app/components/MotionEffects.tsx (editorial photo reveal)
- app/layout.tsx (menghubungkan file baru)

CATATAN
- Demo HTML menyimpan informasi uji pada browser lokal, bukan server produksi.
- Pembayaran sungguhan, pengiriman, dan database memerlukan integrasi lanjutan.
- Uji HTML dilakukan dengan Chromium pada desktop 1440px, mobile 390px,
  dan mode reduced-motion. Next.js build penuh masih perlu diuji di laptop Anda.
