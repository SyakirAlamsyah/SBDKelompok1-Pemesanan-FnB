-- =====================================================================
-- Website Marketplace Danusan Mahasiswa (Danusaurus)
-- File    : full_dump.sql (1-Klik Import: Struktur + Data Dummy + View)
-- Bagian  : 4. Database Implementation
-- DBMS    : MySQL 8.0.16+ / MariaDB 10.2.1+ (XAMPP)
-- =====================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+07:00";
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS db_danusaurus
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_danusaurus;

SET FOREIGN_KEY_CHECKS = 0;

DROP VIEW IF EXISTS v_rincian_pesanan;
DROP VIEW IF EXISTS v_katalog_produk_aktif;
DROP VIEW IF EXISTS v_laporan_penjualan_toko;

DROP TABLE IF EXISTS detail_pesanan;
DROP TABLE IF EXISTS pesanan;
DROP TABLE IF EXISTS produk;
DROP TABLE IF EXISTS toko;
DROP TABLE IF EXISTS seller;
DROP TABLE IF EXISTS admin;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Tabel admin
CREATE TABLE admin (
  id_admin    INT          NOT NULL AUTO_INCREMENT,
  nama_admin  VARCHAR(100) NOT NULL,
  username    VARCHAR(50)  NOT NULL,
  email       VARCHAR(100) NOT NULL,
  password    VARCHAR(255) NOT NULL,
  PRIMARY KEY (id_admin),
  UNIQUE KEY uq_admin_username (username),
  UNIQUE KEY uq_admin_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel seller
CREATE TABLE seller (
  id_seller       INT          NOT NULL AUTO_INCREMENT,
  nim             VARCHAR(20)  NOT NULL,
  nama_seller     VARCHAR(100) NOT NULL,
  email           VARCHAR(100) NOT NULL,
  no_hp           VARCHAR(20)  NOT NULL,
  password        VARCHAR(255) NOT NULL,
  fakultas_prodi  VARCHAR(100) NOT NULL,
  PRIMARY KEY (id_seller),
  UNIQUE KEY uq_seller_nim (nim),
  UNIQUE KEY uq_seller_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel toko
CREATE TABLE toko (
  id_toko             INT          NOT NULL AUTO_INCREMENT,
  id_seller           INT          NOT NULL,
  id_admin            INT          NULL,
  nama_toko           VARCHAR(100) NOT NULL,
  deskripsi_toko      TEXT         NULL,
  kontak_toko         VARCHAR(20)  NOT NULL,
  nama_organisasi     VARCHAR(100) NOT NULL,
  info_organisasi     TEXT         NOT NULL,
  file_surat_izin     VARCHAR(255) NOT NULL,
  status_verifikasi   ENUM('Menunggu Verifikasi', 'Disetujui', 'Ditolak')
                      NOT NULL DEFAULT 'Menunggu Verifikasi',
  catatan_admin       TEXT         NULL,
  tanggal_daftar      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tanggal_verifikasi  DATETIME     NULL,
  PRIMARY KEY (id_toko),
  KEY idx_toko_seller (id_seller),
  KEY idx_toko_admin (id_admin),
  KEY idx_toko_status (status_verifikasi),
  CONSTRAINT fk_toko_seller
    FOREIGN KEY (id_seller) REFERENCES seller(id_seller)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_toko_admin
    FOREIGN KEY (id_admin) REFERENCES admin(id_admin)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel produk
CREATE TABLE produk (
  id_produk         INT           NOT NULL AUTO_INCREMENT,
  id_toko           INT           NOT NULL,
  nama_produk       VARCHAR(100)  NOT NULL,
  kategori          ENUM('Makanan', 'Minuman') NOT NULL,
  deskripsi_produk  TEXT          NULL,
  harga             DECIMAL(10,2) NOT NULL,
  stok              INT           NOT NULL,
  foto_produk       VARCHAR(255)  NULL,
  status_produk     ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  PRIMARY KEY (id_produk),
  KEY idx_produk_toko (id_toko),
  KEY idx_produk_kategori_status (kategori, status_produk),
  CONSTRAINT chk_produk_harga CHECK (harga >= 0),
  CONSTRAINT chk_produk_stok  CHECK (stok >= 0),
  CONSTRAINT fk_produk_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id_toko)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel pesanan
CREATE TABLE pesanan (
  id_pesanan          INT           NOT NULL AUTO_INCREMENT,
  id_toko             INT           NOT NULL,
  kode_pesanan        VARCHAR(30)   NOT NULL,
  nama_pembeli        VARCHAR(100)  NOT NULL,
  no_wa_pembeli       VARCHAR(20)   NOT NULL,
  metode_pengambilan  ENUM('COD/Meet-up', 'Delivery') NOT NULL,
  lokasi_kampus       TEXT          NOT NULL,
  catatan_pembeli     TEXT          NULL,
  total_harga         DECIMAL(12,2) NOT NULL,
  status_pesanan      ENUM(
                        'Menunggu Konfirmasi',
                        'Diproses',
                        'Siap Meet-up',
                        'Dalam Pengiriman',
                        'Selesai',
                        'Dibatalkan'
                      ) NOT NULL DEFAULT 'Menunggu Konfirmasi',
  alasan_penolakan    TEXT          NULL,
  tanggal_pesanan     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pesanan),
  UNIQUE KEY uq_pesanan_kode (kode_pesanan),
  KEY idx_pesanan_toko (id_toko),
  KEY idx_pesanan_status_tanggal (status_pesanan, tanggal_pesanan),
  CONSTRAINT chk_pesanan_total CHECK (total_harga >= 0),
  CONSTRAINT fk_pesanan_toko
    FOREIGN KEY (id_toko) REFERENCES toko(id_toko)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel detail_pesanan
CREATE TABLE detail_pesanan (
  id_detail_pesanan  INT           NOT NULL AUTO_INCREMENT,
  id_pesanan         INT           NOT NULL,
  id_produk          INT           NOT NULL,
  jumlah             INT           NOT NULL,
  harga_satuan       DECIMAL(10,2) NOT NULL,
  subtotal           DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (id_detail_pesanan),
  KEY idx_detail_pesanan (id_pesanan),
  KEY idx_detail_produk (id_produk),
  CONSTRAINT chk_detail_jumlah   CHECK (jumlah > 0),
  CONSTRAINT chk_detail_harga    CHECK (harga_satuan >= 0),
  CONSTRAINT chk_detail_subtotal CHECK (subtotal = jumlah * harga_satuan),
  CONSTRAINT fk_detail_pesanan
    FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_detail_produk
    FOREIGN KEY (id_produk) REFERENCES produk(id_produk)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- DATA DUMMY
-- =====================================================================

INSERT INTO admin (id_admin, nama_admin, username, email, password) VALUES
  (1, 'Rina Maharani', 'rina_admin', 'rina@kampus.ac.id',       '$2y$10$DUMMYHASHADMIN123000000000000000000000000000000000000'),
  (2, 'Budi Santoso',  'budi_admin', 'budi.admin@kampus.ac.id', '$2y$10$DUMMYHASHADMIN456000000000000000000000000000000000000');

INSERT INTO seller (id_seller, nim, nama_seller, email, no_hp, password, fakultas_prodi) VALUES
  (1, '20250101', 'Nanda Pratama', 'nanda@kampus.ac.id', '085211110001', '$2y$10$DUMMYHASHSELLER12300000000000000000000000000000000000', 'FTEN / Teknik Informatika'),
  (2, '20250102', 'Alya Putri',    'alya@kampus.ac.id',  '085211110002', '$2y$10$DUMMYHASHSELLER45600000000000000000000000000000000000', 'FTEN / Sistem Informasi'),
  (3, '20250103', 'Dimas Saputra', 'dimas@kampus.ac.id', '085211110003', '$2y$10$DUMMYHASHSELLER78900000000000000000000000000000000000', 'FT / Teknik Elektro');

INSERT INTO toko (
  id_toko, id_seller, id_admin, nama_toko, deskripsi_toko, kontak_toko,
  nama_organisasi, info_organisasi, file_surat_izin,
  status_verifikasi, catatan_admin, tanggal_daftar, tanggal_verifikasi
) VALUES
  (1, 1, 1, 'Danus HMTI', 'Snack dan minuman segar dana usaha HMTI.', '085211110001',
   'HMTI', 'Himpunan Mahasiswa Teknik Informatika', 'uploads/surat_izin_hmti.pdf',
   'Disetujui', NULL, '2026-11-01 09:00:00', '2026-11-02 10:30:00'),

  (2, 1, 1, 'Nanda Kopi & Snack', 'Kopi susu dan pastry buatan mahasiswa.', '085211110001',
   'UKM Kewirausahaan', 'Unit Kegiatan Mahasiswa Kewirausahaan Kampus', 'uploads/surat_izin_ukm_kwu.pdf',
   'Disetujui', NULL, '2026-11-05 13:15:00', '2026-11-06 08:45:00'),

  (3, 2, NULL, 'Dapur HMIF', 'Aneka bento dan minuman dingin untuk makan siang.', '085211110002',
   'HMIF', 'Himpunan Mahasiswa Informatika', 'uploads/surat_izin_hmif.pdf',
   'Menunggu Verifikasi', NULL, '2026-12-20 11:00:00', NULL),

  (4, 3, 2, 'Danus Elektro Berkah', 'Jajanan sore di sekitar Gedung Elektro.', '085211110003',
   'HME', 'Himpunan Mahasiswa Elektro', 'uploads/surat_izin_hme.pdf',
   'Ditolak', 'Surat rekomendasi belum ditandatangani pembina.', '2026-12-01 15:00:00', '2026-12-03 14:20:00');

INSERT INTO produk (
  id_produk, id_toko, nama_produk, kategori, deskripsi_produk,
  harga, stok, foto_produk, status_produk
) VALUES
  (1, 1, 'Risol Mayo',        'Makanan', 'Risol isi smoked beef, telur, dan mayo.',       5000.00, 25, 'uploads/risol_mayo.jpg',   'Aktif'),
  (2, 1, 'Es Teh Manis',      'Minuman', 'Teh melati dingin ukuran cup 16oz.',            4000.00, 30, 'uploads/es_teh.jpg',       'Aktif'),
  (3, 1, 'Nasi Bakar Ayam',   'Makanan', 'Nasi bakar daun kemangi suwir ayam pedas.',    15000.00, 10, 'uploads/nasi_bakar.jpg',   'Aktif'),
  (4, 1, 'Pudding Coklat',    'Makanan', 'Pudding coklat vla vanila (stok habis).',       8000.00,  0, 'uploads/pudding.jpg',      'Nonaktif'),
  (5, 2, 'Es Kopi Susu Aren', 'Minuman', 'Espresso house blend, susu segar, gula aren.', 12000.00, 20, 'uploads/kopi_susu.jpg',    'Aktif'),
  (6, 2, 'Croissant Coklat',  'Makanan', 'Pastry butter isi coklat lumer.',              10000.00, 15, 'uploads/croissant.jpg',    'Aktif'),
  (7, 2, 'Matcha Latte',      'Minuman', 'Matcha premium dingin (menu baru).',           14000.00, 12, 'uploads/matcha_latte.jpg', 'Aktif'),
  (8, 2, 'Tahu Walik',        'Makanan', 'Tahu krispi isi aci pedas isi 5 pcs.',         10000.00, 18, 'uploads/tahu_walik.jpg',   'Aktif');

INSERT INTO pesanan (
  id_pesanan, id_toko, kode_pesanan, nama_pembeli, no_wa_pembeli, metode_pengambilan,
  lokasi_kampus, catatan_pembeli, total_harga, status_pesanan,
  alasan_penolakan, tanggal_pesanan
) VALUES
  (1, 1, 'ORD-20261110-001', 'Budi',   '081234560001', 'COD/Meet-up', 'Gedung A Lantai 1',     'Saus sambal pisah ya.', 14000.00, 'Selesai',             NULL,                           '2026-11-10 10:15:00'),
  (2, 1, 'ORD-20261118-002', 'Siti',   '081234560002', 'Delivery',    'Gedung B Ruang 204',    NULL,                    38000.00, 'Selesai',             NULL,                           '2026-11-18 12:30:00'),
  (3, 2, 'ORD-20261202-003', 'Rizky',  '081234560003', 'COD/Meet-up', 'Kantin Utama',          'Es sedikit saja.',      34000.00, 'Selesai',             NULL,                           '2026-12-02 09:45:00'),
  (4, 2, 'ORD-20261215-004', 'Maya',   '081234560004', 'Delivery',    'Perpustakaan Lantai 2', NULL,                    32000.00, 'Dalam Pengiriman',    NULL,                           '2026-12-15 14:10:00'),
  (5, 1, 'ORD-20261228-005', 'Farhan', '081234560005', 'COD/Meet-up', 'Lobby Auditorium',      'Jam 12.00 tepat.',      15000.00, 'Menunggu Konfirmasi', NULL,                           '2026-12-28 11:00:00'),
  (6, 2, 'ORD-20261229-006', 'Citra',  '081234560006', 'Delivery',    'Gedung C Lab 3',        NULL,                    20000.00, 'Dibatalkan',          'Stok croissant sedang habis.', '2026-12-29 13:20:00');

INSERT INTO detail_pesanan (id_detail_pesanan, id_pesanan, id_produk, jumlah, harga_satuan, subtotal) VALUES
  (1,  1, 1, 2,  5000.00, 10000.00),
  (2,  1, 2, 1,  4000.00,  4000.00),
  (3,  2, 3, 2, 15000.00, 30000.00),
  (4,  2, 2, 2,  4000.00,  8000.00),
  (5,  3, 5, 2, 12000.00, 24000.00),
  (6,  3, 6, 1, 10000.00, 10000.00),
  (7,  4, 5, 1, 12000.00, 12000.00),
  (8,  4, 8, 2, 10000.00, 20000.00),
  (9,  5, 1, 3,  5000.00, 15000.00),
  (10, 6, 6, 2, 10000.00, 20000.00);

-- Reset AUTO_INCREMENT agar konsisten dengan data dummy
ALTER TABLE admin          AUTO_INCREMENT = 3;
ALTER TABLE seller         AUTO_INCREMENT = 4;
ALTER TABLE toko           AUTO_INCREMENT = 5;
ALTER TABLE produk         AUTO_INCREMENT = 9;
ALTER TABLE pesanan        AUTO_INCREMENT = 7;
ALTER TABLE detail_pesanan AUTO_INCREMENT = 11;

-- =====================================================================
-- VIEWS
-- =====================================================================

CREATE OR REPLACE VIEW v_laporan_penjualan_toko AS
SELECT
  t.id_toko,
  t.nama_toko,
  t.nama_organisasi,
  s.nama_seller,
  COUNT(ps.id_pesanan) AS jumlah_pesanan_selesai,
  COALESCE(SUM(ps.total_harga), 0) AS total_omzet
FROM toko t
INNER JOIN seller s ON t.id_seller = s.id_seller
LEFT JOIN pesanan ps
  ON t.id_toko = ps.id_toko
  AND ps.status_pesanan = 'Selesai'
WHERE t.status_verifikasi = 'Disetujui'
GROUP BY t.id_toko, t.nama_toko, t.nama_organisasi, s.nama_seller;

CREATE OR REPLACE VIEW v_katalog_produk_aktif AS
SELECT
  p.id_produk,
  p.nama_produk,
  p.kategori,
  p.deskripsi_produk,
  p.harga,
  p.stok,
  p.foto_produk,
  t.id_toko,
  t.nama_toko,
  t.nama_organisasi,
  t.kontak_toko
FROM produk p
INNER JOIN toko t ON p.id_toko = t.id_toko
WHERE t.status_verifikasi = 'Disetujui'
  AND p.status_produk = 'Aktif'
  AND p.stok > 0;

CREATE OR REPLACE VIEW v_rincian_pesanan AS
SELECT
  ps.id_pesanan,
  ps.kode_pesanan,
  ps.tanggal_pesanan,
  ps.nama_pembeli,
  ps.no_wa_pembeli,
  ps.metode_pengambilan,
  ps.lokasi_kampus,
  ps.status_pesanan,
  ps.total_harga,
  t.id_toko,
  t.nama_toko,
  p.id_produk,
  p.nama_produk,
  dp.jumlah,
  dp.harga_satuan,
  dp.subtotal
FROM pesanan ps
INNER JOIN toko t ON ps.id_toko = t.id_toko
INNER JOIN detail_pesanan dp ON ps.id_pesanan = dp.id_pesanan
INNER JOIN produk p ON dp.id_produk = p.id_produk;
