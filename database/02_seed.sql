-- =====================================================================
-- Website Marketplace Danusan Mahasiswa (Danusaurus)
-- File    : 02_seed.sql
-- Bagian  : 4. Database Implementation (Mengisi Data Dummy)
-- Catatan : Jalankan setelah 01_schema.sql. Password di bawah adalah placeholder format bcrypt; ganti dengan output password_hash() PHP sebelum demo login.
-- =====================================================================

USE db_danusaurus;

-- 1. Data dummy admin (2 akun)
INSERT INTO admin (nama_admin, username, email, password) VALUES
  ('Rina Maharani', 'rina_admin', 'rina@kampus.ac.id',       '$2y$10$DUMMYHASHADMIN123000000000000000000000000000000000000'),
  ('Budi Santoso',  'budi_admin', 'budi.admin@kampus.ac.id', '$2y$10$DUMMYHASHADMIN456000000000000000000000000000000000000');

-- 2. Data dummy seller (3 mahasiswa penjual)
INSERT INTO seller (nim, nama_seller, email, no_hp, password, fakultas_prodi) VALUES
  ('20250101', 'Nanda Pratama', 'nanda@kampus.ac.id', '085211110001', '$2y$10$DUMMYHASHSELLER12300000000000000000000000000000000000', 'FTEN / Teknik Informatika'),
  ('20250102', 'Alya Putri',    'alya@kampus.ac.id',  '085211110002', '$2y$10$DUMMYHASHSELLER45600000000000000000000000000000000000', 'FTEN / Sistem Informasi'),
  ('20250103', 'Dimas Saputra', 'dimas@kampus.ac.id', '085211110003', '$2y$10$DUMMYHASHSELLER78900000000000000000000000000000000000', 'FT / Teknik Elektro');

-- 3. Data dummy toko (4 toko: Nanda punya 2 toko sesuai BR-09; semua 3 status verifikasi terwakili)
INSERT INTO toko (
  id_seller, id_admin, nama_toko, deskripsi_toko, kontak_toko,
  nama_organisasi, info_organisasi, file_surat_izin,
  status_verifikasi, catatan_admin, tanggal_daftar, tanggal_verifikasi
) VALUES
  (1, 1, 'Danus HMTI', 'Snack dan minuman segar dana usaha HMTI.', '085211110001',
   'HMTI', 'Himpunan Mahasiswa Teknik Informatika', 'uploads/surat_izin_hmti.pdf',
   'Disetujui', NULL, '2026-11-01 09:00:00', '2026-11-02 10:30:00'),

  (1, 1, 'Nanda Kopi & Snack', 'Kopi susu dan pastry buatan mahasiswa.', '085211110001',
   'UKM Kewirausahaan', 'Unit Kegiatan Mahasiswa Kewirausahaan Kampus', 'uploads/surat_izin_ukm_kwu.pdf',
   'Disetujui', NULL, '2026-11-05 13:15:00', '2026-11-06 08:45:00'),

  (2, NULL, 'Dapur HMIF', 'Aneka bento dan minuman dingin untuk makan siang.', '085211110002',
   'HMIF', 'Himpunan Mahasiswa Informatika', 'uploads/surat_izin_hmif.pdf',
   'Menunggu Verifikasi', NULL, '2026-12-20 11:00:00', NULL),

  (3, 2, 'Danus Elektro Berkah', 'Jajanan sore di sekitar Gedung Elektro.', '085211110003',
   'HME', 'Himpunan Mahasiswa Elektro', 'uploads/surat_izin_hme.pdf',
   'Ditolak', 'Surat rekomendasi belum ditandatangani pembina.', '2026-12-01 15:00:00', '2026-12-03 14:20:00');

-- 4. Data dummy produk (8 produk di toko yang sudah Disetujui: id_toko 1 dan 2)
--    Produk 4 (Pudding Coklat) & Produk 7 (Matcha Latte) belum pernah terjual untuk menguji LEFT JOIN.
INSERT INTO produk (
  id_toko, nama_produk, kategori, deskripsi_produk,
  harga, stok, foto_produk, status_produk
) VALUES
  (1, 'Risol Mayo',        'Makanan', 'Risol isi smoked beef, telur, dan mayo.',       5000.00, 25, 'uploads/risol_mayo.jpg',   'Aktif'),
  (1, 'Es Teh Manis',      'Minuman', 'Teh melati dingin ukuran cup 16oz.',            4000.00, 30, 'uploads/es_teh.jpg',       'Aktif'),
  (1, 'Nasi Bakar Ayam',   'Makanan', 'Nasi bakar daun kemangi suwir ayam pedas.',    15000.00, 10, 'uploads/nasi_bakar.jpg',   'Aktif'),
  (1, 'Pudding Coklat',    'Makanan', 'Pudding coklat vla vanila (stok habis).',       8000.00,  0, 'uploads/pudding.jpg',      'Nonaktif'),
  (2, 'Es Kopi Susu Aren', 'Minuman', 'Espresso house blend, susu segar, gula aren.', 12000.00, 20, 'uploads/kopi_susu.jpg',    'Aktif'),
  (2, 'Croissant Coklat',  'Makanan', 'Pastry butter isi coklat lumer.',              10000.00, 15, 'uploads/croissant.jpg',    'Aktif'),
  (2, 'Matcha Latte',      'Minuman', 'Matcha premium dingin (menu baru).',           14000.00, 12, 'uploads/matcha_latte.jpg', 'Aktif'),
  (2, 'Tahu Walik',        'Makanan', 'Tahu krispi isi aci pedas isi 5 pcs.',         10000.00, 18, 'uploads/tahu_walik.jpg',   'Aktif');

-- 5. Data dummy pesanan (6 pesanan di 2 bulan berbeda, COD/Meet-up & Delivery, berbagai status)
INSERT INTO pesanan (
  id_toko, kode_pesanan, nama_pembeli, no_wa_pembeli, metode_pengambilan,
  lokasi_kampus, catatan_pembeli, total_harga, status_pesanan,
  alasan_penolakan, tanggal_pesanan
) VALUES
  (1, 'ORD-20261110-001', 'Budi',   '081234560001', 'COD/Meet-up', 'Gedung A Lantai 1',     'Saus sambal pisah ya.', 14000.00, 'Selesai',             NULL,                           '2026-11-10 10:15:00'),
  (1, 'ORD-20261118-002', 'Siti',   '081234560002', 'Delivery',    'Gedung B Ruang 204',    NULL,                    38000.00, 'Selesai',             NULL,                           '2026-11-18 12:30:00'),
  (2, 'ORD-20261202-003', 'Rizky',  '081234560003', 'COD/Meet-up', 'Kantin Utama',          'Es sedikit saja.',      34000.00, 'Selesai',             NULL,                           '2026-12-02 09:45:00'),
  (2, 'ORD-20261215-004', 'Maya',   '081234560004', 'Delivery',    'Perpustakaan Lantai 2', NULL,                    32000.00, 'Dalam Pengiriman',    NULL,                           '2026-12-15 14:10:00'),
  (1, 'ORD-20261228-005', 'Farhan', '081234560005', 'COD/Meet-up', 'Lobby Auditorium',      'Jam 12.00 tepat.',      15000.00, 'Menunggu Konfirmasi', NULL,                           '2026-12-28 11:00:00'),
  (2, 'ORD-20261229-006', 'Citra',  '081234560006', 'Delivery',    'Gedung C Lab 3',        NULL,                    20000.00, 'Dibatalkan',          'Stok croissant sedang habis.', '2026-12-29 13:20:00');

-- 6. Data dummy detail_pesanan (10 item; semua memenuhi CHECK subtotal = jumlah * harga_satuan)
INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal) VALUES
  (1, 1, 2,  5000.00, 10000.00),
  (1, 2, 1,  4000.00,  4000.00),
  (2, 3, 2, 15000.00, 30000.00),
  (2, 2, 2,  4000.00,  8000.00),
  (3, 5, 2, 12000.00, 24000.00),
  (3, 6, 1, 10000.00, 10000.00),
  (4, 5, 1, 12000.00, 12000.00),
  (4, 8, 2, 10000.00, 20000.00),
  (5, 1, 3,  5000.00, 15000.00),
  (6, 6, 2, 10000.00, 20000.00);
