# Tugas Besar Sistem Basis Data (Dev README)

Dokumen ini adalah catatan kerja sementara untuk tim selama pengembangan aplikasi. Isinya akan diganti dengan dokumentasi akhir sebelum pengumpulan proyek.

## Ringkasan Proyek

Kita membangun aplikasi pemesanan makanan dan minuman online dengan konsep multi-merchant (seperti GrabFood atau ShopeeFood, bukan aplikasi untuk satu restoran tunggal).

Karena ini tugas mata kuliah Sistem Basis Data, inti penilaiannya ada pada kualitas rancangan dan implementasi database, termasuk alasan teknis di balik setiap keputusan desainnya (pemilihan entitas, relasi, normalisasi, constraint, sampai query). Aplikasi yang kita bangun berfungsi sebagai implementasi nyata di atas database tersebut.

Aktor awal yang sudah direncanakan:
- Pembeli
- Penjual (merchant)
- Admin

(Catatan: apakah alur kurir atau pengiriman dijadikan aktor terpisah atau cukup berupa status pesanan perlu diputuskan di tahap System Analysis.)

## Pembagian Kerja

Silakan lengkapi kolom PIC sesuai pembagian final kelompok.

| Area | Fokus Utama | PIC |
| --- | --- | --- |
| 1. System Analysis | Latar belakang, masalah, tujuan, scope, aktor, kebutuhan fungsional & non-fungsional, business rules, use case, activity diagram, user flow | [TBD] |
| 2. System Design | UI/UX, wireframe, arsitektur sistem, tech stack, perancangan modul, desain API (jika diperlukan), hak akses pengguna | [TBD] |
| 3. Database Design | Entitas & atribut, ERD, relational schema, normalisasi (1NF, 2NF, 3NF), PK & FK, data dictionary, tipe data & constraint | [TBD] |
| 4. Database Implementation | Pembuatan database, tabel & relasi, data dummy, CRUD, query JOIN, query agregasi, query laporan transaksi | [TBD] |
| 5. Application Development | Frontend pembeli, frontend penjual, frontend admin, backend, koneksi database, autentikasi & otorisasi, integrasi fitur | [TBD] |
| 6. Documentation & Presentation | Laporan proyek, screenshot aplikasi, dokumentasi DB & query, daftar software, slide, video presentasi, persiapan demo | Seluruh kelompok |

Selain enam area di atas, pengelolaan repo, koordinasi proyek, dan pengecekan kualitas (DevOps / PM / QA) dipegang oleh `[TBD]`.

## Deliverable yang Wajib Disiapkan dari Awal

Acuan format laporan tersimpan di repo ini pada file `FORMAT LAPORAN TUGAS KELOMPOK SBD.pdf`. Supaya pekerjaan tidak menumpuk menjelang pengumpulan, simpan artefak berikut setiap kali satu tahap selesai:

1. Materi Bab I (Latar Belakang): alasan pemilihan topik, masalah yang diangkat beserta solusinya, serta tujuan dan manfaat aplikasi.
2. Desain antarmuka: dokumentasi form input data, tampilan utama, dan tampilan report/laporan.
3. Desain dan implementasi database: struktur tabel, file SQL (DDL, data dummy, query JOIN/agregasi/laporan transaksi), dan diagram ERD yang sudah rapi.
4. Bahan pembahasan: screenshot untuk setiap form input, proses, laporan, tabel database, hasil query, dan ERD. Beri catatan singkat di setiap gambar agar mudah dipindahkan ke laporan.
5. Daftar software: catat semua tools yang benar-benar dipakai (DBMS, framework, editor, tool diagram) beserta versinya bila perlu.
6. Bahan presentasi: slide yang ringkas, video presentasi, dan pembagian bagian presentasi untuk semua anggota (setiap orang wajib ikut mempresentasikan bagiannya).

## Hal yang Perlu Disepakati Sebelum Mulai Ngoding

- Nama aplikasi dan repo remote (GitHub/GitLab).
- Tech stack: DBMS, backend, frontend, serta tool untuk wireframe dan ERD.
- Batasan fitur MVP: alur pemesanan minimum dari pilih merchant sampai pesanan selesai, simulasi pembayaran, dan laporan transaksi yang dibutuhkan.
- Struktur folder repo setelah stack ditentukan (misalnya pemisahan folder `docs/`, `database/`, `backend/`, `frontend/`).

## Aturan Dasar Repo

- `FORMAT LAPORAN TUGAS KELOMPOK SBD.pdf` tetap disimpan di repo sebagai referensi bersama.
- `RUBRIK PENILAIAN PRESENTASI KELOMPOK.pdf` masuk ke `.gitignore` dan tidak ikut di-push ke repo.
- Jangan commit kredensial lokal atau file `.env`. Kalau butuh konfigurasi environment, sertakan `.env.example`.
- Setelah pengembangan kode dimulai, kerjakan fitur di branch terpisah dari `main` lalu ajukan Pull Request agar PM/DevOps bisa cek sebelum merge.
- Simpan skrip SQL (skema, seed data dummy, dan contoh query) di dalam repo agar semua anggota memakai struktur database yang sama.
