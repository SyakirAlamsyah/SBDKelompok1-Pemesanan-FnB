-- ============================================================================
-- Danusaurus — Skema Database MySQL 8.0 (Siap Integrasi Backend REST API)
-- Selaras dengan lapisan kontrak frontend di: /assets/js/api.js
-- ============================================================================

CREATE DATABASE IF NOT EXISTS danusaurus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE danusaurus;

-- 1. users — Akun penjual (mahasiswa) dan admin kampus
CREATE TABLE users (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  email           VARCHAR(160) NOT NULL UNIQUE,
  phone_wa        VARCHAR(24)  NOT NULL,
  password_hash   VARCHAR(255) NOT NULL,
  role            ENUM('seller', 'admin') NOT NULL DEFAULT 'seller',
  status          ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. categories — Kategori produk marketplace
CREATE TABLE categories (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(80) NOT NULL UNIQUE,
  slug            VARCHAR(90) NOT NULL UNIQUE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. stores — Toko danusan multi-toko milik seller & alur verifikasi admin
CREATE TABLE stores (
  id                    BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id              BIGINT UNSIGNED NOT NULL,
  name                  VARCHAR(140) NOT NULL,
  org_name              VARCHAR(160) NOT NULL,
  org_type              ENUM('Himpunan', 'BEM', 'UKM', 'Kepanitiaan') NOT NULL,
  description           TEXT NOT NULL,
  phone_wa              VARCHAR(24) NOT NULL,
  qris_image_url        VARCHAR(255) NULL,
  permit_doc_url        VARCHAR(255) NOT NULL,
  permit_doc_name       VARCHAR(180) NULL,
  verification_status   ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  revision_number       INT UNSIGNED NOT NULL DEFAULT 1,
  admin_note            TEXT NULL,
  submitted_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_at           DATETIME NULL,
  verified_by           BIGINT UNSIGNED NULL,
  INDEX idx_stores_status (verification_status),
  INDEX idx_stores_owner (owner_id),
  CONSTRAINT fk_stores_owner FOREIGN KEY (owner_id) REFERENCES users(id),
  CONSTRAINT fk_stores_admin FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. products — Menu danusan & stok real-time per toko
CREATE TABLE products (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  store_id        BIGINT UNSIGNED NOT NULL,
  category_id     BIGINT UNSIGNED NOT NULL,
  name            VARCHAR(140) NOT NULL,
  description     TEXT NULL,
  price           INT UNSIGNED NOT NULL,
  stock           INT UNSIGNED NOT NULL DEFAULT 0,
  unit_label      VARCHAR(30) NOT NULL DEFAULT 'porsi',
  image_url       VARCHAR(255) NULL,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_store (store_id),
  INDEX idx_products_category (category_id),
  CONSTRAINT fk_products_store FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

-- 5. orders — Pesanan pembeli TANPA akun (1 toko per checkout)
CREATE TABLE orders (
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code        VARCHAR(32) NOT NULL UNIQUE, -- cth: DNS-2612-048
  store_id          BIGINT UNSIGNED NOT NULL,
  buyer_name        VARCHAR(120) NOT NULL,
  buyer_wa          VARCHAR(24) NOT NULL,
  delivery_method   ENUM('meetup', 'delivery') NOT NULL,
  meetup_point      VARCHAR(200) NOT NULL,
  payment_method    ENUM('qris', 'cod') NOT NULL,
  payment_proof_url VARCHAR(255) NULL,
  total_amount      INT UNSIGNED NOT NULL,
  status            ENUM('pending', 'processing', 'ready', 'completed', 'rejected') NOT NULL DEFAULT 'pending',
  reject_reason     TEXT NULL,
  period_key        CHAR(7) NOT NULL, -- YYYY-MM untuk laporan cepat
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_store_status (store_id, status),
  INDEX idx_orders_lookup (order_code, buyer_wa),
  INDEX idx_orders_period (period_key),
  CONSTRAINT fk_orders_store FOREIGN KEY (store_id) REFERENCES stores(id)
) ENGINE=InnoDB;

-- 6. order_items — Rincian item pesanan (snapshot harga & nama saat checkout)
CREATE TABLE order_items (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id        BIGINT UNSIGNED NOT NULL,
  product_id      BIGINT UNSIGNED NOT NULL,
  product_name    VARCHAR(140) NOT NULL,
  unit_price      INT UNSIGNED NOT NULL,
  qty             INT UNSIGNED NOT NULL,
  subtotal        INT UNSIGNED NOT NULL,
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

-- 7. stock_movements — Audit trail setiap pengurangan/pengembalian/restok
CREATE TABLE stock_movements (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id      BIGINT UNSIGNED NOT NULL,
  order_id        BIGINT UNSIGNED NULL,
  delta           INT NOT NULL, -- negatif saat checkout, positif saat ditolak/restok
  reason          ENUM('checkout_deduct', 'order_rejected_restore', 'seller_restock', 'manual_adjust') NOT NULL,
  note            VARCHAR(200) NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_movements_product (product_id),
  CONSTRAINT fk_movements_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_movements_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB;
