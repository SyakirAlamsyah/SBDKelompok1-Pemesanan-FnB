-- =====================================================================
-- Website Marketplace Danusan Mahasiswa (Danusaurus)
-- File    : 01_schema.sql
-- Bagian  : 4. Database Implementation (Membuat Database, Tabel & Relasi)
-- DBMS    : MySQL 8.0.16+ / MariaDB 10.2.1+ (XAMPP)
-- Engine  : InnoDB | Charset: utf8mb4_unicode_ci
-- =====================================================================

CREATE DATABASE IF NOT EXISTS db_danusaurus
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_danusaurus;

-- 1. Tabel admin (induk)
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

-- 2. Tabel seller (induk)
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

-- 3. Tabel toko (relasi seller 1:N toko, admin 0..1:N toko)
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

-- 4. Tabel produk (relasi toko 1:N produk)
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

-- 5. Tabel pesanan (guest checkout: 1 pesanan = 1 toko)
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

-- 6. Tabel detail_pesanan (relasi pesanan 1:N detail_pesanan, produk 1:N detail_pesanan)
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
