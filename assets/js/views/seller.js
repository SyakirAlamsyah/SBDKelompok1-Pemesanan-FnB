/**
 * Danusaurus — Seller Portal (Auth + Multi-Toko CRUD)
 * Selaras tabel: seller, toko, produk, pesanan, detail_pesanan
 */

import { API_CONFIG } from '../api.js';
import { state } from '../state.js';
import {
  escapeHtml,
  formatRupiah,
  formatDateId,
  buildWaLink,
  statusVerifikasiMeta,
  statusPesananMeta,
  statusProdukMeta,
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
                Pembeli memesan tanpa akun. Akun hanya diperlukan untuk Mahasiswa Penjual (tabel <code>seller</code>) dan Admin kampus (tabel <code>admin</code>).
              </p>
            </div>
            <div class="auth-steps">
              <div class="auth-step">1. Registrasi penjual wajib NIM, Nama, Email, No. HP, Fakultas/Prodi, dan Password.</div>
              <div class="auth-step">2. Satu penjual dapat mengajukan banyak toko (<code>id_seller</code> multi-toko).</div>
              <div class="auth-step">3. Unggah <code>file_surat_izin</code> dan lengkapi info organisasi untuk diverifikasi Admin.</div>
              <div class="auth-step">4. Setelah <code>Disetujui</code>, produk aktif berstok &gt; 0 langsung tampil di katalog pembeli.</div>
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
                  <p class="text-xs text-muted mt-1">Kolom sesuai tabel <code>seller</code> di <code>db_danusaurus</code>.</p>
                </div>
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="form-label" for="reg-nim">NIM *</label>
                    <input class="input font-mono" id="reg-nim" name="nim" required placeholder="20250104" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-name">Nama Seller *</label>
                    <input class="input" id="reg-name" name="nama_seller" required placeholder="Nama lengkap mahasiswa" />
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="form-label" for="reg-email">Email *</label>
                    <input class="input" id="reg-email" name="email" type="email" required placeholder="nama@kampus.ac.id" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-hp">No. HP / WA *</label>
                    <input class="input" id="reg-hp" name="no_hp" type="tel" required placeholder="0852xxxxxxxx" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-fakultas">Fakultas / Prodi *</label>
                  <input class="input" id="reg-fakultas" name="fakultas_prodi" required placeholder="FTEN / Teknik Informatika" />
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
                  <p class="text-xs text-muted mt-1">Gunakan email/NIM (Seller) atau email/username (Admin).</p>
                </div>
                <div class="form-group">
                  <label class="form-label" for="log-id">Email / NIM / Username *</label>
                  <input class="input" id="log-id" name="identifier" required placeholder="nanda@kampus.ac.id" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="log-pass">Kata Sandi *</label>
                  <input class="input" id="log-pass" name="password" type="password" required placeholder="Masukkan kata sandi" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg w-full mt-2">Masuk</button>

                <div class="mt-3" style="padding-top:14px;border-top:1px solid var(--border-hairline);">
                  <div class="text-xs fw-600 text-muted mb-2">Akses cepat data <code>02_seed.sql</code> (sandi demo: <code>password123</code>):</div>
                  <div class="flex gap-2 flex-wrap">
                    <button type="button" class="btn btn-secondary btn-sm" data-action="demo-login" data-id="nanda@kampus.ac.id">Nanda (2 toko)</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-action="demo-login" data-id="alya@kampus.ac.id">Alya (Menunggu)</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-action="demo-login" data-id="dimas@kampus.ac.id">Dimas (Ditolak)</button>
                    <button type="button" class="btn btn-soft btn-sm" data-action="demo-login" data-id="rina_admin">Admin Rina</button>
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

function getActiveToko() {
  return (
    state.sellerTokoList.find((t) => Number(t.id_toko) === Number(state.activeTokoId)) ||
    state.sellerTokoList[0] ||
    null
  );
}

function renderSidebar(activeToko) {
  const pendingCount = state.sellerPesananList.filter((ps) => ps.status_pesanan === 'Menunggu Konfirmasi').length;
  const st = activeToko ? statusVerifikasiMeta(activeToko.status_verifikasi) : null;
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

      ${state.sellerTokoList.length > 0 ? `
        <div class="sidebar-store-switcher">
          <label class="text-xs fw-700 text-amber" for="seller-store-select">Toko Aktif (Multi-Toko)</label>
          <select id="seller-store-select" class="select" style="height:36px;font-weight:600;font-size:0.82rem;">
            ${state.sellerTokoList
              .map(
                (t) => `<option value="${t.id_toko}" ${activeToko && Number(t.id_toko) === Number(activeToko.id_toko) ? 'selected' : ''}>${escapeHtml(t.nama_toko)}</option>`
              )
              .join('')}
          </select>
          ${activeToko ? `<span class="text-xs text-muted">Status: <strong>${st.label}</strong></span>` : ''}
        </div>
      ` : ''}

      <div>
        <div class="sidebar-section-label">Toko &amp; Produk</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.sellerTab === 'toko' ? 'is-active' : ''}" data-action="seller-nav" data-tab="toko">
            <span>Daftar Toko &amp; Pengajuan</span>
          </button>
          <button type="button" class="sidebar-link ${state.sellerTab === 'produk' ? 'is-active' : ''}" data-action="seller-nav" data-tab="produk">
            <span>Kelola Produk &amp; Stok</span>
          </button>
        </nav>
      </div>

      <div>
        <div class="sidebar-section-label">Operasional</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.sellerTab === 'pesanan' ? 'is-active' : ''}" data-action="seller-nav" data-tab="pesanan">
            <span>Pesanan Masuk</span>
            ${pendingCount > 0 ? `<span class="badge badge--pending">${pendingCount}</span>` : ''}
          </button>
          <button type="button" class="sidebar-link ${state.sellerTab === 'laporan' ? 'is-active' : ''}" data-action="seller-nav" data-tab="laporan">
            <span>Laporan Penjualan</span>
          </button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div>
          <div class="text-sm fw-700">${escapeHtml(state.user.nama_seller)}</div>
          <div class="text-xs text-muted">NIM ${escapeHtml(state.user.nim)} · ${state.sellerTokoList.length} toko</div>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary btn-sm flex-1" data-action="goto-portal" data-portal="customer">Katalog</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="logout">Keluar</button>
        </div>
      </div>
    </aside>
  `;
}

function renderTokoTab(activeToko) {
  const editing = state.editingTokoId
    ? state.sellerTokoList.find((t) => Number(t.id_toko) === Number(state.editingTokoId))
    : null;
  const showForm = state.showTokoForm || Boolean(editing) || state.sellerTokoList.length === 0;

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Daftar Toko Saya (Multi-Toko)</h1>
        <p class="text-sm text-muted mt-1">Relasi 1 <code>seller</code> : N <code>toko</code> melalui <code>id_seller</code>.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="new-store-form">+ Ajukan Toko Baru</button>
    </div>

    ${state.sellerTokoList.length > 0 ? `
      <div class="seller-stores-grid mb-6">
        ${state.sellerTokoList
          .map((t) => {
            const st = statusVerifikasiMeta(t.status_verifikasi);
            const isAct = activeToko && Number(activeToko.id_toko) === Number(t.id_toko);
            return `
              <article class="seller-store-card ${isAct ? 'is-active' : ''} ${t.status_verifikasi === 'Ditolak' ? 'is-rejected' : ''}">
                <div class="flex items-center justify-between gap-2">
                  <span class="badge ${st.cls}">${st.label}</span>
                  <span class="text-xs text-muted font-mono">id_toko: ${t.id_toko}</span>
                </div>
                <h2 class="text-base fw-700 mt-1">${escapeHtml(t.nama_toko)}</h2>
                <p class="text-xs text-muted"><strong>${escapeHtml(t.nama_organisasi)}</strong> — ${escapeHtml(t.info_organisasi)}</p>
                <p class="text-xs text-muted">Surat Izin: <code>${escapeHtml(t.file_surat_izin)}</code> · ${t.jumlah_produk || 0} Produk</p>

                ${t.status_verifikasi === 'Ditolak' ? `
                  <div class="admin-note-box mt-1">
                    <strong>Catatan Admin:</strong> ${escapeHtml(t.catatan_admin || 'Dokumen belum lengkap.')}
                  </div>
                ` : ''}

                <div class="flex gap-2 flex-wrap" style="margin-top:auto;padding-top:8px;">
                  ${t.status_verifikasi === 'Disetujui'
                    ? `<button type="button" class="btn btn-primary btn-sm" data-action="manage-store" data-id-toko="${t.id_toko}">Kelola Produk &amp; Pesanan</button>`
                    : t.status_verifikasi === 'Ditolak'
                      ? `<button type="button" class="btn btn-danger btn-sm" data-action="edit-store" data-id-toko="${t.id_toko}">Perbaiki &amp; Ajukan Ulang</button>`
                      : `<button type="button" class="btn btn-secondary btn-sm" data-action="edit-store" data-id-toko="${t.id_toko}">Lihat / Revisi</button>`}
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    ` : ''}

    ${showForm ? `
      <section class="surface surface-pad-lg" id="store-form-section">
        <h2 class="text-lg fw-700 mb-1">${editing ? `Revisi Toko: ${escapeHtml(editing.nama_toko)}` : 'Form Pengajuan Toko Baru'}</h2>
        <p class="text-xs text-muted mb-4">Selaras kolom tabel <code>toko</code> (<code>nama_organisasi</code>, <code>info_organisasi</code>, <code>file_surat_izin</code>).</p>

        <form id="seller-store-form" class="flex-col gap-4">
          <input type="hidden" name="id_toko" value="${editing?.id_toko || ''}" />
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="st-name">Nama Toko *</label>
              <input class="input" id="st-name" name="nama_toko" required placeholder="Contoh: Danus HMTI" value="${escapeHtml(editing?.nama_toko || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="st-kontak">Kontak Toko / WA *</label>
              <input class="input" id="st-kontak" name="kontak_toko" required placeholder="0852xxxxxxxx" value="${escapeHtml(editing?.kontak_toko || state.user.no_hp || '')}" />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="st-org">Nama Organisasi *</label>
              <input class="input" id="st-org" name="nama_organisasi" required placeholder="Contoh: HMTI / UKM Kewirausahaan" value="${escapeHtml(editing?.nama_organisasi || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="st-info">Info Organisasi *</label>
              <input class="input" id="st-info" name="info_organisasi" required placeholder="Contoh: Himpunan Mahasiswa Teknik Informatika" value="${escapeHtml(editing?.info_organisasi || '')}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="st-desc">Deskripsi Toko</label>
            <textarea class="textarea" id="st-desc" name="deskripsi_toko" placeholder="Snack dan minuman segar dana usaha organisasi...">${escapeHtml(editing?.deskripsi_toko || '')}</textarea>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">File Surat Izin (<code>file_surat_izin</code>) ${editing ? '' : '*'}</label>
              <label class="dropzone">
                <input type="file" name="file_surat_izin" id="st-permit-file" accept=".pdf,image/jpeg,image/png" ${editing ? '' : 'required'} />
                <span class="text-xs fw-700" id="st-permit-label">
                  ${editing?.file_surat_izin ? `Tersimpan: ${escapeHtml(editing.file_surat_izin)} (klik untuk ganti)` : 'Unggah Surat Rekomendasi (PDF / JPG, maks 5MB)'}
                </span>
              </label>
            </div>
            ${API_CONFIG.ENABLE_OPTIONAL_QRIS ? `
              <div class="form-group">
                <label class="form-label">QRIS Statis Toko (Opsional / Kolom Migrasi)</label>
                <label class="dropzone">
                  <input type="file" name="qris_image" id="st-qris-file" accept="image/jpeg,image/png" />
                  <span class="text-xs fw-700" id="st-qris-label">
                    ${editing?.qris_image_url ? 'QRIS terunggah (klik untuk ganti)' : 'Unggah QRIS Statis (PNG/JPG maks 2MB)'}
                  </span>
                </label>
              </div>
            ` : ''}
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

function renderProdukTab(activeToko) {
  if (!activeToko) return `<div class="state-card state-card--empty"><h2 class="text-lg fw-700">Ajukan toko terlebih dahulu.</h2></div>`;
  if (activeToko.status_verifikasi !== 'Disetujui') {
    const st = statusVerifikasiMeta(activeToko.status_verifikasi);
    return `
      <div class="workspace-head">
        <div>
          <h1 class="text-2xl fw-700">Kelola Produk: ${escapeHtml(activeToko.nama_toko)}</h1>
          <span class="badge ${st.cls} mt-2">${st.label}</span>
        </div>
      </div>
      <div class="state-card state-card--empty">
        <span class="state-kicker">Menu Terkunci</span>
        <h2 class="text-lg fw-700">Toko belum berstatus Disetujui</h2>
        <p class="text-sm text-muted">Pengelolaan produk hanya dibuka setelah Admin memverifikasi <code>file_surat_izin</code>.</p>
      </div>
    `;
  }

  const editingProd = state.editingProdukId
    ? state.sellerProdukList.find((p) => Number(p.id_produk) === Number(state.editingProdukId))
    : null;

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Kelola Produk &amp; Stok: ${escapeHtml(activeToko.nama_toko)}</h1>
        <p class="text-sm text-muted mt-1">Kategori <code>ENUM('Makanan','Minuman')</code> · Status <code>ENUM('Aktif','Nonaktif')</code>.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="reset-product-form">+ Tambah Produk Baru</button>
    </div>

    <div class="seller-products-split">
      <div class="surface">
        <div class="surface-pad" style="padding-bottom:10px;">
          <h2 class="text-base fw-700">Daftar Produk (${state.sellerProdukList.length})</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Produk &amp; Kategori</th>
                <th class="num">Harga</th>
                <th class="num">Stok</th>
                <th>Status</th>
                <th class="num">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${state.sellerProdukList
                .map((p) => {
                  const st = statusProdukMeta(p.status_produk, p.stok);
                  return `
                    <tr>
                      <td>
                        <div class="flex items-center gap-3">
                          <div class="cart-item__thumb">${renderProductVisual(p, p.nama_produk)}</div>
                          <div>
                            <div class="fw-700">${escapeHtml(p.nama_produk)}</div>
                            <div class="text-xs text-muted">${escapeHtml(p.kategori)}</div>
                          </div>
                        </div>
                      </td>
                      <td class="num fw-600">${formatRupiah(p.harga)}</td>
                      <td class="num fw-600">${p.stok}</td>
                      <td><span class="badge ${st.cls}">${st.label}</span></td>
                      <td class="num">
                        <div class="flex justify-end gap-1">
                          <button type="button" class="btn btn-secondary btn-sm" data-action="edit-product" data-id-produk="${p.id_produk}">Edit</button>
                          <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete-product" data-id-produk="${p.id_produk}" title="${p.has_orders ? 'Akan dinonaktifkan (soft delete FK RESTRICT)' : 'Hapus permanen'}">
                            ${p.has_orders ? 'Nonaktifkan' : 'Hapus'}
                          </button>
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
        <h2 class="text-base fw-700 mb-3">${editingProd ? `Edit: ${escapeHtml(editingProd.nama_produk)}` : 'Form Tambah / Edit Produk'}</h2>
        <form id="seller-product-form" class="flex-col gap-3">
          <input type="hidden" name="id_produk" value="${editingProd?.id_produk || ''}" />

          <label class="dropzone dropzone--4x3">
            <input type="file" name="foto_produk" id="prod-img-file" accept="image/jpeg,image/png" />
            <span class="text-xs fw-700" id="prod-img-label">
              ${editingProd ? 'Klik ganti foto produk (4:3 · JPG/PNG)' : 'Upload Foto Produk 4:3 (JPG/PNG)'}
            </span>
          </label>

          <div class="form-group">
            <label class="form-label" for="prod-preset">Preset Ilustrasi (bila tanpa upload)</label>
            <select class="select" id="prod-preset" name="foto_preset">
              ${[
                ['uploads/risol_mayo.jpg', 'Risol Mayo'],
                ['uploads/es_teh.jpg', 'Es Teh Manis'],
                ['uploads/nasi_bakar.jpg', 'Nasi Bakar'],
                ['uploads/pudding.jpg', 'Pudding Coklat'],
                ['uploads/kopi_susu.jpg', 'Es Kopi Susu'],
                ['uploads/croissant.jpg', 'Croissant Coklat'],
                ['uploads/matcha_latte.jpg', 'Matcha Latte'],
                ['uploads/tahu_walik.jpg', 'Tahu Walik'],
              ]
                .map(([val, lbl]) => `<option value="${val}" ${editingProd?.foto_produk === val ? 'selected' : ''}>${lbl}</option>`)
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="prod-name">Nama Produk *</label>
            <input class="input" id="prod-name" name="nama_produk" required placeholder="Contoh: Risol Mayo" value="${escapeHtml(editingProd?.nama_produk || '')}" />
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="prod-kat">Kategori *</label>
              <select class="select" id="prod-kat" name="kategori" required>
                <option value="Makanan" ${editingProd?.kategori === 'Makanan' ? 'selected' : ''}>Makanan</option>
                <option value="Minuman" ${editingProd?.kategori === 'Minuman' ? 'selected' : ''}>Minuman</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="prod-status">Status Produk *</label>
              <select class="select" id="prod-status" name="status_produk" required>
                <option value="Aktif" ${editingProd?.status_produk !== 'Nonaktif' ? 'selected' : ''}>Aktif</option>
                <option value="Nonaktif" ${editingProd?.status_produk === 'Nonaktif' ? 'selected' : ''}>Nonaktif</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="prod-price">Harga (Rp) *</label>
              <input class="input tabular-nums" id="prod-price" name="harga" type="number" min="0" required value="${editingProd?.harga ?? 10000}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prod-stock">Stok *</label>
              <input class="input tabular-nums" id="prod-stock" name="stok" type="number" min="0" required value="${editingProd?.stok ?? 15}" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="prod-desc">Deskripsi Produk</label>
            <textarea class="textarea" id="prod-desc" name="deskripsi_produk" placeholder="Komposisi, porsi, atau catatan menu">${escapeHtml(editingProd?.deskripsi_produk || '')}</textarea>
          </div>

          <div class="flex gap-2">
            <button type="submit" class="btn btn-primary flex-1">Simpan Produk</button>
            ${editingProd ? `<button type="button" class="btn btn-secondary" data-action="reset-product-form">Batal</button>` : ''}
          </div>
        </form>
      </section>
    </div>
  `;
}

function renderPesananTab(activeToko) {
  if (!activeToko) return `<div class="state-card state-card--empty"><h2 class="text-lg fw-700">Pilih toko terlebih dahulu.</h2></div>`;

  const statuses = [
    'Menunggu Konfirmasi',
    'Diproses',
    'Siap Meet-up',
    'Dalam Pengiriman',
    'Selesai',
    'Dibatalkan',
  ];

  const filtered = state.sellerPesananList.filter((ps) => ps.status_pesanan === state.sellerOrderTab);

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Pesanan Masuk: ${escapeHtml(activeToko.nama_toko)}</h1>
        <p class="text-sm text-muted mt-1">Kelola 6 nilai ENUM <code>status_pesanan</code> beserta <code>alasan_penolakan</code> saat Dibatalkan.</p>
      </div>
    </div>

    <div class="filter-tabs mb-4">
      ${statuses
        .map((st) => {
          const cnt = state.sellerPesananList.filter((ps) => ps.status_pesanan === st).length;
          return `
            <button type="button" class="filter-tab ${state.sellerOrderTab === st ? 'is-active' : ''}" data-action="seller-order-tab" data-tab="${escapeHtml(st)}">
              ${escapeHtml(st)} (${cnt})
            </button>
          `;
        })
        .join('')}
    </div>

    ${filtered.length === 0 ? `
      <div class="state-card state-card--empty">
        <span class="state-kicker">Kosong</span>
        <h2 class="text-base fw-700">Belum ada pesanan berstatus "${escapeHtml(state.sellerOrderTab)}"</h2>
      </div>
    ` : `
      <div class="flex-col gap-4">
        ${filtered
          .map((ps) => {
            const meta = statusPesananMeta(ps.status_pesanan);
            const waUrl = buildWaLink(ps.no_wa_pembeli, `Halo ${ps.nama_pembeli}, ini dari ${activeToko.nama_toko} terkait pesanan ${ps.kode_pesanan}.`);
            const proofHtml = ps.bukti_qris_url === 'sample-qris'
              ? renderProofSampleSvg(ps.kode_pesanan, ps.total_harga)
              : ps.bukti_qris_url
                ? `<img src="${escapeHtml(ps.bukti_qris_url)}" alt="Bukti QRIS ${escapeHtml(ps.kode_pesanan)}" />`
                : `<div class="text-xs text-muted">Tidak ada bukti QRIS opsional terlampir</div>`;

            const nextStepBtn =
              ps.status_pesanan === 'Menunggu Konfirmasi'
                ? `<button type="button" class="btn btn-primary btn-sm" data-action="order-advance" data-id-pesanan="${ps.id_pesanan}" data-status="Diproses">Terima (Diproses)</button>`
                : ps.status_pesanan === 'Diproses'
                  ? `<button type="button" class="btn btn-primary btn-sm" data-action="order-advance" data-id-pesanan="${ps.id_pesanan}" data-status="${ps.metode_pengambilan === 'Delivery' ? 'Dalam Pengiriman' : 'Siap Meet-up'}">Tandai ${ps.metode_pengambilan === 'Delivery' ? 'Dalam Pengiriman' : 'Siap Meet-up'}</button>`
                  : ps.status_pesanan === 'Siap Meet-up' || ps.status_pesanan === 'Dalam Pengiriman'
                    ? `<button type="button" class="btn btn-primary btn-sm" data-action="order-advance" data-id-pesanan="${ps.id_pesanan}" data-status="Selesai">Tandai Selesai</button>`
                    : '';

            const canCancel = ps.status_pesanan === 'Menunggu Konfirmasi' || ps.status_pesanan === 'Diproses';

            return `
              <article class="order-mgmt-card">
                <div class="flex-col gap-3">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-mono fw-700 text-base">${escapeHtml(ps.kode_pesanan)}</span>
                    <span class="badge ${meta.cls}">${meta.label}</span>
                    <span class="org-tag org-tag--muted">${escapeHtml(ps.metode_pengambilan)}</span>
                  </div>
                  <div class="text-sm text-muted">
                    Pembeli: <strong class="text-ink">${escapeHtml(ps.nama_pembeli)}</strong> &nbsp;|&nbsp; WA: ${escapeHtml(ps.no_wa_pembeli)} &nbsp;|&nbsp; Lokasi: <strong class="text-ink">${escapeHtml(ps.lokasi_kampus)}</strong>
                  </div>
                  ${ps.catatan_pembeli ? `<div class="text-xs text-muted">Catatan: ${escapeHtml(ps.catatan_pembeli)}</div>` : ''}
                  <div class="text-sm">
                    ${ps.detail_pesanan.map((dp) => `${dp.jumlah}x ${escapeHtml(dp.nama_produk)} (${formatRupiah(dp.harga_satuan)})`).join(', ')}
                    &nbsp;|&nbsp; <strong class="text-forest tabular-nums">Total: ${formatRupiah(ps.total_harga)}</strong>
                  </div>

                  ${ps.status_pesanan === 'Dibatalkan' ? `
                    <div class="admin-note-box"><strong>Alasan Penolakan:</strong> ${escapeHtml(ps.alasan_penolakan || '-')}</div>
                  ` : ''}

                  <div class="flex gap-2 flex-wrap">
                    ${nextStepBtn}
                    ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-action="order-reject" data-id-pesanan="${ps.id_pesanan}">Batalkan (Stok Kembali)</button>` : ''}
                    <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-sm">${iconWa(14)} Chat WA</a>
                  </div>

                  ${canCancel ? `
                    <div class="form-group">
                      <label class="form-label text-xs" for="rej-reason-${ps.id_pesanan}">Alasan Penolakan (<code>alasan_penolakan</code> — wajib bila dibatalkan)</label>
                      <input class="input" style="height:36px;" id="rej-reason-${ps.id_pesanan}" placeholder="Contoh: Stok sedang habis mendadak" />
                    </div>
                  ` : ''}
                </div>

                <div class="flex-col gap-2">
                  <span class="text-xs fw-700 text-muted">Bukti QRIS (Opsional)</span>
                  <div class="proof-box" data-action="preview-proof" data-id-pesanan="${ps.id_pesanan}">${proofHtml}</div>
                  <span class="text-xs text-muted">${formatDateId(ps.tanggal_pesanan)}</span>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `}
  `;
}

function renderLaporanTab(activeToko) {
  if (!activeToko) return `<div class="state-card state-card--empty"><h2 class="text-lg fw-700">Pilih toko terlebih dahulu.</h2></div>`;
  const selesai = state.sellerPesananList.filter((ps) => ps.status_pesanan === 'Selesai');
  const batal = state.sellerPesananList.filter((ps) => ps.status_pesanan === 'Dibatalkan');
  const omzet = selesai.reduce((sum, ps) => sum + Number(ps.total_harga), 0);

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Laporan Penjualan: ${escapeHtml(activeToko.nama_toko)}</h1>
        <p class="text-sm text-muted mt-1">Sumber: <code>v_rincian_pesanan</code> &amp; agregasi pesanan berstatus <code>Selesai</code>.</p>
      </div>
    </div>

    <div class="kpi-grid-3 mb-6">
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Total Omzet Selesai</div>
        <div class="kpi-card__value text-forest">${formatRupiah(omzet)}</div>
      </div>
      <div class="kpi-card kpi-card--cream">
        <div class="text-xs fw-600 text-amber">Transaksi Selesai</div>
        <div class="kpi-card__value">${selesai.length} pesanan</div>
      </div>
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Dibatalkan / Ditolak</div>
        <div class="kpi-card__value">${batal.length} pesanan</div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-pad" style="padding-bottom:8px;">
        <h2 class="text-base fw-700">Rincian Pesanan Toko (<code>v_rincian_pesanan</code>)</h2>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Pembeli</th>
              <th>Produk</th>
              <th class="num">Qty</th>
              <th class="num">Subtotal</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.sellerRincianList.length === 0
              ? `<tr><td colspan="6" class="text-muted" style="text-align:center;padding:24px;">Belum ada rincian transaksi.</td></tr>`
              : state.sellerRincianList
                  .map((r) => {
                    const meta = statusPesananMeta(r.status_pesanan);
                    return `
                      <tr>
                        <td class="font-mono fw-600">${escapeHtml(r.kode_pesanan)}</td>
                        <td>${escapeHtml(r.nama_pembeli)}</td>
                        <td>${escapeHtml(r.nama_produk)}</td>
                        <td class="num">${r.jumlah}</td>
                        <td class="num fw-700">${formatRupiah(r.subtotal)}</td>
                        <td><span class="badge ${meta.cls}">${meta.label}</span></td>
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

export function renderSellerPortal() {
  if (!state.user || state.user.role !== 'seller') {
    return renderAuthView();
  }
  const activeToko = getActiveToko();
  let main = '';
  if (state.sellerTab === 'produk') main = renderProdukTab(activeToko);
  else if (state.sellerTab === 'pesanan') main = renderPesananTab(activeToko);
  else if (state.sellerTab === 'laporan') main = renderLaporanTab(activeToko);
  else main = renderTokoTab(activeToko);

  return `
    <div class="workspace-mobile-bar">
      <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-sidebar">Menu</button>
      <strong class="text-sm fw-700">Portal Penjual · Danusaurus</strong>
      <button type="button" class="btn btn-ghost btn-sm" data-action="goto-portal" data-portal="customer">Katalog</button>
    </div>
    <div class="workspace-shell">
      ${renderSidebar(activeToko)}
      <main class="workspace-main">${main}</main>
    </div>
  `;
}
