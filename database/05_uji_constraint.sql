-- =====================================================================
-- Website Marketplace Danusan Mahasiswa (Danusaurus)
-- File    : 05_uji_constraint.sql
-- Bagian  : Pengujian Negatif Constraint & Referential Integrity (Opsional)
-- Catatan : Semua query di bawah SENGAJA dirancang GAGAL (muncul error)
--           untuk membuktikan proteksi data di laporan Bagian 6.
--           Jalankan SATU PER SATU di phpMyAdmin setelah mengecek versi DBMS.
-- =====================================================================

USE db_danusaurus;

-- 0. Cek versi MySQL / MariaDB (CHECK aktif penuh di MariaDB 10.2.1+ / MySQL 8.0.16+)
SELECT VERSION() AS versi_dbms;

-- 1. Uji CHECK harga negatif (HARUS GAGAL: chk_produk_harga)
INSERT INTO produk (id_toko, nama_produk, kategori, harga, stok)
VALUES (1, 'Tes Harga Negatif', 'Makanan', -5000.00, 10);

-- 2. Uji CHECK stok negatif (HARUS GAGAL: chk_produk_stok)
INSERT INTO produk (id_toko, nama_produk, kategori, harga, stok)
VALUES (1, 'Tes Stok Negatif', 'Minuman', 5000.00, -1);

-- 3. Uji CHECK subtotal tidak sesuai jumlah * harga_satuan (HARUS GAGAL: chk_detail_subtotal)
INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal)
VALUES (1, 1, 2, 5000.00, 99999.00);

-- 4. Uji UNIQUE NIM seller (HARUS GAGAL: uq_seller_nim)
INSERT INTO seller (nim, nama_seller, email, no_hp, password, fakultas_prodi)
VALUES ('20250101', 'Duplikat Nanda', 'duplikat@kampus.ac.id', '085299990000', 'hash', 'FTEN / TI');

-- 5. Uji ON DELETE RESTRICT pada toko yang punya pesanan (HARUS GAGAL: fk_pesanan_toko)
DELETE FROM toko WHERE id_toko = 1;

-- 6. Uji ON DELETE RESTRICT pada produk yang pernah dipesan (HARUS GAGAL: fk_detail_produk)
DELETE FROM produk WHERE id_produk = 1;

-- 7. Uji ON DELETE RESTRICT pada seller yang masih memiliki toko (HARUS GAGAL: fk_toko_seller)
DELETE FROM seller WHERE id_seller = 1;
