/**
 * ============================================================================
 * Danusaurus — Lapisan API & Kontrak REST Backend (db_danusaurus — MySQL 8/MariaDB)
 * ============================================================================
 *
 * Selaras 100% dengan skema 6 tabel + 3 VIEW milik rekan Anda:
 *   Tabel : admin, seller, toko, produk, pesanan, detail_pesanan
 *   VIEW  : v_katalog_produk_aktif, v_laporan_penjualan_toko, v_rincian_pesanan
 *
 * CATATAN KEAMANAN BACKEND (PHP/PDO atau Node.js mysql2):
 *   1. Wajib gunakan prepared statements (`?` atau named params) di SEMUA query
 *      untuk mencegah SQL Injection.
 *   2. Password di tabel `admin` & `seller` WAJIB di-hash (`password_hash()` PHP
 *      atau `bcrypt` Node) dan JANGAN PERNAH di-SELECT / dikirim ke response API.
 *   3. Saat checkout (`POST /api/pesanan`), wajib jalankan TRANSAKSI ATOMIK:
 *      START TRANSACTION
 *        a) INSERT INTO pesanan (...)
 *        b) Untuk setiap item di detail_pesanan:
 *           - UPDATE produk SET stok = stok - ? WHERE id_produk = ? AND stok >= ? AND status_produk = 'Aktif'
 *           - Jika rowCount() === 0 -> ROLLBACK & return HTTP 409 (stok berubah)
 *           - INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal)
 *             (pastikan subtotal = jumlah * harga_satuan sesuai CHECK chk_detail_subtotal)
 *      COMMIT
 *   4. Saat pesanan diubah ke 'Dibatalkan' (`PATCH /api/pesanan/:id/status`), wajib
 *      isi `alasan_penolakan` dan kembalikan stok secara atomik di dalam transaksi:
 *      UPDATE produk p INNER JOIN detail_pesanan dp ON p.id_produk = dp.id_produk
 *        SET p.stok = p.stok + dp.jumlah WHERE dp.id_pesanan = ?
 *   5. Untuk hapus produk yang sudah pernah ada di `detail_pesanan` (FK RESTRICT),
 *      lakukan SOFT DELETE: UPDATE produk SET status_produk = 'Nonaktif', stok = 0.
 *
 * KONTRAK ENDPOINT PHP/PDO (relatif `./api/`):
 * ----------------------------------------------------------------------------
 * GET    ./api/catalog.php?q=&kategori=&id_toko=       -> SELECT * FROM v_katalog_produk_aktif
 * POST   ./api/orders.php (multipart/form-data)        -> Transaksi atomik INSERT pesanan + detail_pesanan + UPDATE produk SET stok = stok - qty
 * GET    ./api/track.php?kode_pesanan=&no_wa_pembeli=  -> SELECT pesanan + detail_pesanan (verifikasi kode & no_wa_pembeli)
 *
 * POST   ./api/auth_login.php                          -> Login seller (email/NIM) atau admin (username/email) via password_verify()
 * POST   ./api/auth_register.php                       -> INSERT INTO seller (nim, nama_seller, email, no_hp, password, fakultas_prodi)
 *
 * GET    ./api/seller_toko.php?id_seller=              -> Daftar toko milik seller
 * POST   ./api/seller_toko.php (multipart/form-data)   -> Ajukan toko baru (file_surat_izin + opsional qris_image)
 * PUT    ./api/seller_toko.php?id_toko=                -> Revisi toko -> status 'Menunggu Verifikasi'
 * GET    ./api/seller_produk.php?id_toko=              -> Daftar produk per toko
 * POST   ./api/seller_produk.php (multipart/form-data) -> Tambah produk (kategori: 'Makanan'|'Minuman', status_produk)
 * PUT    ./api/seller_produk.php?id_produk=            -> Edit produk (harga >= 0, stok >= 0)
 * DELETE ./api/seller_produk.php?id_produk=            -> Hard delete / soft delete Nonaktif jika ada FK detail_pesanan
 * GET    ./api/seller_pesanan.php?id_toko=             -> Pesanan masuk per toko + detail_pesanan
 * PATCH  ./api/seller_pesanan.php?id_pesanan=          -> Update status_pesanan; bila 'Dibatalkan' wajib alasan_penolakan + kembalikan stok otomatis dalam transaksi
 *
 * GET    ./api/admin_toko.php?status_verifikasi=       -> Antrean verifikasi toko
 * PATCH  ./api/admin_toko.php?id_toko=                 -> Setujui/Tolak (isi id_admin, tanggal_verifikasi, catatan_admin)
 * GET    ./api/admin_pengguna.php                      -> Daftar seller & admin (tanpa kolom password)
 * GET    ./api/admin_laporan.php?type=toko|rincian     -> VIEW v_laporan_penjualan_toko & v_rincian_pesanan
 */

import { SEED_DB_DANUSAURUS } from './seed.js';
import { formatDateTimeSql, readFileAsDataUrl } from './utils.js';

export const API_CONFIG = {
  API_BASE_URL: './api',
  USE_MOCK_FALLBACK: true,
  STORAGE_KEY: 'db_danusaurus_fallback_v2',
  // Flag opsional / frontend-ready: aktifkan bila kolom migrasi `qris_image_url` & `bukti_qris_url` sudah ditambahkan di MySQL
  ENABLE_OPTIONAL_QRIS: true,
};

function loadDb() {
  try {
    const raw = localStorage.getItem(API_CONFIG.STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore corrupt cache */ }
  const fresh = structuredClone(SEED_DB_DANUSAURUS);
  saveDb(fresh);
  return fresh;
}

function saveDb(db) {
  localStorage.setItem(API_CONFIG.STORAGE_KEY, JSON.stringify(db));
}

function nextId(rows, key) {
  return rows.reduce((max, r) => Math.max(max, Number(r[key]) || 0), 0) + 1;
}

function generateKodePesanan(db) {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const seq = String(db.pesanan.length + 1).padStart(3, '0');
  return `ORD-${ymd}-${seq}`;
}

/** Sanitize user object so password/hash is NEVER exposed */
function stripAdmin(a) {
  const { _auth_demo, password, ...safe } = a;
  return { ...safe, role: 'admin' };
}

function stripSeller(s) {
  const { _auth_demo, password, ...safe } = s;
  return { ...safe, role: 'seller' };
}

async function httpRequest(path, options = {}) {
  const url = `${API_CONFIG.API_BASE_URL}${path}`;
  const isFormData = options.body instanceof FormData;
  const headers = isFormData ? {} : { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    err.conflictTitle = data.conflictTitle;
    throw err;
  }
  return data;
}

export function resetDemoDatabase() {
  const fresh = structuredClone(SEED_DB_DANUSAURUS);
  saveDb(fresh);
  return fresh;
}

/** Implementasi lokal VIEW `v_katalog_produk_aktif` */
function viewKatalogProdukAktif(db) {
  const tokoDisetujui = new Map(
    db.toko.filter((t) => t.status_verifikasi === 'Disetujui').map((t) => [Number(t.id_toko), t])
  );
  return db.produk
    .filter((p) => p.status_produk === 'Aktif' && Number(p.stok) > 0 && tokoDisetujui.has(Number(p.id_toko)))
    .map((p) => {
      const t = tokoDisetujui.get(Number(p.id_toko));
      return {
        id_produk: p.id_produk,
        nama_produk: p.nama_produk,
        kategori: p.kategori,
        deskripsi_produk: p.deskripsi_produk,
        harga: Number(p.harga),
        stok: Number(p.stok),
        foto_produk: p.foto_produk,
        id_toko: t.id_toko,
        nama_toko: t.nama_toko,
        nama_organisasi: t.nama_organisasi,
        kontak_toko: t.kontak_toko,
        qris_image_url: t.qris_image_url || '', // flag opsional
      };
    });
}

/** Implementasi lokal VIEW `v_laporan_penjualan_toko` */
function viewLaporanPenjualanToko(db) {
  return db.toko
    .filter((t) => t.status_verifikasi === 'Disetujui')
    .map((t) => {
      const s = db.seller.find((x) => Number(x.id_seller) === Number(t.id_seller));
      const selesai = db.pesanan.filter(
        (ps) => Number(ps.id_toko) === Number(t.id_toko) && ps.status_pesanan === 'Selesai'
      );
      return {
        id_toko: t.id_toko,
        nama_toko: t.nama_toko,
        nama_organisasi: t.nama_organisasi,
        nama_seller: s?.nama_seller || '-',
        jumlah_pesanan_selesai: selesai.length,
        total_omzet: selesai.reduce((sum, ps) => sum + Number(ps.total_harga), 0),
      };
    });
}

/** Implementasi lokal VIEW `v_rincian_pesanan` */
function viewRincianPesanan(db, { id_toko = '' } = {}) {
  const rows = [];
  for (const ps of db.pesanan) {
    if (id_toko && Number(ps.id_toko) !== Number(id_toko)) continue;
    const t = db.toko.find((x) => Number(x.id_toko) === Number(ps.id_toko));
    const items = db.detail_pesanan.filter((dp) => Number(dp.id_pesanan) === Number(ps.id_pesanan));
    for (const dp of items) {
      const p = db.produk.find((x) => Number(x.id_produk) === Number(dp.id_produk));
      rows.push({
        id_pesanan: ps.id_pesanan,
        kode_pesanan: ps.kode_pesanan,
        tanggal_pesanan: ps.tanggal_pesanan,
        nama_pembeli: ps.nama_pembeli,
        no_wa_pembeli: ps.no_wa_pembeli,
        metode_pengambilan: ps.metode_pengambilan,
        lokasi_kampus: ps.lokasi_kampus,
        status_pesanan: ps.status_pesanan,
        total_harga: Number(ps.total_harga),
        id_toko: t?.id_toko || ps.id_toko,
        nama_toko: t?.nama_toko || '-',
        id_produk: dp.id_produk,
        nama_produk: p?.nama_produk || '-',
        jumlah: Number(dp.jumlah),
        harga_satuan: Number(dp.harga_satuan),
        subtotal: Number(dp.subtotal),
      });
    }
  }
  return rows.sort((a, b) => String(b.tanggal_pesanan).localeCompare(String(a.tanggal_pesanan)));
}

export const api = {
  // ---------------- AUTH ----------------
  async login(identifier, password) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest('/auth_login.php', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
    }
    const db = loadDb();
    const id = String(identifier || '').trim().toLowerCase();
    const admin = db.admin.find(
      (a) => (a.email.toLowerCase() === id || a.username.toLowerCase() === id) && a._auth_demo === password
    );
    if (admin) return stripAdmin(admin);

    const seller = db.seller.find(
      (s) => (s.email.toLowerCase() === id || s.nim.toLowerCase() === id) && s._auth_demo === password
    );
    if (seller) return stripSeller(seller);

    throw new Error('Email/username atau kata sandi tidak sesuai.');
  },

  async registerSeller({ nim, nama_seller, email, no_hp, fakultas_prodi, password }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest('/auth_register.php', {
        method: 'POST',
        body: JSON.stringify({ nim, nama_seller, email, no_hp, fakultas_prodi, password }),
      });
    }
    const db = loadDb();
    const cleanNim = String(nim || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanNim || !nama_seller || !cleanEmail || !no_hp || !fakultas_prodi) {
      throw new Error('Seluruh data wajib penjual (NIM, Nama, Email, No. HP, Fakultas/Prodi) harus diisi.');
    }
    if (db.seller.some((s) => s.nim === cleanNim)) {
      throw new Error(`NIM ${cleanNim} sudah terdaftar (constraint uq_seller_nim).`);
    }
    if (db.seller.some((s) => s.email.toLowerCase() === cleanEmail)) {
      throw new Error(`Email ${cleanEmail} sudah terdaftar (constraint uq_seller_email).`);
    }
    const row = {
      id_seller: nextId(db.seller, 'id_seller'),
      nim: cleanNim,
      nama_seller: String(nama_seller).trim(),
      email: cleanEmail,
      no_hp: String(no_hp).trim(),
      fakultas_prodi: String(fakultas_prodi).trim(),
      _auth_demo: password,
    };
    db.seller.push(row);
    saveDb(db);
    return stripSeller(row);
  },

  // ---------------- KATALOG (VIEW v_katalog_produk_aktif) ----------------
  async getKatalog({ q = '', kategori = '', id_toko = '' } = {}) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const qs = new URLSearchParams({ q, kategori, id_toko }).toString();
      return httpRequest(`/catalog.php?${qs}`);
    }
    const db = loadDb();
    const allView = viewKatalogProdukAktif(db);
    let produk = [...allView];

    if (kategori) {
      produk = produk.filter((p) => p.kategori === kategori);
    }
    if (id_toko) {
      produk = produk.filter((p) => Number(p.id_toko) === Number(id_toko));
    }
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      produk = produk.filter(
        (p) =>
          p.nama_produk.toLowerCase().includes(needle) ||
          (p.deskripsi_produk || '').toLowerCase().includes(needle) ||
          p.nama_toko.toLowerCase().includes(needle) ||
          p.nama_organisasi.toLowerCase().includes(needle)
      );
    }

    const tokoAktif = db.toko
      .filter((t) => t.status_verifikasi === 'Disetujui')
      .map((t) => ({
        ...t,
        jumlah_menu_aktif: allView.filter((p) => Number(p.id_toko) === Number(t.id_toko)).length,
      }));

    return { produk, toko: tokoAktif, kategoriList: ['Makanan', 'Minuman'] };
  },

  // ---------------- TOKO ----------------
  async getToko({ status_verifikasi = '', id_seller = '' } = {}) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const qs = new URLSearchParams({ status_verifikasi, id_seller }).toString();
      return httpRequest(`/seller_toko.php?${qs}`);
    }
    const db = loadDb();
    let list = db.toko.map((t) => {
      const s = db.seller.find((x) => Number(x.id_seller) === Number(t.id_seller));
      const a = db.admin.find((x) => Number(x.id_admin) === Number(t.id_admin));
      return {
        ...t,
        nim: s?.nim || '-',
        nama_seller: s?.nama_seller || '-',
        email_seller: s?.email || '-',
        fakultas_prodi: s?.fakultas_prodi || '-',
        admin_verifikator: a ? a.nama_admin : 'Belum Diverifikasi',
        jumlah_produk: db.produk.filter((p) => Number(p.id_produk) && Number(p.id_toko) === Number(t.id_toko)).length,
      };
    });
    if (status_verifikasi) list = list.filter((t) => t.status_verifikasi === status_verifikasi);
    if (id_seller) list = list.filter((t) => Number(t.id_seller) === Number(id_seller));
    return list.sort((a, b) => String(b.tanggal_daftar).localeCompare(String(a.tanggal_daftar)));
  },

  async saveToko({
    id_toko = null,
    id_seller,
    nama_toko,
    deskripsi_toko,
    kontak_toko,
    nama_organisasi,
    info_organisasi,
    permitFile = null,
    qrisFile = null,
  }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const fd = new FormData();
      fd.append('id_seller', id_seller);
      fd.append('nama_toko', nama_toko);
      fd.append('deskripsi_toko', deskripsi_toko || '');
      fd.append('kontak_toko', kontak_toko);
      fd.append('nama_organisasi', nama_organisasi);
      fd.append('info_organisasi', info_organisasi);
      if (permitFile) fd.append('file_surat_izin', permitFile);
      if (qrisFile) fd.append('qris_image', qrisFile);
      return httpRequest(id_toko ? `/seller_toko.php?id_toko=${id_toko}` : '/seller_toko.php', { method: id_toko ? 'PUT' : 'POST', body: fd });
    }

    const db = loadDb();
    let permitVal = '';
    if (permitFile) permitVal = await readFileAsDataUrl(permitFile);
    let qrisVal = '';
    if (qrisFile) qrisVal = await readFileAsDataUrl(qrisFile);

    if (id_toko) {
      const t = db.toko.find((x) => Number(x.id_toko) === Number(id_toko));
      if (!t) throw new Error('Toko tidak ditemukan.');
      t.nama_toko = nama_toko.trim();
      t.deskripsi_toko = (deskripsi_toko || '').trim();
      t.kontak_toko = kontak_toko.trim();
      t.nama_organisasi = nama_organisasi.trim();
      t.info_organisasi = info_organisasi.trim();
      if (permitFile) {
        t.file_surat_izin = `uploads/${permitFile.name}`;
        t._permit_preview_data = permitVal;
      }
      if (qrisVal) t.qris_image_url = qrisVal;
      t.status_verifikasi = 'Menunggu Verifikasi';
      t.catatan_admin = null;
      t.id_admin = null;
      t.tanggal_verifikasi = null;
      t.tanggal_daftar = formatDateTimeSql();
      saveDb(db);
      return t;
    }

    if (!permitFile) throw new Error('File Surat Izin wajib diunggah.');

    const created = {
      id_toko: nextId(db.toko, 'id_toko'),
      id_seller: Number(id_seller),
      id_admin: null,
      nama_toko: nama_toko.trim(),
      deskripsi_toko: (deskripsi_toko || '').trim(),
      kontak_toko: kontak_toko.trim(),
      nama_organisasi: nama_organisasi.trim(),
      info_organisasi: info_organisasi.trim(),
      file_surat_izin: `uploads/${permitFile.name}`,
      _permit_preview_data: permitVal,
      status_verifikasi: 'Menunggu Verifikasi',
      catatan_admin: null,
      tanggal_daftar: formatDateTimeSql(),
      tanggal_verifikasi: null,
      qris_image_url: qrisVal || '',
    };
    db.toko.push(created);
    saveDb(db);
    return created;
  },

  async verifikasiToko({ id_toko, id_admin, status_verifikasi, catatan_admin = '' }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/admin_toko.php?id_toko=${id_toko}`, {
        method: 'PATCH',
        body: JSON.stringify({ id_admin, status_verifikasi, catatan_admin }),
      });
    }
    const db = loadDb();
    const t = db.toko.find((x) => Number(x.id_toko) === Number(id_toko));
    if (!t) throw new Error('Data toko tidak ditemukan.');
    if (status_verifikasi === 'Ditolak' && !String(catatan_admin).trim()) {
      throw new Error('Catatan admin wajib diisi apabila pengajuan toko ditolak.');
    }
    t.id_admin = Number(id_admin);
    t.status_verifikasi = status_verifikasi; // 'Disetujui' | 'Ditolak'
    t.catatan_admin = String(catatan_admin || '').trim() || null;
    t.tanggal_verifikasi = formatDateTimeSql();
    saveDb(db);
    return t;
  },

  // ---------------- PRODUK ----------------
  async getProdukByToko(id_toko) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/seller_produk.php?id_toko=${id_toko}`);
    }
    const db = loadDb();
    const usedIds = new Set(db.detail_pesanan.map((dp) => Number(dp.id_produk)));
    return db.produk
      .filter((p) => Number(p.id_toko) === Number(id_toko))
      .map((p) => ({ ...p, harga: Number(p.harga), stok: Number(p.stok), has_orders: usedIds.has(Number(p.id_produk)) }));
  },

  async saveProduk({
    id_produk = null,
    id_toko,
    nama_produk,
    kategori,
    deskripsi_produk,
    harga,
    stok,
    status_produk = 'Aktif',
    fotoFile = null,
    foto_preset = 'uploads/risol_mayo.jpg',
  }) {
    const numHarga = Number(harga);
    const numStok = Number(stok);
    if (numHarga < 0) throw new Error('Harga tidak boleh negatif (chk_produk_harga).');
    if (numStok < 0) throw new Error('Stok tidak boleh negatif (chk_produk_stok).');

    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const fd = new FormData();
      fd.append('id_toko', id_toko);
      fd.append('nama_produk', nama_produk);
      fd.append('kategori', kategori);
      fd.append('deskripsi_produk', deskripsi_produk || '');
      fd.append('harga', numHarga);
      fd.append('stok', numStok);
      fd.append('status_produk', status_produk);
      if (fotoFile) fd.append('foto_produk', fotoFile);
      return httpRequest(id_produk ? `/seller_produk.php?id_produk=${id_produk}` : '/seller_produk.php', {
        method: id_produk ? 'PUT' : 'POST',
        body: fd,
      });
    }

    const db = loadDb();
    let fotoUrl = '';
    if (fotoFile) fotoUrl = await readFileAsDataUrl(fotoFile);

    if (id_produk) {
      const p = db.produk.find((x) => Number(x.id_produk) === Number(id_produk));
      if (!p) throw new Error('Produk tidak ditemukan.');
      p.nama_produk = nama_produk.trim();
      p.kategori = kategori; // 'Makanan' | 'Minuman'
      p.deskripsi_produk = (deskripsi_produk || '').trim();
      p.harga = numHarga;
      p.stok = numStok;
      p.status_produk = status_produk; // 'Aktif' | 'Nonaktif'
      if (fotoUrl) p.foto_produk = fotoUrl;
      saveDb(db);
      return p;
    }

    const created = {
      id_produk: nextId(db.produk, 'id_produk'),
      id_toko: Number(id_toko),
      nama_produk: nama_produk.trim(),
      kategori,
      deskripsi_produk: (deskripsi_produk || '').trim(),
      harga: numHarga,
      stok: numStok,
      foto_produk: fotoUrl || foto_preset,
      status_produk,
    };
    db.produk.push(created);
    saveDb(db);
    return created;
  },

  /**
   * Mematuhi FK ON DELETE RESTRICT pada detail_pesanan:
   * - Jika produk sudah pernah dipesan -> soft delete (`status_produk = 'Nonaktif', stok = 0`).
   * - Jika belum pernah dipesan -> hard delete.
   */
  async deleteOrArchiveProduk(id_produk) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/seller_produk.php?id_produk=${id_produk}`, { method: 'DELETE' });
    }
    const db = loadDb();
    const p = db.produk.find((x) => Number(x.id_produk) === Number(id_produk));
    if (!p) throw new Error('Produk tidak ditemukan.');
    const hasOrder = db.detail_pesanan.some((dp) => Number(dp.id_produk) === Number(id_produk));
    if (hasOrder) {
      p.status_produk = 'Nonaktif';
      p.stok = 0;
      saveDb(db);
      return { mode: 'soft_delete', message: 'Produk memiliki riwayat pesanan (FK RESTRICT), sehingga dinonaktifkan & stok diset 0.' };
    }
    db.produk = db.produk.filter((x) => Number(x.id_produk) !== Number(id_produk));
    saveDb(db);
    return { mode: 'hard_delete', message: 'Produk berhasil dihapus permanen.' };
  },

  // ---------------- PESANAN & DETAIL_PESANAN (TRANSAKSI ATOMIK) ----------------
  async createPesanan({
    id_toko,
    nama_pembeli,
    no_wa_pembeli,
    metode_pengambilan,
    lokasi_kampus,
    catatan_pembeli,
    items,
    buktiQrisFile = null,
    simulateStockConflict = false,
  }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const fd = new FormData();
      fd.append('id_toko', id_toko);
      fd.append('nama_pembeli', nama_pembeli);
      fd.append('no_wa_pembeli', no_wa_pembeli);
      fd.append('metode_pengambilan', metode_pengambilan);
      fd.append('lokasi_kampus', lokasi_kampus);
      fd.append('catatan_pembeli', catatan_pembeli || '');
      fd.append('items', JSON.stringify(items));
      if (buktiQrisFile) fd.append('bukti_qris', buktiQrisFile);
      return httpRequest('/orders.php', { method: 'POST', body: fd });
    }

    const db = loadDb();
    if (simulateStockConflict && items.length > 0) {
      const first = items[0];
      const err = new Error(
        `Sisa stok ${first.nama_produk} berubah menjadi ${Math.max(1, first.jumlah - 1)} porsi sebelum pesanan dibuat. Sesuaikan jumlah di keranjang lalu kirim ulang.`
      );
      err.status = 409;
      err.conflictTitle = 'Stok tidak mencukupi saat checkout';
      throw err;
    }

    // Atomic validation before mutation (simulasi START TRANSACTION)
    let totalHarga = 0;
    const validated = [];
    for (const item of items) {
      const prod = db.produk.find((p) => Number(p.id_produk) === Number(item.id_produk));
      const qty = Number(item.jumlah);
      if (qty <= 0) throw new Error('Jumlah pesanan harus lebih dari 0 (chk_detail_jumlah).');
      if (!prod || prod.status_produk !== 'Aktif' || prod.stok < qty) {
        const err = new Error(
          `Sisa stok ${item.nama_produk} berubah menjadi ${prod ? prod.stok : 0} sebelum pesanan dibuat. Sesuaikan jumlah di keranjang lalu kirim ulang.`
        );
        err.status = 409;
        err.conflictTitle = 'Stok tidak mencukupi saat checkout';
        throw err;
      }
      const hargaSatuan = Number(prod.harga);
      const subtotal = qty * hargaSatuan; // CHECK chk_detail_subtotal
      totalHarga += subtotal;
      validated.push({ prod, qty, hargaSatuan, subtotal });
    }

    let buktiUrl = '';
    if (buktiQrisFile) buktiUrl = await readFileAsDataUrl(buktiQrisFile);

    const newPesananId = nextId(db.pesanan, 'id_pesanan');
    const kodePesanan = generateKodePesanan(db);

    const newPesanan = {
      id_pesanan: newPesananId,
      id_toko: Number(id_toko),
      kode_pesanan: kodePesanan,
      nama_pembeli: nama_pembeli.trim(),
      no_wa_pembeli: no_wa_pembeli.trim(),
      metode_pengambilan, // 'COD/Meet-up' | 'Delivery'
      lokasi_kampus: lokasi_kampus.trim(),
      catatan_pembeli: String(catatan_pembeli || '').trim() || null,
      total_harga: totalHarga,
      status_pesanan: 'Menunggu Konfirmasi',
      alasan_penolakan: null,
      tanggal_pesanan: formatDateTimeSql(),
      bukti_qris_url: buktiUrl, // kolom migrasi opsional
    };
    db.pesanan.unshift(newPesanan);

    const details = validated.map(({ prod, qty, hargaSatuan, subtotal }) => {
      prod.stok -= qty; // kurangi stok atomik
      const row = {
        id_detail_pesanan: nextId(db.detail_pesanan, 'id_detail_pesanan'),
        id_pesanan: newPesananId,
        id_produk: prod.id_produk,
        jumlah: qty,
        harga_satuan: hargaSatuan,
        subtotal,
      };
      db.detail_pesanan.push(row);
      return { ...row, nama_produk: prod.nama_produk };
    });

    saveDb(db);
    const toko = db.toko.find((t) => Number(t.id_toko) === Number(id_toko));
    return { ...newPesanan, toko, detail_pesanan: details };
  },

  async lacakPesanan(kode_pesanan, no_wa_pembeli = '') {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const qs = new URLSearchParams({ kode_pesanan, no_wa_pembeli }).toString();
      return httpRequest(`/track.php?${qs}`);
    }
    const db = loadDb();
    const cleanCode = String(kode_pesanan || '').replace(/^#/, '').trim().toUpperCase();
    const ps = db.pesanan.find((o) => o.kode_pesanan.toUpperCase() === cleanCode);
    if (!ps) throw new Error(`Kode pesanan ${cleanCode} tidak ditemukan.`);
    const cleanWa = String(no_wa_pembeli || '').replace(/\D/g, '');
    if (cleanWa && cleanWa.length >= 6) {
      const orderWa = String(ps.no_wa_pembeli).replace(/\D/g, '');
      if (!orderWa.endsWith(cleanWa.slice(-6)) && orderWa !== cleanWa) {
        throw new Error('Nomor WA tidak cocok dengan kode pesanan tersebut.');
      }
    }
    const toko = db.toko.find((t) => Number(t.id_toko) === Number(ps.id_toko));
    const detail_pesanan = db.detail_pesanan
      .filter((dp) => Number(dp.id_pesanan) === Number(ps.id_pesanan))
      .map((dp) => {
        const p = db.produk.find((x) => Number(x.id_produk) === Number(dp.id_produk));
        return { ...dp, nama_produk: p?.nama_produk || `Produk #${dp.id_produk}` };
      });
    return { ...ps, toko, detail_pesanan };
  },

  async getPesananByToko(id_toko) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/seller_pesanan.php?id_toko=${id_toko}`);
    }
    const db = loadDb();
    return db.pesanan
      .filter((ps) => Number(ps.id_toko) === Number(id_toko))
      .sort((a, b) => String(b.tanggal_pesanan).localeCompare(String(a.tanggal_pesanan)))
      .map((ps) => ({
        ...ps,
        detail_pesanan: db.detail_pesanan
          .filter((dp) => Number(dp.id_pesanan) === Number(ps.id_pesanan))
          .map((dp) => {
            const p = db.produk.find((x) => Number(x.id_produk) === Number(dp.id_produk));
            return { ...dp, nama_produk: p?.nama_produk || `Produk #${dp.id_produk}` };
          }),
      }));
  },

  async updateStatusPesanan({ id_pesanan, id_toko, status_pesanan, alasan_penolakan = '' }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/seller_pesanan.php?id_pesanan=${id_pesanan}`, {
        method: 'PATCH',
        body: JSON.stringify({ id_toko, status_pesanan, alasan_penolakan }),
      });
    }
    const db = loadDb();
    const ps = db.pesanan.find((o) => Number(o.id_pesanan) === Number(id_pesanan));
    if (!ps) throw new Error('Pesanan tidak ditemukan.');
    if (status_pesanan === 'Dibatalkan' && !String(alasan_penolakan).trim()) {
      throw new Error('Alasan penolakan wajib diisi saat membatalkan pesanan.');
    }

    const prevStatus = ps.status_pesanan;
    ps.status_pesanan = status_pesanan;

    if (status_pesanan === 'Dibatalkan' && prevStatus !== 'Dibatalkan') {
      ps.alasan_penolakan = String(alasan_penolakan).trim();
      // Pengembalian stok otomatis dalam transaksi pembatalan
      const items = db.detail_pesanan.filter((dp) => Number(dp.id_pesanan) === Number(ps.id_pesanan));
      for (const dp of items) {
        const p = db.produk.find((x) => Number(x.id_produk) === Number(dp.id_produk));
        if (p) p.stok += Number(dp.jumlah);
      }
    }
    saveDb(db);
    return ps;
  },

  // ---------------- ADMIN: PENGGUNA & VIEW LAPORAN ----------------
  async getPenggunaAdmin() {
    if (!API_CONFIG.USE_MOCK_FALLBACK) return httpRequest('/admin_pengguna.php');
    const db = loadDb();
    const admins = db.admin.map(stripAdmin);
    const sellers = db.seller.map((s) => {
      const tokoCount = db.toko.filter((t) => Number(t.id_seller) === Number(s.id_seller)).length;
      return { ...stripSeller(s), jumlah_toko: tokoCount };
    });
    return { admin: admins, seller: sellers };
  },

  async getLaporanPenjualanToko() {
    if (!API_CONFIG.USE_MOCK_FALLBACK) return httpRequest('/admin_laporan.php?type=toko');
    return viewLaporanPenjualanToko(loadDb());
  },

  async getRincianPesanan({ id_toko = '' } = {}) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/admin_laporan.php?type=rincian${id_toko ? `&id_toko=${id_toko}` : ''}`);
    }
    return viewRincianPesanan(loadDb(), { id_toko });
  },
};
