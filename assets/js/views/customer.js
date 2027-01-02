/**
 * Danusaurus — Customer Portal (Tanpa Login)
 * Sumber data: VIEW v_katalog_produk_aktif & tabel pesanan/detail_pesanan
 */

import { API_CONFIG } from '../api.js';
import { state, getCartCount, getCartTotal } from '../state.js';
import {
  escapeHtml,
  formatRupiah,
  formatDateId,
  buildWaLink,
  statusPesananMeta,
  renderProductVisual,
  renderQrisVisual,
  renderBrandLogo,
  iconWa,
  iconSearch,
} from '../utils.js';

function renderHeader() {
  const count = getCartCount();
  const activeTab = state.customerTab;
  return `
    <header class="site-header">
      <div class="container">
        <div class="site-header__inner">
          <a href="#catalog" class="brand-mark" data-action="cust-nav" data-tab="catalog">
            ${renderBrandLogo(false)}
            <span class="brand-text-wrap">
              <span class="brand-name">Danusaurus</span>
              <span class="brand-sub">Marketplace Danusan Kampus</span>
            </span>
          </a>

          <nav class="site-nav" aria-label="Navigasi utama">
            <button type="button" class="site-nav__link ${activeTab === 'catalog' ? 'is-active' : ''}" data-action="cust-nav" data-tab="catalog">Katalog</button>
            <button type="button" class="site-nav__link ${activeTab === 'stores' ? 'is-active' : ''}" data-action="cust-nav" data-tab="stores">Daftar Toko</button>
            <button type="button" class="site-nav__link ${activeTab === 'track' || activeTab === 'order-success' ? 'is-active' : ''}" data-action="cust-nav" data-tab="track">Lacak Pesanan</button>
          </nav>

          <form class="header-search" data-action="search-form">
            ${iconSearch()}
            <input
              type="search"
              name="q"
              id="catalog-search-input"
              placeholder="Cari menu, organisasi, atau toko..."
              value="${escapeHtml(state.searchQuery)}"
              aria-label="Cari menu, organisasi, atau toko"
            />
          </form>

          <div class="header-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-action="goto-portal" data-portal="seller">Mulai Berjualan</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-cart">
              Keranjang (${count})
            </button>
          </div>
        </div>

        <div class="mobile-menu-row">
          <div class="flex gap-2" style="overflow-x:auto;">
            <button type="button" class="site-nav__link ${activeTab === 'catalog' ? 'is-active' : ''}" data-action="cust-nav" data-tab="catalog">Katalog</button>
            <button type="button" class="site-nav__link ${activeTab === 'stores' ? 'is-active' : ''}" data-action="cust-nav" data-tab="stores">Daftar Toko</button>
            <button type="button" class="site-nav__link ${activeTab === 'track' ? 'is-active' : ''}" data-action="cust-nav" data-tab="track">Lacak Pesanan</button>
          </div>
          <form class="header-search" style="display:block;max-width:none;" data-action="search-form">
            ${iconSearch()}
            <input type="search" name="q" placeholder="Cari menu atau toko..." value="${escapeHtml(state.searchQuery)}" />
          </form>
        </div>
      </div>
    </header>
  `;
}

function renderCatalogView() {
  const { produk, toko, kategoriList } = state.katalog;
  const activeToko = toko.find((t) => Number(t.id_toko) === Number(state.selectedTokoId));

  const storesHtml = toko
    .map((t) => {
      const selected = Number(state.selectedTokoId) === Number(t.id_toko);
      return `
        <button type="button" class="store-card ${selected ? 'is-selected' : ''}" data-action="filter-store" data-id-toko="${t.id_toko}">
          <span class="org-tag">${escapeHtml(t.nama_organisasi)}</span>
          <span class="store-card__name">${escapeHtml(t.nama_toko)}</span>
          <span class="store-card__desc">${escapeHtml(t.deskripsi_toko || '')}</span>
          <span class="store-card__meta">COD/Meet-up &amp; Delivery &nbsp;|&nbsp; ${t.jumlah_menu_aktif} menu aktif</span>
        </button>
      `;
    })
    .join('');

  const categoryTabsHtml = `
    <button type="button" class="filter-tab ${!state.selectedKategori ? 'is-active' : ''}" data-action="filter-category" data-kategori="">Semua Menu</button>
    ${kategoriList
      .map(
        (kat) => `
        <button type="button" class="filter-tab ${state.selectedKategori === kat ? 'is-active' : ''}" data-action="filter-category" data-kategori="${escapeHtml(kat)}">
          ${escapeHtml(kat)}
        </button>
      `
      )
      .join('')}
  `;

  let gridContent = '';
  if (state.isLoadingCatalog) {
    gridContent = `
      <div class="mb-3 flex items-center gap-2 text-sm text-muted">
        <span class="state-kicker state-kicker--loading">Loading State</span>
        <span>Memuat katalog dari v_katalog_produk_aktif...</span>
      </div>
      <div class="product-grid">
        ${Array.from({ length: 4 })
          .map(
            () => `
            <div class="skeleton-card" aria-hidden="true">
              <div class="skeleton skeleton-media"></div>
              <div class="skeleton-body">
                <div class="skeleton" style="height:12px;width:55%;"></div>
                <div class="skeleton" style="height:18px;width:85%;"></div>
                <div class="skeleton" style="height:12px;width:65%;"></div>
                <div class="flex justify-between items-center mt-2">
                  <div class="skeleton" style="height:20px;width:36%;"></div>
                  <div class="skeleton" style="height:32px;width:38%;border-radius:8px;"></div>
                </div>
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  } else if (produk.length === 0) {
    gridContent = `
      <div class="state-card state-card--empty">
        <span class="state-kicker">Empty State</span>
        <h3 class="text-lg fw-700">Menu yang dicari tidak ditemukan</h3>
        <p class="text-sm text-muted" style="max-width:44ch;">
          Tidak ada produk aktif berstok &gt; 0 dari toko yang Disetujui yang cocok dengan kata kunci atau kategori pilihan.
        </p>
        <button type="button" class="btn btn-secondary mt-2" data-action="reset-filters">
          Reset Filter &amp; Tampilkan Semua
        </button>
      </div>
    `;
  } else {
    gridContent = `
      <div class="product-grid">
        ${produk
          .map((p) => {
            const isLow = Number(p.stok) <= 5;
            return `
              <article class="product-card">
                <div class="product-card__media" data-action="open-product" data-id-produk="${p.id_produk}">
                  ${renderProductVisual(p, p.nama_produk)}
                </div>
                <div class="product-card__body">
                  <span class="product-card__store">${escapeHtml(p.nama_organisasi)} · ${escapeHtml(p.nama_toko)}</span>
                  <h3 class="product-card__title" data-action="open-product" data-id-produk="${p.id_produk}">${escapeHtml(p.nama_produk)}</h3>
                  <div class="product-card__meta ${isLow ? 'is-low' : ''}">
                    ${escapeHtml(p.kategori)} &nbsp;|&nbsp; Stok: ${p.stok}
                  </div>
                  <div class="product-card__foot">
                    <span class="product-card__price">${formatRupiah(p.harga)}</span>
                    <button
                      type="button"
                      class="btn btn-primary btn-sm"
                      data-action="add-to-cart"
                      data-id-produk="${p.id_produk}"
                    >
                      + Keranjang
                    </button>
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return `
    <section class="hero-section">
      <div class="container">
        <div class="hero-card">
          <div>
            <h1 class="hero-title">Pesan danusan makanan &amp; minuman kampus tanpa perlu buat akun</h1>
            <p class="hero-desc">
              Katalog langsung ditarik dari toko berstatus Disetujui (<code>v_katalog_produk_aktif</code>). Satu pesanan untuk satu toko, pilih COD/Meet-up atau Delivery ke lokasi kampusmu.
            </p>
            <div class="hero-cta-row">
              <a href="#katalog-menu" class="btn btn-primary" data-action="scroll-catalog">Lihat Menu Tersedia</a>
              <button type="button" class="btn btn-secondary" data-action="cust-nav" data-tab="track">Lacak Status Pesanan</button>
            </div>
          </div>

          <div class="hero-track-card">
            <h2 class="text-base fw-700">Sudah pesan? Lacak langsung tanpa login</h2>
            <p class="text-xs text-muted mt-1">Masukkan kode pesanan dari hasil checkout (cth: ORD-20261228-005).</p>
            <form class="hero-track-form" data-action="quick-track">
              <input class="input font-mono" type="text" name="kode_pesanan" placeholder="ORD-20261228-005" required />
              <button type="submit" class="btn btn-primary shrink-0">Cek Status</button>
            </form>
            <div class="flex items-center gap-2 mt-3 flex-wrap">
              <span class="text-xs text-muted">Coba cepat:</span>
              <button type="button" class="btn btn-ghost btn-sm" style="height:26px;padding:0 8px;font-size:0.73rem;" data-action="quick-track-code" data-code="ORD-20261228-005">ORD-20261228-005</button>
              <button type="button" class="btn btn-ghost btn-sm" style="height:26px;padding:0 8px;font-size:0.73rem;" data-action="quick-track-code" data-code="ORD-20261229-006">ORD-20261229-006</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-head">
          <h2 class="text-lg fw-700">Toko Danusan Aktif (Status: Disetujui)</h2>
          <span class="text-xs text-muted">Sumber: tabel <code>toko</code> · verifikasi Admin</span>
        </div>
        <div class="stores-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">${storesHtml}</div>
      </div>
    </section>

    <section class="section-block" id="katalog-menu" style="padding-top:6px;">
      <div class="container">
        <div class="filter-bar mb-4">
          <div class="filter-tabs">${categoryTabsHtml}</div>
          <div class="flex items-center gap-2 flex-wrap">
            ${activeToko ? `<button type="button" class="btn btn-soft btn-sm" data-action="clear-store-filter">Toko: ${escapeHtml(activeToko.nama_toko)} &times;</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-action="simulate-loading">Muat Ulang</button>
          </div>
        </div>
        ${gridContent}
      </div>
    </section>
  `;
}

function renderStoresDirectory() {
  const { toko } = state.katalog;
  return `
    <section class="section-block">
      <div class="container">
        <div class="workspace-head">
          <div>
            <h1 class="text-2xl fw-700">Daftar Toko Danusan Terverifikasi</h1>
            <p class="text-sm text-muted mt-1">Hanya menampilkan toko dengan <code>status_verifikasi = 'Disetujui'</code> oleh Admin kampus.</p>
          </div>
          <button type="button" class="btn btn-secondary" data-action="goto-portal" data-portal="seller">Daftarkan Toko Organisasimu</button>
        </div>

        <div class="stores-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr));">
          ${toko
            .map((t) => {
              const waUrl = buildWaLink(t.kontak_toko, `Halo tim ${t.nama_toko}, saya mau tanya menu danusan yang tersedia di Danusaurus.`);
              return `
                <article class="surface surface-pad flex-col gap-3">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="org-tag">${escapeHtml(t.nama_organisasi)}</span>
                    <span class="badge badge--approved">Disetujui</span>
                  </div>
                  <h2 class="text-lg fw-700">${escapeHtml(t.nama_toko)}</h2>
                  <p class="text-xs text-muted fw-600">${escapeHtml(t.info_organisasi)}</p>
                  <p class="text-sm text-muted">${escapeHtml(t.deskripsi_toko || '')}</p>
                  <div class="flex items-center gap-4 text-xs text-muted fw-600">
                    <span>Kontak: ${escapeHtml(t.kontak_toko)}</span>
                    <span>${t.jumlah_menu_aktif} Menu Aktif</span>
                  </div>
                  <div class="flex items-center gap-2 mt-2 flex-wrap">
                    <button type="button" class="btn btn-primary btn-sm" data-action="view-store-menu" data-id-toko="${t.id_toko}">Lihat Semua Menu</button>
                    <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                      ${iconWa(14)} Chat WA Penjual
                    </a>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderCheckoutView() {
  const { items, id_toko, nama_toko } = state.cart;
  const toko = state.katalog.toko.find((t) => Number(t.id_toko) === Number(id_toko));
  const total = getCartTotal();
  const qrisEnabled = API_CONFIG.ENABLE_OPTIONAL_QRIS && Boolean(toko?.qris_image_url);

  if (items.length === 0) {
    return `
      <section class="section-block">
        <div class="container">
          <div class="state-card state-card--empty">
            <span class="state-kicker">Keranjang Kosong</span>
            <h1 class="text-xl fw-700">Belum ada menu di keranjang belanjamu</h1>
            <p class="text-sm text-muted">Pilih makanan atau minuman dari toko aktif untuk checkout tanpa akun.</p>
            <button type="button" class="btn btn-primary mt-2" data-action="cust-nav" data-tab="catalog">Kembali ke Katalog</button>
          </div>
        </div>
      </section>
    `;
  }

  const draft = state._checkoutDraft || {
    nama_pembeli: '',
    no_wa_pembeli: '',
    metode_pengambilan: 'COD/Meet-up',
    lokasi_kampus: '',
    catatan_pembeli: '',
    useOptionalQris: false,
    proofPreview: '',
    proofName: '',
  };

  return `
    <section class="section-block">
      <div class="container">
        <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div>
            <button type="button" class="btn btn-ghost btn-sm" style="padding-left:0;" data-action="cust-nav" data-tab="catalog">&larr; Kembali ke Katalog</button>
            <h1 class="text-2xl fw-700 mt-1">Checkout Pesanan (Guest — Tanpa Akun)</h1>
          </div>
          <label class="flex items-center gap-2 text-xs text-muted surface" style="padding:8px 12px;cursor:pointer;">
            <input type="checkbox" id="toggle-stock-conflict" ${state.simulateStockError ? 'checked' : ''} />
            Simulasikan stok berubah saat checkout (Error State)
          </label>
        </div>

        ${state.checkoutError ? `
          <div class="state-card state-card--error mb-4" role="alert">
            <span class="state-kicker state-kicker--error">Error State</span>
            <h2 class="text-base fw-700 text-danger">${escapeHtml(state.checkoutError.title || 'Stok tidak mencukupi saat checkout')}</h2>
            <p class="text-sm" style="color:#7F1D1D;">${escapeHtml(state.checkoutError.message)}</p>
            <div class="flex gap-2 mt-2 flex-wrap">
              <button type="button" class="btn btn-danger btn-sm" data-action="open-cart">Sesuaikan Jumlah di Keranjang</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="dismiss-checkout-error">Tutup</button>
            </div>
          </div>
        ` : ''}

        <form id="checkout-form" class="checkout-grid">
          <div class="flex-col gap-4">
            <div class="surface surface-pad">
              <h2 class="text-base fw-700 mb-3">1. Informasi Pembeli (<code>pesanan.nama_pembeli</code> &amp; <code>no_wa_pembeli</code>)</h2>
              <div class="form-grid-2">
                <div class="form-group">
                  <label class="form-label" for="co-name">Nama Pembeli *</label>
                  <input class="input" id="co-name" name="nama_pembeli" required placeholder="Masukkan nama lengkap" value="${escapeHtml(draft.nama_pembeli)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="co-wa">Nomor WhatsApp Aktif *</label>
                  <input class="input" id="co-wa" name="no_wa_pembeli" type="tel" required placeholder="08xxxxxxxxxx" value="${escapeHtml(draft.no_wa_pembeli)}" />
                  <span class="form-hint">Hanya untuk data koordinasi penjual &amp; verifikasi pelacakan pesanan tanpa login.</span>
                </div>
              </div>
            </div>

            <div class="surface surface-pad">
              <h2 class="text-base fw-700 mb-3">2. Metode Pengambilan &amp; Lokasi Kampus</h2>
              <div class="option-grid">
                <label class="option-card ${draft.metode_pengambilan === 'COD/Meet-up' ? 'is-selected' : ''}" data-action="select-delivery" data-val="COD/Meet-up">
                  <input type="radio" name="metode_pengambilan" value="COD/Meet-up" class="sr-only" ${draft.metode_pengambilan === 'COD/Meet-up' ? 'checked' : ''} />
                  <span class="text-sm fw-700">${draft.metode_pengambilan === 'COD/Meet-up' ? '(Dipilih) ' : ''}COD/Meet-up</span>
                  <span class="text-xs text-muted">Ketemuan langsung di titik temu kampus.</span>
                </label>
                <label class="option-card ${draft.metode_pengambilan === 'Delivery' ? 'is-selected' : ''}" data-action="select-delivery" data-val="Delivery">
                  <input type="radio" name="metode_pengambilan" value="Delivery" class="sr-only" ${draft.metode_pengambilan === 'Delivery' ? 'checked' : ''} />
                  <span class="text-sm fw-700">${draft.metode_pengambilan === 'Delivery' ? '(Dipilih) ' : ''}Delivery</span>
                  <span class="text-xs text-muted">Diantar penjual ke gedung / ruang kelas kampus.</span>
                </label>
              </div>
              <div class="form-group mt-4">
                <label class="form-label" for="co-point">Lokasi Kampus (<code>lokasi_kampus</code>) *</label>
                <input class="input" id="co-point" name="lokasi_kampus" required placeholder="Contoh: Gedung A Lantai 1 / Lobby Auditorium" value="${escapeHtml(draft.lokasi_kampus)}" />
              </div>
              <div class="form-group mt-3">
                <label class="form-label" for="co-note">Catatan Pembeli (<code>catatan_pembeli</code> — opsional)</label>
                <textarea class="textarea" style="min-height:66px;" id="co-note" name="catatan_pembeli" placeholder="Contoh: Saus sambal pisah ya / Es sedikit saja">${escapeHtml(draft.catatan_pembeli)}</textarea>
              </div>
            </div>

            <div class="surface surface-pad">
              <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
                <h2 class="text-base fw-700">3. Pembayaran QRIS Statis &amp; Bukti Bayar</h2>
                <span class="badge badge--pending">Opsional / Migrasi</span>
              </div>
              <p class="text-xs text-muted mb-3">
                Fitur frontend-ready di luar skema inti 6 tabel <code>db_danusaurus</code>. Aktif bila kolom migrasi <code>qris_image_url</code> &amp; <code>bukti_qris_url</code> ditambahkan pada API.
              </p>
              <label class="flex items-center gap-2 text-sm fw-600" style="cursor:pointer;">
                <input type="checkbox" id="toggle-optional-qris" ${draft.useOptionalQris ? 'checked' : ''} ${!qrisEnabled ? 'disabled' : ''} />
                <span>${qrisEnabled ? 'Lampirkan bukti pembayaran QRIS Toko sekarang' : 'Toko ini belum mengunggah QRIS (bayar saat COD/Meet-up)'}</span>
              </label>

              ${draft.useOptionalQris && qrisEnabled ? `
                <div class="qris-panel">
                  <div class="qris-box">${renderQrisVisual(toko, formatRupiah(total))}</div>
                  <div class="flex-col gap-2">
                    <div class="text-sm fw-700">QRIS ${escapeHtml(nama_toko)} &nbsp;|&nbsp; ${formatRupiah(total)}</div>
                    <p class="text-xs text-muted">Unggah screenshot bukti transfer (JPG/PNG maks 2MB).</p>
                    ${draft.proofPreview ? `
                      <div class="dropzone-preview mt-1" style="max-height:140px;">
                        <img src="${draft.proofPreview}" alt="Preview bukti bayar" style="max-height:140px;object-fit:contain;background:#fff;" />
                        <button type="button" class="btn btn-danger btn-sm dropzone-clear" data-action="clear-proof">Hapus</button>
                      </div>
                      <span class="text-xs text-forest fw-600">${escapeHtml(draft.proofName)}</span>
                    ` : `
                      <label class="dropzone mt-1">
                        <input type="file" id="co-proof-file" accept="image/jpeg,image/png" />
                        <span class="text-xs fw-700">Unggah Bukti QRIS (JPG/PNG maks 2MB)</span>
                      </label>
                    `}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>

          <aside class="surface surface-pad flex-col gap-4" style="position:sticky;top:88px;">
            <div>
              <h2 class="text-base fw-700">Ringkasan Pesanan</h2>
              <span class="org-tag mt-2">${escapeHtml(nama_toko)}</span>
            </div>

            <div class="summary-kv">
              ${items
                .map(
                  (i) => `
                  <div class="summary-kv__row">
                    <span class="summary-kv__label">${i.jumlah}&times; ${escapeHtml(i.nama_produk)}</span>
                    <span class="summary-kv__value tabular-nums">${formatRupiah(i.harga_satuan * i.jumlah)}</span>
                  </div>
                `
                )
                .join('')}
            </div>

            <hr class="divider" />

            <div class="summary-kv">
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pengambilan</span>
                <span class="summary-kv__value">${escapeHtml(draft.metode_pengambilan)}</span>
              </div>
              <div class="summary-kv__row items-center mt-2">
                <span class="text-base fw-700">Total Harga</span>
                <span class="text-xl fw-700 text-forest tabular-nums">${formatRupiah(total)}</span>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full">Buat Pesanan Sekarang</button>
            <p class="text-xs text-muted" style="line-height:1.45;">
              Menjalankan transaksi atomik: INSERT <code>pesanan</code>, INSERT <code>detail_pesanan</code>, dan UPDATE pengurangan <code>produk.stok</code>.
            </p>
          </aside>
        </form>
      </div>
    </section>
  `;
}

/** Stepper UI yang memetakan 6 nilai ENUM `status_pesanan` */
function renderPesananTrackerCard(ps) {
  const meta = statusPesananMeta(ps.status_pesanan);
  const namaToko = ps.toko?.nama_toko || 'Toko Danusaurus';
  const isCancel = ps.status_pesanan === 'Dibatalkan';
  const step3Title = '3. Siap Meet-up / Delivery';
  const step3Desc =
    ps.metode_pengambilan === 'Delivery'
      ? `Dalam pengiriman ke ${ps.lokasi_kampus}`
      : `Siap meet-up di ${ps.lokasi_kampus}`;

  const steps = [
    { num: 1, title: '1. Menunggu Konfirmasi', desc: 'Pesanan masuk sistem' },
    { num: 2, title: '2. Diproses', desc: 'Sedang disiapkan penjual' },
    { num: 3, title: step3Title, desc: step3Desc },
    { num: 4, title: '4. Selesai', desc: isCancel ? 'Dibatalkan' : 'Pesanan diterima pembeli' },
  ];

  return `
    <div class="surface surface-pad flex-col gap-4">
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 class="text-base fw-700 font-mono">${escapeHtml(ps.kode_pesanan)}</h3>
          <p class="text-xs text-muted mt-1">
            ${escapeHtml(namaToko)} &nbsp;·&nbsp; ${escapeHtml(ps.nama_pembeli)} &nbsp;·&nbsp; ${escapeHtml(ps.metode_pengambilan)} &nbsp;·&nbsp; ${formatDateId(ps.tanggal_pesanan)}
          </p>
        </div>
        <span class="badge ${meta.cls}">${meta.label}</span>
      </div>

      <div class="tracker-grid">
        ${steps
          .map((st) => {
            const done = !isCancel && meta.step > st.num;
            const current = !isCancel && meta.step === st.num;
            return `
              <div class="tracker-step ${done ? 'is-done' : current ? 'is-current' : ''}">
                <span class="tracker-step__title">${st.title}</span>
                <span class="tracker-step__desc">${escapeHtml(st.desc)}</span>
              </div>
            `;
          })
          .join('')}
      </div>

      ${ps.catatan_pembeli ? `<div class="text-xs text-muted">Catatan pembeli: <strong class="text-ink">${escapeHtml(ps.catatan_pembeli)}</strong></div>` : ''}

      ${isCancel ? `
        <div class="state-card state-card--error" role="alert">
          <span class="state-kicker state-kicker--error">Pesanan Dibatalkan</span>
          <p class="text-sm fw-700 text-danger">Alasan Penolakan: ${escapeHtml(ps.alasan_penolakan || 'Ditolak oleh penjual.')}</p>
          <p class="text-xs" style="color:#7F1D1D;">Stok produk telah dikembalikan otomatis oleh sistem.</p>
        </div>
      ` : ''}

      <div class="summary-kv" style="background:var(--bg-canvas);padding:12px 14px;border-radius:8px;">
        ${(ps.detail_pesanan || [])
          .map(
            (dp) => `
            <div class="summary-kv__row">
              <span class="summary-kv__label">${dp.jumlah}&times; ${escapeHtml(dp.nama_produk)} (${formatRupiah(dp.harga_satuan)})</span>
              <span class="summary-kv__value tabular-nums">${formatRupiah(dp.subtotal)}</span>
            </div>
          `
          )
          .join('')}
        <hr class="divider" style="margin:4px 0;" />
        <div class="summary-kv__row">
          <span class="fw-700">Total Harga</span>
          <span class="fw-700 text-forest tabular-nums">${formatRupiah(ps.total_harga)}</span>
        </div>
      </div>
    </div>
  `;
}

function renderOrderSuccessView() {
  const ps = state.lastPesanan;
  if (!ps) return renderTrackView();

  return `
    <section class="section-block">
      <div class="container">
        <div class="track-layout">
          <div class="surface surface-pad-lg flex-col gap-4">
            <div class="flex items-center justify-between gap-2">
              <span class="badge badge--pending">Menunggu Konfirmasi</span>
              <span class="text-xs text-muted fw-600">Dikonfirmasi melalui sistem</span>
            </div>
            <div>
              <h1 class="text-2xl fw-700">Pesanan Berhasil Dibuat</h1>
              <p class="text-sm text-muted mt-1">
                Pesananmu sudah masuk ke sistem penjual. Simpan kode pesanan di bawah untuk memantau status tanpa login.
              </p>
            </div>

            <div class="order-code-box">
              <div>
                <div class="text-xs fw-600 text-amber">Kode Pesanan</div>
                <div class="order-code-val">${escapeHtml(ps.kode_pesanan)}</div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-action="copy-code" data-code="${escapeHtml(ps.kode_pesanan)}">Salin Kode</button>
            </div>

            <div class="summary-kv">
              <div class="summary-kv__row">
                <span class="summary-kv__label">Toko</span>
                <span class="summary-kv__value">${escapeHtml(ps.toko?.nama_toko || '-')}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pembeli &amp; No. WA</span>
                <span class="summary-kv__value">${escapeHtml(ps.nama_pembeli)} · ${escapeHtml(ps.no_wa_pembeli)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pengambilan</span>
                <span class="summary-kv__value">${escapeHtml(ps.metode_pengambilan)} · ${escapeHtml(ps.lokasi_kampus)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Total Harga</span>
                <span class="summary-kv__value text-forest tabular-nums">${formatRupiah(ps.total_harga)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Status Saat Ini</span>
                <span class="summary-kv__value">Menunggu Konfirmasi</span>
              </div>
            </div>

            <div class="flex-col gap-2 mt-1">
              <button
                type="button"
                class="btn btn-primary btn-lg w-full"
                data-action="goto-track-order"
                data-code="${escapeHtml(ps.kode_pesanan)}"
                data-wa="${escapeHtml(ps.no_wa_pembeli)}"
              >
                Lacak Status Pesanan
              </button>
              <button type="button" class="btn btn-secondary btn-lg w-full" data-action="cust-nav" data-tab="catalog">
                Kembali ke Katalog
              </button>
            </div>
          </div>

          ${renderPesananTrackerCard(ps)}
        </div>
      </div>
    </section>
  `;
}

function renderTrackView() {
  return `
    <section class="section-block">
      <div class="container">
        <div class="surface surface-pad-lg mb-6">
          <h1 class="text-2xl fw-700">Lacak Status Pesanan (Tanpa Login)</h1>
          <p class="text-sm text-muted mt-1">Masukkan Kode Pesanan dan Nomor WA Pembeli yang diisi saat checkout untuk memantau progres 4 tahap pesanan.</p>
          <form id="track-order-form" class="flex gap-3 flex-wrap mt-4" style="align-items:flex-end;">
            <div class="form-group flex-1" style="min-width:220px;">
              <label class="form-label" for="tr-code">Kode Pesanan</label>
              <input class="input font-mono" id="tr-code" name="kode_pesanan" placeholder="ORD-20261228-005" required value="${escapeHtml(state.trackedPesanan?.kode_pesanan || state.trackPrefillCode || '')}" />
            </div>
            <div class="form-group flex-1" style="min-width:200px;">
              <label class="form-label" for="tr-wa">Nomor WA Pembeli</label>
              <input class="input" id="tr-wa" name="no_wa_pembeli" placeholder="0812xxxxxxxx" value="${escapeHtml(state.trackedPesanan?.no_wa_pembeli || state.trackPrefillWa || '')}" />
            </div>
            <button type="submit" class="btn btn-primary" style="height:40px;">Lacak Pesanan</button>
          </form>
          <div class="flex items-center gap-2 mt-3 flex-wrap">
            <span class="text-xs text-muted">Data seed <code>02_seed.sql</code>:</span>
            ${[
              ['ORD-20261110-001', 'Selesai'],
              ['ORD-20261202-003', 'Selesai'],
              ['ORD-20261215-004', 'Dalam Pengiriman'],
              ['ORD-20261228-005', 'Menunggu Konfirmasi'],
              ['ORD-20261229-006', 'Dibatalkan'],
            ]
              .map(
                ([code, st]) => `<button type="button" class="btn btn-secondary btn-sm" style="height:28px;font-size:0.74rem;" data-action="quick-track-code" data-code="${code}">${code} (${st})</button>`
              )
              .join('')}
          </div>
        </div>

        ${state.trackError ? `
          <div class="state-card state-card--error mb-4" role="alert">
            <span class="state-kicker state-kicker--error">Tidak Ditemukan</span>
            <p class="text-sm fw-600">${escapeHtml(state.trackError)}</p>
          </div>
        ` : ''}

        ${state.trackedPesanan ? renderPesananTrackerCard(state.trackedPesanan) : ''}
      </div>
    </section>
  `;
}

export function renderCustomerPortal() {
  const count = getCartCount();
  const total = getCartTotal();
  let main = '';
  if (state.customerTab === 'stores') main = renderStoresDirectory();
  else if (state.customerTab === 'checkout') main = renderCheckoutView();
  else if (state.customerTab === 'order-success') main = renderOrderSuccessView();
  else if (state.customerTab === 'track') main = renderTrackView();
  else main = renderCatalogView();

  return `
    <div class="customer-shell">
      ${renderHeader()}
      <main>${main}</main>

      <footer class="site-footer">
        <div class="container">
          <div class="site-footer__inner">
            <div class="flex-col gap-1">
              <strong class="text-sm fw-700">Danusaurus — Marketplace Danusan Kampus</strong>
              <span class="text-xs text-muted">Selaras skema MySQL <code>db_danusaurus</code> (6 tabel + 3 VIEW) · REST API ready.</span>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" class="btn btn-ghost btn-sm" data-action="open-ui-showcase">Design System &amp; UI States</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="goto-portal" data-portal="seller">Portal Penjual</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="goto-portal" data-portal="admin">Panel Admin</button>
            </div>
          </div>
        </div>
      </footer>

      ${count > 0 && state.customerTab !== 'checkout' ? `
        <div class="mobile-cart-bar">
          <div>
            <div class="text-xs" style="opacity:0.85;">${count} item · ${escapeHtml(state.cart.nama_toko)}</div>
            <div class="text-base fw-700 tabular-nums">${formatRupiah(total)}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-action="open-cart">Lihat Keranjang</button>
        </div>
      ` : ''}
    </div>
  `;
}
