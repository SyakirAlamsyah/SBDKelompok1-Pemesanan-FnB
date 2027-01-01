/**
 * Danusaurus — Seller Portal (Auth + Multi-Toko Dashboard)
 * Referensi: seller_portal_89dcf7dc.pdf
 */

import { state } from '../state.js';
import {
  escapeHtml,
  formatRupiah,
  formatDateId,
  buildWaLink,
  storeStatusMeta,
  orderStatusMeta,
  renderProductVisual,
  renderProofSampleSvg,
  renderBrandLogo,
  iconWa,
} from '../utils.js';

function renderAuthView() {
  const isRegister = state.authMode === 'register';
  return `
    <div class="auth-page">
      <div class="auth-topbar">
        <div class="container flex items-center justify-between gap-4 w-full">
          <button type="button" class="brand-mark" style="background:transparent;border:0;padding:0;" data-action="goto-portal" data-portal="customer">
            ${renderBrandLogo(false)}
            <span class="brand-name">Danusaurus</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="goto-portal" data-portal="customer">Kembali ke Katalog Pembeli</button>
        </div>
      </div>

      <div class="auth-container">
        <div class="auth-split">
          <section class="auth-promo">
            <div>
              <h1>Mulai berjualan danusan untuk organisasi kampusmu</h1>
              <p class="mt-3 text-sm" style="color:rgba(255,255,255,0.82);line-height:1.6;">
                Pembeli bisa memesan tanpa login. Akun hanya diwajibkan bagi Mahasiswa Penjual dan Admin pengelola marketplace.
              </p>
            </div>
            <div class="auth-steps">
              <div class="auth-step">1. Buat akun penjual dengan registrasi sederhana (nama, email, No. WA, password).</div>
              <div class="auth-step">2. Ajukan satu atau beberapa toko dengan mencantumkan organisasi penaung.</div>
              <div class="auth-step">3. Unggah Surat Rekomendasi / Izin Berjualan untuk diverifikasi oleh Admin.</div>
              <div class="auth-step">4. Setelah disetujui Admin, toko langsung tayang di katalog dan siap menerima pesanan COD maupun QRIS.</div>
            </div>
          </section>

          <section class="auth-card">
            <div class="segmented">
              <button type="button" class="${!isRegister ? 'is-active' : ''}" data-action="auth-mode" data-mode="login">Masuk (Seller / Admin)</button>
              <button type="button" class="${isRegister ? 'is-active' : ''}" data-action="auth-mode" data-mode="register">Daftar Penjual Baru</button>
            </div>

            ${isRegister ? `
              <form id="seller-register-form" class="flex-col gap-3">
                <div>
                  <h2 class="text-xl fw-700">Registrasi Akun Penjual</h2>
                  <p class="text-xs text-muted mt-1">Verifikasi status mahasiswa dilakukan Admin saat memeriksa Surat Rekomendasi.</p>
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-name">Nama Lengkap *</label>
                  <input class="input" id="reg-name" name="name" required placeholder="Masukkan nama lengkap mahasiswa" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-email">Email *</label>
                  <input class="input" id="reg-email" name="email" type="email" required placeholder="nama@kampus.ac.id" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-wa">Nomor WhatsApp Aktif *</label>
                  <input class="input" id="reg-wa" name="phone_wa" type="tel" required placeholder="08xxxxxxxxxx (digunakan untuk tombol wa.me)" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-pass">Kata Sandi *</label>
                  <input class="input" id="reg-pass" name="password" type="password" minlength="8" required placeholder="Minimal 8 karakter" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg w-full mt-2">Buat Akun Penjual</button>
              </form>
            ` : `
              <form id="seller-login-form" class="flex-col gap-3">
                <div>
                  <h2 class="text-xl fw-700">Masuk ke Dashboard</h2>
                  <p class="text-xs text-muted mt-1">Gunakan akun penjual mahasiswa atau akun Admin verifikasi kampus.</p>
                </div>
                <div class="form-group">
                  <label class="form-label" for="log-email">Email *</label>
                  <input class="input" id="log-email" name="email" type="email" required placeholder="rizky.p@kampus.ac.id" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="log-pass">Kata Sandi *</label>
                  <input class="input" id="log-pass" name="password" type="password" required placeholder="Masukkan kata sandi" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg w-full mt-2">Masuk</button>

                <div class="mt-3" style="padding-top:14px;border-top:1px solid var(--border-hairline);">
                  <div class="text-xs fw-600 text-muted mb-2">Akses cepat akun demo (password: <code>password123</code>):</div>
                  <div class="flex gap-2 flex-wrap">
                    <button type="button" class="btn btn-secondary btn-sm" data-action="demo-login" data-email="rizky.p@kampus.ac.id">Rizky (Seller · 3 toko)</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-action="demo-login" data-email="salsa.a@kampus.ac.id">Salsa (Seller)</button>
                    <button type="button" class="btn btn-soft btn-sm" data-action="demo-login" data-email="admin@danusaurus.id">Admin Kampus</button>
                  </div>
                </div>
              </form>
            `}
          </section>
        </div>
      </div>
    </div>
  `;
}

function getActiveStore() {
  return (
    state.sellerStores.find((s) => Number(s.id) === Number(state.activeStoreId)) ||
    state.sellerStores[0] ||
    null
  );
}

function renderSidebar(activeStore) {
  const pendingCount = state.sellerOrders.filter((o) => o.status === 'pending').length;
  const statusInfo = activeStore ? storeStatusMeta(activeStore.verification_status) : null;
  return `
    ${state.mobileSidebarOpen ? `<div class="sidebar-backdrop" data-action="toggle-sidebar"></div>` : ''}
    <aside class="sidebar ${state.mobileSidebarOpen ? 'is-open' : ''}">
      <div class="brand-mark">
        ${renderBrandLogo(false)}
        <span class="brand-text-wrap">
          <span class="brand-name">Danusaurus</span>
          <span class="brand-sub">Portal Penjual Mahasiswa</span>
        </span>
      </div>

      ${state.sellerStores.length > 0 ? `
        <div class="sidebar-store-switcher">
          <label class="text-xs fw-700 text-amber" for="seller-store-select">Toko Aktif (Pilih Toko)</label>
          <select id="seller-store-select" class="select" style="height:36px;font-weight:600;font-size:0.82rem;">
            ${state.sellerStores
              .map(
                (s) => `
                <option value="${s.id}" ${activeStore && Number(s.id) === Number(activeStore.id) ? 'selected' : ''}>
                  ${escapeHtml(s.name)}
                </option>
              `
              )
              .join('')}
          </select>
          ${activeStore ? `<span class="text-xs text-muted">Status: <strong>${statusInfo.label}</strong> &nbsp;|&nbsp; ${escapeHtml(activeStore.org_type)}</span>` : ''}
        </div>
      ` : ''}

      <div>
        <div class="sidebar-section-label">Toko &amp; Produk</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.sellerTab === 'stores' ? 'is-active' : ''}" data-action="seller-nav" data-tab="stores">
            <span>Daftar Toko &amp; Pengajuan</span>
          </button>
          <button type="button" class="sidebar-link ${state.sellerTab === 'products' ? 'is-active' : ''}" data-action="seller-nav" data-tab="products">
            <span>Kelola Produk &amp; Stok</span>
          </button>
        </nav>
      </div>

      <div>
        <div class="sidebar-section-label">Operasional</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.sellerTab === 'orders' ? 'is-active' : ''}" data-action="seller-nav" data-tab="orders">
            <span>Pesanan Masuk</span>
            ${pendingCount > 0 ? `<span class="badge badge--pending">${pendingCount}</span>` : ''}
          </button>
          <button type="button" class="sidebar-link ${state.sellerTab === 'report' ? 'is-active' : ''}" data-action="seller-nav" data-tab="report">
            <span>Laporan Penjualan</span>
          </button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div>
          <div class="text-sm fw-700">${escapeHtml(state.user.name)}</div>
          <div class="text-xs text-muted">${state.sellerStores.length} toko terdaftar</div>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary btn-sm flex-1" data-action="goto-portal" data-portal="customer">Katalog</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="logout">Keluar</button>
        </div>
      </div>
    </aside>
  `;
}

function renderStoresTab(activeStore) {
  const editingStore = state.editingStoreId
    ? state.sellerStores.find((s) => Number(s.id) === Number(state.editingStoreId))
    : null;
  const showForm = state.showStoreForm || Boolean(editingStore) || state.sellerStores.length === 0;

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Daftar Toko Saya (Multi-Toko)</h1>
        <p class="text-sm text-muted mt-1">Satu akun mahasiswa dapat mengelola lebih dari satu toko. Toko baru beroperasi setelah disetujui Admin.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="new-store-form">+ Ajukan Toko Baru</button>
    </div>

    ${state.sellerStores.length > 0 ? `
      <div class="seller-stores-grid mb-6">
        ${state.sellerStores
          .map((s) => {
            const st = storeStatusMeta(s.verification_status);
            const isAct = activeStore && Number(activeStore.id) === Number(s.id);
            return `
              <article class="seller-store-card ${isAct ? 'is-active' : ''} ${s.verification_status === 'rejected' ? 'is-rejected' : ''}">
                <div class="flex items-center justify-between gap-2">
                  <span class="badge ${st.cls}">${st.label}</span>
                  <span class="text-xs text-muted">${escapeHtml(s.org_type)}</span>
                </div>
                <h2 class="text-base fw-700 mt-1">${escapeHtml(s.name)}</h2>
                <p class="text-xs text-muted">Organisasi: ${escapeHtml(s.org_name)}</p>
                <p class="text-xs text-muted">${s.qris_image_url ? 'QRIS Toko: Terunggah' : 'QRIS: Belum diunggah (COD saja)'} &nbsp;|&nbsp; ${s.menu_count || 0} Produk</p>

                ${s.verification_status === 'rejected' ? `
                  <div class="admin-note-box mt-1">
                    <strong>Catatan Admin:</strong> ${escapeHtml(s.admin_note || 'Dokumen belum sesuai.')}
                  </div>
                ` : ''}

                ${s.verification_status === 'pending' ? `
                  <p class="text-xs text-amber mt-1">Surat rekomendasi sedang diperiksa Admin. Menu produk terkunci hingga disetujui.</p>
                ` : ''}

                <div class="mt-auto pt-2 flex gap-2 flex-wrap" style="margin-top:auto;padding-top:8px;">
                  ${s.verification_status === 'approved' ? `
                    <button type="button" class="btn btn-primary btn-sm" data-action="manage-store" data-store-id="${s.id}">Kelola Produk &amp; Pesanan</button>
                  ` : s.verification_status === 'rejected' ? `
                    <button type="button" class="btn btn-danger btn-sm" data-action="edit-store" data-store-id="${s.id}">Perbaiki &amp; Ajukan Ulang</button>
                  ` : `
                    <button type="button" class="btn btn-secondary btn-sm" data-action="edit-store" data-store-id="${s.id}">Lihat Detail Pengajuan</button>
                  `}
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    ` : ''}

    ${showForm ? `
      <section class="surface surface-pad-lg" id="store-form-section">
        <h2 class="text-lg fw-700 mb-1">${editingStore ? `Revisi Pengajuan: ${escapeHtml(editingStore.name)}` : 'Form Pengajuan / Revisi Pendaftaran Toko'}</h2>
        <p class="text-xs text-muted mb-4">Lengkapi informasi organisasi penaung dan unggah Surat Rekomendasi / Izin Berjualan (PDF/JPG maks 5MB).</p>

        <form id="seller-store-form" class="flex-col gap-4">
          <input type="hidden" name="id" value="${editingStore?.id || ''}" />
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label" for="st-name">Nama Toko *</label>
              <input class="input" id="st-name" name="name" required placeholder="Contoh: Kedai Saurus HMTI" value="${escapeHtml(editingStore?.name || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="st-org">Nama Organisasi / Instansi Penaung *</label>
              <input class="input" id="st-org" name="org_name" required placeholder="Contoh: HMTI / BEM Fakultas" value="${escapeHtml(editingStore?.org_name || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="st-type">Jenis Organisasi *</label>
              <select class="select" id="st-type" name="org_type" required>
                ${['Himpunan', 'BEM', 'UKM', 'Kepanitiaan']
                  .map((t) => `<option value="${t}" ${editingStore?.org_type === t ? 'selected' : ''}>${t}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="st-desc">Deskripsi Singkat Toko *</label>
              <textarea class="textarea" id="st-desc" name="description" required placeholder="Jelaskan menu yang dijual dan area operasional kampus">${escapeHtml(editingStore?.description || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label" for="st-wa">Nomor WhatsApp Toko *</label>
              <input class="input" id="st-wa" name="phone_wa" required placeholder="08xxxxxxxxxx (untuk tombol wa.me pembeli)" value="${escapeHtml(editingStore?.phone_wa || state.user.phone_wa || '')}" />
              <span class="form-hint">Digunakan langsung pada tombol konfirmasi WhatsApp pembeli.</span>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Surat Rekomendasi / Izin Berjualan * ${editingStore ? '(Unggah ulang jika revisi)' : '(Wajib)'}</label>
              <label class="dropzone" id="dz-permit">
                <input type="file" name="permit_doc" id="st-permit-file" accept=".pdf,image/jpeg,image/png" ${editingStore ? '' : 'required'} />
                <span class="text-xs fw-700" id="st-permit-label">
                  ${editingStore?.permit_doc_name ? `File tersimpan: ${escapeHtml(editingStore.permit_doc_name)} (klik untuk ganti)` : 'Unggah Surat Rekomendasi (PDF / JPG, maks 5MB)'}
                </span>
              </label>
            </div>
            <div class="form-group">
              <label class="form-label">Gambar QRIS Statis Toko (Opsional — aktifkan bayar QRIS)</label>
              <label class="dropzone" id="dz-qris">
                <input type="file" name="qris_image" id="st-qris-file" accept="image/jpeg,image/png" />
                <span class="text-xs fw-700" id="st-qris-label">
                  ${editingStore?.qris_image_url ? 'QRIS terunggah (klik untuk ganti)' : 'Unggah Gambar QRIS Toko (PNG / JPG, maks 2MB)'}
                </span>
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" data-action="cancel-store-form">Batal</button>
            <button type="submit" class="btn btn-primary">Kirim Pengajuan ke Admin</button>
          </div>
        </form>
      </section>
    ` : ''}
  `;
}

function renderProductsTab(activeStore) {
  if (!activeStore) {
    return `<div class="state-card state-card--empty"><h2 class="text-lg fw-700">Belum ada toko terdaftar</h2><p class="text-sm text-muted">Ajukan toko pertamamu di tab Daftar Toko &amp; Pengajuan.</p></div>`;
  }
  if (activeStore.verification_status !== 'approved') {
    const st = storeStatusMeta(activeStore.verification_status);
    return `
      <div class="workspace-head">
        <div>
          <h1 class="text-2xl fw-700">Kelola Produk &amp; Stok: ${escapeHtml(activeStore.name)}</h1>
          <span class="badge ${st.cls} mt-2">${st.label}</span>
        </div>
      </div>
      <div class="state-card state-card--empty">
        <span class="state-kicker">Menu Terkunci</span>
        <h2 class="text-lg fw-700">Toko ini belum dapat menambah produk</h2>
        <p class="text-sm text-muted">Pengelolaan produk &amp; stok baru dibuka setelah Surat Rekomendasi toko disetujui oleh Admin.</p>
        <button type="button" class="btn btn-secondary mt-2" data-action="seller-nav" data-tab="stores">Lihat Status Pengajuan</button>
      </div>
    `;
  }

  const editingProd = state.editingProductId
    ? state.sellerProducts.find((p) => Number(p.id) === Number(state.editingProductId))
    : null;

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Kelola Produk &amp; Stok: ${escapeHtml(activeStore.name)}</h1>
        <p class="text-sm text-muted mt-1">Stok otomatis berkurang saat checkout pembeli dan kembali otomatis jika pesanan ditolak.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="reset-product-form">+ Tambah Produk Baru</button>
    </div>

    <div class="seller-products-split">
      <div class="surface">
        <div class="surface-pad flex items-center justify-between" style="padding-bottom:10px;">
          <h2 class="text-base fw-700">Daftar Menu Toko (${state.sellerProducts.length})</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Produk &amp; Kategori</th>
                <th class="num">Harga</th>
                <th class="num">Stok</th>
                <th class="num">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${state.sellerProducts
                .map((p) => {
                  const isOut = Number(p.stock) <= 0;
                  return `
                    <tr>
                      <td>
                        <div class="flex items-center gap-3">
                          <div class="cart-item__thumb">${renderProductVisual(p, p.name)}</div>
                          <div>
                            <div class="fw-700 text-ink">${escapeHtml(p.name)}</div>
                            <div class="text-xs text-muted">${escapeHtml(p.category?.name || '-')}</div>
                          </div>
                        </div>
                      </td>
                      <td class="num fw-600">${formatRupiah(p.price)}</td>
                      <td class="num">
                        ${isOut
                          ? `<span class="badge badge--rejected">0 (Habis)</span>`
                          : `<span class="fw-600">${p.stock} ${escapeHtml(p.unit_label || 'porsi')}</span>`}
                      </td>
                      <td class="num">
                        <div class="flex justify-end gap-1">
                          <button type="button" class="btn btn-secondary btn-sm" data-action="edit-product" data-product-id="${p.id}">Edit</button>
                          <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete-product" data-product-id="${p.id}">Hapus</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <section class="surface surface-pad">
        <h2 class="text-base fw-700 mb-3">${editingProd ? `Edit Produk: ${escapeHtml(editingProd.name)}` : 'Form Tambah / Edit Produk'}</h2>
        <form id="seller-product-form" class="flex-col gap-3">
          <input type="hidden" name="id" value="${editingProd?.id || ''}" />

          <label class="dropzone dropzone--4x3" id="dz-product">
            <input type="file" name="image" id="prod-img-file" accept="image/jpeg,image/png" />
            <span class="text-xs fw-700 text-ink" id="prod-img-label">
              ${editingProd ? 'Klik untuk ganti foto produk (4:3 · JPG/PNG)' : 'Upload Foto Produk 4:3 · JPG/PNG'}
            </span>
            <span class="text-xs text-muted">Atau gunakan preset ilustrasi menu di bawah</span>
          </label>

          <div class="form-group">
            <label class="form-label" for="prod-preset">Preset Ilustrasi Menu (jika tanpa foto)</label>
            <select class="select" id="prod-preset" name="image_preset">
              ${[
                ['katsu', 'Nasi Katsu'],
                ['risol', 'Risol Mayo'],
                ['coffee', 'Es Kopi Susu'],
                ['tea', 'Es Teh Manis'],
                ['paket', 'Paket Hemat'],
                ['bento', 'Bento Box'],
                ['bread', 'Roti Bakar'],
                ['snack', 'Snack Box'],
              ]
                .map(([val, lbl]) => `<option value="${val}" ${editingProd?.image_url === val ? 'selected' : ''}>${lbl}</option>`)
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="prod-name">Nama Produk *</label>
            <input class="input" id="prod-name" name="name" required placeholder="Contoh: Nasi Katsu Sambal Matah" value="${escapeHtml(editingProd?.name || '')}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="prod-cat">Kategori Produk *</label>
            <select class="select" id="prod-cat" name="category_id" required>
              ${state.categories
                .map((c) => `<option value="${c.id}" ${Number(editingProd?.category_id) === Number(c.id) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
                .join('')}
            </select>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="prod-price">Harga (Rp) *</label>
              <input class="input tabular-nums" id="prod-price" name="price" type="number" min="0" required value="${editingProd?.price ?? 18000}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prod-stock">Stok Tersedia *</label>
              <input class="input tabular-nums" id="prod-stock" name="stock" type="number" min="0" required value="${editingProd?.stock ?? 15}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="prod-desc">Deskripsi Produk</label>
            <textarea class="textarea" id="prod-desc" name="description" placeholder="Komposisi, porsi, atau catatan menu">${escapeHtml(editingProd?.description || '')}</textarea>
          </div>

          <div class="flex gap-2 mt-1">
            <button type="submit" class="btn btn-primary flex-1">Simpan Produk</button>
            ${editingProd ? `<button type="button" class="btn btn-secondary" data-action="reset-product-form">Batal</button>` : ''}
          </div>
        </form>
      </section>
    </div>
  `;
}

function renderOrdersTab(activeStore) {
  if (!activeStore) return `<div class="state-card state-card--empty"><h2 class="text-lg fw-700">Pilih atau ajukan toko terlebih dahulu.</h2></div>`;

  const counts = {
    pending: state.sellerOrders.filter((o) => o.status === 'pending').length,
    processing: state.sellerOrders.filter((o) => o.status === 'processing').length,
    ready: state.sellerOrders.filter((o) => o.status === 'ready').length,
    completed: state.sellerOrders.filter((o) => o.status === 'completed').length,
    rejected: state.sellerOrders.filter((o) => o.status === 'rejected').length,
  };

  const tabs = [
    ['pending', `Menunggu Konfirmasi (${counts.pending})`],
    ['processing', `Diproses (${counts.processing})`],
    ['ready', `Siap Meet-up / Delivery (${counts.ready})`],
    ['completed', `Selesai (${counts.completed})`],
    ['rejected', `Dibatalkan (${counts.rejected})`],
  ];

  const filtered = state.sellerOrders.filter((o) => o.status === state.sellerOrderTab);

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Pesanan Masuk: ${escapeHtml(activeStore.name)}</h1>
        <p class="text-sm text-muted mt-1">Verifikasi bukti QRIS pembeli, proses pesanan, atau tolak dengan alasan wajib agar stok kembali otomatis.</p>
      </div>
    </div>

    <div class="filter-tabs mb-4">
      ${tabs
        .map(
          ([key, label]) => `
          <button type="button" class="filter-tab ${state.sellerOrderTab === key ? 'is-active' : ''}" data-action="seller-order-tab" data-tab="${key}">
            ${label}
          </button>
        `
        )
        .join('')}
    </div>

    ${filtered.length === 0 ? `
      <div class="state-card state-card--empty">
        <span class="state-kicker">Kosong</span>
        <h2 class="text-base fw-700">Belum ada pesanan pada tab ini</h2>
        <p class="text-xs text-muted">Pesanan baru dari pembeli akan otomatis muncul di sini.</p>
      </div>
    ` : `
      <div class="flex-col gap-4">
        ${filtered
          .map((o) => {
            const meta = orderStatusMeta(o.status);
            const waUrl = buildWaLink(o.buyer_wa, `Halo ${o.buyer_name}, ini dari ${activeStore.name} terkait pesanan #${o.order_code}.`);
            const proofHtml = o.payment_proof_url === 'sample-qris'
              ? renderProofSampleSvg(o.order_code, o.total_amount)
              : o.payment_proof_url
                ? `<img src="${escapeHtml(o.payment_proof_url)}" alt="Bukti QRIS #${escapeHtml(o.order_code)}" />`
                : `<div class="text-xs text-muted">${o.payment_method === 'cod' ? 'Pembayaran COD (Tunai di tempat)' : 'Tidak ada bukti terlampir'}</div>`;

            return `
              <article class="order-mgmt-card">
                <div class="flex-col gap-3">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-mono fw-700 text-base">#${escapeHtml(o.order_code)}</span>
                    <span class="badge ${meta.cls}">${meta.label}</span>
                    <span class="org-tag org-tag--muted">${o.payment_method === 'qris' ? 'QRIS Toko' : 'COD'} &nbsp;|&nbsp; ${o.delivery_method === 'meetup' ? 'COD / Meet-up' : 'Delivery'}</span>
                  </div>
                  <div class="text-sm text-muted">
                    Pembeli: <strong class="text-ink">${escapeHtml(o.buyer_name)}</strong> &nbsp;|&nbsp; WA: ${escapeHtml(o.buyer_wa)} &nbsp;|&nbsp; Titik Temu: <strong class="text-ink">${escapeHtml(o.meetup_point)}</strong>
                  </div>
                  <div class="text-sm">
                    Item: ${o.items.map((i) => `${i.qty}x ${escapeHtml(i.product_name)} (${formatRupiah(i.unit_price)})`).join(', ')}
                    &nbsp;|&nbsp; <strong class="text-forest tabular-nums">Total: ${formatRupiah(o.total_amount)}</strong>
                  </div>

                  ${o.status === 'rejected' ? `
                    <div class="admin-note-box">
                      <strong>Alasan Penolakan:</strong> ${escapeHtml(o.reject_reason)}
                    </div>
                  ` : ''}

                  <div class="flex gap-2 flex-wrap">
                    ${o.status === 'pending' ? `
                      <button type="button" class="btn btn-primary btn-sm" data-action="order-advance" data-order-id="${o.id}" data-status="processing">Terima Pesanan</button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="order-reject" data-order-id="${o.id}">Tolak (Stok Kembali)</button>
                    ` : o.status === 'processing' ? `
                      <button type="button" class="btn btn-primary btn-sm" data-action="order-advance" data-order-id="${o.id}" data-status="ready">Tandai Siap Meet-up / Delivery</button>
                    ` : o.status === 'ready' ? `
                      <button type="button" class="btn btn-primary btn-sm" data-action="order-advance" data-order-id="${o.id}" data-status="completed">Tandai Selesai</button>
                    ` : ''}
                    <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-sm">
                      ${iconWa(14)} Chat WA (wa.me)
                    </a>
                  </div>

                  ${o.status === 'pending' ? `
                    <div class="form-group">
                      <label class="form-label text-xs" for="rej-reason-${o.id}">Alasan Penolakan (wajib diisi jika klik Tolak Pesanan)</label>
                      <input class="input" style="height:36px;" id="rej-reason-${o.id}" placeholder="Contoh: Bukti transfer QRIS tidak sesuai atau stok habis" />
                    </div>
                  ` : ''}
                </div>

                <div class="flex-col gap-2">
                  <span class="text-xs fw-700 text-muted">Bukti Pembayaran QRIS Pembeli</span>
                  <div class="proof-box" data-action="preview-proof" data-order-id="${o.id}">${proofHtml}</div>
                  <span class="text-xs text-muted">Alur: Diproses &rarr; Siap Meet-up/Delivery &rarr; Selesai.</span>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `}
  `;
}

function renderReportTab(activeStore, reportData) {
  if (!activeStore || !reportData) {
    return `<div class="state-card state-card--empty"><h2 class="text-lg fw-700">Pilih toko untuk melihat laporan penjualan.</h2></div>`;
  }
  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Laporan Penjualan Toko: ${escapeHtml(activeStore.name)}</h1>
        <p class="text-sm text-muted mt-1">Ringkasan omzet pesanan berstatus Selesai serta rasio metode pembayaran QRIS vs COD.</p>
      </div>
      <select class="select" id="seller-report-period" style="width:190px;">
        <option value="2026-12" ${state.sellerReportPeriod === '2026-12' ? 'selected' : ''}>Periode: Desember 2026</option>
        <option value="all" ${state.sellerReportPeriod === 'all' ? 'selected' : ''}>Semua Periode</option>
      </select>
    </div>

    <div class="kpi-grid-3 mb-6">
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Total Pendapatan Selesai</div>
        <div class="kpi-card__value text-forest">${formatRupiah(reportData.revenue)}</div>
        <div class="text-xs text-muted mt-1">Dari pesanan berstatus Selesai</div>
      </div>
      <div class="kpi-card kpi-card--cream">
        <div class="text-xs fw-600 text-amber">Rincian Metode Bayar</div>
        <div class="kpi-card__value" style="font-size:1.15rem;">QRIS: ${reportData.qrisPct}% &nbsp;|&nbsp; COD: ${reportData.codPct}%</div>
        <div class="ratio-bar">
          <div class="ratio-bar__qris" style="width:${reportData.qrisPct}%;"></div>
          <div class="ratio-bar__cod" style="width:${reportData.codPct}%;"></div>
        </div>
        <div class="text-xs text-muted mt-1">${reportData.qrisCount} QRIS / ${reportData.codCount} COD</div>
      </div>
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Pesanan Selesai / Batal</div>
        <div class="kpi-card__value">${reportData.completedCount} Selesai &nbsp;|&nbsp; ${reportData.rejectedCount} Batal</div>
        <div class="text-xs text-muted mt-1">Stok batal otomatis kembali</div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-pad" style="padding-bottom:8px;">
        <h2 class="text-base fw-700">Riwayat Transaksi Toko</h2>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kode Pesanan</th>
              <th>Pembeli</th>
              <th>Metode</th>
              <th>Status</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.orders.length === 0
              ? `<tr><td colspan="5" class="text-muted" style="text-align:center;padding:24px;">Belum ada transaksi pada periode ini.</td></tr>`
              : reportData.orders
                  .map((o) => {
                    const meta = orderStatusMeta(o.status);
                    return `
                      <tr>
                        <td class="font-mono fw-600">#${escapeHtml(o.order_code)}</td>
                        <td>${escapeHtml(o.buyer_name)}</td>
                        <td>${o.payment_method.toUpperCase()} · ${o.delivery_method === 'meetup' ? 'Meet-up' : 'Delivery'}</td>
                        <td><span class="badge ${meta.cls}">${meta.label}</span></td>
                        <td class="num fw-700">${formatRupiah(o.total_amount)}</td>
                      </tr>
                    `;
                  })
                  .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderSellerPortal(reportData = null) {
  if (!state.user || state.user.role !== 'seller') {
    return renderAuthView();
  }
  const activeStore = getActiveStore();
  let main = '';
  if (state.sellerTab === 'products') main = renderProductsTab(activeStore);
  else if (state.sellerTab === 'orders') main = renderOrdersTab(activeStore);
  else if (state.sellerTab === 'report') main = renderReportTab(activeStore, reportData);
  else main = renderStoresTab(activeStore);

  return `
    <div class="workspace-mobile-bar">
      <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-sidebar">Menu</button>
      <strong class="text-sm fw-700">Portal Penjual · Danusaurus</strong>
      <button type="button" class="btn btn-ghost btn-sm" data-action="goto-portal" data-portal="customer">Katalog</button>
    </div>
    <div class="workspace-shell">
      ${renderSidebar(activeStore)}
      <main class="workspace-main">${main}</main>
    </div>
  `;
}
