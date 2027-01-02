/**
 * Danusaurus — State Management Terpusat (selaras kolom db_danusaurus)
 */

const CART_KEY = 'danusaurus_cart_v2';
const SESSION_KEY = 'danusaurus_session_v2';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const state = {
  portal: 'customer', // 'customer' | 'seller' | 'admin'
  customerTab: 'catalog', // 'catalog' | 'stores' | 'track' | 'checkout' | 'order-success'
  sellerTab: 'toko',      // 'toko' | 'produk' | 'pesanan' | 'laporan'
  adminTab: 'verifikasi', // 'verifikasi' | 'pengguna' | 'laporan'

  // Session (seller atau admin; tanpa password)
  user: loadJson(SESSION_KEY, null),
  authMode: 'login',

  // Seller multi-toko
  activeTokoId: null,
  editingProdukId: null,
  editingTokoId: null,
  showTokoForm: false,
  sellerOrderTab: 'Menunggu Konfirmasi',

  // Admin
  selectedAdminTokoId: null,
  adminQueueFilter: 'Menunggu Verifikasi',

  // Customer filters & UI states
  searchQuery: '',
  selectedKategori: '', // '' | 'Makanan' | 'Minuman'
  selectedTokoId: '',
  isLoadingCatalog: false,
  checkoutError: null,
  simulateStockError: false,

  // Cart: 1 pesanan = 1 toko
  cart: loadJson(CART_KEY, { id_toko: null, nama_toko: '', kontak_toko: '', items: [] }),

  // Tracking & checkout confirmation
  lastPesanan: null,
  trackedPesanan: null,
  trackPrefillCode: '',
  trackPrefillWa: '',
  trackError: '',

  // Cached data dari VIEW & tabel
  katalog: { produk: [], toko: [], kategoriList: ['Makanan', 'Minuman'] },
  sellerTokoList: [],
  sellerProdukList: [],
  sellerPesananList: [],
  sellerRincianList: [],
  adminTokoList: [],
  adminPengguna: { admin: [], seller: [] },
  laporanTokoView: [],
  rincianPesananView: [],

  // Overlays
  activeProductModal: null,
  cartDrawerOpen: false,
  switchStoreConfirm: null,
  lightbox: null,
  mobileSidebarOpen: false,
  uiShowcaseOpen: false,
};

export function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

export function saveSession() {
  if (state.user) localStorage.setItem(SESSION_KEY, JSON.stringify(state.user));
  else localStorage.removeItem(SESSION_KEY);
}

export function getCartCount() {
  return state.cart.items.reduce((sum, i) => sum + Number(i.jumlah), 0);
}

export function getCartTotal() {
  return state.cart.items.reduce((sum, i) => sum + Number(i.harga_satuan) * Number(i.jumlah), 0);
}

export function clearCart() {
  state.cart = { id_toko: null, nama_toko: '', kontak_toko: '', items: [] };
  saveCart();
}
