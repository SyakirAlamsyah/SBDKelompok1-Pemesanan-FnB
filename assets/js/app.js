/**
 * Danusaurus — App Bootstrap, Router & Shared Overlays
 * Menghubungkan Customer Portal, Seller Portal, dan Admin Portal
 * melalui Event Delegation murni (Vanilla JS ES Modules).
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
let cachedSellerReport = null;
let cachedAdminReport = null;
let cachedStockMovements = [];

/* ---------------- DATA LOADERS ---------------- */
async function refreshCatalog() {
  state.catalog = await api.getCatalog({
    q: state.searchQuery,
    category_id: state.selectedCategoryId,
    store_id: state.selectedStoreId,
  });
}

async function refreshSellerData() {
  if (!state.user || state.user.role !== 'seller') return;
  state.sellerStores = await api.getStores({ owner_id: state.user.id });
  state.categories = await api.getCategories();
  if (!state.activeStoreId && state.sellerStores.length > 0) {
    const approved = state.sellerStores.find((s) => s.verification_status === 'approved');
    state.activeStoreId = (approved || state.sellerStores[0]).id;
  }
  if (state.activeStoreId && !state.sellerStores.some((s) => Number(s.id) === Number(state.activeStoreId))) {
    state.activeStoreId = state.sellerStores[0]?.id || null;
  }
  if (state.activeStoreId) {
    state.sellerProducts = await api.getProducts(state.activeStoreId);
    state.sellerOrders = await api.getOrdersByStore(state.activeStoreId);
    cachedSellerReport = await api.getStoreReport(state.activeStoreId, state.sellerReportPeriod);
  } else {
    state.sellerProducts = [];
    state.sellerOrders = [];
    cachedSellerReport = null;
  }
}

async function refreshAdminData() {
  state.adminStores = await api.getStores();
  state.categories = await api.getCategories();
  state.adminUsers = await api.getAdminUsers();
  cachedAdminReport = await api.getAdminReport(state.adminReportPeriod);
  cachedStockMovements = await api.getStockMovements();
  if (!state.selectedAdminStoreId) {
    const firstPending = state.adminStores.find((s) => s.verification_status === 'pending');
    state.selectedAdminStoreId = (firstPending || state.adminStores[0])?.id || null;
  }
}

/* ---------------- SHARED OVERLAYS ---------------- */
function renderProductModal() {
  const p = state.activeProductModal;
  if (!p) return '';
  const isOut = Number(p.stock) <= 0;
  return `
    <div class="backdrop" data-action="close-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-label="Detail produk">
        <div class="modal-header">
          <div class="text-xs text-muted">
            Katalog / ${escapeHtml(p.category?.name || 'Menu')} / <strong>${escapeHtml(p.store?.name || '')}</strong>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-product" aria-label="Tutup">&times;</button>
        </div>
        <div class="modal-body">
          <div class="pdp-grid">
            <div class="flex-col gap-3">
              <div class="pdp-media">${renderProductVisual(p, p.name)}</div>
              <div class="surface flex items-center justify-between gap-2" style="padding:10px 14px;">
                <span class="text-xs fw-700">${escapeHtml(p.store?.name || '')} (Terverifikasi Admin)</span>
                <button type="button" class="btn btn-secondary btn-sm" data-action="view-store-menu" data-store-id="${p.store?.id}">Lihat Semua Menu Toko</button>
              </div>
            </div>
            <div class="flex-col gap-3">
              <span class="org-tag" style="align-self:flex-start;">${escapeHtml(p.store?.org_name || '')}</span>
              <h2 class="text-2xl fw-700">${escapeHtml(p.name)}</h2>
              <div class="text-2xl fw-700 text-forest tabular-nums">${formatRupiah(p.price)}</div>
              <p class="text-sm text-muted" style="line-height:1.6;">${escapeHtml(p.description || 'Menu danusan segar buatan organisasi mahasiswa.')}</p>
              <div class="flex items-center gap-2">
                <span class="badge badge--approved">Disetujui</span>
                <span class="text-xs fw-600 ${isOut ? 'text-danger' : 'text-muted'}">
                  ${isOut ? 'Stok Habis' : `Stok tersedia: ${p.stock} ${escapeHtml(p.unit_label || 'porsi')}`}
                </span>
              </div>
              <div class="flex items-center gap-3 mt-3 flex-wrap">
                <div class="qty-stepper">
                  <button type="button" data-action="pdp-qty" data-delta="-1" ${pdpQty <= 1 ? 'disabled' : ''}>−</button>
                  <span id="pdp-qty-val">${pdpQty}</span>
                  <button type="button" data-action="pdp-qty" data-delta="1" ${pdpQty >= p.stock ? 'disabled' : ''}>+</button>
                </div>
                <button type="button" class="btn btn-primary flex-1" data-action="pdp-add" data-product-id="${p.id}" ${isOut ? 'disabled' : ''}>
                  ${isOut ? 'Stok Habis' : `Tambah ke Keranjang | ${formatRupiah(p.price * pdpQty)}`}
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
  const { items, store_name } = state.cart;
  const total = getCartTotal();
  const totalCount = items.reduce((s, i) => s + Number(i.qty), 0);

  return `
    <div class="backdrop backdrop--drawer" data-action="close-backdrop">
      <aside class="drawer" role="dialog" aria-modal="true" aria-label="Keranjang Belanja">
        <div class="drawer-header">
          <div>
            <h2 class="text-lg fw-700">Keranjang Belanja (1 Toko)</h2>
            ${store_name ? `<div class="text-xs text-muted">Toko aktif: <strong>${escapeHtml(store_name)}</strong></div>` : ''}
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-cart" aria-label="Tutup">&times;</button>
        </div>

        <div class="drawer-body">
          <div class="cart-rule-box">
            <strong>Aturan 1 Keranjang = 1 Toko.</strong> Jika memilih produk dari toko lain, isi keranjang saat ini akan diganti setelah konfirmasi.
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
                    <div class="cart-item__thumb">${renderProductVisual({ image_url: i.image_url, name: i.name }, i.name)}</div>
                    <div class="flex-1 flex-col gap-1" style="min-width:0;">
                      <div class="text-sm fw-700 truncate">${escapeHtml(i.name)}</div>
                      <div class="text-xs text-muted tabular-nums">${i.qty} &times; ${formatRupiah(i.price)}</div>
                      <div class="flex items-center justify-between mt-1">
                        <div class="qty-stepper">
                          <button type="button" data-action="cart-qty" data-product-id="${i.product_id}" data-delta="-1">−</button>
                          <span>${i.qty}</span>
                          <button type="button" data-action="cart-qty" data-product-id="${i.product_id}" data-delta="1">+</button>
                        </div>
                        <span class="text-sm fw-700 text-forest tabular-nums">${formatRupiah(i.price * i.qty)}</span>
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
              <span class="text-sm fw-600">Total Pembayaran (${totalCount} item)</span>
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
            Keranjang saat ini berisi menu dari <strong>${escapeHtml(state.cart.store_name)}</strong>.
            Karena aturan marketplace adalah <strong>1 checkout = 1 toko</strong>, mengganti ke
            <strong>${escapeHtml(pending.product.store.name)}</strong> akan mengosongkan keranjang sebelumnya.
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
            <p class="text-xs text-muted">Token warna CSS, badge status, dan 3 state antarmuka wajib sesuai dokumen referensi.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="close-ui-showcase">&times;</button>
        </div>
        <div class="modal-body flex-col gap-5">
          <div>
            <h3 class="text-sm fw-700 mb-2">Palet Warna (CSS Custom Properties)</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;">
              ${[
                ['--bg-canvas', '#F7F6F2', 'Kanvas'],
                ['--bg-surface', '#FFFFFF', 'Kartu & form'],
                ['--bg-cream', '#FBF5E9', 'Pita katalog'],
                ['--text-ink', '#16241C', 'Ink 15.9:1'],
                ['--text-muted', '#4E5D55', 'Muted 6.7:1'],
                ['--brand-forest', '#145320', 'Forest 9.3:1'],
                ['--brand-primary', '#15803D', 'CTA 5.0:1'],
                ['--brand-soft', '#E6F4EB', 'Tint aktif'],
                ['--accent-amber', '#845309', 'Amber 5.0:1'],
                ['--status-danger', '#B91C1C', 'Danger 6.5:1'],
              ]
                .map(
                  ([varName, hex, desc]) => `
                  <div class="surface" style="padding:8px;">
                    <div style="height:36px;border-radius:6px;background:${hex};border:1px solid var(--border-hairline);"></div>
                    <div class="font-mono text-xs fw-700 mt-1">${hex}</div>
                    <div class="text-xs text-muted">${desc}</div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <div>
            <h3 class="text-sm fw-700 mb-2">Badge Status &amp; Tombol Utama</h3>
            <div class="flex gap-2 flex-wrap mb-3">
              <span class="badge badge--approved">Disetujui</span>
              <span class="badge badge--pending">Menunggu Verifikasi</span>
              <span class="badge badge--rejected">Ditolak</span>
              <span class="badge badge--out">Stok Habis</span>
              <span class="org-tag">HMTI · Himpunan</span>
            </div>
            <div class="flex gap-2 flex-wrap">
              <button type="button" class="btn btn-primary btn-sm">Buat Pesanan</button>
              <button type="button" class="btn btn-secondary btn-sm">Lihat Detail</button>
              <button type="button" class="btn btn-danger btn-sm">Tolak Pesanan</button>
              <button type="button" class="btn btn-wa btn-sm">Hubungi via WhatsApp (wa.me)</button>
            </div>
          </div>

          <div>
            <h3 class="text-sm fw-700 mb-2">State Antarmuka (Empty, Loading, Error)</h3>
            <div class="kpi-grid-3">
              <div class="state-card state-card--empty" style="padding:18px;">
                <span class="state-kicker">Empty State</span>
                <strong class="text-sm">Menu yang dicari tidak ditemukan</strong>
                <p class="text-xs text-muted">Tidak ada produk dari toko aktif yang cocok dengan filter.</p>
                <button type="button" class="btn btn-secondary btn-sm" data-action="reset-filters-close-showcase">Reset Filter &amp; Tampilkan Semua</button>
              </div>
              <div class="surface" style="padding:18px;display:flex;flex-direction:column;gap:8px;">
                <span class="state-kicker state-kicker--loading">Loading State</span>
                <strong class="text-sm">Memuat katalog danusan kampus...</strong>
                <div class="skeleton" style="height:44px;"></div>
                <div class="skeleton" style="height:12px;width:80%;"></div>
              </div>
              <div class="state-card state-card--error" style="padding:18px;">
                <span class="state-kicker state-kicker--error">Error State</span>
                <strong class="text-sm text-danger">Stok tidak mencukupi saat checkout</strong>
                <p class="text-xs" style="color:#7F1D1D;">Sisa stok Risol Mayo (isi 4) berubah menjadi 2 porsi sebelum pesanan dibuat.</p>
                <button type="button" class="btn btn-danger btn-sm" data-action="close-ui-showcase">Sesuaikan Jumlah di Keranjang</button>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-2" style="border-top:1px solid var(--border-hairline);">
            <span class="text-xs text-muted">Skema MySQL tersedia di <code>/database/schema.sql</code> · REST client di <code>/assets/js/api.js</code></span>
            <button type="button" class="btn btn-secondary btn-sm" data-action="reset-demo-db">Reset Data Demo</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ---------------- RENDER ENGINE ---------------- */
function render() {
  let viewHtml = '';
  if (state.portal === 'seller') viewHtml = renderSellerPortal(cachedSellerReport);
  else if (state.portal === 'admin') viewHtml = renderAdminPortal(cachedAdminReport, cachedStockMovements);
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
  if (!product || Number(product.stock) <= 0) {
    showToast('Stok produk sedang habis.', 'danger');
    return;
  }
  const storeId = Number(product.store?.id || product.store_id);
  const storeName = product.store?.name || 'Toko Danus';

  if (state.cart.store_id && Number(state.cart.store_id) !== storeId && state.cart.items.length > 0 && !forceReplace) {
    state.switchStoreConfirm = { product, qty };
    render();
    return;
  }

  if (forceReplace || !state.cart.store_id || Number(state.cart.store_id) !== storeId) {
    state.cart = { store_id: storeId, store_name: storeName, items: [] };
  }

  const existing = state.cart.items.find((i) => Number(i.product_id) === Number(product.id));
  if (existing) {
    existing.qty = Math.min(Number(product.stock), existing.qty + qty);
  } else {
    state.cart.items.push({
      product_id: Number(product.id),
      name: product.name,
      price: Number(product.price),
      qty: Math.min(Number(product.stock), qty),
      image_url: product.image_url,
    });
  }
  saveCart();
  state.activeProductModal = null;
  state.switchStoreConfirm = null;
  showToast(`${product.name} ditambahkan ke keranjang.`, 'success');
  render();
}

function captureCheckoutDraft() {
  const form = document.getElementById('checkout-form');
  if (!form) return;
  state._checkoutDraft = {
    ...(state._checkoutDraft || {}),
    buyer_name: form.querySelector('[name="buyer_name"]')?.value || '',
    buyer_wa: form.querySelector('[name="buyer_wa"]')?.value || '',
    meetup_point: form.querySelector('[name="meetup_point"]')?.value || '',
    delivery_method: form.querySelector('[name="delivery_method"]:checked')?.value || state._checkoutDraft?.delivery_method || 'meetup',
    payment_method: form.querySelector('[name="payment_method"]')?.value || state._checkoutDraft?.payment_method || 'cod',
  };
}

/* ---------------- GLOBAL EVENT DELEGATION ---------------- */
async function handleClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  // Backdrop click only closes if target IS backdrop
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
        if (portal === 'customer') {
          await refreshCatalog();
        } else if (portal === 'seller') {
          if (state.user?.role === 'seller') await refreshSellerData();
        } else if (portal === 'admin') {
          await refreshAdminData();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
        break;
      }

      case 'cust-nav': {
        e.preventDefault();
        state.portal = 'customer';
        state.customerTab = el.dataset.tab;
        state.checkoutError = null;
        if (state.customerTab === 'catalog') await refreshCatalog();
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
        state.selectedCategoryId = el.dataset.categoryId || '';
        await refreshCatalog();
        render();
        break;
      }

      case 'filter-store': {
        const sid = el.dataset.storeId;
        state.selectedStoreId = String(state.selectedStoreId) === String(sid) ? '' : sid;
        await refreshCatalog();
        render();
        document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'clear-store-filter': {
        state.selectedStoreId = '';
        await refreshCatalog();
        render();
        break;
      }

      case 'view-store-menu': {
        state.activeProductModal = null;
        state.portal = 'customer';
        state.customerTab = 'catalog';
        state.selectedStoreId = el.dataset.storeId;
        state.selectedCategoryId = '';
        await refreshCatalog();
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
        state.selectedCategoryId = '';
        state.selectedStoreId = '';
        await refreshCatalog();
        render();
        break;
      }

      case 'simulate-loading': {
        state.isLoadingCatalog = true;
        render();
        setTimeout(async () => {
          await refreshCatalog();
          state.isLoadingCatalog = false;
          render();
        }, 700);
        break;
      }

      case 'open-product': {
        const pid = Number(el.dataset.productId);
        const prod = state.catalog.products.find((p) => Number(p.id) === pid);
        if (prod) {
          state.activeProductModal = prod;
          pdpQty = prod.stock > 0 ? 1 : 0;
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
        const delta = Number(el.dataset.delta);
        pdpQty = Math.max(1, Math.min(Number(p.stock), pdpQty + delta));
        render();
        break;
      }

      case 'pdp-add': {
        const p = state.activeProductModal;
        if (p) addToCart(p, pdpQty);
        break;
      }

      case 'add-to-cart': {
        const pid = Number(el.dataset.productId);
        const prod = state.catalog.products.find((p) => Number(p.id) === pid);
        if (prod) addToCart(prod, 1);
        break;
      }

      case 'confirm-switch-store': {
        const pending = state.switchStoreConfirm;
        if (pending) addToCart(pending.product, pending.qty, true);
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
        const pid = Number(el.dataset.productId);
        const delta = Number(el.dataset.delta);
        const item = state.cart.items.find((i) => Number(i.product_id) === pid);
        const prod = state.catalog.products.find((p) => Number(p.id) === pid);
        if (item) {
          item.qty += delta;
          if (prod && item.qty > prod.stock) {
            item.qty = prod.stock;
            showToast(`Maksimal stok tersedia: ${prod.stock}.`, 'amber');
          }
          if (item.qty <= 0) {
            state.cart.items = state.cart.items.filter((i) => Number(i.product_id) !== pid);
          }
          if (state.cart.items.length === 0) {
            state.cart.store_id = null;
            state.cart.store_name = '';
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
        const store = state.catalog.stores.find((s) => Number(s.id) === Number(state.cart.store_id));
        if (!state._checkoutDraft) {
          state._checkoutDraft = {
            buyer_name: '',
            buyer_wa: '',
            delivery_method: 'meetup',
            meetup_point: '',
            payment_method: store?.qris_image_url ? 'qris' : 'cod',
            proofPreview: '',
            proofName: '',
          };
        } else if (!store?.qris_image_url) {
          state._checkoutDraft.payment_method = 'cod';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
        break;
      }

      case 'select-delivery': {
        captureCheckoutDraft();
        state._checkoutDraft.delivery_method = el.dataset.val;
        render();
        break;
      }

      case 'select-payment': {
        if (el.disabled) break;
        captureCheckoutDraft();
        state._checkoutDraft.payment_method = el.dataset.val;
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
        const code = '#' + el.dataset.code;
        await copyToClipboard(code);
        showToast(`Kode pesanan ${code} berhasil disalin.`, 'success');
        break;
      }

      case 'quick-track-code': {
        const code = el.dataset.code;
        state.portal = 'customer';
        state.customerTab = 'track';
        state.trackError = '';
        try {
          state.trackedOrder = await api.trackOrder(code);
        } catch (err) {
          state.trackedOrder = null;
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
        const user = await api.login(el.dataset.email, 'password123');
        state.user = user;
        saveSession();
        if (user.role === 'admin') {
          state.portal = 'admin';
          await refreshAdminData();
        } else {
          state.portal = 'seller';
          state.activeStoreId = null;
          await refreshSellerData();
        }
        showToast(`Selamat datang, ${user.name}!`, 'success');
        render();
        break;
      }

      case 'logout': {
        state.user = null;
        saveSession();
        state.activeStoreId = null;
        state.portal = 'customer';
        await refreshCatalog();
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
        state.editingStoreId = null;
        state.showStoreForm = true;
        render();
        document.getElementById('store-form-section')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'edit-store': {
        state.editingStoreId = Number(el.dataset.storeId);
        state.showStoreForm = true;
        render();
        document.getElementById('store-form-section')?.scrollIntoView({ behavior: 'smooth' });
        break;
      }

      case 'cancel-store-form': {
        state.editingStoreId = null;
        state.showStoreForm = false;
        render();
        break;
      }

      case 'manage-store': {
        state.activeStoreId = Number(el.dataset.storeId);
        state.sellerTab = 'products';
        await refreshSellerData();
        render();
        break;
      }

      case 'reset-product-form': {
        state.editingProductId = null;
        render();
        break;
      }

      case 'edit-product': {
        state.editingProductId = Number(el.dataset.productId);
        render();
        break;
      }

      case 'delete-product': {
        const pid = Number(el.dataset.productId);
        await api.deleteProduct(pid);
        if (Number(state.editingProductId) === pid) state.editingProductId = null;
        await refreshSellerData();
        await refreshCatalog();
        showToast('Produk berhasil dihapus.');
        render();
        break;
      }

      case 'seller-order-tab': {
        state.sellerOrderTab = el.dataset.tab;
        render();
        break;
      }

      case 'order-advance': {
        const oid = Number(el.dataset.orderId);
        const status = el.dataset.status;
        await api.updateOrderStatus(oid, status);
        await refreshSellerData();
        showToast('Status pesanan diperbarui.', 'success');
        render();
        break;
      }

      case 'order-reject': {
        const oid = Number(el.dataset.orderId);
        const reason = document.getElementById(`rej-reason-${oid}`)?.value || '';
        if (!reason.trim()) {
          showToast('Isi alasan penolakan terlebih dahulu.', 'danger');
          document.getElementById(`rej-reason-${oid}`)?.focus();
          return;
        }
        await api.updateOrderStatus(oid, 'rejected', reason);
        await refreshSellerData();
        await refreshCatalog();
        showToast('Pesanan ditolak & stok dikembalikan otomatis.', 'amber');
        render();
        break;
      }

      case 'preview-proof': {
        const oid = Number(el.dataset.orderId);
        const o = state.sellerOrders.find((x) => Number(x.id) === oid);
        if (!o || !o.payment_proof_url) return;
        const html =
          o.payment_proof_url === 'sample-qris'
            ? renderProofSampleSvg(o.order_code, o.total_amount)
            : `<img src="${escapeHtml(o.payment_proof_url)}" alt="Bukti QRIS" style="max-height:70vh;border-radius:8px;" />`;
        state.lightbox = { title: `Bukti Transfer #${o.order_code}`, html };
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
        state.selectedAdminStoreId = null;
        render();
        break;
      }

      case 'admin-select-store': {
        state.selectedAdminStoreId = Number(el.dataset.storeId);
        render();
        break;
      }

      case 'admin-preview-qris': {
        const s = state.adminStores.find((x) => Number(x.id) === Number(el.dataset.storeId));
        if (!s) break;
        state.lightbox = {
          title: `QRIS Statis — ${s.name}`,
          html: `<div style="width:240px;">${renderQrisVisual(s)}</div>`,
        };
        render();
        break;
      }

      case 'admin-verify': {
        const sid = Number(el.dataset.storeId);
        const decision = el.dataset.decision;
        const note = document.getElementById('admin-reject-note')?.value || '';
        await api.verifyStore(sid, decision, note);
        await refreshAdminData();
        await refreshCatalog();
        state.selectedAdminStoreId = null;
        showToast(
          decision === 'approved'
            ? 'Toko disetujui & langsung aktif di katalog!'
            : 'Pengajuan toko ditolak dengan catatan.',
          decision === 'approved' ? 'success' : 'amber'
        );
        render();
        break;
      }

      case 'edit-category': {
        state.editingCategoryId = Number(el.dataset.categoryId);
        render();
        break;
      }

      case 'cancel-category-edit': {
        state.editingCategoryId = null;
        render();
        break;
      }

      case 'delete-category': {
        await api.deleteCategory(Number(el.dataset.categoryId));
        await refreshAdminData();
        showToast('Kategori dihapus.');
        render();
        break;
      }

      case 'toggle-user-status': {
        await api.toggleUserStatus(Number(el.dataset.userId));
        await refreshAdminData();
        showToast('Status pengguna diperbarui.', 'success');
        render();
        break;
      }

      // -------- UI SHOWCASE / LIGHTBOX --------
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
        await refreshCatalog();
        showToast('Database demo telah direset ke seed awal.', 'success');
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
    // Search bar
    if (form.dataset.action === 'search-form') {
      state.searchQuery = form.querySelector('[name="q"]')?.value || '';
      state.portal = 'customer';
      state.customerTab = 'catalog';
      await refreshCatalog();
      render();
      document.getElementById('katalog-menu')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Quick track hero
    if (form.dataset.action === 'quick-track') {
      const code = form.querySelector('[name="code"]')?.value || '';
      state.customerTab = 'track';
      state.trackError = '';
      try {
        state.trackedOrder = await api.trackOrder(code);
      } catch (err) {
        state.trackedOrder = null;
        state.trackError = err.message;
      }
      render();
      return;
    }

    // Track order full form
    if (form.id === 'track-order-form') {
      const code = form.querySelector('[name="code"]').value;
      const wa = form.querySelector('[name="wa"]').value;
      state.trackError = '';
      try {
        state.trackedOrder = await api.trackOrder(code, wa);
      } catch (err) {
        state.trackedOrder = null;
        state.trackError = err.message;
      }
      render();
      return;
    }

    // Checkout form
    if (form.id === 'checkout-form') {
      captureCheckoutDraft();
      const draft = state._checkoutDraft;
      if (draft.payment_method === 'qris' && !pendingProofFile && !state.simulateStockError) {
        showToast('Unggah screenshot bukti transfer QRIS (JPG/PNG maks 2MB).', 'danger');
        return;
      }
      const order = await api.createOrder({
        store_id: state.cart.store_id,
        buyer_name: draft.buyer_name,
        buyer_wa: draft.buyer_wa,
        delivery_method: draft.delivery_method,
        meetup_point: draft.meetup_point,
        payment_method: draft.payment_method,
        proofFile: pendingProofFile,
        items: state.cart.items,
        simulateStockConflict: state.simulateStockError,
      });
      pendingProofFile = null;
      state._checkoutDraft = null;
      state.simulateStockError = false;
      state.checkoutError = null;
      clearCart();
      state.lastOrder = order;
      state.customerTab = 'order-success';
      await refreshCatalog();
      showToast(`Pesanan #${order.order_code} berhasil dibuat!`, 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    // Seller Login
    if (form.id === 'seller-login-form') {
      const email = form.querySelector('[name="email"]').value;
      const password = form.querySelector('[name="password"]').value;
      const user = await api.login(email, password);
      state.user = user;
      saveSession();
      if (user.role === 'admin') {
        state.portal = 'admin';
        await refreshAdminData();
      } else {
        state.portal = 'seller';
        state.activeStoreId = null;
        await refreshSellerData();
      }
      showToast(`Selamat datang, ${user.name}!`, 'success');
      render();
      return;
    }

    // Seller Register
    if (form.id === 'seller-register-form') {
      const user = await api.register({
        name: form.querySelector('[name="name"]').value,
        email: form.querySelector('[name="email"]').value,
        phone_wa: form.querySelector('[name="phone_wa"]').value,
        password: form.querySelector('[name="password"]').value,
      });
      state.user = user;
      saveSession();
      state.portal = 'seller';
      state.sellerTab = 'stores';
      state.showStoreForm = true;
      await refreshSellerData();
      showToast('Akun penjual dibuat! Silakan ajukan toko pertamamu.', 'success');
      render();
      return;
    }

    // Seller Store Form
    if (form.id === 'seller-store-form') {
      const id = form.querySelector('[name="id"]').value || null;
      const permitFile = form.querySelector('[name="permit_doc"]').files[0] || null;
      const qrisFile = form.querySelector('[name="qris_image"]').files[0] || null;
      if (permitFile) {
        const v = validatePermitFile(permitFile, 5);
        if (!v.ok) return showToast(v.error, 'danger');
      }
      if (qrisFile) {
        const v = validateImageFile(qrisFile, 2);
        if (!v.ok) return showToast(v.error, 'danger');
      }
      await api.submitStore({
        id,
        owner_id: state.user.id,
        name: form.querySelector('[name="name"]').value,
        org_name: form.querySelector('[name="org_name"]').value,
        org_type: form.querySelector('[name="org_type"]').value,
        description: form.querySelector('[name="description"]').value,
        phone_wa: form.querySelector('[name="phone_wa"]').value,
        permitFile,
        qrisFile,
      });
      state.editingStoreId = null;
      state.showStoreForm = false;
      await refreshSellerData();
      showToast('Pengajuan toko berhasil dikirim ke Admin untuk verifikasi.', 'success');
      render();
      return;
    }

    // Seller Product Form
    if (form.id === 'seller-product-form') {
      const id = form.querySelector('[name="id"]').value || null;
      const imageFile = form.querySelector('[name="image"]').files[0] || null;
      if (imageFile) {
        const v = validateImageFile(imageFile, 2);
        if (!v.ok) return showToast(v.error, 'danger');
      }
      await api.saveProduct({
        id,
        store_id: state.activeStoreId,
        category_id: form.querySelector('[name="category_id"]').value,
        name: form.querySelector('[name="name"]').value,
        price: form.querySelector('[name="price"]').value,
        stock: form.querySelector('[name="stock"]').value,
        description: form.querySelector('[name="description"]').value,
        image_preset: form.querySelector('[name="image_preset"]').value,
        imageFile,
      });
      state.editingProductId = null;
      await refreshSellerData();
      await refreshCatalog();
      showToast(id ? 'Produk berhasil diperbarui.' : 'Produk baru ditambahkan.', 'success');
      render();
      return;
    }

    // Admin Add Category
    if (form.id === 'admin-category-form') {
      await api.createCategory(form.querySelector('[name="name"]').value);
      await refreshAdminData();
      showToast('Kategori baru ditambahkan.', 'success');
      render();
      return;
    }

    // Admin Edit Category
    if (form.dataset.action === 'save-category-edit') {
      await api.updateCategory(Number(form.dataset.categoryId), form.querySelector('[name="name"]').value);
      state.editingCategoryId = null;
      await refreshAdminData();
      showToast('Kategori diperbarui.', 'success');
      render();
      return;
    }
  } catch (err) {
    if (err.status === 409) {
      state.checkoutError = {
        title: err.conflictTitle || 'Stok tidak mencukupi saat checkout',
        message: err.message,
      };
      render();
    } else {
      showToast(err.message || 'Gagal memproses aksi.', 'danger');
    }
  }
}

async function handleChange(e) {
  const el = e.target;

  // Toggle simulasi stok conflict di checkout
  if (el.id === 'toggle-stock-conflict') {
    captureCheckoutDraft();
    state.simulateStockError = el.checked;
    return;
  }

  // Upload bukti QRIS pembeli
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

  // Seller file label updates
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

  // Seller active store switcher
  if (el.id === 'seller-store-select') {
    state.activeStoreId = Number(el.value);
    state.editingProductId = null;
    await refreshSellerData();
    render();
    return;
  }

  // Period filters
  if (el.id === 'seller-report-period') {
    state.sellerReportPeriod = el.value;
    await refreshSellerData();
    render();
    return;
  }
  if (el.id === 'admin-report-period') {
    state.adminReportPeriod = el.value;
    await refreshAdminData();
    render();
  }
}

/* ---------------- INIT ---------------- */
async function bootstrap() {
  const initialPortal = document.body.dataset.initialPortal || 'customer';
  state.portal = initialPortal;

  await refreshCatalog();
  if (initialPortal === 'seller' && state.user?.role === 'seller') {
    await refreshSellerData();
  } else if (initialPortal === 'admin') {
    await refreshAdminData();
  }

  document.addEventListener('click', handleClick);
  document.addEventListener('submit', handleSubmit);
  document.addEventListener('change', handleChange);

  render();
}

bootstrap();
