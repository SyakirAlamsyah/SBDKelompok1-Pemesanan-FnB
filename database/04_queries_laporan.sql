-- =====================================================================
-- Website Marketplace Danusan Mahasiswa (Danusaurus)
-- File    : 04_queries_laporan.sql
-- Bagian  : 4. Database Implementation (Query JOIN, Agregasi, Laporan & VIEW)
-- Catatan : Semua query mematuhi mode strict ONLY_FULL_GROUP_BY.
-- =====================================================================

USE db_danusaurus;

-- =====================================================================
-- BAGIAN A: QUERY JOIN MULTI-TABEL
-- =====================================================================

-- A1. INNER JOIN (4 tabel): Rincian pesanan lengkap untuk penjual & admin
SELECT
  ps.kode_pesanan,
  ps.tanggal_pesanan,
  ps.nama_pembeli,
  ps.metode_pengambilan,
  ps.status_pesanan,
  t.nama_toko,
  p.nama_produk,
  dp.jumlah,
  dp.harga_satuan,
  dp.subtotal
FROM pesanan ps
INNER JOIN toko t ON ps.id_toko = t.id_toko
INNER JOIN detail_pesanan dp ON ps.id_pesanan = dp.id_pesanan
INNER JOIN produk p ON dp.id_produk = p.id_produk
ORDER BY ps.tanggal_pesanan DESC, ps.id_pesanan ASC, dp.id_detail_pesanan ASC;

-- A2. LEFT JOIN: Performa seluruh produk (produk belum terjual tetap muncul bernilai 0)
SELECT
  p.id_produk,
  t.nama_toko,
  p.nama_produk,
  p.kategori,
  p.stok,
  COALESCE(SUM(CASE WHEN ps.status_pesanan = 'Selesai' THEN dp.jumlah ELSE 0 END), 0) AS total_terjual,
  COALESCE(SUM(CASE WHEN ps.status_pesanan = 'Selesai' THEN dp.subtotal ELSE 0 END), 0) AS pendapatan_produk
FROM produk p
INNER JOIN toko t ON p.id_toko = t.id_toko
LEFT JOIN detail_pesanan dp ON p.id_produk = dp.id_produk
LEFT JOIN pesanan ps ON dp.id_pesanan = ps.id_pesanan
GROUP BY p.id_produk, t.nama_toko, p.nama_produk, p.kategori, p.stok
ORDER BY total_terjual DESC, p.nama_produk ASC;

-- A3. LEFT JOIN (Dashboard Admin): Daftar seluruh toko beserta seller & admin verifikator
SELECT
  t.id_toko,
  t.nama_toko,
  t.nama_organisasi,
  s.nim,
  s.nama_seller,
  t.status_verifikasi,
  COALESCE(a.nama_admin, 'Belum Diverifikasi') AS admin_verifikator,
  t.catatan_admin,
  t.tanggal_daftar,
  t.tanggal_verifikasi
FROM toko t
INNER JOIN seller s ON t.id_seller = s.id_seller
LEFT JOIN admin a ON t.id_admin = a.id_admin
ORDER BY t.tanggal_daftar DESC;


-- =====================================================================
-- BAGIAN B: QUERY AGREGASI (COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING)
-- =====================================================================

-- B1. Statistik harga dan stok produk aktif per kategori
SELECT
  kategori,
  COUNT(*) AS jumlah_item,
  ROUND(AVG(harga), 2) AS rata_rata_harga,
  MIN(harga) AS harga_termurah,
  MAX(harga) AS harga_termahal,
  SUM(stok) AS total_stok
FROM produk
WHERE status_produk = 'Aktif'
GROUP BY kategori;

-- B2. Jumlah toko per mahasiswa penjual (membuktikan relasi 1 seller : N toko sesuai BR-09)
SELECT
  s.id_seller,
  s.nim,
  s.nama_seller,
  COUNT(t.id_toko) AS jumlah_toko,
  SUM(CASE WHEN t.status_verifikasi = 'Disetujui' THEN 1 ELSE 0 END) AS toko_disetujui,
  SUM(CASE WHEN t.status_verifikasi = 'Menunggu Verifikasi' THEN 1 ELSE 0 END) AS toko_menunggu,
  SUM(CASE WHEN t.status_verifikasi = 'Ditolak' THEN 1 ELSE 0 END) AS toko_ditolak
FROM seller s
LEFT JOIN toko t ON s.id_seller = t.id_seller
GROUP BY s.id_seller, s.nim, s.nama_seller
ORDER BY jumlah_toko DESC, s.nama_seller ASC;

-- B3. Top 5 produk terlaris berdasarkan jumlah unit terjual (hanya pesanan Selesai)
SELECT
  p.id_produk,
  p.nama_produk,
  t.nama_toko,
  SUM(dp.jumlah) AS unit_terjual,
  SUM(dp.subtotal) AS total_pendapatan
FROM detail_pesanan dp
INNER JOIN pesanan ps ON dp.id_pesanan = ps.id_pesanan
INNER JOIN produk p ON dp.id_produk = p.id_produk
INNER JOIN toko t ON p.id_toko = t.id_toko
WHERE ps.status_pesanan = 'Selesai'
GROUP BY p.id_produk, p.nama_produk, t.nama_toko
ORDER BY unit_terjual DESC, total_pendapatan DESC
LIMIT 5;

-- B4. Distribusi jumlah pesanan dan nilai nominal berdasarkan status pesanan
SELECT
  status_pesanan,
  COUNT(*) AS jumlah_pesanan,
  SUM(total_harga) AS total_nominal
FROM pesanan
GROUP BY status_pesanan
ORDER BY jumlah_pesanan DESC;


-- =====================================================================
-- BAGIAN C: QUERY LAPORAN TRANSAKSI
-- =====================================================================

-- C1. Laporan omzet penjualan per toko periode Nov - Des 2026 (status = 'Selesai')
--     Menggunakan COUNT(DISTINCT ps.id_pesanan) agar transaksi multi-item tidak terhitung ganda.
SELECT
  t.id_toko,
  t.nama_toko,
  t.nama_organisasi,
  COUNT(DISTINCT ps.id_pesanan) AS jumlah_transaksi_selesai,
  SUM(dp.jumlah) AS total_unit_terjual,
  SUM(dp.subtotal) AS total_omzet
FROM pesanan ps
INNER JOIN toko t ON ps.id_toko = t.id_toko
INNER JOIN detail_pesanan dp ON ps.id_pesanan = dp.id_pesanan
WHERE ps.status_pesanan = 'Selesai'
  AND ps.tanggal_pesanan >= '2026-11-01'
  AND ps.tanggal_pesanan < '2027-01-01'
GROUP BY t.id_toko, t.nama_toko, t.nama_organisasi
HAVING total_omzet > 0
ORDER BY total_omzet DESC;

-- C2. Laporan transaksi bulanan berdasarkan metode pengambilan (COD/Meet-up vs Delivery)
SELECT
  DATE_FORMAT(tanggal_pesanan, '%Y-%m') AS bulan,
  metode_pengambilan,
  COUNT(*) AS jumlah_pesanan,
  SUM(total_harga) AS total_omzet
FROM pesanan
WHERE status_pesanan = 'Selesai'
GROUP BY DATE_FORMAT(tanggal_pesanan, '%Y-%m'), metode_pengambilan
ORDER BY bulan ASC, metode_pengambilan ASC;

-- C3. Laporan pesanan dibatalkan / ditolak beserta alasannya
SELECT
  ps.kode_pesanan,
  t.nama_toko,
  ps.nama_pembeli,
  ps.total_harga,
  ps.alasan_penolakan,
  ps.tanggal_pesanan
FROM pesanan ps
INNER JOIN toko t ON ps.id_toko = t.id_toko
WHERE ps.status_pesanan = 'Dibatalkan'
ORDER BY ps.tanggal_pesanan DESC;


-- =====================================================================
-- BAGIAN D: VIEW SIAP PAKAI UNTUK DASHBOARD BAGIAN 5
-- =====================================================================

-- D1. View ringkasan penjualan per toko yang sudah disetujui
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

-- D2. View katalog produk aktif untuk halaman depan pembeli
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

-- D3. View rincian pesanan lengkap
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
