-- =====================================================================
-- Website Marketplace Danusan Mahasiswa (Danusaurus)
-- File    : 03_crud.sql
-- Bagian  : 4. Database Implementation (Implementasi CRUD + Transaksi Atomik)
-- Catatan : Jalankan query SATU PER SATU di tab SQL phpMyAdmin agar data dummy
--           tidak berubah sebelum selesai mengambil screenshot laporan.
--           Untuk backend PHP (Bagian 5), wajib gunakan prepared statements (?).
-- =====================================================================

USE db_danusaurus;

-- ---------------------------------------------------------------------
-- A. CREATE (INSERT)
-- ---------------------------------------------------------------------

-- A1. Registrasi seller baru
INSERT INTO seller (nim, nama_seller, email, no_hp, password, fakultas_prodi)
VALUES ('20250104', 'Raka Wijaya', 'raka@kampus.ac.id', '085211110004',
        '$2y$10$REPLACE_WITH_PHP_PASSWORD_HASH', 'FTEN / Teknik Informatika');

-- A2. Pengajuan pendaftaran toko baru (status otomatis 'Menunggu Verifikasi')
INSERT INTO toko (
  id_seller, nama_toko, deskripsi_toko, kontak_toko,
  nama_organisasi, info_organisasi, file_surat_izin
) VALUES (
  4, 'Snack Teknik Jaya', 'Camilan ringan untuk kegiatan organisasi.', '085211110004',
  'BEM FTEN', 'Badan Eksekutif Mahasiswa Fakultas Telematika dan Energi',
  'uploads/surat_izin_bem_ften.pdf'
);

-- A3. Seller menambah produk baru
INSERT INTO produk (id_toko, nama_produk, kategori, deskripsi_produk, harga, stok, foto_produk)
VALUES (1, 'Lumpia Semarang', 'Makanan', 'Lumpia rebung gurih isi 3 pcs.', 12000.00, 15, 'uploads/lumpia.jpg');


-- ---------------------------------------------------------------------
-- B. READ (SELECT)
-- ---------------------------------------------------------------------

-- B1. Daftar seluruh admin (tanpa menampilkan hash password)
SELECT id_admin, nama_admin, username, email
FROM admin
ORDER BY id_admin ASC;

-- B2. Katalog pembeli: hanya produk Aktif, stok > 0, dari toko Disetujui (pencarian LIKE)
SELECT p.id_produk, p.nama_produk, p.kategori, p.harga, p.stok, t.nama_toko, t.nama_organisasi
FROM produk p
INNER JOIN toko t ON p.id_toko = t.id_toko
WHERE t.status_verifikasi = 'Disetujui'
  AND p.status_produk = 'Aktif'
  AND p.stok > 0
  AND p.nama_produk LIKE '%es%'
ORDER BY p.harga ASC;

-- B3. Daftar pengajuan toko yang masih menunggu verifikasi admin
SELECT id_toko, nama_toko, nama_organisasi, file_surat_izin, status_verifikasi, tanggal_daftar
FROM toko
WHERE status_verifikasi = 'Menunggu Verifikasi'
ORDER BY tanggal_daftar ASC;

-- B4. Lacak status pesanan guest menggunakan kode_pesanan
SELECT kode_pesanan, nama_pembeli, metode_pengambilan, lokasi_kampus,
       total_harga, status_pesanan, alasan_penolakan, tanggal_pesanan
FROM pesanan
WHERE kode_pesanan = 'ORD-20261228-005';


-- ---------------------------------------------------------------------
-- C. UPDATE
-- ---------------------------------------------------------------------

-- C1. Admin menyetujui pengajuan toko (FR-23 & BR-07)
UPDATE toko
SET id_admin = 1,
    status_verifikasi = 'Disetujui',
    catatan_admin = 'Dokumen lengkap dan telah ditandatangani pembina.',
    tanggal_verifikasi = NOW()
WHERE id_toko = 3;

-- C2. Seller memperbarui harga dan stok produk
UPDATE produk
SET harga = 5500.00, stok = 30
WHERE id_produk = 1 AND id_toko = 1;

-- C3. Seller memperbarui status pesanan
UPDATE pesanan
SET status_pesanan = 'Siap Meet-up'
WHERE id_pesanan = 5 AND id_toko = 1;

-- C4. Seller menolak/membatalkan pesanan dengan alasan_penolakan
UPDATE pesanan
SET status_pesanan = 'Dibatalkan',
    alasan_penolakan = 'Bahan baku habis mendadak.'
WHERE id_pesanan = 5 AND id_toko = 1;

-- C5. Soft delete produk yang sudah terikat riwayat transaksi (hindari error FK RESTRICT)
UPDATE produk
SET status_produk = 'Nonaktif', stok = 0
WHERE id_produk = 1 AND id_toko = 1;


-- ---------------------------------------------------------------------
-- D. DELETE
-- ---------------------------------------------------------------------

-- D1. Hard delete produk yang BELUM PERNAH masuk detail_pesanan (contoh: id_produk = 4)
DELETE FROM produk
WHERE id_produk = 4
  AND NOT EXISTS (
    SELECT 1 FROM detail_pesanan dp WHERE dp.id_produk = produk.id_produk
  );

-- D2. Hard delete pesanan dibatalkan (otomatis menghapus detail_pesanan karena ON DELETE CASCADE)
DELETE FROM pesanan
WHERE id_pesanan = 6 AND status_pesanan = 'Dibatalkan';


-- ---------------------------------------------------------------------
-- E. BONUS NILAI PLUS: TRANSAKSI ATOMIK CHECKOUT (START TRANSACTION / COMMIT)
-- ---------------------------------------------------------------------
-- Memastikan INSERT pesanan, INSERT detail_pesanan, dan UPDATE stok berjalan
-- serentak. Jika salah satu langkah gagal (mis. stok tidak cukup), jalankan ROLLBACK.

START TRANSACTION;

INSERT INTO pesanan (
  id_toko, kode_pesanan, nama_pembeli, no_wa_pembeli,
  metode_pengambilan, lokasi_kampus, catatan_pembeli, total_harga
) VALUES (
  2, 'ORD-20270101-007', 'Dina', '081234560007',
  'COD/Meet-up', 'Taman Kampus', 'Tidak pakai sedotan.', 28000.00
);

SET @new_pesanan_id = LAST_INSERT_ID();

INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal)
VALUES (@new_pesanan_id, 7, 2, 14000.00, 28000.00);

UPDATE produk
SET stok = stok - 2
WHERE id_produk = 7 AND stok >= 2;

COMMIT;
-- (Pada PHP/PDO backend: cek $stmt->rowCount() === 1 pada UPDATE stok; jika 0, lakukan ROLLBACK.)
