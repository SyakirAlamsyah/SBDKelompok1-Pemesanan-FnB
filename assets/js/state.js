/**
 * Danusaurus — State Management Terpusat (Reactive Store + localStorage)
 */

const CART_KEY = 'danusaurus_cart_v1';
const SESSION_KEY = 'danusaurus_session_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const state = {
  // Portal aktif: 'customer' | 'seller' | 'admin'
  portal: 'customer',

  // Sub-tab per portal
  customerTab: 'catalog', // 'catalog' | 'stores' | 'track' | 'checkout' | 'order-success'
  sellerTab: 'stores',    // 'stores' | 'products' | 'orders' | 'report'
  adminTab: 'verify',     // 'verify' | 'governance' | 'reports'

  // Session (hanya untuk Seller & Admin; Pembeli TANPA akun)
  user: loadJson(SESSION_KEY, null),
  authMode: 'login', // 'login' | 'register'

  // Seller multi-store selection
  activeStoreId: null,
  editingProductId: null,
  editingStoreId: null,
  showStoreForm: false,
  sellerOrderTab: 'pending',
  sellerReportPeriod: '2026-12',

  // Admin selection
  selectedAdminStoreId: null,
  adminQueueFilter: 'pending',
  adminReportPeriod: '2026-12',
  editingCategoryId: null,

  // Customer filters & states
  searchQuery: '',
  selectedCategoryId: '',
  selectedStoreId: '',
  isLoadingCatalog: false,
  checkoutError: null,
  simulateStockError: false,

  // Cart (1 toko per checkout)
  cart: loadJson(CART_KEY, { store_id: null, store_name: '', items: [] }),

  // Order confirmation / tracking state
  lastOrder: null,
  trackedOrder: null,
  trackError: '',

  // Cached data from api.js
  catalog: { products: [], stores: [], categories: [] },
  sellerStores: [],
  sellerProducts: [],
  sellerOrders: [],
  adminStores: [],
  adminUsers: [],
  categories: [],

  // UI Overlays
  activeProductModal: null,
  cartDrawerOpen: false,
  switchStoreConfirm: null, // { product, qty }
  lightbox: null, // { title, html }
  mobileSidebarOpen: false,
  uiShowcaseOpen: false,
};

export function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

export function saveSession() {
  if (state.user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(state.user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function getCartCount() {
  return state.cart.items.reduce((sum, i) => sum + Number(i.qty), 0);
}

export function getCartTotal() {
  return state.cart.items.reduce((sum, i) => sum + Number(i.price) * Number(i.qty), 0);
}

export function clearCart() {
  state.cart = { store_id: null, store_name: '', items: [] };
  saveCart();
}
