VANELLE — REVISI 17
Checkout, country selection, international phone code, validation, payment flow

1) PREVIEW TANPA INSTALASI
   Buka Vanelle-Website-Interaktif.html menggunakan browser.
   Versi ini menyertakan CSS dan aset gambar langsung dalam HTML.
   Isi cart, checkout, order, dan akun dapat disimpan lokal di browser.

2) NEXT.JS
   Buka folder Vanelle-Implementasi-17 di VS Code.
   Jalankan:
      npm install
      npm run dev
   Kemudian buka http://localhost:3000
   Jika hendak mengganti project lama, backup dulu dan salin app/, lib/, public/, database/.

3) PERUBAHAN UTAMA
   - 250 nama negara/wilayah ISO plus Kosovo pada Country/Region.
   - Phone prefix otomatis menyarankan negara jika tidak ambigu, termasuk +62 Indonesia.
     +1 punya banyak negara pengguna; sistem tidak asal menentukan negara.
   - Negara tujuan tetap dapat dipilih manual (tidak dikunci oleh nomor telepon).
   - Ongkir negara-negara tambahan berupa estimasi regional, BUKAN tarif nyata ekspedisi.
   - Validasi semua field wajib dengan pesan per kolom dan fokus ke error pertama.
   - Place Order menghasilkan status Awaiting Payment lalu membuka halaman Payment.
   - Payment Card/PayPal adalah test step, tanpa data kartu sungguhan atau charge.
   - Bank transfer memakai ORDER REFERENCE, bukan nomor rekening palsu. Baru dapat
     menampilkan nomor bank nyata setelah rekening merchant yang sah dikonfigurasi.
   - Aksi bank tidak memverifikasi pembayaran; statusnya Payment Submitted (review).
   - Nomor pesanan tidak ditandai lunas tanpa proses pembayaran terverifikasi.

4) DATABASE
   Gunakan database/schema.sql pada Neon bila ingin menyimpan order server-side.
   ALTER TABLE untuk migrasi existing database disertakan di akhir schema.
   Pembaruan status pembayaran pada demo HTML masih tersimpan lokal, belum
   tersambung ke payment gateway/bank notification. Untuk pembayaran sungguhan,
   dibutuhkan integrasi provider yang resmi dan webhook terverifikasi.

5) STATUS PENGUJIAN
   HTML interaktif diuji pada Chromium desktop 1440 dan mobile 390:
   - form error field, phone code otomatis/manual, 250 opsi negara
   - Buy Now -> Checkout -> Payment -> Order Confirmation
   - Card test payment & Bank transfer pending verification
   - tidak ada horizontal overflow dan tidak ada error JavaScript dalam skenario uji.
   33 file TypeScript/TSX lolos pemeriksaan sintaks; full build Next.js belum diuji.

Catatan: informasi checkout untuk karya portofolio dapat ditampilkan rapi,
tetapi jangan mengklaim pembayaran uang sungguhan diterima tanpa payment gateway.
