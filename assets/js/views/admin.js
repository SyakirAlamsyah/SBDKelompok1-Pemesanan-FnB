/**
 * Danusaurus — Admin Portal & Verifikasi Pengajuan Toko
 * Sumber data: tabel admin, seller, toko + VIEW v_laporan_penjualan_toko & v_rincian_pesanan
 */

import { state } from '../state.js';
import {
  escapeHtml,
  formatRupiah,
  formatDateId,
  statusVerifikasiMeta,
  statusPesananMeta,
  renderQrisVisual,
  renderBrandLogo,
} from '../utils.js';

function renderAdminSidebar() {
  const pendingCount = state.adminTokoList.filter((t) => t.status_verifikasi === 'Menunggu Verifikasi').length;
  return `
    ${state.mobileSidebarOpen ? `<div class="sidebar-backdrop" data-action="toggle-sidebar"></div>` : ''}
    <aside class="sidebar ${state.mobileSidebarOpen ? 'is-open' : ''}">
      <div class="brand-mark">
        ${renderBrandLogo(true)}
        <span class="brand-text-wrap">
          <span class="brand-name">Danusaurus</span>
          <span class="brand-sub">Panel Admin &amp; Verifikasi</span>
        </span>
      </div>

      <div>
        <div class="sidebar-section-label">Verifikasi</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.adminTab === 'verifikasi' ? 'is-active' : ''}" data-action="admin-nav" data-tab="verifikasi">
            <span>Verifikasi Toko (${pendingCount})</span>
          </button>
        </nav>
      </div>

      <div>
        <div class="sidebar-section-label">Tata Kelola &amp; Laporan</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.adminTab === 'pengguna' ? 'is-active' : ''}" data-action="admin-nav" data-tab="pengguna">
            <span>Seller, Admin &amp; Kategori</span>
          </button>
          <button type="button" class="sidebar-link ${state.adminTab === 'laporan' ? 'is-active' : ''}" data-action="admin-nav" data-tab="laporan">
            <span>Laporan Transaksi</span>
          </button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div>
          <div class="text-sm fw-700">${escapeHtml(state.user?.nama_admin || 'Rina Maharani')}</div>
          <div class="text-xs text-muted">Username: ${escapeHtml(state.user?.username || 'rina_admin')}</div>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary btn-sm flex-1" data-action="goto-portal" data-portal="customer">Katalog</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="logout">Keluar</button>
        </div>
      </div>
    </aside>
  `;
}

function renderPermitPreview(toko) {
  if (toko._permit_preview_data && toko._permit_preview_data.startsWith('data:image')) {
    return `<img src="${toko._permit_preview_data}" alt="Surat Izin ${escapeHtml(toko.nama_toko)}" style="max-height:360px;border-radius:6px;border:1px solid var(--border-hairline);" />`;
  }
  if (toko._permit_preview_data && toko._permit_preview_data.startsWith('data:application/pdf')) {
    return `<iframe src="${toko._permit_preview_data}" title="Preview PDF" style="width:100%;height:340px;border:1px solid var(--border-hairline);border-radius:6px;background:#fff;"></iframe>`;
  }
  return `
    <div class="doc-letter">
      <div class="doc-letter__head">
        <div>
          <div class="fw-700" style="font-size:0.9rem;">SURAT REKOMENDASI / IZIN BERJUALAN</div>
          <div class="text-xs text-muted">${escapeHtml(toko.info_organisasi)}</div>
        </div>
        <span class="org-tag">PDF</span>
      </div>
      <p><strong>Organisasi:</strong> ${escapeHtml(toko.nama_organisasi)}</p>
      <p class="mt-2">Memberikan izin berjualan di marketplace <strong>Danusaurus</strong> kepada:</p>
      <div class="mt-2" style="padding:10px 12px;background:var(--bg-canvas);border-radius:6px;">
        <div><strong>Nama Toko:</strong> ${escapeHtml(toko.nama_toko)}</div>
        <div><strong>Seller (NIM):</strong> ${escapeHtml(toko.nama_seller)} (${escapeHtml(toko.nim)})</div>
        <div><strong>Prodi:</strong> ${escapeHtml(toko.fakultas_prodi)}</div>
        <div><strong>Path File:</strong> <code class="text-xs">${escapeHtml(toko.file_surat_izin)}</code></div>
      </div>
      <p class="mt-2 text-xs text-muted">Verifikator mengisi <code>id_admin</code> &amp; <code>tanggal_verifikasi</code> saat menekan Setujui atau Tolak.</p>
    </div>
  `;
}

function renderVerifikasiTab() {
  const list =
    state.adminQueueFilter === 'Menunggu Verifikasi'
      ? state.adminTokoList.filter((t) => t.status_verifikasi === 'Menunggu Verifikasi')
      : state.adminTokoList;
  const selected =
    list.find((t) => Number(t.id_toko) === Number(state.selectedAdminTokoId)) || list[0] || null;
  const pendingCount = state.adminTokoList.filter((t) => t.status_verifikasi === 'Menunggu Verifikasi').length;

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Antrean Verifikasi Pengajuan Toko</h1>
        <p class="text-sm text-muted mt-1">Setujui untuk mengisi <code>id_admin</code> &amp; <code>tanggal_verifikasi</code>; tolak wajib mengisi <code>catatan_admin</code>.</p>
      </div>
      <div class="filter-tabs">
        <button type="button" class="filter-tab ${state.adminQueueFilter === 'Menunggu Verifikasi' ? 'is-active' : ''}" data-action="admin-queue-filter" data-filter="Menunggu Verifikasi">Menunggu (${pendingCount})</button>
        <button type="button" class="filter-tab ${state.adminQueueFilter === 'all' ? 'is-active' : ''}" data-action="admin-queue-filter" data-filter="all">Semua Toko (${state.adminTokoList.length})</button>
      </div>
    </div>

    ${list.length === 0 ? `
      <div class="state-card state-card--empty">
        <span class="state-kicker">Antrean Bersih</span>
        <h2 class="text-lg fw-700">Tidak ada toko yang menunggu verifikasi</h2>
        <button type="button" class="btn btn-secondary mt-2" data-action="admin-queue-filter" data-filter="all">Tampilkan Semua Toko</button>
      </div>
    ` : `
      <div class="admin-queue-grid">
        <div class="queue-list">
          ${list
            .map((t) => {
              const meta = statusVerifikasiMeta(t.status_verifikasi);
              const isSel = selected && Number(selected.id_toko) === Number(t.id_toko);
              return `
                <button type="button" class="queue-item ${isSel ? 'is-selected' : ''}" data-action="admin-select-store" data-id-toko="${t.id_toko}">
                  <span class="badge ${meta.cls}">${meta.label}</span>
                  <span class="text-base fw-700 text-ink">${escapeHtml(t.nama_toko)}</span>
                  <span class="text-xs text-muted">${escapeHtml(t.nama_organisasi)} &nbsp;|&nbsp; Daftar: ${formatDateId(t.tanggal_daftar)}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${selected ? `
          <section class="surface surface-pad-lg flex-col gap-4">
            <div class="flex items-center justify-between gap-3 flex-wrap">
              <h2 class="text-xl fw-700">${escapeHtml(selected.nama_toko)}</h2>
              <span class="badge ${statusVerifikasiMeta(selected.status_verifikasi).cls}">${statusVerifikasiMeta(selected.status_verifikasi).label}</span>
            </div>

            <div class="summary-kv" style="background:var(--bg-canvas);padding:14px 16px;border-radius:10px;">
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pemilik (<code>seller</code>)</span>
                <span class="summary-kv__value">${escapeHtml(selected.nama_seller)} (${escapeHtml(selected.nim)}) · ${escapeHtml(selected.email_seller)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Organisasi</span>
                <span class="summary-kv__value">${escapeHtml(selected.nama_organisasi)} — ${escapeHtml(selected.info_organisasi)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Kontak Toko</span>
                <span class="summary-kv__value">${escapeHtml(selected.kontak_toko)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Verifikator Admin</span>
                <span class="summary-kv__value">${escapeHtml(selected.admin_verifikator)} ${selected.tanggal_verifikasi ? `(${formatDateId(selected.tanggal_verifikasi)})` : ''}</span>
              </div>
              ${selected.qris_image_url ? `
                <div class="summary-kv__row items-center">
                  <span class="summary-kv__label">QRIS Opsional</span>
                  <button type="button" class="btn btn-secondary btn-sm" style="height:28px;" data-action="admin-preview-qris" data-id-toko="${selected.id_toko}">Lihat QRIS</button>
                </div>
              ` : ''}
            </div>

            <div>
              <h3 class="text-sm fw-700 mb-2">Preview Surat Izin (<code>${escapeHtml(selected.file_surat_izin)}</code>)</h3>
              <div class="doc-preview-frame">${renderPermitPreview(selected)}</div>
            </div>

            <div class="form-group">
              <label class="form-label" for="admin-reject-note">Catatan Admin (<code>catatan_admin</code> — wajib diisi bila menolak)</label>
              <textarea class="textarea" id="admin-reject-note" placeholder="Contoh: Surat rekomendasi belum ditandatangani pembina.">${escapeHtml(selected.catatan_admin || '')}</textarea>
            </div>

            <div class="flex justify-end gap-3 flex-wrap">
              <button type="button" class="btn btn-danger" data-action="admin-verify" data-id-toko="${selected.id_toko}" data-status="Ditolak">Tolak Pengajuan</button>
              <button type="button" class="btn btn-primary" data-action="admin-verify" data-id-toko="${selected.id_toko}" data-status="Disetujui">Setujui Toko &amp; Aktifkan</button>
            </div>
          </section>
        ` : ''}
      </div>
    `}
  `;
}

function renderPenggunaTab() {
  const { admin, seller } = state.adminPengguna;
  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Daftar Seller, Admin &amp; Status Kategori</h1>
        <p class="text-sm text-muted mt-1">Sesuai keamanan <code>03_crud.sql</code> B1: kolom <code>password</code> tidak pernah ditampilkan atau dikirim ke UI.</p>
      </div>
    </div>

    <div class="admin-gov-grid mb-6">
      <section class="surface">
        <div class="surface-pad" style="padding-bottom:8px;">
          <h2 class="text-base fw-700">Daftar Seller (<code>seller</code>)</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>NIM</th>
                <th>Nama &amp; Email</th>
                <th>Fakultas / Prodi</th>
                <th class="num">Toko</th>
              </tr>
            </thead>
            <tbody>
              ${seller
                .map(
                  (s) => `
                  <tr>
                    <td class="font-mono text-xs">${escapeHtml(s.nim)}</td>
                    <td>
                      <div class="fw-700">${escapeHtml(s.nama_seller)}</div>
                      <div class="text-xs text-muted">${escapeHtml(s.email)} · ${escapeHtml(s.no_hp)}</div>
                    </td>
                    <td class="text-xs text-muted">${escapeHtml(s.fakultas_prodi)}</td>
                    <td class="num fw-700">${s.jumlah_toko}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <div class="flex-col gap-4">
        <section class="surface">
          <div class="surface-pad" style="padding-bottom:8px;">
            <h2 class="text-base fw-700">Daftar Admin (<code>admin</code>)</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Admin</th>
                  <th>Username</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                ${admin
                  .map(
                    (a) => `
                    <tr>
                      <td class="font-mono text-xs">${a.id_admin}</td>
                      <td class="fw-700">${escapeHtml(a.nama_admin)}</td>
                      <td class="font-mono text-xs">${escapeHtml(a.username)}</td>
                      <td class="text-xs text-muted">${escapeHtml(a.email)}</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="surface surface-cream surface-pad">
          <h3 class="text-sm fw-700 text-amber">Catatan Kategori Produk (<code>produk.kategori</code>)</h3>
          <p class="text-xs text-muted mt-1" style="line-height:1.55;">
            Pada skema <code>db_danusaurus</code> saat ini, kolom <code>produk.kategori</code> menggunakan
            <strong><code>ENUM('Makanan', 'Minuman')</code></strong> sehingga CRUD kategori dinamis belum aktif.
            Apabila Admin perlu menambah kategori dinamis dari dashboard (mis. <em>Dessert</em>, <em>Paket Danus</em>),
            lakukan migrasi dengan membuat tabel terpisah <code>kategori</code> dan menambahkan FK <code>id_kategori</code> pada tabel <code>produk</code>.
          </p>
        </section>
      </div>
    </div>
  `;
}

function renderLaporanTab() {
  const rows = state.laporanTokoView || [];
  const totalOmzet = rows.reduce((sum, r) => sum + Number(r.total_omzet), 0);
  const totalSelesai = rows.reduce((sum, r) => sum + Number(r.jumlah_pesanan_selesai), 0);

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Laporan Transaksi Lintas Toko</h1>
        <p class="text-sm text-muted mt-1">Membaca langsung dari VIEW <code>v_laporan_penjualan_toko</code> dan <code>v_rincian_pesanan</code>.</p>
      </div>
    </div>

    <div class="kpi-grid-3 mb-6">
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Total Omzet Selesai</div>
        <div class="kpi-card__value text-forest">${formatRupiah(totalOmzet)}</div>
      </div>
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Total Pesanan Selesai</div>
        <div class="kpi-card__value">${totalSelesai} pesanan</div>
      </div>
      <div class="kpi-card kpi-card--cream">
        <div class="text-xs fw-600 text-amber">Toko Disetujui</div>
        <div class="kpi-card__value">${rows.length} toko</div>
      </div>
    </div>

    <div class="surface mb-6">
      <div class="surface-pad" style="padding-bottom:8px;">
        <h2 class="text-base fw-700">VIEW <code>v_laporan_penjualan_toko</code></h2>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama Toko</th>
              <th>Organisasi</th>
              <th>Seller</th>
              <th class="num">Pesanan Selesai</th>
              <th class="num">Total Omzet</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
                <tr>
                  <td class="fw-700">${escapeHtml(r.nama_toko)}</td>
                  <td class="text-muted">${escapeHtml(r.nama_organisasi)}</td>
                  <td>${escapeHtml(r.nama_seller)}</td>
                  <td class="num">${r.jumlah_pesanan_selesai} pesanan</td>
                  <td class="num fw-700 text-forest">${formatRupiah(r.total_omzet)}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="surface">
      <div class="surface-pad" style="padding-bottom:8px;">
        <h2 class="text-base fw-700">VIEW <code>v_rincian_pesanan</code></h2>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Toko</th>
              <th>Pembeli</th>
              <th>Produk</th>
              <th class="num">Qty</th>
              <th class="num">Subtotal</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${(state.rincianPesananView || [])
              .map((r) => {
                const meta = statusPesananMeta(r.status_pesanan);
                return `
                  <tr>
                    <td class="font-mono text-xs fw-700">${escapeHtml(r.kode_pesanan)}</td>
                    <td class="text-xs">${escapeHtml(r.nama_toko)}</td>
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

export function renderAdminPortal() {
  let main = '';
  if (state.adminTab === 'pengguna') main = renderPenggunaTab();
  else if (state.adminTab === 'laporan') main = renderLaporanTab();
  else main = renderVerifikasiTab();

  return `
    <div class="workspace-mobile-bar">
      <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-sidebar">Menu</button>
      <strong class="text-sm fw-700">Panel Admin · Danusaurus</strong>
      <button type="button" class="btn btn-ghost btn-sm" data-action="goto-portal" data-portal="customer">Katalog</button>
    </div>
    <div class="workspace-shell">
      ${renderAdminSidebar()}
      <main class="workspace-main">${main}</main>
    </div>
  `;
}
