# Paket Implementasi Database — Website Marketplace Danusan Mahasiswa (Danusaurus)

Paket ini berisi seluruh artefak SQL untuk memenuhi **Bagian 4: Database Implementation** sesuai rancangan 6 tabel 3NF pada dokumen proyek (`DATA DICT`, `ERD`, `NORMALISASI DATA`, dan `CONSTRAINT TAMBAHAN`).

## 1. Pemetaan Checklist Poin 4

| Checklist Poin 4 | File SQL Terkait |
| :--- | :--- |
| Membuat database (`db_danusaurus`, `utf8mb4_unicode_ci`) | `01_schema.sql` / `full_dump.sql` |
| Membuat 6 tabel, PK, FK, UNIQUE, DEFAULT, CHECK, dan relasi | `01_schema.sql` / `full_dump.sql` |
| Mengisi data dummy (admin, seller, toko, produk, pesanan, detail_pesanan) | `02_seed.sql` / `full_dump.sql` |
| Implementasi CRUD (`INSERT`, `SELECT`, `UPDATE`, `DELETE`, soft delete, transaksi atomik) | `03_crud.sql` |
| Query JOIN (`INNER JOIN` 4 tabel & `LEFT JOIN`) | `04_queries_laporan.sql` |
| Query agregasi (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`) | `04_queries_laporan.sql` |
| Query laporan transaksi + `VIEW` siap pakai | `04_queries_laporan.sql` |
| Uji negatif constraint & referential integrity (bonus dokumentasi) | `05_uji_constraint.sql` |

## 2. Cara Import di phpMyAdmin (XAMPP)

### Opsi A — Cepat (1 Klik untuk Tim Bagian 5)
1. Buka `http://localhost/phpmyadmin`.
2. Klik tab **Import**.
3. Pilih file `full_dump.sql` → klik **Import / Go**.
4. Database `db_danusaurus`, 6 tabel, data dummy, dan 3 `VIEW` langsung siap dipakai.

### Opsi B — Bertahap (Untuk Screenshot Bagian 6)
Import berurutan lewat tab **Import**:
1. `01_schema.sql`
2. `02_seed.sql`
3. `04_queries_laporan.sql`

*(Catatan: `03_crud.sql` dan `05_uji_constraint.sql` dijalankan **satu per satu** di tab **SQL**, bukan di-import sekaligus, karena berisi contoh perubahan/penghapusan dan uji error).*

## 3. Akun Uji Data Dummy

Ganti string placeholder password (`$2y$10$DUMMYHASH...`) dengan hasil `password_hash('...', PASSWORD_DEFAULT)` di PHP saat mengintegrasikan fitur login Bagian 5.

## 4. Daftar Screenshot yang Perlu Diambil untuk Bagian 6

1. Tab **Structure** dan **More → Designer** di phpMyAdmin (menampilkan 6 tabel dan 6 garis relasi FK).
2. Isi tabel setelah import `02_seed.sql`.
3. Hasil eksekusi query CRUD di `03_crud.sql`.
4. Hasil eksekusi query `JOIN`, agregasi, dan laporan transaksi di `04_queries_laporan.sql`.
5. Hasil `SELECT * FROM v_laporan_penjualan_toko;`.
6. (Opsional) Bukti error constraint `CHECK` / `ON DELETE RESTRICT` dari `05_uji_constraint.sql`.

## 5. Catatan Sinkronisasi dengan Bagian 3 & Bagian 5

- Versi skema yang dipakai adalah versi final 6 tabel (`admin`, `seller`, `toko`, `produk`, `pesanan`, `detail_pesanan`).
- Kolom `produk.kategori` saat ini menggunakan `ENUM('Makanan', 'Minuman')` sesuai `DATA DICT`. Jika admin wajib menambah kategori dinamis dari dashboard, sepakati dengan Bagian 3 untuk memisahkannya menjadi tabel `kategori`.
- Untuk backend PHP (Bagian 5), gunakan **prepared statements** (`?` pada `mysqli` / PDO) untuk mencegah SQL Injection.
- Constraint `CHECK` berjalan aktif di **MariaDB 10.2.1+** atau **MySQL 8.0.16+**.
