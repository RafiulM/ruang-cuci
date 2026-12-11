# Ruang Cuci

Aplikasi laundry kiloan untuk satu outlet: mencatat cucian masuk, memperbarui status, menerbitkan invoice, mencatat pembayaran, dan memberi pelanggan halaman lacak tanpa akun.

Dibangun dari starter PostgreSQL ngodingpakeai: Next.js App Router, TypeScript, Tailwind CSS, Better Auth, Drizzle ORM, dan PostgreSQL.

## Fitur

| Halaman           | Rute            | Isi                                                                                      |
| ----------------- | --------------- | ---------------------------------------------------------------------------------------- |
| Landing           | `/`             | Layanan & harga dari database, cara kerja, FAQ, pintu masuk login dan lacak              |
| Login staff       | `/login`        | Masuk dengan email + kata sandi                                                          |
| Akun pertama      | `/sign-up`      | Hanya terbuka saat belum ada akun staff. Setelah itu pendaftaran ditutup                 |
| Dashboard         | `/dashboard`    | Pesanan aktif, KPI, pencarian, filter status/pembayaran, aksi ubah status                |
| Catat cucian      | `/cucian-baru`  | Pelanggan lama/baru, multi-layanan, berat/pcs, total otomatis, estimasi, pembayaran awal |
| Semua pesanan     | `/pesanan`      | Daftar aktif dan riwayat dengan filter                                                   |
| Detail pesanan    | `/pesanan/[id]` | Tracker status, ubah status, batalkan, tandai lunas, riwayat, invoice                    |
| Invoice cetak     | `/invoice/[id]` | Halaman cetak/PDF bersih dengan identitas outlet                                         |
| Pelanggan         | `/pelanggan`    | Pencarian, daftar, tambah pelanggan                                                      |
| Layanan & tarif   | `/layanan`      | Harga per kg/pcs, estimasi hari, aktif/nonaktif, tambah/edit                             |
| Riwayat & laporan | `/laporan`      | Pendapatan, pesanan selesai, layanan terlaris, ekspor CSV, filter periode                |
| Pengaturan        | `/pengaturan`   | Identitas outlet, jam buka, awalan kode/invoice, footer invoice, akun staff              |
| Lacak publik      | `/lacak`        | Kode pesanan + nomor HP, status, rincian, tagihan                                        |

Semua data pelanggan dan pesanan membutuhkan sesi staff. Halaman lacak hanya membuka satu pesanan bila kode dan nomor HP cocok, dengan pembatasan percobaan per alamat IP.

## Jalankan

Prasyarat: Node.js 22.12+ dan Docker Desktop (untuk PostgreSQL lokal).

```sh
npm run setup     # pasang dependency, siapkan .env.local, nyalakan PostgreSQL, migrasi
npm run dev -- --port 3004
```

Buka `http://localhost:3004`. `BETTER_AUTH_URL` di `.env.local` harus sama dengan origin yang dipakai. Jika port 3000/3004 sudah dipakai aplikasi lain, jalankan di port lain dan sesuaikan `BETTER_AUTH_URL`.

### Pertama kali

1. Buka `/login`, klik **Buat akun staff**.
2. Isi nama, email, dan kata sandi. Akun pertama langsung masuk ke dashboard.
3. Pendaftaran ditutup otomatis setelah akun staff pertama dibuat.
4. Layanan awal dan identitas outlet sudah diisi lewat migrasi. Ubah di **Layanan & Tarif** dan **Pengaturan Outlet**.

Tidak ada akun demo atau data contoh yang ditanam. Database mulai bersih; pesanan pertama dibuat dari dashboard.

## Perintah

| Perintah                                    | Kegunaan                                                    |
| ------------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                               | Jalankan aplikasi (gunakan `-- --port <port>` bila perlu)   |
| `npm run check`                             | Lint, typecheck, dan unit test dengan PostgreSQL disposable |
| `npm run build` / `npm start`               | Build dan jalankan production                               |
| `npm run test:e2e`                          | Browser test di port 3101; build dulu, lalu jalankan        |
| `npm run db:generate`                       | Buat migrasi setelah mengubah schema Drizzle                |
| `npm run db:migrate`                        | Terapkan migrasi                                            |
| `npm run db:status` / `db:logs` / `db:down` | Kelola PostgreSQL lokal tanpa menghapus data                |
| `npm run db:studio`                         | Buka Drizzle Studio                                         |
| `npm run doctor`                            | Cek konfigurasi, database, auth, dan skill AI               |

## Data

Tabel utama: `customers`, `services`, `orders`, `order_items`, `order_status_history`, `invoices`, `payments`, `outlet_settings`. Detail ada di `src/db/schema/`.

- Kode pesanan dan nomor invoice dibuat otomatis dengan format `LDY-YYMMDD-001` / `INV-YYMMDD-001` (awalan bisa diubah di Pengaturan).
- Harga disalin ke `order_items` saat transaksi agar riwayat tetap benar setelah tarif berubah.
- Status mengikuti alur `diterima → dicuci → dikeringkan → siap_diambil → sudah_diambil`; pembatalan hanya dari tiga status awal.
- Pembayaran dicatat di `payments` (tunai/transfer); invoice dan pesanan ikut ditandai lunas.
- Laporan menghitung pendapatan dari pembayaran yang diterima, sedangkan riwayat menampilkan pesanan yang sudah diambil.

## Sumber data

Semua data operasional berasal dari PostgreSQL melalui service di `src/services/`:

- Dashboard, pesanan, pelanggan, layanan, laporan, invoice, dan lacak membaca data asli.
- Landing mengambil layanan aktif, jumlah layanan, dan jam buka dari database. Teks fitur, langkah, dan FAQ adalah konten marketing statis, bukan baris data.
- Login mengambil identitas outlet dan status akun staff dari database.
- Pratinjau invoice di Pengaturan memakai pesanan terakhir yang benar-benar ada. Kalau belum ada pesanan, yang tampil adalah empty state, bukan contoh palsu.
- Tidak ada pelanggan, pesanan, pembayaran, atau invoice contoh yang ditanam di aplikasi.

## Struktur

```text
src/app/                 halaman publik, auth, area staff, invoice, API routes
src/components/          staff shell, form, tabel, dialog, UI primitif
src/services/            seluruh query Drizzle dan aturan domain
src/validators/          skema Zod untuk input API
src/db/schema/           tabel PostgreSQL per file
drizzle/                 migrasi SQL dan metadata
e2e/                     alur browser: auth, order, pembayaran, lacak, laporan
```

API mengikuti pola **route → session/permission + validasi → service → Drizzle**. Mutasi memakai `Origin` yang cocok; respons API `private, no-store`. Halaman staff memanggil `requireSession()` di server dan mengambil data lewat service.

## Batasan versi ini

- Satu outlet dan satu akun staff. Belum ada multi-cabang atau banyak role.
- Pembayaran hanya dicatat manual (tunai/transfer); tidak ada payment gateway.
- Belum ada reset kata sandi lewat email atau notifikasi WhatsApp.
- Invoice dibagikan sebagai hasil cetak/PDF browser; tautan invoice staff tetap memerlukan login.
- Laporan memakai zona waktu Asia/Jakarta dan belum mendukung ekspor Excel.

## Lisensi

MIT. Lihat `LICENSE` dan `THIRD_PARTY_NOTICES.md`.
