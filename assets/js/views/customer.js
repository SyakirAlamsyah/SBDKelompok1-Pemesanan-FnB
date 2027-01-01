/**
 * Danusaurus — Customer Portal (Tanpa Login)
 * Referensi: custumer_69494153.pdf
 */

import { state, getCartCount, getCartTotal } from '../state.js';
import {
  escapeHtml,
  formatRupiah,
  formatDateId,
  buildWaLink,
  orderStatusMeta,
  storePaymentLabel,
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
              placeholder="Cari makanan, minuman, atau toko..."
              value="${escapeHtml(state.searchQuery)}"
              aria-label="Cari makanan, minuman, atau toko"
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
  const { products, stores, categories } = state.catalog;
  const activeStore = stores.find((s) => Number(s.id) === Number(state.selectedStoreId));

  const storesHtml = stores
    .map((s) => {
      const selected = Number(state.selectedStoreId) === Number(s.id);
      return `
        <button type="button" class="store-card ${selected ? 'is-selected' : ''}" data-action="filter-store" data-store-id="${s.id}">
          <span class="org-tag">${escapeHtml(s.org_short || s.org_name)}</span>
          <span class="store-card__name">${escapeHtml(s.name)}</span>
          <span class="store-card__desc">${escapeHtml(s.description)}</span>
          <span class="store-card__meta">${storePaymentLabel(s)} &nbsp;|&nbsp; ${s.menu_count} menu</span>
        </button>
      `;
    })
    .join('');

  const categoryTabsHtml = `
    <button type="button" class="filter-tab ${!state.selectedCategoryId ? 'is-active' : ''}" data-action="filter-category" data-category-id="">Semua Menu</button>
    ${categories
      .map(
        (c) => `
        <button type="button" class="filter-tab ${Number(state.selectedCategoryId) === Number(c.id) ? 'is-active' : ''}" data-action="filter-category" data-category-id="${c.id}">
          ${escapeHtml(c.name)}
        </button>
      `
      )
      .join('')}
  `;

  let gridContent = '';
  if (state.isLoadingCatalog) {
    // Loading State (skeleton cards sesuai Design System PDF)
    gridContent = `
      <div class="mb-3 flex items-center gap-2 text-sm text-muted">
        <span class="state-kicker state-kicker--loading">Loading State</span>
        <span>Memuat katalog danusan kampus...</span>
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
  } else if (products.length === 0) {
    // Empty State (sesuai Design System PDF)
    gridContent = `
      <div class="state-card state-card--empty">
        <span class="state-kicker">Empty State</span>
        <h3 class="text-lg fw-700">Menu yang dicari tidak ditemukan</h3>
        <p class="text-sm text-muted" style="max-width:44ch;">
          Tidak ada produk dari toko aktif yang cocok dengan kata kunci atau kategori yang dipilih.
        </p>
        <button type="button" class="btn btn-secondary mt-2" data-action="reset-filters">
          Reset Filter &amp; Tampilkan Semua
        </button>
      </div>
    `;
  } else {
    gridContent = `
      <div class="product-grid">
        ${products
          .map((p) => {
            const isOut = Number(p.stock) <= 0;
            const isLow = !isOut && Number(p.stock) <= 3;
            const payText = storePaymentLabel(p.store);
            return `
              <article class="product-card">
                <div class="product-card__media" data-action="open-product" data-product-id="${p.id}">
                  ${renderProductVisual(p, p.name)}
                  ${isOut ? `<div class="product-card__soldout-overlay">Stok Habis</div>` : ''}
                </div>
                <div class="product-card__body">
                  <span class="product-card__store">${escapeHtml(p.store.org_type)} · ${escapeHtml(p.store.name)}</span>
                  <h3 class="product-card__title" data-action="open-product" data-product-id="${p.id}">${escapeHtml(p.name)}</h3>
                  <div class="product-card__meta ${isOut ? 'is-out' : isLow ? 'is-low' : ''}">
                    ${isOut ? 'Stok Habis' : `Stok: ${p.stock} ${escapeHtml(p.unit_label || 'porsi')}`} &nbsp;|&nbsp; ${payText}
                  </div>
                  <div class="product-card__foot">
                    <span class="product-card__price">${formatRupiah(p.price)}</span>
                    <button
                      type="button"
                      class="btn ${isOut ? 'btn-secondary' : 'btn-primary'} btn-sm"
                      data-action="add-to-cart"
                      data-product-id="${p.id}"
                      ${isOut ? 'disabled' : ''}
                    >
                      ${isOut ? 'Habis' : '+ Keranjang'}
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
              Setiap toko dikelola mahasiswa dengan Surat Rekomendasi/Izin Berjualan yang sudah diverifikasi Admin. Pesan dari satu toko per checkout, pilih COD/Meet-up atau Delivery kampus, bayar tunai atau QRIS.
            </p>
            <div class="hero-cta-row">
              <a href="#katalog-menu" class="btn btn-primary" data-action="scroll-catalog">Lihat Menu Tersedia</a>
              <button type="button" class="btn btn-secondary" data-action="cust-nav" data-tab="track">Lacak Status Pesanan</button>
            </div>
          </div>

          <div class="hero-track-card">
            <h2 class="text-base fw-700">Sudah pesan? Lacak langsung tanpa login</h2>
            <p class="text-xs text-muted mt-1">Masukkan kode pesanan dan nomor WA yang kamu isi saat checkout.</p>
            <form class="hero-track-form" data-action="quick-track">
              <input class="input" type="text" name="code" placeholder="Kode pesanan (cth: DNS-2612-048)" required />
              <button type="submit" class="btn btn-primary shrink-0">Cek Status</button>
            </form>
            <div class="flex items-center gap-2 mt-3 flex-wrap">
              <span class="text-xs text-muted">Coba cepat:</span>
              <button type="button" class="btn btn-ghost btn-sm" style="height:26px;padding:0 8px;font-size:0.74rem;" data-action="quick-track-code" data-code="DNS-2612-048">#DNS-2612-048</button>
              <button type="button" class="btn btn-ghost btn-sm" style="height:26px;padding:0 8px;font-size:0.74rem;" data-action="quick-track-code" data-code="DNS-2612-041">#DNS-2612-041</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-head">
          <h2 class="text-lg fw-700">Toko Danusan Aktif (Terverifikasi Admin)</h2>
          <span class="text-xs text-muted">Hanya menampilkan toko yang sudah disetujui Admin</span>
        </div>
        <div class="stores-grid">${storesHtml}</div>
      </div>
    </section>

    <section class="section-block" id="katalog-menu" style="padding-top:6px;">
      <div class="container">
        <div class="filter-bar mb-4">
          <div class="filter-tabs">${categoryTabsHtml}</div>
          <div class="flex items-center gap-2 flex-wrap">
            ${activeStore ? `<button type="button" class="btn btn-soft btn-sm" data-action="clear-store-filter">Toko: ${escapeHtml(activeStore.name)} &times;</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-action="simulate-loading">Muat Ulang</button>
          </div>
        </div>
        ${gridContent}
      </div>
    </section>
  `;
}

function renderStoresDirectory() {
  const { stores } = state.catalog;
  return `
    <section class="section-block">
      <div class="container">
        <div class="workspace-head">
          <div>
            <h1 class="text-2xl fw-700">Daftar Toko Danusan Terverifikasi</h1>
            <p class="text-sm text-muted mt-1">Semua toko berikut telah lolos verifikasi Surat Rekomendasi / Izin Berjualan oleh Admin kampus.</p>
          </div>
          <button type="button" class="btn btn-secondary" data-action="goto-portal" data-portal="seller">Daftarkan Toko Organisasimu</button>
        </div>

        <div class="stores-grid" style="grid-template-columns: repeat(2, minmax(0, 1fr));">
          ${stores
            .map((s) => {
              const waUrl = buildWaLink(s.phone_wa, `Halo tim ${s.name}, saya mau tanya menu danusan yang tersedia di Danusaurus.`);
              return `
                <article class="surface surface-pad flex-col gap-3">
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="org-tag">${escapeHtml(s.org_name)}</span>
                    <span class="badge badge--approved">Disetujui</span>
                  </div>
                  <h2 class="text-lg fw-700">${escapeHtml(s.name)}</h2>
                  <p class="text-sm text-muted">${escapeHtml(s.description)}</p>
                  <div class="flex items-center gap-4 text-xs text-muted fw-600">
                    <span>Jenis: ${escapeHtml(s.org_type)}</span>
                    <span>Metode: ${storePaymentLabel(s)}</span>
                    <span>${s.menu_count} Menu Aktif</span>
                  </div>
                  <div class="flex items-center gap-2 mt-2 flex-wrap">
                    <button type="button" class="btn btn-primary btn-sm" data-action="view-store-menu" data-store-id="${s.id}">Lihat Semua Menu</button>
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
  const { items, store_id, store_name } = state.cart;
  const store = state.catalog.stores.find((s) => Number(s.id) === Number(store_id));
  const total = getCartTotal();
  const hasQris = Boolean(store?.qris_image_url);

  if (items.length === 0) {
    return `
      <section class="section-block">
        <div class="container">
          <div class="state-card state-card--empty">
            <span class="state-kicker">Keranjang Kosong</span>
            <h1 class="text-xl fw-700">Belum ada menu di keranjang belanjamu</h1>
            <p class="text-sm text-muted">Pilih makanan atau minuman dari toko danusan aktif untuk memulai checkout tanpa akun.</p>
            <button type="button" class="btn btn-primary mt-2" data-action="cust-nav" data-tab="catalog">Kembali ke Katalog</button>
          </div>
        </div>
      </section>
    `;
  }

  const savedForm = state._checkoutDraft || {
    buyer_name: '',
    buyer_wa: '',
    delivery_method: 'meetup',
    meetup_point: '',
    payment_method: hasQris ? 'qris' : 'cod',
    proofPreview: '',
    proofName: '',
  };

  return `
    <section class="section-block">
      <div class="container">
        <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div>
            <button type="button" class="btn btn-ghost btn-sm" style="padding-left:0;" data-action="cust-nav" data-tab="catalog">&larr; Kembali ke Katalog</button>
            <h1 class="text-2xl fw-700 mt-1">Checkout Pesanan (Pembeli Tanpa Akun)</h1>
          </div>
          <label class="flex items-center gap-2 text-xs text-muted surface" style="padding:8px 12px;cursor:pointer;">
            <input type="checkbox" id="toggle-stock-conflict" ${state.simulateStockError ? 'checked' : ''} />
            Simulasikan stok berubah saat checkout (uji Error State)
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
              <h2 class="text-base fw-700 mb-3">1. Informasi Pembeli (Wajib untuk koordinasi &amp; lacak pesanan)</h2>
              <div class="form-grid-2">
                <div class="form-group">
                  <label class="form-label" for="co-name">Nama Pembeli *</label>
                  <input class="input" id="co-name" name="buyer_name" required placeholder="Masukkan nama lengkap" value="${escapeHtml(savedForm.buyer_name)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="co-wa">Nomor WhatsApp Aktif *</label>
                  <input class="input" id="co-wa" name="buyer_wa" type="tel" required placeholder="08xxxxxxxxxx" value="${escapeHtml(savedForm.buyer_wa)}" />
                </div>
              </div>
            </div>

            <div class="surface surface-pad">
              <h2 class="text-base fw-700 mb-3">2. Metode Pengambilan di Kampus</h2>
              <div class="option-grid">
                <label class="option-card ${savedForm.delivery_method === 'meetup' ? 'is-selected' : ''}" data-action="select-delivery" data-val="meetup">
                  <input type="radio" name="delivery_method" value="meetup" class="sr-only" ${savedForm.delivery_method === 'meetup' ? 'checked' : ''} />
                  <span class="text-sm fw-700">${savedForm.delivery_method === 'meetup' ? '(Dipilih) ' : ''}COD / Meet-up Kampus</span>
                  <span class="text-xs text-muted">Ketemuan langsung dengan penjual di titik temu kampus.</span>
                </label>
                <label class="option-card ${savedForm.delivery_method === 'delivery' ? 'is-selected' : ''}" data-action="select-delivery" data-val="delivery">
                  <input type="radio" name="delivery_method" value="delivery" class="sr-only" ${savedForm.delivery_method === 'delivery' ? 'checked' : ''} />
                  <span class="text-sm fw-700">${savedForm.delivery_method === 'delivery' ? '(Dipilih) ' : ''}Delivery Kampus</span>
                  <span class="text-xs text-muted">Diantar penjual ke gedung, kelas, atau sekretariat kampus.</span>
                </label>
              </div>
              <div class="form-group mt-4">
                <label class="form-label" for="co-point">Titik Temu / Lokasi Pengantaran Kampus *</label>
                <input class="input" id="co-point" name="meetup_point" required placeholder="Contoh: Lobby Gedung B / Kantin Fakultas Teknik" value="${escapeHtml(savedForm.meetup_point)}" />
              </div>
            </div>

            <div class="surface surface-pad">
              <h2 class="text-base fw-700 mb-3">3. Metode Pembayaran</h2>
              <div class="option-grid">
                <button type="button" class="option-card ${savedForm.payment_method === 'qris' ? 'is-selected' : ''}" data-action="select-payment" data-val="qris" ${!hasQris ? 'disabled' : ''}>
                  <span class="text-sm fw-700">${savedForm.payment_method === 'qris' ? '(Dipilih) ' : ''}QRIS Toko</span>
                  <span class="text-xs text-muted">${hasQris ? 'Scan QRIS statis milik toko lalu unggah bukti bayar di bawah.' : 'Toko ini hanya menerima pembayaran COD.'}</span>
                </button>
                <button type="button" class="option-card ${savedForm.payment_method === 'cod' ? 'is-selected' : ''}" data-action="select-payment" data-val="cod">
                  <span class="text-sm fw-700">${savedForm.payment_method === 'cod' ? '(Dipilih) ' : ''}COD (Bayar di Tempat)</span>
                  <span class="text-xs text-muted">Bayar tunai langsung kepada penjual saat serah terima.</span>
                </button>
              </div>
              <input type="hidden" name="payment_method" value="${savedForm.payment_method}" />

              ${savedForm.payment_method === 'qris' && hasQris ? `
                <div class="qris-panel">
                  <div class="qris-box">
                    ${renderQrisVisual(store, formatRupiah(total))}
                  </div>
                  <div class="flex-col gap-2">
                    <div class="text-sm fw-700">QRIS ${escapeHtml(store_name)} &nbsp;|&nbsp; Nominal: ${formatRupiah(total)}</div>
                    <p class="text-xs text-muted">Scan QRIS di samping menggunakan e-wallet atau mobile banking, lalu unggah screenshot bukti transfer agar penjual dapat memverifikasi pesanan.</p>
                    ${savedForm.proofPreview ? `
                      <div class="dropzone-preview mt-1" style="max-height:150px;">
                        <img src="${savedForm.proofPreview}" alt="Preview bukti bayar QRIS" style="max-height:150px;object-fit:contain;background:#fff;" />
                        <button type="button" class="btn btn-danger btn-sm dropzone-clear" data-action="clear-proof">Hapus</button>
                      </div>
                      <span class="text-xs text-forest fw-600">File terpilih: ${escapeHtml(savedForm.proofName)}</span>
                    ` : `
                      <label class="dropzone mt-1">
                        <input type="file" id="co-proof-file" accept="image/jpeg,image/png" />
                        <span class="text-xs fw-700 text-ink">Unggah Bukti Bayar QRIS</span>
                        <span class="text-xs text-muted">Format JPG / PNG, maksimal 2MB</span>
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
              <span class="org-tag mt-2">${escapeHtml(store_name)}</span>
            </div>

            <div class="summary-kv">
              ${items
                .map(
                  (i) => `
                  <div class="summary-kv__row">
                    <span class="summary-kv__label">${i.qty}&times; ${escapeHtml(i.name)}</span>
                    <span class="summary-kv__value tabular-nums">${formatRupiah(i.price * i.qty)}</span>
                  </div>
                `
                )
                .join('')}
            </div>

            <hr class="divider" />

            <div class="summary-kv">
              <div class="summary-kv__row">
                <span class="summary-kv__label">Metode Ambil</span>
                <span class="summary-kv__value">${savedForm.delivery_method === 'meetup' ? 'COD / Meet-up Kampus' : 'Delivery Kampus'}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Metode Bayar</span>
                <span class="summary-kv__value">${savedForm.payment_method === 'qris' ? 'QRIS Toko (Bukti Terlampir)' : 'COD (Bayar di Tempat)'}</span>
              </div>
              <div class="summary-kv__row items-center mt-2">
                <span class="text-base fw-700">Total Bayar</span>
                <span class="text-xl fw-700 text-forest tabular-nums">${formatRupiah(total)}</span>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-lg w-full">Buat Pesanan Sekarang</button>
            <p class="text-xs text-muted" style="line-height:1.45;">
              Saat pesanan dibuat, stok produk dikurangi otomatis dan kamu akan mendapatkan Kode Pesanan untuk pelacakan tanpa login.
            </p>
          </aside>
        </form>
      </div>
    </section>
  `;
}

function renderOrderTrackerCard(order) {
  const meta = orderStatusMeta(order.status);
  const storeName = order.store?.name || 'Toko Danusaurus';
  const isRejected = order.status === 'rejected';
  const steps = [
    { num: 1, title: '1. Menunggu Konfirmasi', desc: 'Pesanan diterima sistem' },
    { num: 2, title: '2. Diproses', desc: 'Sedang disiapkan penjual' },
    { num: 3, title: '3. Siap Meet-up / Delivery', desc: `Menuju ${order.meetup_point}` },
    { num: 4, title: '4. Selesai', desc: isRejected ? 'Dibatalkan' : 'Serah terima selesai' },
  ];

  return `
    <div class="surface surface-pad flex-col gap-4">
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 class="text-base fw-700">Pesanan #${escapeHtml(order.order_code)} &nbsp;|&nbsp; ${escapeHtml(storeName)}</h3>
          <p class="text-xs text-muted mt-1">
            ${escapeHtml(order.buyer_name)} &nbsp;·&nbsp; ${formatRupiah(order.total_amount)} &nbsp;·&nbsp; ${order.payment_method === 'qris' ? 'QRIS Toko' : 'COD'} &nbsp;·&nbsp; ${formatDateId(order.created_at)}
          </p>
        </div>
        <span class="badge ${meta.cls}">${meta.label}</span>
      </div>

      <div class="tracker-grid">
        ${steps
          .map((st) => {
            const done = !isRejected && meta.step > st.num;
            const current = !isRejected && meta.step === st.num;
            return `
              <div class="tracker-step ${done ? 'is-done' : current ? 'is-current' : ''}">
                <span class="tracker-step__title">${st.title}</span>
                <span class="tracker-step__desc">${escapeHtml(st.desc)}</span>
              </div>
            `;
          })
          .join('')}
      </div>

      ${isRejected ? `
        <div class="admin-note-box">
          <strong>Alasan penolakan:</strong> ${escapeHtml(order.reject_reason || 'Ditolak oleh penjual.')}
          <div class="mt-1 fw-600">Stok produk telah dikembalikan otomatis oleh sistem.</div>
        </div>
      ` : ''}

      <div class="summary-kv" style="background:var(--bg-canvas);padding:12px 14px;border-radius:8px;">
        ${(order.items || [])
          .map(
            (i) => `
            <div class="summary-kv__row">
              <span class="summary-kv__label">${i.qty}&times; ${escapeHtml(i.product_name)}</span>
              <span class="summary-kv__value tabular-nums">${formatRupiah(i.subtotal)}</span>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderOrderSuccessView() {
  const order = state.lastOrder;
  if (!order) {
    return renderTrackView();
  }
  const storeWa = order.store?.phone_wa || '081355501122';
  const waMsg = `Halo ${order.store?.name || 'kak'}, saya ${order.buyer_name} baru membuat pesanan #${order.order_code} senilai ${formatRupiah(order.total_amount)} (${order.delivery_method === 'meetup' ? 'Meet-up' : 'Delivery'} di ${order.meetup_point}, bayar ${order.payment_method.toUpperCase()}). Mohon dikonfirmasi ya!`;
  const waUrl = buildWaLink(storeWa, waMsg);

  return `
    <section class="section-block">
      <div class="container">
        <div class="track-layout">
          <div class="surface surface-pad-lg flex-col gap-4">
            <div class="flex items-center justify-between gap-2">
              <span class="badge badge--pending">Menunggu Verifikasi</span>
              <button type="button" class="btn btn-ghost btn-sm" data-action="cust-nav" data-tab="catalog">Kembali ke Katalog</button>
            </div>
            <div>
              <h1 class="text-2xl fw-700">Pesanan Berhasil Dibuat</h1>
              <p class="text-sm text-muted mt-1">Simpan kode pesanan di bawah ini untuk melacak status tanpa login.</p>
            </div>

            <div class="order-code-box">
              <div>
                <div class="text-xs fw-600 text-amber">Kode Pesanan</div>
                <div class="order-code-val">#${escapeHtml(order.order_code)}</div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-action="copy-code" data-code="${escapeHtml(order.order_code)}">Salin Kode</button>
            </div>

            <div class="summary-kv">
              <div class="summary-kv__row">
                <span class="summary-kv__label">Toko</span>
                <span class="summary-kv__value">${escapeHtml(order.store?.name || '-')}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pengambilan</span>
                <span class="summary-kv__value">${order.delivery_method === 'meetup' ? 'COD / Meet-up' : 'Delivery'} &nbsp;|&nbsp; ${escapeHtml(order.meetup_point)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Pembayaran</span>
                <span class="summary-kv__value">${order.payment_method === 'qris' ? 'QRIS Toko (Bukti Terunggah)' : 'COD (Bayar di Tempat)'}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Total Bayar</span>
                <span class="summary-kv__value text-forest tabular-nums">${formatRupiah(order.total_amount)}</span>
              </div>
              <div class="summary-kv__row">
                <span class="summary-kv__label">Status Saat Ini</span>
                <span class="summary-kv__value">Menunggu Konfirmasi Penjual</span>
              </div>
            </div>

            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-lg w-full">
              ${iconWa(18)} Konfirmasi ke Penjual via WhatsApp (wa.me)
            </a>
          </div>

          <div class="flex-col gap-4">
            ${renderOrderTrackerCard(order)}
          </div>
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
          <p class="text-sm text-muted mt-1">Masukkan kode pesanan dan nomor WhatsApp aktif untuk memantau progres pesananmu secara real-time.</p>
          <form id="track-order-form" class="flex gap-3 flex-wrap mt-4" style="align-items:flex-end;">
            <div class="form-group flex-1" style="min-width:200px;">
              <label class="form-label" for="tr-code">Kode Pesanan</label>
              <input class="input font-mono" id="tr-code" name="code" placeholder="DNS-2612-048" required value="${escapeHtml(state.trackedOrder?.order_code || '')}" />
            </div>
            <div class="form-group flex-1" style="min-width:200px;">
              <label class="form-label" for="tr-wa">Nomor WA Pembeli (Opsional)</label>
              <input class="input" id="tr-wa" name="wa" placeholder="08xxxxxxxxxx" />
            </div>
            <button type="submit" class="btn btn-primary" style="height:40px;">Lacak Pesanan</button>
          </form>
          <div class="flex items-center gap-2 mt-3 flex-wrap">
            <span class="text-xs text-muted">Contoh pesanan demo:</span>
            <button type="button" class="btn btn-secondary btn-sm" style="height:28px;font-size:0.75rem;" data-action="quick-track-code" data-code="DNS-2612-048">#DNS-2612-048 (Menunggu)</button>
            <button type="button" class="btn btn-secondary btn-sm" style="height:28px;font-size:0.75rem;" data-action="quick-track-code" data-code="DNS-2612-045">#DNS-2612-045 (Diproses)</button>
            <button type="button" class="btn btn-secondary btn-sm" style="height:28px;font-size:0.75rem;" data-action="quick-track-code" data-code="DNS-2612-043">#DNS-2612-043 (Siap Meet-up)</button>
            <button type="button" class="btn btn-secondary btn-sm" style="height:28px;font-size:0.75rem;" data-action="quick-track-code" data-code="DNS-2612-041">#DNS-2612-041 (Ditolak)</button>
          </div>
        </div>

        ${state.trackError ? `
          <div class="state-card state-card--error mb-4" role="alert">
            <span class="state-kicker state-kicker--error">Tidak Ditemukan</span>
            <p class="text-sm fw-600">${escapeHtml(state.trackError)}</p>
          </div>
        ` : ''}

        ${state.trackedOrder ? renderOrderTrackerCard(state.trackedOrder) : ''}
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
              <span class="text-xs text-muted">Transaksi terverifikasi Surat Rekomendasi organisasi mahasiswa · Siap integrasi MySQL REST API.</span>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <button type="button" class="btn btn-ghost btn-sm" data-action="open-ui-showcase">Lihat Design System &amp; UI States</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="goto-portal" data-portal="seller">Portal Penjual</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="goto-portal" data-portal="admin">Panel Admin</button>
            </div>
          </div>
        </div>
      </footer>

      ${count > 0 && state.customerTab !== 'checkout' ? `
        <div class="mobile-cart-bar">
          <div>
            <div class="text-xs" style="opacity:0.85;">${count} item · ${escapeHtml(state.cart.store_name)}</div>
            <div class="text-base fw-700 tabular-nums">${formatRupiah(total)}</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-action="open-cart">Lihat Keranjang</button>
        </div>
      ` : ''}
    </div>
  `;
}
