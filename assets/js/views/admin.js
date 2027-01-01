/**
 * Danusaurus — Admin Portal & Verifikasi Pengajuan Toko
 * Referensi: admin_portal_3d97bf1d.pdf
 */

import { state } from '../state.js';
import {
  escapeHtml,
  formatRupiah,
  formatDateId,
  storeStatusMeta,
  renderQrisVisual,
  renderBrandLogo,
} from '../utils.js';

function renderAdminSidebar() {
  const pendingCount = state.adminStores.filter((s) => s.verification_status === 'pending').length;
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
          <button type="button" class="sidebar-link ${state.adminTab === 'verify' ? 'is-active' : ''}" data-action="admin-nav" data-tab="verify">
            <span>Verifikasi Toko (${pendingCount})</span>
          </button>
        </nav>
      </div>

      <div>
        <div class="sidebar-section-label">Tata Kelola &amp; Laporan</div>
        <nav class="sidebar-nav">
          <button type="button" class="sidebar-link ${state.adminTab === 'governance' ? 'is-active' : ''}" data-action="admin-nav" data-tab="governance">
            <span>Kategori &amp; Pengguna</span>
          </button>
          <button type="button" class="sidebar-link ${state.adminTab === 'reports' ? 'is-active' : ''}" data-action="admin-nav" data-tab="reports">
            <span>Laporan Transaksi</span>
          </button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <div>
          <div class="text-sm fw-700">${escapeHtml(state.user?.name || 'Admin Kampus')}</div>
          <div class="text-xs text-muted">Role: admin</div>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-secondary btn-sm flex-1" data-action="goto-portal" data-portal="customer">Katalog</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-action="logout">Keluar</button>
        </div>
      </div>
    </aside>
  `;
}

function renderPermitPreview(store) {
  if (store.permit_doc_url && store.permit_doc_url.startsWith('data:image')) {
    return `<img src="${store.permit_doc_url}" alt="Surat Rekomendasi ${escapeHtml(store.name)}" style="max-height:360px;border-radius:6px;border:1px solid var(--border-hairline);" />`;
  }
  if (store.permit_doc_url && store.permit_doc_url.startsWith('data:application/pdf')) {
    return `<iframe src="${store.permit_doc_url}" title="Preview PDF Surat Rekomendasi" style="width:100%;height:340px;border:1px solid var(--border-hairline);border-radius:6px;background:#fff;"></iframe>`;
  }
  // Preview dokumen surat rekomendasi resmi offline-safe untuk data seed
  return `
    <div class="doc-letter">
      <div class="doc-letter__head">
        <div>
          <div class="fw-700" style="font-size:0.9rem;">SURAT REKOMENDASI / IZIN BERJUALAN</div>
          <div class="text-xs text-muted">${escapeHtml(store.org_name)}</div>
        </div>
        <span class="org-tag">PDF</span>
      </div>
      <p><strong>Nomor:</strong> 0${store.id}/SR-DANUS/${escapeHtml(store.org_type.toUpperCase())}/XII/2026</p>
      <p class="mt-2">Dengan ini pengurus <strong>${escapeHtml(store.org_name)}</strong> memberikan izin dan rekomendasi resmi kepada:</p>
      <div class="mt-2" style="padding:10px 12px;background:var(--bg-canvas);border-radius:6px;">
        <div><strong>Nama Toko:</strong> ${escapeHtml(store.name)}</div>
        <div><strong>Penanggung Jawab:</strong> ${escapeHtml(store.owner_name)} (${escapeHtml(store.owner_email)})</div>
        <div><strong>Kontak WA:</strong> ${escapeHtml(store.phone_wa)}</div>
        <div><strong>File Dokumen:</strong> <span class="font-mono text-xs">${escapeHtml(store.permit_doc_name || 'Surat_Rekomendasi.pdf')}</span></div>
      </div>
      <p class="mt-2 text-xs text-muted">
        Surat ini berlaku sebagai syarat verifikasi operasional marketplace Danusaurus untuk kegiatan penggalangan dana organisasi kemahasiswaan.
      </p>
      <div class="flex justify-end mt-4">
        <div style="text-align:center;">
          <div class="text-xs text-muted">Mengetahui, Pengurus Organisasi</div>
          <div class="fw-700 mt-3" style="border-top:1px solid var(--text-ink);padding-top:4px;">${escapeHtml(store.org_short || store.org_name)}</div>
        </div>
      </div>
    </div>
  `;
}

function renderVerifyTab() {
  const queueList =
    state.adminQueueFilter === 'pending'
      ? state.adminStores.filter((s) => s.verification_status === 'pending')
      : state.adminStores;
  const selected =
    queueList.find((s) => Number(s.id) === Number(state.selectedAdminStoreId)) ||
    queueList[0] ||
    null;
  const pendingCount = state.adminStores.filter((s) => s.verification_status === 'pending').length;

  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Antrean Verifikasi Pengajuan Toko</h1>
        <p class="text-sm text-muted mt-1">Periksa kesesuaian data mahasiswa, organisasi penaung, dan Surat Rekomendasi/Izin Berjualan sebelum menyetujui toko.</p>
      </div>
      <div class="filter-tabs">
        <button type="button" class="filter-tab ${state.adminQueueFilter === 'pending' ? 'is-active' : ''}" data-action="admin-queue-filter" data-filter="pending">Menunggu (${pendingCount})</button>
        <button type="button" class="filter-tab ${state.adminQueueFilter === 'all' ? 'is-active' : ''}" data-action="admin-queue-filter" data-filter="all">Semua Toko (${state.adminStores.length})</button>
      </div>
    </div>

    ${queueList.length === 0 ? `
      <div class="state-card state-card--empty">
        <span class="state-kicker">Antrean Bersih</span>
        <h2 class="text-lg fw-700">Semua pengajuan toko telah diverifikasi</h2>
        <p class="text-sm text-muted">Lihat daftar seluruh toko aktif dan riwayat keputusan pada filter "Semua Toko".</p>
        <button type="button" class="btn btn-secondary mt-2" data-action="admin-queue-filter" data-filter="all">Tampilkan Semua Toko</button>
      </div>
    ` : `
      <div class="admin-queue-grid">
        <div class="queue-list">
          <div class="text-sm fw-700 text-muted" style="padding:0 4px;">
            ${state.adminQueueFilter === 'pending' ? `Menunggu Verifikasi (${queueList.length})` : `Semua Pengajuan Toko (${queueList.length})`}
          </div>
          ${queueList
            .map((s) => {
              const meta = storeStatusMeta(s.verification_status);
              const isSel = selected && Number(selected.id) === Number(s.id);
              return `
                <button type="button" class="queue-item ${isSel ? 'is-selected' : ''}" data-action="admin-select-store" data-store-id="${s.id}">
                  <div class="flex items-center justify-between gap-2 w-full">
                    <span class="badge ${meta.cls}">${meta.label}</span>
                    ${s.revision_number > 1 ? `<span class="text-xs text-amber fw-600">Revisi #${s.revision_number}</span>` : ''}
                  </div>
                  <span class="text-base fw-700 text-ink">${escapeHtml(s.name)}</span>
                  <span class="text-xs text-muted">${escapeHtml(s.org_short || s.org_name)} &nbsp;|&nbsp; Diajukan: ${formatDateId(s.submitted_at)}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${selected ? `
          <section class="surface surface-pad-lg flex-col gap-4">
            <div class="flex items-center justify-between gap-3 flex-wrap">
              <h2 class="text-xl fw-700">${escapeHtml(selected.name)}</h2>
              <span class="badge ${storeStatusMeta(selected.verification_status).cls}">${storeStatusMeta(selected.verification_status).label}</span>
            </div>

            <div class="summary-kv" style="background:var(--bg-canvas);padding:14px 16px;border-radius:10px;">
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pemilik (Seller)</span>
                <span class="summary-kv__value">${escapeHtml(selected.owner_name)} &nbsp;|&nbsp; ${escapeHtml(selected.owner_email)} &nbsp;|&nbsp; WA: ${escapeHtml(selected.phone_wa)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Organisasi / Instansi</span>
                <span class="summary-kv__value">${escapeHtml(selected.org_name)} (Jenis: ${escapeHtml(selected.org_type)})</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Deskripsi Toko</span>
                <span class="summary-kv__value" style="max-width:440px;">${escapeHtml(selected.description)}</span>
              </div>
              <div class="summary-kv__row items-center">
                <span class="summary-kv__label">Metode Pembayaran</span>
                <span class="summary-kv__value flex items-center gap-2">
                  <span>${selected.qris_image_url ? 'COD & QRIS (Gambar QRIS Toko Terunggah)' : 'Khusus COD'}</span>
                  ${selected.qris_image_url ? `<button type="button" class="btn btn-secondary btn-sm" style="height:28px;" data-action="admin-preview-qris" data-store-id="${selected.id}">Lihat QRIS</button>` : ''}
                </span>
              </div>
            </div>

            <div>
              <h3 class="text-sm fw-700 mb-2">Dokumen Surat Rekomendasi / Izin Berjualan</h3>
              <div class="doc-preview-frame">${renderPermitPreview(selected)}</div>
            </div>

            ${selected.verification_status === 'rejected' && selected.admin_note ? `
              <div class="admin-note-box">
                <strong>Catatan Penolakan Sebelumnya:</strong> ${escapeHtml(selected.admin_note)}
              </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label" for="admin-reject-note">Catatan Penolakan (wajib diisi apabila pengajuan ditolak)</label>
              <textarea class="textarea" id="admin-reject-note" placeholder="Contoh: Stempel/tanda tangan organisasi belum lengkap atau masa izin habis">${escapeHtml(selected.admin_note || '')}</textarea>
            </div>

            <div class="flex justify-end gap-3 flex-wrap">
              <button type="button" class="btn btn-danger" data-action="admin-verify" data-store-id="${selected.id}" data-decision="rejected">Tolak Pengajuan</button>
              <button type="button" class="btn btn-primary" data-action="admin-verify" data-store-id="${selected.id}" data-decision="approved">Setujui Toko &amp; Aktifkan</button>
            </div>
          </section>
        ` : ''}
      </div>
    `}
  `;
}

function renderGovernanceTab() {
  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Tata Kelola Kategori &amp; Pengguna</h1>
        <p class="text-sm text-muted mt-1">Kelola daftar kategori produk marketplace serta status akun Seller dan Admin.</p>
      </div>
    </div>

    <div class="admin-gov-grid">
      <section class="surface surface-pad flex-col gap-4">
        <h2 class="text-base fw-700">Kategori Produk Marketplace</h2>
        <form id="admin-category-form" class="flex gap-2">
          <input class="input" name="name" required placeholder="Contoh: Dessert / Kue" />
          <button type="submit" class="btn btn-primary shrink-0">Tambah</button>
        </form>
        <div class="flex-col gap-2">
          ${state.categories
            .map((cat) => {
              const isEditing = Number(state.editingCategoryId) === Number(cat.id);
              return `
                <div class="category-row">
                  ${isEditing ? `
                    <form class="flex gap-2 w-full" data-action="save-category-edit" data-category-id="${cat.id}">
                      <input class="input" style="height:34px;" name="name" value="${escapeHtml(cat.name)}" required />
                      <button type="submit" class="btn btn-primary btn-sm">Simpan</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-action="cancel-category-edit">Batal</button>
                    </form>
                  ` : `
                    <div>
                      <span class="fw-700 text-sm">${escapeHtml(cat.name)}</span>
                      <span class="text-xs text-muted"> (${cat.product_count ?? 0} produk)</span>
                    </div>
                    <div class="flex gap-1">
                      <button type="button" class="btn btn-ghost btn-sm" data-action="edit-category" data-category-id="${cat.id}">Edit</button>
                      <button type="button" class="btn btn-ghost btn-sm text-danger" data-action="delete-category" data-category-id="${cat.id}">Hapus</button>
                    </div>
                  `}
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="surface">
        <div class="surface-pad" style="padding-bottom:8px;">
          <h2 class="text-base fw-700">Daftar Pengguna Terdaftar (Seller &amp; Admin)</h2>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama &amp; Email</th>
                <th>Role</th>
                <th>Toko</th>
                <th>Status</th>
                <th class="num">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${state.adminUsers
                .map((u) => `
                  <tr>
                    <td>
                      <div class="fw-700 text-ink">${escapeHtml(u.name)}</div>
                      <div class="text-xs text-muted">${escapeHtml(u.email)}</div>
                    </td>
                    <td><span class="badge ${u.role === 'admin' ? 'badge--info' : 'badge--out'}">${u.role === 'admin' ? 'Admin' : 'Seller'}</span></td>
                    <td class="tabular-nums">${u.role === 'admin' ? '-' : `${u.store_count} toko`}</td>
                    <td><span class="badge ${u.status === 'active' ? 'badge--approved' : 'badge--rejected'}">${u.status === 'active' ? 'Aktif' : 'Nonaktif'}</span></td>
                    <td class="num">
                      ${u.role === 'admin'
                        ? `<span class="text-xs text-muted">Utama</span>`
                        : `<button type="button" class="btn btn-secondary btn-sm" data-action="toggle-user-status" data-user-id="${u.id}">${u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}</button>`}
                    </td>
                  </tr>
                `)
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function renderReportsTab(reportData, movements) {
  const rows = reportData?.rows || [];
  return `
    <div class="workspace-head">
      <div>
        <h1 class="text-2xl fw-700">Laporan Transaksi Lintas Toko &amp; Organisasi</h1>
        <p class="text-sm text-muted mt-1">Rekap transaksi selesai, rasio pembayaran QRIS/COD, dan audit pergerakan stok dari tabel SQL.</p>
      </div>
      <select class="select" id="admin-report-period" style="width:190px;">
        <option value="2026-12" ${state.adminReportPeriod === '2026-12' ? 'selected' : ''}>Periode: Desember 2026</option>
        <option value="all" ${state.adminReportPeriod === 'all' ? 'selected' : ''}>Semua Periode</option>
      </select>
    </div>

    <div class="kpi-grid-3 mb-6">
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Total Omzet Selesai</div>
        <div class="kpi-card__value text-forest">${formatRupiah(reportData?.totalRevenue || 0)}</div>
        <div class="text-xs text-muted mt-1">Gabungan seluruh toko aktif</div>
      </div>
      <div class="kpi-card">
        <div class="text-xs fw-600 text-muted">Total Pesanan Selesai</div>
        <div class="kpi-card__value">${reportData?.totalCompleted || 0} pesanan</div>
        <div class="text-xs text-muted mt-1">Tervalidasi sampai tahap 4</div>
      </div>
      <div class="kpi-card kpi-card--cream">
        <div class="text-xs fw-600 text-amber">Rasio QRIS vs COD</div>
        <div class="kpi-card__value" style="font-size:1.15rem;">${reportData?.totalQris || 0} QRIS / ${reportData?.totalCod || 0} COD</div>
        <div class="ratio-bar">
          <div class="ratio-bar__qris" style="width:${reportData?.qrisRatio || 0}%;"></div>
          <div class="ratio-bar__cod" style="width:${100 - (reportData?.qrisRatio || 0)}%;"></div>
        </div>
      </div>
    </div>

    <div class="surface mb-6">
      <div class="surface-pad" style="padding-bottom:8px;">
        <h2 class="text-base fw-700">Rekap Per Toko &amp; Organisasi</h2>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nama Toko</th>
              <th>Organisasi Penaung</th>
              <th>Status</th>
              <th class="num">Pesanan Selesai</th>
              <th class="num">QRIS / COD</th>
              <th class="num">Total Omzet</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((r) => {
                const st = storeStatusMeta(r.status);
                return `
                  <tr>
                    <td class="fw-700">${escapeHtml(r.store_name)}</td>
                    <td class="text-muted">${escapeHtml(r.org_name)}</td>
                    <td><span class="badge ${st.cls}">${st.label}</span></td>
                    <td class="num">${r.completedCount} pesanan</td>
                    <td class="num">${r.qrisCount} QRIS / ${r.codCount} COD</td>
                    <td class="num fw-700 text-forest">${formatRupiah(r.revenue)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="surface">
      <div class="surface-pad" style="padding-bottom:8px;">
        <h2 class="text-base fw-700">Audit Pergerakan Stok (<code>stock_movements</code>)</h2>
        <p class="text-xs text-muted">Setiap checkout mengurangi stok otomatis dan setiap penolakan mengembalikan stok.</p>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Produk</th>
              <th>Keterangan</th>
              <th class="num">Perubahan</th>
            </tr>
          </thead>
          <tbody>
            ${(movements || [])
              .map(
                (m) => `
                <tr>
                  <td class="text-xs text-muted">${formatDateId(m.created_at)}</td>
                  <td class="fw-600">${escapeHtml(m.product_name)}</td>
                  <td class="text-xs text-muted">${escapeHtml(m.note)}</td>
                  <td class="num fw-700 ${m.delta < 0 ? 'text-danger' : 'text-forest'}">${m.delta > 0 ? '+' : ''}${m.delta}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderAdminPortal(reportData = null, movements = []) {
  let main = '';
  if (state.adminTab === 'governance') main = renderGovernanceTab();
  else if (state.adminTab === 'reports') main = renderReportsTab(reportData, movements);
  else main = renderVerifyTab();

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
