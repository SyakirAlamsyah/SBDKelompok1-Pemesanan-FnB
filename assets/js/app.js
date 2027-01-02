/**
 * Danusaurus — App Bootstrap, Router & Shared Overlays
 * Selaras penuh dengan kontrak `db_danusaurus` (6 tabel + 3 VIEW).
 */

import { api, resetDemoDatabase } from './api.js';
import { state, saveCart, saveSession, getCartTotal, clearCart } from './state.js';
import {
  escapeHtml,
  formatRupiah,
  validateImageFile,
  validatePermitFile,
  readFileAsDataUrl,
  showToast,
  copyToClipboard,
  renderProductVisual,
  renderQrisVisual,
  renderProofSampleSvg,
} from './utils.js';
import { renderCustomerPortal } from './views/customer.js';
import { renderSellerPortal } from './views/seller.js';
import { renderAdminPortal } from './views/admin.js';

const rootEl = document.getElementById('app');

let pendingProofFile = null;
let pdpQty = 1;

/* ---------------- DATA LOADERS ---------------- */
async function refreshKatalog() {
  state.katalog = await api.getKatalog({
    q: state.searchQuery,
    kategori: state.selectedKategori,
    id_toko: state.selectedTokoId,
  });
}

async function refreshSellerData() {
  if (!state.user || state.user.role !== 'seller') return;
  state.sellerTokoList = await api.getToko({ id_seller: state.user.id_seller });
  if (!state.activeTokoId && state.sellerTokoList.length > 0) {
    const approved = state.sellerTokoList.find((t) => t.status_verifikasi === 'Disetujui');
    state.activeTokoId = (approved || state.sellerTokoList[0]).id_toko;
  }
  if (state.activeTokoId && !state.sellerTokoList.some((t) => Number(t.id_toko) === Number(state.activeTokoId))) {
    state.activeTokoId = state.sellerTokoList[0]?.id_toko || null;
  }
  if (state.activeTokoId) {
    state.sellerProdukList = await api.getProdukByToko(state.activeTokoId);
    state.sellerPesananList = await api.getPesananByToko(state.activeTokoId);
    state.sellerRincianList = await api.getRincianPesanan({ id_toko: state.activeTokoId });
  } else {
    state.sellerProdukList = [];
    state.sellerPesananList = [];
    state.sellerRincianList = [];
  }
}

async function refreshAdminData() {
  state.adminTokoList = await api.getToko();
  state.adminPengguna = await api.getPenggunaAdmin();
  state.laporanTokoView = await api.getLaporanPenjualanToko();
  state.rincianPesananView = await api.getRincianPesanan();
  if (!state.selectedAdminTokoId) {
    const pending = state.adminTokoList.find((t) => t.status_verifikasi === 'Menunggu Verifikasi');
    state.selectedAdminTokoId = (pending || state.adminTokoList[0])?.id_toko || null;
  }
}

/* ---------------- SHARED OVERLAYS ---------------- */
function renderProductModal() {
  const p = state.activeProductModal;
  if (!p) return '';
  return `
    <div class="backdrop" data-action="close-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-label="Detail produk">
        <div class="modal-header">
          <div class="text-xs text-muted">
            Katalog / ${escapeHtml(p.kategori)} / <strong>${escapeHtml(p.nama_toko)}</strong>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-product" aria-label="Tutup">&times;</button>
        </div>
        <div class="modal-body">
          <div class="pdp-grid">
            <div class="flex-col gap-3">
              <div class="pdp-media">${renderProductVisual(p, p.nama_produk)}</div>
              <div class="surface flex items-center justify-between gap-2" style="padding:10px 14px;">
                <span class="text-xs fw-700">${escapeHtml(p.nama_toko)} (Disetujui)</span>
                <button type="button" class="btn btn-secondary btn-sm" data-action="view-store-menu" data-id-toko="${p.id_toko}">Lihat Menu Toko</button>
              </div>
            </div>
            <div class="flex-col gap-3">
              <span class="org-tag" style="align-self:flex-start;">${escapeHtml(p.nama_organisasi)}</span>
              <h2 class="text-2xl fw-700">${escapeHtml(p.nama_produk)}</h2>
              <div class="text-2xl fw-700 text-forest tabular-nums">${formatRupiah(p.harga)}</div>
              <p class="text-sm text-muted" style="line-height:1.6;">${escapeHtml(p.deskripsi_produk || '-')}</p>
              <div class="flex items-center gap-2">
                <span class="badge badge--approved">Aktif</span>
                <span class="text-xs fw-600 text-muted">Stok tersedia: ${p.stok}</span>
              </div>
              <div class="flex items-center gap-3 mt-3 flex-wrap">
                <div class="qty-stepper">
                  <button type="button" data-action="pdp-qty" data-delta="-1" ${pdpQty <= 1 ? 'disabled' : ''}>−</button>
                  <span>${pdpQty}</span>
                  <button type="button" data-action="pdp-qty" data-delta="1" ${pdpQty >= p.stok ? 'disabled' : ''}>+</button>
                </div>
                <button type="button" class="btn btn-primary flex-1" data-action="pdp-add" data-id-produk="${p.id_produk}">
                  Tambah ke Keranjang | ${formatRupiah(p.harga * pdpQty)}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderCartDrawer() {
  if (!state.cartDrawerOpen) return '';
  const { items, nama_toko } = state.cart;
  const total = getCartTotal();
  const totalCount = items.reduce((s, i) => s + Number(i.jumlah), 0);

  return `
    <div class="backdrop backdrop--drawer" data-action="close-backdrop">
      <aside class="drawer" role="dialog" aria-modal="true" aria-label="Keranjang Belanja">
        <div class="drawer-header">
          <div>
            <h2 class="text-lg fw-700">Keranjang Belanja (1 Toko)</h2>
            ${nama_toko ? `<div class="text-xs text-muted">Toko aktif: <strong>${escapeHtml(nama_toko)}</strong></div>` : ''}
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-cart" aria-label="Tutup">&times;</button>
        </div>

        <div class="drawer-body">
          <div class="cart-rule-box">
            <strong>Aturan 1 Pesanan = 1 Toko.</strong> Jika memilih produk dari toko lain, isi keranjang saat ini akan diganti setelah konfirmasi.
          </div>

          ${items.length === 0 ? `
            <div class="state-card state-card--empty" style="margin-top:16px;">
              <span class="state-kicker">Kosong</span>
              <p class="text-sm fw-600">Keranjang belanjamu masih kosong</p>
              <p class="text-xs text-muted">Tambahkan menu dari katalog untuk melanjutkan checkout.</p>
            </div>
          ` : `
            <div>
              ${items
                .map(
                  (i) => `
                  <div class="cart-item">
                    <div class="cart-item__thumb">${renderProductVisual({ foto_produk: i.foto_produk, nama_produk: i.nama_produk }, i.nama_produk)}</div>
                    <div class="flex-1 flex-col gap-1" style="min-width:0;">
                      <div class="text-sm fw-700 truncate">${escapeHtml(i.nama_produk)}</div>
                      <div class="text-xs text-muted tabular-nums">${i.jumlah} &times; ${formatRupiah(i.harga_satuan)}</div>
                      <div class="flex items-center justify-between mt-1">
                        <div class="qty-stepper">
                          <button type="button" data-action="cart-qty" data-id-produk="${i.id_produk}" data-delta="-1">−</button>
                          <span>${i.jumlah}</span>
                          <button type="button" data-action="cart-qty" data-id-produk="${i.id_produk}" data-delta="1">+</button>
                        </div>
                        <span class="text-sm fw-700 text-forest tabular-nums">${formatRupiah(i.harga_satuan * i.jumlah)}</span>
                      </div>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
            <button type="button" class="btn btn-ghost btn-sm text-danger" style="align-self:flex-start;" data-action="clear-cart">Kosongkan Keranjang</button>
          `}
        </div>

        ${items.length > 0 ? `
          <div class="drawer-footer flex-col gap-3">
            <div class="flex items-center justify-between">
              <span class="text-sm fw-600">Total Harga (${totalCount} item)</span>
              <span class="text-lg fw-700 text-forest tabular-nums">${formatRupiah(total)}</span>
            </div>
            <button type="button" class="btn btn-primary btn-lg w-full" data-action="goto-checkout">Lanjut ke Checkout (Tanpa Login)</button>
          </div>
        ` : ''}
      </aside>
    </div>
  `;
}

function renderSwitchStoreModal() {
  const pending = state.switchStoreConfirm;
  if (!pending) return '';
  return `
    <div class="backdrop" data-action="close-backdrop">
      <div class="modal modal--sm" role="dialog" aria-modal="true" aria-label="Konfirmasi ganti toko">
        <div class="modal-header">
          <h2 class="text-lg fw-700">Ganti Toko di Keranjang?</h2>
          <button type="button" class="btn btn-ghost btn-sm" data-action="cancel-switch-store">&times;</button>
        </div>
        <div class="modal-body">
          <p class="text-sm text-muted" style="line-height:1.55;">
            Keranjang saat ini berisi menu dari <strong>${escapeHtml(state.cart.nama_toko)}</strong>.
            Sesuai skema <code>pesanan</code> (<strong>1 pesanan = 1 toko</strong>), mengganti ke
            <strong>${escapeHtml(pending.product.nama_toko)}</strong> akan mengosongkan keranjang sebelumnya.
          </p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-action="cancel-switch-store">Batal</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="confirm-switch-store">Ganti Toko &amp; Tambah Menu</button>
        </div>
      </div>
    </div>
  `;
}

function renderLightbox() {
  if (!state.lightbox) return '';
  return `
    <div class="backdrop" data-action="close-backdrop">
      <div class="modal modal--sm" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h2 class="text-base fw-700">${escapeHtml(state.lightbox.title)}</h2>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-lightbox">&times;</button>
        </div>
        <div class="modal-body flex justify-center">${state.lightbox.html}</div>
      </div>
    </div>
  `;
}

function renderUiShowcaseModal() {
  if (!state.uiShowcaseOpen) return '';
  return `
    <div class="backdrop" data-action="close-backdrop">
      <div class="modal modal--lg" role="dialog" aria-modal="true" aria-label="Design System & UI States">
        <div class="modal-header">
          <div>
            <h2 class="text-lg fw-700">Danusaurus: Design System, Komponen &amp; UI States</h2>
            <p class="text-xs text-muted">Palet CSS custom properties, status badge, dan 3 UI states sesuai referensi PDF.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-ui-showcase">&times;</button>
        </div>
        <div class="modal-body flex-col gap-5">
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;">
            ${[
              ['#F7F6F2', 'Kanvas'],
              ['#FFFFFF', 'Kartu & form'],
              ['#FBF5E9', 'Pita katalog'],
              ['#16241C', 'Ink 15.9:1'],
              ['#4E5D55', 'Muted 6.7:1'],
              ['#145320', 'Forest 9.3:1'],
              ['#15803D', 'CTA 5.0:1'],
              ['#E6F4EB', 'Tint aktif'],
              ['#845309', 'Amber 5.0:1'],
              ['#B91C1C', 'Danger 6.5:1'],
            ]
              .map(
                ([hex, desc]) => `
                <div class="surface" style="padding:8px;">
                  <div style="height:36px;border-radius:6px;background:${hex};border:1px solid var(--border-hairline);"></div>
                  <div class="font-mono text-xs fw-700 mt-1">${hex}</div>
                  <div class="text-xs text-muted">${desc}</div>
                </div>
              `
              )
              .join('')}
          </div>

          <div class="kpi-grid-3">
            <div class="state-card state-card--empty" style="padding:18px;">
              <span class="state-kicker">Empty State</span>
              <strong class="text-sm">Menu yang dicari tidak ditemukan</strong>
              <button type="button" class="btn btn-secondary btn-sm" data-action="reset-filters-close-showcase">Reset Filter &amp; Tampilkan Semua</button>
            </div>
            <div class="surface" style="padding:18px;display:flex;flex-direction:column;gap:8px;">
              <span class="state-kicker state-kicker--loading">Loading State</span>
              <strong class="text-sm">Memuat katalog danusan kampus...</strong>
              <div class="skeleton" style="height:44px;"></div>
            </div>
            <div class="state-card state-card--error" style="padding:18px;">
              <span class="state-kicker state-kicker--error">Error State</span>
              <strong class="text-sm text-danger">Stok tidak mencukupi saat checkout</strong>
              <button type="button" class="btn btn-danger btn-sm" data-action="close-ui-showcase">Sesuaikan Jumlah di Keranjang</button>
            </div>
          </div>

          <div class="flex items-center justify-between pt-2" style="border-top:1px solid var(--border-hairline);">
            <span class="text-xs text-muted">Tersinkron ke <code>db_danusaurus</code> (<code>01_schema.sql</code>, <code>02_seed.sql</code>, 3 VIEW).</span>
            <button type="button" class="btn btn-secondary btn-sm" data-action="reset-demo-db">Reset Seed Demo</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ---------------- RENDER ENGINE ---------------- */
function render() {
  let viewHtml = '';
  if (state.portal === 'seller') viewHtml = renderSellerPortal();
  else if (state.portal === 'admin') viewHtml = renderAdminPortal();
  else viewHtml = renderCustomerPortal();

  rootEl.innerHTML =
    viewHtml +
    renderProductModal() +
    renderCartDrawer() +
    renderSwitchStoreModal() +
    renderLightbox() +
    renderUiShowcaseModal();
}

/* ---------------- CART HELPERS ---------------- */
function addToCart(product, qty = 1, forceReplace = false) {
  if (!product || Number(product.stok) <= 0) {
    showToast('Stok produk habis.', 'danger');
    return;
  }
  const tokoId = Number(product.id_toko);
  if (state.cart.id_toko && Number(state.cart.id_toko) !== tokoId && state.cart.items.length > 0 && !forceReplace) {
    state.switchStoreConfirm = { product, qty };
    render();
    return;
  }
  if (forceReplace || !state.cart.id_toko || Number(state.cart.id_toko) !== tokoId) {
    state.cart = {
      id_toko: tokoId,
      nama_toko: product.nama_toko,
      kontak_toko: product.kontak_toko || '',
      items: [],
    };
  }
  const existing = state.cart.items.find((i) => Number(i.id_produk) === Number(product.id_produk));
  if (existing) {
    existing.jumlah = Math.min(Number(product.stok), existing.jumlah + qty);
  } else {
    state.cart.items.push({
      id_produk: Number(product.id_produk),
      nama_produk: product.nama_produk,
      harga_satuan: Number(product.harga),
      jumlah: Math.min(Number(product.stok), qty),
      foto_produk: product.foto_produk,
    });
  }
  saveCart();
  state.activeProductModal = null;
  state.switchStoreConfirm = null;
  showToast(`${product.nama_produk} ditambahkan ke keranjang.`, 'success');
  render();
}

function captureCheckoutDraft() {
  const form = document.getElementById('checkout-form');
  if (!form) return;
  state._checkoutDraft = {
    ...(state._checkoutDraft || {}),
    nama_pembeli: form.querySelector('[name="nama_pembeli"]')?.value || '',
    no_wa_pembeli: form.querySelector('[name="no_wa_pembeli"]')?.value || '',
    lokasi_kampus: form.querySelector('[name="lokasi_kampus"]')?.value || '',
    catatan_pembeli: form.querySelector('[name="catatan_pembeli"]')?.value || '',
    metode_pengambilan:
      form.querySelector('[name="metode_pengambilan"]:checked')?.value ||
      state._checkoutDraft?.metode_pengambilan ||
      'COD/Meet-up',
  };
}

/* ---------------- GLOBAL EVENTS ---------------- */
async function handleClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'close-backdrop') {
    if (e.target !== el) return;
    state.activeProductModal = null;
    state.cartDrawerOpen = false;
    state.switchStoreConfirm = null;
    state.lightbox = null;
    state.uiShowcaseOpen = false;
    render();
    return;
  }

  try {
    switch (action) {
      case 'goto-portal': {
        const portal = el.dataset.portal;
        state.portal = portal;
        state.mobileSidebarOpen = false;
        if (portal === 'customer') await refreshKatalog();
        else if (portal === 'seller' && state.user?.role === 'seller') await refreshSellerData();
        else if (portal === 'admin') await refreshAdminData();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
        break;
      }

      case 'cust-nav': {
        e.preventDefault();
        state.portal = 'customer';
        state.customerTab = el.dataset.tab;
        state.checkoutError = null;
        if (state.customerTab === 'catalog') await refreshKatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
        break;
      }

      case 'scroll-catalog': {
        e.preventDefault();
        document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'filter-category': {
        state.selectedKategori = el.dataset.kategori || '';
        await refreshKatalog();
        render();
        break;
      }

      case 'filter-store': {
        const sid = el.dataset.idToko;
        state.selectedTokoId = String(state.selectedTokoId) === String(sid) ? '' : sid;
        await refreshKatalog();
        render();
        document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'clear-store-filter': {
        state.selectedTokoId = '';
        await refreshKatalog();
        render();
        break;
      }

      case 'view-store-menu': {
        state.activeProductModal = null;
        state.portal = 'customer';
        state.customerTab = 'catalog';
        state.selectedTokoId = el.dataset.idToko;
        state.selectedKategori = '';
        await refreshKatalog();
        render();
        document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'reset-filters':
      case 'reset-filters-close-showcase': {
        state.uiShowcaseOpen = false;
        state.portal = 'customer';
        state.customerTab = 'catalog';
        state.searchQuery = '';
        state.selectedKategori = '';
        state.selectedTokoId = '';
        await refreshKatalog();
        render();
        break;
      }

      case 'simulate-loading': {
        state.isLoadingCatalog = true;
        render();
        setTimeout(async () => {
          await refreshKatalog();
          state.isLoadingCatalog = false;
          render();
        }, 650);
        break;
      }

      case 'open-product': {
        const pid = Number(el.dataset.idProduk);
        const prod = state.katalog.produk.find((p) => Number(p.id_produk) === pid);
        if (prod) {
          state.activeProductModal = prod;
          pdpQty = 1;
          render();
        }
        break;
      }

      case 'close-product': {
        state.activeProductModal = null;
        render();
        break;
      }

      case 'pdp-qty': {
        const p = state.activeProductModal;
        if (!p) break;
        pdpQty = Math.max(1, Math.min(Number(p.stok), pdpQty + Number(el.dataset.delta)));
        render();
        break;
      }

      case 'pdp-add': {
        if (state.activeProductModal) addToCart(state.activeProductModal, pdpQty);
        break;
      }

      case 'add-to-cart': {
        const pid = Number(el.dataset.idProduk);
        const prod = state.katalog.produk.find((p) => Number(p.id_produk) === pid);
        if (prod) addToCart(prod, 1);
        break;
      }

      case 'confirm-switch-store': {
        if (state.switchStoreConfirm) addToCart(state.switchStoreConfirm.product, state.switchStoreConfirm.qty, true);
        break;
      }

      case 'cancel-switch-store': {
        state.switchStoreConfirm = null;
        render();
        break;
      }

      case 'open-cart': {
        state.cartDrawerOpen = true;
        render();
        break;
      }

      case 'close-cart': {
        state.cartDrawerOpen = false;
        render();
        break;
      }

      case 'cart-qty': {
        const pid = Number(el.dataset.idProduk);
        const delta = Number(el.dataset.delta);
        const item = state.cart.items.find((i) => Number(i.id_produk) === pid);
        const prod = state.katalog.produk.find((p) => Number(p.id_produk) === pid);
        if (item) {
          item.jumlah += delta;
          if (prod && item.jumlah > prod.stok) {
            item.jumlah = prod.stok;
            showToast(`Maksimal stok tersedia: ${prod.stok}.`, 'amber');
          }
          if (item.jumlah <= 0) state.cart.items = state.cart.items.filter((i) => Number(i.id_produk) !== pid);
          if (state.cart.items.length === 0) {
            state.cart.id_toko = null;
            state.cart.nama_toko = '';
          }
          saveCart();
          render();
        }
        break;
      }

      case 'clear-cart': {
        clearCart();
        render();
        break;
      }

      case 'goto-checkout': {
        state.cartDrawerOpen = false;
        state.portal = 'customer';
        state.customerTab = 'checkout';
        state.checkoutError = null;
        if (!state._checkoutDraft) {
          state._checkoutDraft = {
            nama_pembeli: '',
            no_wa_pembeli: '',
            metode_pengambilan: 'COD/Meet-up',
            lokasi_kampus: '',
            catatan_pembeli: '',
            useOptionalQris: false,
            proofPreview: '',
            proofName: '',
          };
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
        break;
      }

      case 'select-delivery': {
        captureCheckoutDraft();
        state._checkoutDraft.metode_pengambilan = el.dataset.val;
        render();
        break;
      }

      case 'clear-proof': {
        captureCheckoutDraft();
        pendingProofFile = null;
        state._checkoutDraft.proofPreview = '';
        state._checkoutDraft.proofName = '';
        render();
        break;
      }

      case 'dismiss-checkout-error': {
        state.checkoutError = null;
        render();
        break;
      }

      case 'copy-code': {
        await copyToClipboard(el.dataset.code);
        showToast(`Kode pesanan ${el.dataset.code} berhasil disalin.`, 'success');
        break;
      }

      case 'goto-track-order': {
        const code = el.dataset.code || '';
        const wa = el.dataset.wa || '';
        state.portal = 'customer';
        state.customerTab = 'track';
        state.trackPrefillCode = code;
        state.trackPrefillWa = wa;
        state.trackError = '';
        try {
          state.trackedPesanan = await api.lacakPesanan(code, wa);
        } catch (err) {
          state.trackedPesanan = null;
          state.trackError = err.message;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
        break;
      }

      case 'quick-track-code': {
        state.portal = 'customer';
        state.customerTab = 'track';
        state.trackPrefillCode = el.dataset.code || '';
        state.trackPrefillWa = '';
        state.trackError = '';
        try {
          state.trackedPesanan = await api.lacakPesanan(el.dataset.code);
        } catch (err) {
          state.trackedPesanan = null;
          state.trackError = err.message;
        }
        render();
        break;
      }

      // -------- SELLER --------
      case 'auth-mode': {
        state.authMode = el.dataset.mode;
        render();
        break;
      }

      case 'demo-login': {
        const user = await api.login(el.dataset.id, 'password123');
        state.user = user;
        saveSession();
        if (user.role === 'admin') {
          state.portal = 'admin';
          await refreshAdminData();
        } else {
          state.portal = 'seller';
          state.activeTokoId = null;
          await refreshSellerData();
        }
        showToast(`Selamat datang, ${user.nama_seller || user.nama_admin}!`, 'success');
        render();
        break;
      }

      case 'logout': {
        state.user = null;
        saveSession();
        state.activeTokoId = null;
        state.portal = 'customer';
        await refreshKatalog();
        showToast('Berhasil keluar dari akun.');
        render();
        break;
      }

      case 'toggle-sidebar': {
        state.mobileSidebarOpen = !state.mobileSidebarOpen;
        render();
        break;
      }

      case 'seller-nav': {
        state.sellerTab = el.dataset.tab;
        state.mobileSidebarOpen = false;
        await refreshSellerData();
        render();
        break;
      }

      case 'new-store-form': {
        state.editingTokoId = null;
        state.showTokoForm = true;
        render();
        document.getElementById('store-form-section')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'edit-store': {
        state.editingTokoId = Number(el.dataset.idToko);
        state.showTokoForm = true;
        render();
        document.getElementById('store-form-section')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'cancel-store-form': {
        state.editingTokoId = null;
        state.showTokoForm = false;
        render();
        break;
      }

      case 'manage-store': {
        state.activeTokoId = Number(el.dataset.idToko);
        state.sellerTab = 'produk';
        await refreshSellerData();
        render();
        break;
      }

      case 'reset-product-form': {
        state.editingProdukId = null;
        render();
        break;
      }

      case 'edit-product': {
        state.editingProdukId = Number(el.dataset.idProduk);
        render();
        break;
      }

      case 'delete-product': {
        const res = await api.deleteOrArchiveProduk(Number(el.dataset.idProduk));
        if (Number(state.editingProdukId) === Number(el.dataset.idProduk)) state.editingProdukId = null;
        await refreshSellerData();
        await refreshKatalog();
        showToast(res.message, res.mode === 'soft_delete' ? 'amber' : 'success');
        render();
        break;
      }

      case 'seller-order-tab': {
        state.sellerOrderTab = el.dataset.tab;
        render();
        break;
      }

      case 'order-advance': {
        await api.updateStatusPesanan({
          id_pesanan: Number(el.dataset.idPesanan),
          id_toko: state.activeTokoId,
          status_pesanan: el.dataset.status,
        });
        await refreshSellerData();
        showToast(`Status diubah ke "${el.dataset.status}".`, 'success');
        render();
        break;
      }

      case 'order-reject': {
        const idp = Number(el.dataset.idPesanan);
        const reason = document.getElementById(`rej-reason-${idp}`)?.value || '';
        if (!reason.trim()) {
          showToast('Isi alasan_penolakan terlebih dahulu.', 'danger');
          document.getElementById(`rej-reason-${idp}`)?.focus();
          return;
        }
        await api.updateStatusPesanan({
          id_pesanan: idp,
          id_toko: state.activeTokoId,
          status_pesanan: 'Dibatalkan',
          alasan_penolakan: reason,
        });
        await refreshSellerData();
        await refreshKatalog();
        showToast('Pesanan dibatalkan & stok dikembalikan otomatis.', 'amber');
        render();
        break;
      }

      case 'preview-proof': {
        const idp = Number(el.dataset.idPesanan);
        const ps = state.sellerPesananList.find((x) => Number(x.id_pesanan) === idp);
        if (!ps || !ps.bukti_qris_url) return;
        const html =
          ps.bukti_qris_url === 'sample-qris'
            ? renderProofSampleSvg(ps.kode_pesanan, ps.total_harga)
            : `<img src="${escapeHtml(ps.bukti_qris_url)}" alt="Bukti QRIS" style="max-height:70vh;border-radius:8px;" />`;
        state.lightbox = { title: `Bukti QRIS — ${ps.kode_pesanan}`, html };
        render();
        break;
      }

      // -------- ADMIN --------
      case 'admin-nav': {
        state.adminTab = el.dataset.tab;
        state.mobileSidebarOpen = false;
        await refreshAdminData();
        render();
        break;
      }

      case 'admin-queue-filter': {
        state.adminQueueFilter = el.dataset.filter;
        state.selectedAdminTokoId = null;
        render();
        break;
      }

      case 'admin-select-store': {
        state.selectedAdminTokoId = Number(el.dataset.idToko);
        render();
        break;
      }

      case 'admin-preview-qris': {
        const t = state.adminTokoList.find((x) => Number(x.id_toko) === Number(el.dataset.idToko));
        if (!t) break;
        state.lightbox = {
          title: `QRIS Opsional — ${t.nama_toko}`,
          html: `<div style="width:240px;">${renderQrisVisual(t)}</div>`,
        };
        render();
        break;
      }

      case 'admin-verify': {
        const idToko = Number(el.dataset.idToko);
        const status = el.dataset.status;
        const note = document.getElementById('admin-reject-note')?.value || '';
        const adminId = state.user?.role === 'admin' ? state.user.id_admin : 1;
        await api.verifikasiToko({
          id_toko: idToko,
          id_admin: adminId,
          status_verifikasi: status,
          catatan_admin: note,
        });
        await refreshAdminData();
        await refreshKatalog();
        state.selectedAdminTokoId = null;
        showToast(
          status === 'Disetujui'
            ? 'Toko Disetujui & aktif di v_katalog_produk_aktif!'
            : 'Toko Ditolak dengan catatan_admin.',
          status === 'Disetujui' ? 'success' : 'amber'
        );
        render();
        break;
      }

      case 'close-lightbox': {
        state.lightbox = null;
        render();
        break;
      }

      case 'open-ui-showcase': {
        state.uiShowcaseOpen = true;
        render();
        break;
      }

      case 'close-ui-showcase': {
        state.uiShowcaseOpen = false;
        render();
        break;
      }

      case 'reset-demo-db': {
        resetDemoDatabase();
        clearCart();
        state.user = null;
        saveSession();
        state.uiShowcaseOpen = false;
        state.portal = 'customer';
        state.customerTab = 'catalog';
        await refreshKatalog();
        showToast('Seed database db_danusaurus telah direset.', 'success');
        render();
        break;
      }
    }
  } catch (err) {
    showToast(err.message || 'Terjadi kesalahan.', 'danger');
  }
}

async function handleSubmit(e) {
  const form = e.target;
  e.preventDefault();

  try {
    if (form.dataset.action === 'search-form') {
      state.searchQuery = form.querySelector('[name="q"]')?.value || '';
      state.portal = 'customer';
      state.customerTab = 'catalog';
      await refreshKatalog();
      render();
      document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (form.dataset.action === 'quick-track') {
      const code = form.querySelector('[name="kode_pesanan"]')?.value || '';
      state.customerTab = 'track';
      state.trackError = '';
      try {
        state.trackedPesanan = await api.lacakPesanan(code);
      } catch (err) {
        state.trackedPesanan = null;
        state.trackError = err.message;
      }
      render();
      return;
    }

    if (form.id === 'track-order-form') {
      state.trackError = '';
      try {
        state.trackedPesanan = await api.lacakPesanan(
          form.querySelector('[name="kode_pesanan"]').value,
          form.querySelector('[name="no_wa_pembeli"]').value
        );
      } catch (err) {
        state.trackedPesanan = null;
        state.trackError = err.message;
      }
      render();
      return;
    }

    if (form.id === 'checkout-form') {
      captureCheckoutDraft();
      const draft = state._checkoutDraft;
      const pesanan = await api.createPesanan({
        id_toko: state.cart.id_toko,
        nama_pembeli: draft.nama_pembeli,
        no_wa_pembeli: draft.no_wa_pembeli,
        metode_pengambilan: draft.metode_pengambilan,
        lokasi_kampus: draft.lokasi_kampus,
        catatan_pembeli: draft.catatan_pembeli,
        items: state.cart.items,
        buktiQrisFile: draft.useOptionalQris ? pendingProofFile : null,
        simulateStockConflict: state.simulateStockError,
      });
      pendingProofFile = null;
      state._checkoutDraft = null;
      state.simulateStockError = false;
      state.checkoutError = null;
      clearCart();
      state.lastPesanan = pesanan;
      state.customerTab = 'order-success';
      await refreshKatalog();
      showToast(`Pesanan ${pesanan.kode_pesanan} berhasil dibuat!`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    if (form.id === 'seller-login-form') {
      const user = await api.login(
        form.querySelector('[name="identifier"]').value,
        form.querySelector('[name="password"]').value
      );
      state.user = user;
      saveSession();
      if (user.role === 'admin') {
        state.portal = 'admin';
        await refreshAdminData();
      } else {
        state.portal = 'seller';
        state.activeTokoId = null;
        await refreshSellerData();
      }
      showToast(`Selamat datang, ${user.nama_seller || user.nama_admin}!`, 'success');
      render();
      return;
    }

    if (form.id === 'seller-register-form') {
      const user = await api.registerSeller({
        nim: form.querySelector('[name="nim"]').value,
        nama_seller: form.querySelector('[name="nama_seller"]').value,
        email: form.querySelector('[name="email"]').value,
        no_hp: form.querySelector('[name="no_hp"]').value,
        fakultas_prodi: form.querySelector('[name="fakultas_prodi"]').value,
        password: form.querySelector('[name="password"]').value,
      });
      state.user = user;
      saveSession();
      state.portal = 'seller';
      state.sellerTab = 'toko';
      state.showTokoForm = true;
      await refreshSellerData();
      showToast('Akun seller terdaftar! Silakan ajukan toko pertamamu.', 'success');
      render();
      return;
    }

    if (form.id === 'seller-store-form') {
      const permitFile = form.querySelector('[name="file_surat_izin"]').files[0] || null;
      const qrisFile = form.querySelector('[name="qris_image"]')?.files[0] || null;
      if (permitFile) {
        const v = validatePermitFile(permitFile, 5);
        if (!v.ok) return showToast(v.error, 'danger');
      }
      if (qrisFile) {
        const v = validateImageFile(qrisFile, 2);
        if (!v.ok) return showToast(v.error, 'danger');
      }
      await api.saveToko({
        id_toko: form.querySelector('[name="id_toko"]').value || null,
        id_seller: state.user.id_seller,
        nama_toko: form.querySelector('[name="nama_toko"]').value,
        deskripsi_toko: form.querySelector('[name="deskripsi_toko"]').value,
        kontak_toko: form.querySelector('[name="kontak_toko"]').value,
        nama_organisasi: form.querySelector('[name="nama_organisasi"]').value,
        info_organisasi: form.querySelector('[name="info_organisasi"]').value,
        permitFile,
        qrisFile,
      });
      state.editingTokoId = null;
      state.showTokoForm = false;
      await refreshSellerData();
      showToast('Pengajuan toko dikirim (status: Menunggu Verifikasi).', 'success');
      render();
      return;
    }

    if (form.id === 'seller-product-form') {
      const fotoFile = form.querySelector('[name="foto_produk"]').files[0] || null;
      if (fotoFile) {
        const v = validateImageFile(fotoFile, 2);
        if (!v.ok) return showToast(v.error, 'danger');
      }
      const idp = form.querySelector('[name="id_produk"]').value || null;
      await api.saveProduk({
        id_produk: idp,
        id_toko: state.activeTokoId,
        nama_produk: form.querySelector('[name="nama_produk"]').value,
        kategori: form.querySelector('[name="kategori"]').value,
        status_produk: form.querySelector('[name="status_produk"]').value,
        harga: form.querySelector('[name="harga"]').value,
        stok: form.querySelector('[name="stok"]').value,
        deskripsi_produk: form.querySelector('[name="deskripsi_produk"]').value,
        foto_preset: form.querySelector('[name="foto_preset"]').value,
        fotoFile,
      });
      state.editingProdukId = null;
      await refreshSellerData();
      await refreshKatalog();
      showToast(idp ? 'Produk diperbarui.' : 'Produk baru ditambahkan.', 'success');
      render();
    }
  } catch (err) {
    if (err.status === 409) {
      state.checkoutError = {
        title: err.conflictTitle || 'Stok tidak mencukupi saat checkout',
        message: err.message,
      };
      render();
    } else {
      showToast(err.message || 'Gagal memproses permintaan.', 'danger');
    }
  }
}

async function handleChange(e) {
  const el = e.target;

  if (el.id === 'toggle-stock-conflict') {
    captureCheckoutDraft();
    state.simulateStockError = el.checked;
    return;
  }

  if (el.id === 'toggle-optional-qris') {
    captureCheckoutDraft();
    state._checkoutDraft.useOptionalQris = el.checked;
    render();
    return;
  }

  if (el.id === 'co-proof-file') {
    const file = el.files[0];
    const check = validateImageFile(file, 2);
    if (!check.ok) {
      el.value = '';
      showToast(check.error, 'danger');
      return;
    }
    captureCheckoutDraft();
    pendingProofFile = file;
    state._checkoutDraft.proofPreview = await readFileAsDataUrl(file);
    state._checkoutDraft.proofName = file.name;
    render();
    return;
  }

  if (el.id === 'st-permit-file' && el.files[0]) {
    const lbl = document.getElementById('st-permit-label');
    if (lbl) lbl.textContent = `Dipilih: ${el.files[0].name}`;
    return;
  }
  if (el.id === 'st-qris-file' && el.files[0]) {
    const lbl = document.getElementById('st-qris-label');
    if (lbl) lbl.textContent = `Dipilih: ${el.files[0].name}`;
    return;
  }
  if (el.id === 'prod-img-file' && el.files[0]) {
    const lbl = document.getElementById('prod-img-label');
    if (lbl) lbl.textContent = `Foto dipilih: ${el.files[0].name}`;
    return;
  }

  if (el.id === 'seller-store-select') {
    state.activeTokoId = Number(el.value);
    state.editingProdukId = null;
    await refreshSellerData();
    render();
  }
}

async function bootstrap() {
  state.portal = document.body.dataset.initialPortal || 'customer';
  await refreshKatalog();
  if (state.portal === 'seller' && state.user?.role === 'seller') await refreshSellerData();
  else if (state.portal === 'admin') await refreshAdminData();

  document.addEventListener('click', handleClick);
  document.addEventListener('submit', handleSubmit);
  document.addEventListener('change', handleChange);
  render();
}

bootstrap();
