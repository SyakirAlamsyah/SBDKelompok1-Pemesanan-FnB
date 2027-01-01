/**
 * ============================================================================
 * Danusaurus — Lapisan API & Kontrak Integrasi SQL (MySQL Backend Ready)
 * ============================================================================
 *
 * File ini menyediakan dua mode:
 *   1. Mode Fallback `localStorage` (aktif secara default agar UI bisa diuji
 *      penuh tanpa server backend).
 *   2. Mode REST API nyata (`USE_MOCK_FALLBACK = false`) yang memanggil backend
 *      Express / Laravel / PHP / Go yang terhubung ke tabel MySQL di
 *      `/database/schema.sql`.
 *
 * Pemetaan Endpoint REST API -> Tabel MySQL:
 * ----------------------------------------------------------------------------
 * GET    /api/catalog?q=&category_id=&store_id=   -> stores (approved) JOIN products JOIN categories
 * GET    /api/categories                          -> categories
 * POST   /api/categories                          -> INSERT categories
 * PATCH  /api/categories/:id                      -> UPDATE categories
 * DELETE /api/categories/:id                      -> DELETE categories
 *
 * GET    /api/stores?status=&owner_id=            -> stores
 * POST   /api/stores  (multipart/form-data)       -> INSERT stores (permit_doc + optional qris_image)
 * PUT    /api/stores/:id (multipart/form-data)    -> UPDATE stores (revisi pengajuan -> status=pending)
 * PATCH  /api/stores/:id/verify                   -> UPDATE stores (approved / rejected + admin_note)
 *
 * GET    /api/products?store_id=                  -> products
 * POST   /api/products (multipart/form-data)      -> INSERT products (photo 4:3)
 * PUT    /api/products/:id (multipart/form-data)  -> UPDATE products + INSERT stock_movements
 * DELETE /api/products/:id                        -> DELETE products
 *
 * POST   /api/orders (multipart/form-data)        -> TRANSAKSI ATOMIK:
 *                                                    1) SELECT FOR UPDATE stok produk
 *                                                    2) Validasi stok cukup (409 jika berubah)
 *                                                    3) INSERT orders + order_items
 *                                                    4) UPDATE products SET stock = stock - qty
 *                                                    5) INSERT stock_movements (-qty)
 * GET    /api/orders/track?code=&wa=              -> SELECT orders JOIN order_items WHERE order_code & buyer_wa
 * GET    /api/orders?store_id=&status=            -> SELECT orders JOIN order_items
 * PATCH  /api/orders/:id/status                   -> UPDATE orders.status (jika rejected -> kembalikan stok + stock_movements)
 *
 * POST   /api/auth/login                          -> SELECT users (verifikasi password_hash)
 * POST   /api/auth/register                       -> INSERT users (role='seller')
 * GET    /api/admin/users                         -> SELECT users + COUNT(stores)
 * PATCH  /api/admin/users/:id/status              -> UPDATE users.status
 * GET    /api/reports/store?store_id=&period=     -> SUM & COUNT orders + rasio QRIS/COD
 * GET    /api/reports/admin?period=               -> Rekap lintas toko & organisasi
 * GET    /api/stock-movements                     -> Audit trail tabel stock_movements
 */

import { SEED_DATA } from './seed.js';
import { readFileAsDataUrl } from './utils.js';

// Konfigurasi endpoint backend SQL — ubah saat menyambung ke server produksi
export const API_CONFIG = {
  API_BASE_URL: 'http://localhost:8080/api',
  USE_MOCK_FALLBACK: true,
  STORAGE_KEY: 'danusaurus_db_v1',
};

function loadDb() {
  try {
    const raw = localStorage.getItem(API_CONFIG.STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupt storage */ }
  const seeded = structuredClone(SEED_DATA);
  saveDb(seeded);
  return seeded;
}

function saveDb(db) {
  localStorage.setItem(API_CONFIG.STORAGE_KEY, JSON.stringify(db));
}

function nextId(arr) {
  return arr.reduce((m, item) => Math.max(m, Number(item.id) || 0), 0) + 1;
}

function generateOrderCode(db) {
  const num = 49 + db.orders.length;
  return `DNS-2612-${String(num).padStart(3, '0')}`;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Helper fetch untuk mode backend SQL nyata */
async function httpRequest(path, options = {}) {
  const url = `${API_CONFIG.API_BASE_URL}${path}`;
  const isFormData = options.body instanceof FormData;
  const headers = isFormData ? {} : { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request gagal (${res.status})`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

/** Reset data demo ke kondisi awal seed */
export function resetDemoDatabase() {
  const seeded = structuredClone(SEED_DATA);
  saveDb(seeded);
  return seeded;
}

export const api = {
  // ---------------- AUTH ----------------
  async login(email, password) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    }
    const db = loadDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.password === password
    );
    if (!user) throw new Error('Email atau kata sandi tidak sesuai.');
    if (user.status === 'suspended') throw new Error('Akun ini sedang dinonaktifkan oleh Admin.');
    const { password: _, ...safeUser } = user;
    return safeUser;
  },

  async register({ name, email, phone_wa, password }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone_wa, password }),
      });
    }
    const db = loadDb();
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('Email sudah terdaftar. Silakan masuk.');
    }
    const newUser = {
      id: nextId(db.users),
      name: String(name).trim(),
      email: cleanEmail,
      phone_wa: String(phone_wa).trim(),
      password,
      role: 'seller',
      status: 'active',
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);
    const { password: _, ...safeUser } = newUser;
    return safeUser;
  },

  // ---------------- CATALOG & CATEGORIES ----------------
  async getCategories() {
    if (!API_CONFIG.USE_MOCK_FALLBACK) return httpRequest('/categories');
    const db = loadDb();
    return db.categories.map((cat) => ({
      ...cat,
      product_count: db.products.filter((p) => Number(p.category_id) === Number(cat.id)).length,
    }));
  },

  async createCategory(name) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest('/categories', { method: 'POST', body: JSON.stringify({ name }) });
    }
    const db = loadDb();
    const clean = String(name || '').trim();
    if (!clean) throw new Error('Nama kategori wajib diisi.');
    if (db.categories.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      throw new Error('Kategori tersebut sudah ada.');
    }
    const cat = { id: nextId(db.categories), name: clean, slug: slugify(clean) };
    db.categories.push(cat);
    saveDb(db);
    return cat;
  },

  async updateCategory(id, name) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
    }
    const db = loadDb();
    const cat = db.categories.find((c) => Number(c.id) === Number(id));
    if (!cat) throw new Error('Kategori tidak ditemukan.');
    cat.name = String(name || '').trim();
    cat.slug = slugify(cat.name);
    saveDb(db);
    return cat;
  },

  async deleteCategory(id) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/categories/${id}`, { method: 'DELETE' });
    }
    const db = loadDb();
    const used = db.products.some((p) => Number(p.category_id) === Number(id));
    if (used) {
      throw new Error('Kategori masih dipakai produk aktif. Pindahkan atau hapus produk terkait dahulu.');
    }
    db.categories = db.categories.filter((c) => Number(c.id) !== Number(id));
    saveDb(db);
    return { ok: true };
  },

  async getCatalog({ q = '', category_id = '', store_id = '' } = {}) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const qs = new URLSearchParams({ q, category_id, store_id }).toString();
      return httpRequest(`/catalog?${qs}`);
    }
    const db = loadDb();
    const approvedStores = db.stores.filter((s) => s.verification_status === 'approved');
    const approvedIds = new Set(approvedStores.map((s) => Number(s.id)));
    const catMap = Object.fromEntries(db.categories.map((c) => [Number(c.id), c]));
    const storeMap = Object.fromEntries(approvedStores.map((s) => [Number(s.id), s]));

    let products = db.products
      .filter((p) => p.is_active && approvedIds.has(Number(p.store_id)))
      .map((p) => ({
        ...p,
        store: storeMap[Number(p.store_id)],
        category: catMap[Number(p.category_id)] || { id: p.category_id, name: 'Lainnya' },
      }));

    if (category_id) {
      products = products.filter((p) => Number(p.category_id) === Number(category_id));
    }
    if (store_id) {
      products = products.filter((p) => Number(p.store_id) === Number(store_id));
    }
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          (p.description || '').toLowerCase().includes(needle) ||
          p.store.name.toLowerCase().includes(needle) ||
          p.store.org_name.toLowerCase().includes(needle) ||
          p.category.name.toLowerCase().includes(needle)
      );
    }

    const storesWithCount = approvedStores.map((s) => ({
      ...s,
      menu_count: db.products.filter((p) => Number(p.store_id) === Number(s.id) && p.is_active).length,
    }));

    return { products, stores: storesWithCount, categories: db.categories };
  },

  // ---------------- STORES ----------------
  async getStores({ status = '', owner_id = '' } = {}) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const qs = new URLSearchParams({ status, owner_id }).toString();
      return httpRequest(`/stores?${qs}`);
    }
    const db = loadDb();
    let list = db.stores.map((s) => {
      const owner = db.users.find((u) => Number(u.id) === Number(s.owner_id));
      return {
        ...s,
        owner_name: owner?.name || 'Mahasiswa',
        owner_email: owner?.email || '-',
        owner_wa: owner?.phone_wa || s.phone_wa,
        menu_count: db.products.filter((p) => Number(p.store_id) === Number(s.id) && p.is_active).length,
      };
    });
    if (status) list = list.filter((s) => s.verification_status === status);
    if (owner_id) list = list.filter((s) => Number(s.owner_id) === Number(owner_id));
    return list;
  },

  /**
   * Ajukan toko baru / revisi pengajuan toko (mendukung FormData multipart untuk file)
   * Kontrak Backend: POST /api/stores | PUT /api/stores/:id (multipart/form-data)
   */
  async submitStore({ id = null, owner_id, name, org_name, org_type, description, phone_wa, permitFile, qrisFile }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const fd = new FormData();
      fd.append('owner_id', owner_id);
      fd.append('name', name);
      fd.append('org_name', org_name);
      fd.append('org_type', org_type);
      fd.append('description', description);
      fd.append('phone_wa', phone_wa);
      if (permitFile) fd.append('permit_doc', permitFile);
      if (qrisFile) fd.append('qris_image', qrisFile);
      return httpRequest(id ? `/stores/${id}` : '/stores', { method: id ? 'PUT' : 'POST', body: fd });
    }

    const db = loadDb();
    let permitUrl = '';
    let permitName = '';
    if (permitFile) {
      permitUrl = await readFileAsDataUrl(permitFile);
      permitName = permitFile.name;
    }
    let qrisUrl = '';
    if (qrisFile) {
      qrisUrl = await readFileAsDataUrl(qrisFile);
    }

    if (id) {
      const store = db.stores.find((s) => Number(s.id) === Number(id));
      if (!store) throw new Error('Toko tidak ditemukan.');
      store.name = name.trim();
      store.org_name = org_name.trim();
      store.org_short = `${org_name.split('·')[0].trim()} · ${org_type}`;
      store.org_type = org_type;
      store.description = description.trim();
      store.phone_wa = phone_wa.trim();
      if (permitUrl) {
        store.permit_doc_url = permitUrl;
        store.permit_doc_name = permitName;
      }
      if (qrisUrl) store.qris_image_url = qrisUrl;
      store.verification_status = 'pending';
      store.revision_number = (store.revision_number || 1) + 1;
      store.admin_note = '';
      store.submitted_at = new Date().toISOString();
      saveDb(db);
      return store;
    }

    if (!permitFile) {
      throw new Error('Surat Rekomendasi / Izin Berjualan wajib diunggah.');
    }

    const created = {
      id: nextId(db.stores),
      owner_id: Number(owner_id),
      name: name.trim(),
      org_name: org_name.trim(),
      org_short: `${org_name.split('·')[0].trim()} · ${org_type}`,
      org_type,
      description: description.trim(),
      phone_wa: phone_wa.trim(),
      qris_image_url: qrisUrl || '',
      permit_doc_url: permitUrl,
      permit_doc_name: permitName,
      verification_status: 'pending',
      revision_number: 1,
      admin_note: '',
      submitted_at: new Date().toISOString(),
      verified_at: null,
    };
    db.stores.push(created);
    saveDb(db);
    return created;
  },

  async verifyStore(id, decision, admin_note = '') {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/stores/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, admin_note }),
      });
    }
    const db = loadDb();
    const store = db.stores.find((s) => Number(s.id) === Number(id));
    if (!store) throw new Error('Pengajuan toko tidak ditemukan.');
    if (decision === 'rejected' && !String(admin_note).trim()) {
      throw new Error('Catatan penolakan wajib diisi apabila pengajuan ditolak.');
    }
    store.verification_status = decision; // 'approved' | 'rejected'
    store.admin_note = decision === 'rejected' ? admin_note.trim() : '';
    store.verified_at = new Date().toISOString();
    saveDb(db);
    return store;
  },

  // ---------------- PRODUCTS ----------------
  async getProducts(store_id) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/products?store_id=${store_id}`);
    }
    const db = loadDb();
    const catMap = Object.fromEntries(db.categories.map((c) => [Number(c.id), c]));
    return db.products
      .filter((p) => Number(p.store_id) === Number(store_id))
      .map((p) => ({ ...p, category: catMap[Number(p.category_id)] || { name: 'Lainnya' } }));
  },

  async saveProduct({ id = null, store_id, category_id, name, description, price, stock, unit_label = 'porsi', imageFile = null, image_preset = 'katsu' }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const fd = new FormData();
      fd.append('store_id', store_id);
      fd.append('category_id', category_id);
      fd.append('name', name);
      fd.append('description', description || '');
      fd.append('price', price);
      fd.append('stock', stock);
      if (imageFile) fd.append('image', imageFile);
      return httpRequest(id ? `/products/${id}` : '/products', { method: id ? 'PUT' : 'POST', body: fd });
    }
    const db = loadDb();
    let imageUrl = '';
    if (imageFile) imageUrl = await readFileAsDataUrl(imageFile);

    if (id) {
      const p = db.products.find((x) => Number(x.id) === Number(id));
      if (!p) throw new Error('Produk tidak ditemukan.');
      const delta = Number(stock) - Number(p.stock);
      p.name = name.trim();
      p.category_id = Number(category_id);
      p.price = Math.max(0, Number(price));
      p.stock = Math.max(0, Number(stock));
      p.description = (description || '').trim();
      p.unit_label = unit_label || p.unit_label || 'porsi';
      if (imageUrl) p.image_url = imageUrl;
      if (delta !== 0) {
        db.stock_movements.unshift({
          id: nextId(db.stock_movements),
          product_id: p.id,
          order_id: null,
          delta,
          reason: delta > 0 ? 'seller_restock' : 'manual_adjust',
          note: `Penyesuaian stok manual oleh penjual (${delta > 0 ? '+' : ''}${delta})`,
          created_at: new Date().toISOString(),
        });
      }
      saveDb(db);
      return p;
    }

    const created = {
      id: nextId(db.products),
      store_id: Number(store_id),
      category_id: Number(category_id),
      name: name.trim(),
      description: (description || '').trim(),
      price: Math.max(0, Number(price)),
      stock: Math.max(0, Number(stock)),
      unit_label,
      image_url: imageUrl || image_preset,
      is_active: true,
    };
    db.products.push(created);
    saveDb(db);
    return created;
  },

  async deleteProduct(id) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/products/${id}`, { method: 'DELETE' });
    }
    const db = loadDb();
    db.products = db.products.filter((p) => Number(p.id) !== Number(id));
    saveDb(db);
    return { ok: true };
  },

  // ---------------- ORDERS (TANPA LOGIN) ----------------
  /**
   * Simulasi transaksi atomik SQL saat checkout pembeli.
   * Jika ada item yang stoknya kurang, lempar error 409 agar UI menampilkan Error State.
   */
  async createOrder({ store_id, buyer_name, buyer_wa, delivery_method, meetup_point, payment_method, proofFile, items, simulateStockConflict = false }) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const fd = new FormData();
      fd.append('store_id', store_id);
      fd.append('buyer_name', buyer_name);
      fd.append('buyer_wa', buyer_wa);
      fd.append('delivery_method', delivery_method);
      fd.append('meetup_point', meetup_point);
      fd.append('payment_method', payment_method);
      fd.append('items', JSON.stringify(items));
      if (proofFile) fd.append('payment_proof', proofFile);
      return httpRequest('/orders', { method: 'POST', body: fd });
    }

    const db = loadDb();
    if (simulateStockConflict && items.length > 0) {
      const first = items[0];
      const err = new Error(
        `Sisa stok ${first.name} berubah menjadi ${Math.max(1, first.qty - 1)} porsi sebelum pesanan dibuat. Sesuaikan jumlah di keranjang lalu kirim ulang.`
      );
      err.status = 409;
      err.conflictTitle = 'Stok tidak mencukupi saat checkout';
      throw err;
    }

    // Validasi stok setiap item
    for (const item of items) {
      const prod = db.products.find((p) => Number(p.id) === Number(item.product_id));
      if (!prod || prod.stock < item.qty) {
        const sisa = prod ? prod.stock : 0;
        const err = new Error(
          `Sisa stok ${item.name} berubah menjadi ${sisa} ${prod?.unit_label || 'porsi'} sebelum pesanan dibuat. Sesuaikan jumlah di keranjang lalu kirim ulang.`
        );
        err.status = 409;
        err.conflictTitle = 'Stok tidak mencukupi saat checkout';
        throw err;
      }
    }

    let proofUrl = '';
    if (proofFile) {
      proofUrl = await readFileAsDataUrl(proofFile);
    }

    const orderId = nextId(db.orders);
    const orderCode = generateOrderCode(db);
    let totalAmount = 0;

    const orderItems = items.map((item, idx) => {
      const prod = db.products.find((p) => Number(p.id) === Number(item.product_id));
      const subtotal = Number(prod.price) * Number(item.qty);
      totalAmount += subtotal;
      // Kurangi stok atomik + catat stock_movements
      prod.stock -= Number(item.qty);
      db.stock_movements.unshift({
        id: nextId(db.stock_movements),
        product_id: prod.id,
        order_id: orderId,
        delta: -Number(item.qty),
        reason: 'checkout_deduct',
        note: `Checkout pesanan #${orderCode}`,
        created_at: new Date().toISOString(),
      });
      return {
        id: idx + 1,
        product_id: prod.id,
        product_name: prod.name,
        unit_price: prod.price,
        qty: Number(item.qty),
        subtotal,
      };
    });

    const store = db.stores.find((s) => Number(s.id) === Number(store_id));
    const order = {
      id: orderId,
      order_code: orderCode,
      store_id: Number(store_id),
      buyer_name: buyer_name.trim(),
      buyer_wa: buyer_wa.trim(),
      delivery_method,
      meetup_point: meetup_point.trim(),
      payment_method,
      payment_proof_url: proofUrl,
      total_amount: totalAmount,
      status: 'pending',
      reject_reason: '',
      period_key: '2026-12',
      created_at: new Date().toISOString(),
      items: orderItems,
    };
    db.orders.unshift(order);
    saveDb(db);
    return { ...order, store };
  },

  async trackOrder(code, wa = '') {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      const qs = new URLSearchParams({ code, wa }).toString();
      return httpRequest(`/orders/track?${qs}`);
    }
    const db = loadDb();
    const cleanCode = String(code || '').replace(/^#/, '').trim().toUpperCase();
    const cleanWa = String(wa || '').replace(/\D/g, '');
    const order = db.orders.find((o) => o.order_code.toUpperCase() === cleanCode);
    if (!order) throw new Error(`Kode pesanan #${cleanCode} tidak ditemukan.`);
    if (cleanWa && cleanWa.length >= 6) {
      const orderWa = String(order.buyer_wa).replace(/\D/g, '');
      if (!orderWa.endsWith(cleanWa.slice(-6)) && orderWa !== cleanWa) {
        throw new Error('Nomor WhatsApp tidak cocok dengan kode pesanan tersebut.');
      }
    }
    const store = db.stores.find((s) => Number(s.id) === Number(order.store_id));
    return { ...order, store };
  },

  async getOrdersByStore(store_id) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/orders?store_id=${store_id}`);
    }
    const db = loadDb();
    return db.orders
      .filter((o) => Number(o.store_id) === Number(store_id))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async updateOrderStatus(orderId, status, reject_reason = '') {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reject_reason }),
      });
    }
    const db = loadDb();
    const order = db.orders.find((o) => Number(o.id) === Number(orderId));
    if (!order) throw new Error('Pesanan tidak ditemukan.');
    if (status === 'rejected' && !String(reject_reason).trim()) {
      throw new Error('Alasan penolakan wajib diisi.');
    }

    const prevStatus = order.status;
    order.status = status;

    if (status === 'rejected' && prevStatus !== 'rejected') {
      order.reject_reason = reject_reason.trim();
      // Pengembalian stok otomatis saat pesanan ditolak
      for (const item of order.items) {
        const prod = db.products.find((p) => Number(p.id) === Number(item.product_id));
        if (prod) {
          prod.stock += Number(item.qty);
          db.stock_movements.unshift({
            id: nextId(db.stock_movements),
            product_id: prod.id,
            order_id: order.id,
            delta: Number(item.qty),
            reason: 'order_rejected_restore',
            note: `Stok kembali otomatis — pesanan #${order.order_code} ditolak`,
            created_at: new Date().toISOString(),
          });
        }
      }
    }

    saveDb(db);
    return order;
  },

  // ---------------- ADMIN & REPORTS ----------------
  async getAdminUsers() {
    if (!API_CONFIG.USE_MOCK_FALLBACK) return httpRequest('/admin/users');
    const db = loadDb();
    return db.users.map(({ password: _, ...u }) => ({
      ...u,
      store_count: db.stores.filter((s) => Number(s.owner_id) === Number(u.id)).length,
    }));
  },

  async toggleUserStatus(userId) {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/admin/users/${userId}/status`, { method: 'PATCH' });
    }
    const db = loadDb();
    const u = db.users.find((x) => Number(x.id) === Number(userId));
    if (!u) throw new Error('Pengguna tidak ditemukan.');
    if (u.role === 'admin') throw new Error('Akun Admin utama tidak dapat dinonaktifkan.');
    u.status = u.status === 'active' ? 'suspended' : 'active';
    saveDb(db);
    return u;
  },

  async getStoreReport(store_id, period = 'all') {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/reports/store?store_id=${store_id}&period=${period}`);
    }
    const db = loadDb();
    let orders = db.orders.filter((o) => Number(o.store_id) === Number(store_id));
    if (period !== 'all') orders = orders.filter((o) => o.period_key === period);
    const completed = orders.filter((o) => o.status === 'completed');
    const rejected = orders.filter((o) => o.status === 'rejected');
    const revenue = completed.reduce((sum, o) => sum + Number(o.total_amount), 0);
    const qrisCount = completed.filter((o) => o.payment_method === 'qris').length;
    const codCount = completed.filter((o) => o.payment_method === 'cod').length;
    const totalDone = completed.length || 0;
    const qrisPct = totalDone ? Math.round((qrisCount / totalDone) * 100) : 0;
    const codPct = totalDone ? 100 - qrisPct : 0;
    return {
      revenue,
      completedCount: totalDone,
      rejectedCount: rejected.length,
      qrisCount,
      codCount,
      qrisPct,
      codPct,
      orders,
    };
  },

  async getAdminReport(period = 'all') {
    if (!API_CONFIG.USE_MOCK_FALLBACK) {
      return httpRequest(`/reports/admin?period=${period}`);
    }
    const db = loadDb();
    const rows = db.stores.map((s) => {
      let orders = db.orders.filter((o) => Number(o.store_id) === Number(s.id));
      if (period !== 'all') orders = orders.filter((o) => o.period_key === period);
      const completed = orders.filter((o) => o.status === 'completed');
      const qrisCount = completed.filter((o) => o.payment_method === 'qris').length;
      const codCount = completed.filter((o) => o.payment_method === 'cod').length;
      const revenue = completed.reduce((sum, o) => sum + Number(o.total_amount), 0);
      return {
        store_id: s.id,
        store_name: s.name,
        org_name: s.org_short || s.org_name,
        status: s.verification_status,
        completedCount: completed.length,
        qrisCount,
        codCount,
        revenue,
      };
    });
    const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
    const totalCompleted = rows.reduce((sum, r) => sum + r.completedCount, 0);
    const totalQris = rows.reduce((sum, r) => sum + r.qrisCount, 0);
    const totalCod = rows.reduce((sum, r) => sum + r.codCount, 0);
    const qrisRatio = totalCompleted ? Math.round((totalQris / totalCompleted) * 100) : 0;
    return { rows, totalRevenue, totalCompleted, totalQris, totalCod, qrisRatio };
  },

  async getStockMovements() {
    if (!API_CONFIG.USE_MOCK_FALLBACK) return httpRequest('/stock-movements');
    const db = loadDb();
    const prodMap = Object.fromEntries(db.products.map((p) => [Number(p.id), p]));
    return db.stock_movements.slice(0, 30).map((m) => ({
      ...m,
      product_name: prodMap[Number(m.product_id)]?.name || `Produk #${m.product_id}`,
    }));
  },
};
