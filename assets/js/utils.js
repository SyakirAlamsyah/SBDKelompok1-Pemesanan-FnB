/**
 * Danusaurus — Utilities & Safe Visual Renderers
 * Mencakup format Rupiah, builder link wa.me, validasi file upload,
 * escaping HTML, toast feedback, dan ilustrasi 4:3 kuliner & QRIS offline-safe.
 */

/** Escape string sebelum disisipkan ke innerHTML untuk mencegah XSS */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Format angka ke Rupiah Indonesia: 18000 -> "Rp18.000" */
export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return 'Rp' + num.toLocaleString('id-ID');
}

/** Format tanggal ringkas Indonesia */
export function formatDateId(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Normalisasi nomor WhatsApp ke format internasional 62xxxx untuk wa.me */
export function normalizeWa(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '6281200000000';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return '62' + digits;
}

/** Buat URL wa.me terformat dengan pesan otomatis */
export function buildWaLink(phone, message) {
  const num = normalizeWa(phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(message || '')}`;
}

/** Label status toko */
export function storeStatusMeta(status) {
  const map = {
    approved: { label: 'Disetujui', cls: 'badge--approved' },
    pending: { label: 'Menunggu Verifikasi', cls: 'badge--pending' },
    rejected: { label: 'Ditolak', cls: 'badge--rejected' },
  };
  return map[status] || { label: status, cls: 'badge--out' };
}

/** Label status pesanan */
export function orderStatusMeta(status) {
  const map = {
    pending: { label: 'Menunggu Konfirmasi', cls: 'badge--pending', step: 1 },
    processing: { label: 'Diproses', cls: 'badge--info', step: 2 },
    ready: { label: 'Siap Meet-up / Delivery', cls: 'badge--approved', step: 3 },
    completed: { label: 'Selesai', cls: 'badge--approved', step: 4 },
    rejected: { label: 'Ditolak', cls: 'badge--rejected', step: 0 },
  };
  return map[status] || { label: status, cls: 'badge--out', step: 0 };
}

/** Label metode bayar toko */
export function storePaymentLabel(store) {
  return store && store.qris_image_url ? 'COD & QRIS' : 'Khusus COD';
}

/** Validasi file gambar upload (JPG/PNG, max size MB) */
export function validateImageFile(file, maxMB = 2) {
  if (!file) return { ok: false, error: 'Tidak ada file dipilih.' };
  const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: 'Format file harus JPG atau PNG.' };
  }
  if (file.size > maxMB * 1024 * 1024) {
    return { ok: false, error: `Ukuran file maksimal ${maxMB}MB.` };
  }
  return { ok: true };
}

/** Validasi surat rekomendasi (PDF/JPG/PNG, max size MB) */
export function validatePermitFile(file, maxMB = 5) {
  if (!file) return { ok: false, error: 'Dokumen surat rekomendasi wajib diunggah.' };
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: 'Format surat harus PDF, JPG, atau PNG.' };
  }
  if (file.size > maxMB * 1024 * 1024) {
    return { ok: false, error: `Ukuran dokumen maksimal ${maxMB}MB.` };
  }
  return { ok: true };
}

/** Baca File ke Data URL (untuk preview instan & fallback localStorage) */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

/** Toast feedback non-blocking */
export function showToast(message, variant = 'default') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast ${variant !== 'default' ? `toast--${variant}` : ''}`;
  el.setAttribute('role', 'status');
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 3200);
}

/** Salin teks ke clipboard dengan fallback */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback below */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

/**
 * Render visual 4:3 produk — memakai foto upload jika ada,
 * atau ilustrasi vektor editorial hangat offline-safe jika memakai preset key.
 */
export function renderProductVisual(product, altText) {
  const src = product?.image_url || '';
  if (src && (src.startsWith('data:') || src.startsWith('http') || src.startsWith('/') || src.startsWith('.'))) {
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(altText || product.name)}" loading="lazy" />`;
  }

  // Preset ilustrasi SVG kuliner 4:3 (tanpa dependensi eksternal)
  const preset = src || 'katsu';
  const styles = {
    katsu: {
      bg: '#F4EDE0', accent: '#15803D', dish: '#C77A28', dish2: '#E4B169', tag: 'NASI KATSU',
      shape: `
        <ellipse cx="200" cy="176" rx="116" ry="70" fill="#FFFFFF" stroke="#DDD6C7" stroke-width="3"/>
        <ellipse cx="200" cy="172" rx="92" ry="54" fill="#FAF8F3"/>
        <circle cx="154" cy="168" r="36" fill="#FFFFFF" stroke="#E8E3D8" stroke-width="2"/>
        <circle cx="145" cy="158" r="3" fill="#2A382F" opacity="0.5"/>
        <circle cx="163" cy="174" r="2.5" fill="#2A382F" opacity="0.5"/>
        <rect x="190" y="138" width="76" height="44" rx="14" fill="#C97C29"/>
        <path d="M196 160h64M212 138v44M230 138v44M248 138v44" stroke="#9B5614" stroke-width="2.5" opacity="0.5"/>
        <ellipse cx="228" cy="134" rx="22" ry="9" fill="#DC2626" opacity="0.88"/>
        <circle cx="222" cy="133" r="3" fill="#FEF08A"/>
        <circle cx="235" cy="136" r="3.5" fill="#86EFAC"/>
        <ellipse cx="195" cy="196" rx="26" ry="11" fill="#15803D" opacity="0.85"/>
        <ellipse cx="215" cy="200" rx="20" ry="8" fill="#22C55E" opacity="0.7"/>
      `,
    },
    risol: {
      bg: '#F7EFE2', accent: '#B45309', dish: '#D9913B', dish2: '#F6E3B4', tag: 'RISOL MAYO',
      shape: `
        <rect x="78" y="114" width="244" height="106" rx="18" fill="#FFFFFF" stroke="#DFD6C5" stroke-width="3"/>
        <rect x="100" y="132" width="90" height="32" rx="16" fill="#D9913B" transform="rotate(-4 145 148)"/>
        <rect x="108" y="138" width="74" height="10" rx="5" fill="#F0BC6B" opacity="0.65" transform="rotate(-4 145 148)"/>
        <rect x="196" y="134" width="94" height="32" rx="16" fill="#CA822D" transform="rotate(3 243 150)"/>
        <rect x="206" y="140" width="74" height="10" rx="5" fill="#F0BC6B" opacity="0.65" transform="rotate(3 243 150)"/>
        <rect x="116" y="170" width="94" height="32" rx="16" fill="#C97C26" transform="rotate(2 163 186)"/>
        <rect x="208" y="170" width="84" height="32" rx="16" fill="#E19B45" transform="rotate(-3 250 186)"/>
        <circle cx="96" cy="186" r="14" fill="#B91C1C"/>
        <circle cx="96" cy="186" r="7" fill="#EF4444" opacity="0.6"/>
      `,
    },
    coffee: {
      bg: '#EFE7DC', accent: '#5C3A21', dish: '#6F4324', dish2: '#C5976E', tag: 'ES KOPI SUSU',
      shape: `
        <path d="M150 96 L250 96 L236 226 L164 226 Z" fill="#FFFFFF" stroke="#D5C8B8" stroke-width="3"/>
        <path d="M158 134 L242 134 L232 220 L168 220 Z" fill="#B78356"/>
        <path d="M161 174 L239 174 L232 220 L168 220 Z" fill="#5D371E"/>
        <rect x="172" y="142" width="22" height="20" rx="5" fill="#FFFFFF" opacity="0.55" transform="rotate(-12 183 152)"/>
        <rect x="204" y="148" width="20" height="18" rx="5" fill="#FFFFFF" opacity="0.55" transform="rotate(14 214 157)"/>
        <ellipse cx="200" cy="96" rx="54" ry="12" fill="#FFFFFF" stroke="#D5C8B8" stroke-width="3"/>
        <rect x="196" y="48" width="9" height="84" rx="4" fill="#145320" transform="rotate(8 200 90)"/>
        <circle cx="200" cy="196" r="14" fill="#E6F4EB" opacity="0.88"/>
      `,
    },
    tea: {
      bg: '#ECF3EC', accent: '#145320', dish: '#B45309', dish2: '#D97706', tag: 'ES TEH MANIS',
      shape: `
        <path d="M156 96 L244 96 L232 224 L168 224 Z" fill="#FFFFFF" stroke="#CBD8CD" stroke-width="3"/>
        <path d="M162 126 L238 126 L228 218 L172 218 Z" fill="#C46A1A" opacity="0.88"/>
        <rect x="175" y="136" width="22" height="20" rx="4" fill="#FFFFFF" opacity="0.5" transform="rotate(-10 186 146)"/>
        <rect x="202" y="150" width="20" height="18" rx="4" fill="#FFFFFF" opacity="0.5" transform="rotate(12 212 159)"/>
        <circle cx="232" cy="112" r="18" fill="#FACC15"/>
        <circle cx="232" cy="112" r="12" fill="#FEF08A"/>
        <path d="M148 118 Q130 96 156 92 Q166 106 148 118Z" fill="#15803D"/>
      `,
    },
    paket: {
      bg: '#E8F2EB', accent: '#145320', dish: '#B45309', dish2: '#15803D', tag: 'PAKET HEMAT',
      shape: `
        <rect x="74" y="106" width="166" height="122" rx="14" fill="#FFFFFF" stroke="#C8DACB" stroke-width="3"/>
        <rect x="88" y="120" width="66" height="94" rx="8" fill="#F5F3EE"/>
        <rect x="164" y="120" width="62" height="44" rx="8" fill="#C97C29"/>
        <rect x="164" y="172" width="62" height="42" rx="8" fill="#15803D" opacity="0.85"/>
        <circle cx="121" cy="166" r="24" fill="#FFFFFF" stroke="#DED7C8" stroke-width="2"/>
        <path d="M262 110 L322 110 L314 226 L270 226 Z" fill="#FFFFFF" stroke="#C8DACB" stroke-width="3"/>
        <path d="M267 142 L317 142 L311 220 L273 220 Z" fill="#C46A1A" opacity="0.88"/>
        <rect x="288" y="72" width="8" height="68" rx="4" fill="#145320"/>
      `,
    },
    bento: {
      bg: '#F3EEE7', accent: '#16241C', dish: '#845309', dish2: '#15803D', tag: 'BENTO BOX',
      shape: `
        <rect x="86" y="100" width="228" height="132" rx="16" fill="#233329"/>
        <rect x="102" y="116" width="94" height="100" rx="8" fill="#FFFFFF"/>
        <circle cx="149" cy="166" r="10" fill="#B91C1C"/>
        <rect x="206" y="116" width="92" height="46" rx="8" fill="#D9822B"/>
        <rect x="206" y="170" width="44" height="46" rx="8" fill="#15803D"/>
        <rect x="256" y="170" width="42" height="46" rx="8" fill="#F6C453"/>
      `,
    },
    bread: {
      bg: '#F8F0E3', accent: '#845309', dish: '#B8722B', dish2: '#E4A85B', tag: 'ROTI BAKAR',
      shape: `
        <ellipse cx="200" cy="176" rx="112" ry="62" fill="#FFFFFF" stroke="#E0D6C4" stroke-width="3"/>
        <path d="M126 168 Q126 116 200 116 Q274 116 274 168 L266 196 Q200 208 134 196 Z" fill="#C4792B"/>
        <path d="M144 162 Q144 128 200 128 Q256 128 256 162" stroke="#EAB873" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M168 128 L158 176 M200 124 L200 178 M232 128 L242 176" stroke="#8C4E12" stroke-width="3.5" opacity="0.55"/>
        <rect x="160" y="168" width="80" height="10" rx="5" fill="#4A2713" opacity="0.8"/>
      `,
    },
    snack: {
      bg: '#F5F2EA', accent: '#845309', dish: '#A16207', dish2: '#EAB308', tag: 'SNACK BOX',
      shape: `
        <rect x="86" y="114" width="228" height="106" rx="16" fill="#FFFFFF" stroke="#DED6C7" stroke-width="3"/>
        <circle cx="148" cy="166" r="34" fill="#E39D3E"/>
        <circle cx="148" cy="166" r="24" fill="#C4721E"/>
        <circle cx="148" cy="166" r="10" fill="#F5F2EA"/>
        <polygon points="212,200 250,128 288,200" fill="#D98B2B"/>
        <polygon points="228,194 250,148 272,194" fill="#F4C77B"/>
        <circle cx="250" cy="182" r="5" fill="#15803D"/>
      `,
    },
  };

  const s = styles[preset] || styles.katsu;
  return `
    <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(altText || product.name)}">
      <rect width="400" height="300" fill="${s.bg}"/>
      <circle cx="340" cy="48" r="78" fill="${s.accent}" opacity="0.06"/>
      <circle cx="52" cy="264" r="64" fill="${s.dish}" opacity="0.08"/>
      ${s.shape}
      <rect x="18" y="252" width="110" height="28" rx="6" fill="#16241C" opacity="0.82"/>
      <text x="73" y="270" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF" letter-spacing="0.8">${s.tag}</text>
    </svg>
  `;
}

/** Generate ilustrasi QRIS SVG yang bersih & meyakinkan (atau tampilkan file upload toko) */
export function renderQrisVisual(store, amountText = '') {
  if (store?.qris_image_url && (store.qris_image_url.startsWith('data:') || store.qris_image_url.startsWith('http'))) {
    return `<img src="${escapeHtml(store.qris_image_url)}" alt="QRIS ${escapeHtml(store.name)}" style="width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:6px;" />`;
  }
  const seed = String(store?.name || 'DANUSAURUS');
  let cells = '';
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const inCorner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
      if (inCorner) continue;
      const hash = (seed.charCodeAt((r * 11 + c) % seed.length) + r * 7 + c * 13) % 3;
      if (hash !== 0) {
        cells += `<rect x="${12 + c * 10}" y="${32 + r * 10}" width="8" height="8" rx="1" fill="#16241C"/>`;
      }
    }
  }
  return `
    <svg viewBox="0 0 134 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QRIS ${escapeHtml(seed)}">
      <rect width="134" height="156" rx="8" fill="#FFFFFF"/>
      <rect x="8" y="8" width="118" height="18" rx="4" fill="#145320"/>
      <text x="67" y="21" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="800" fill="#FFFFFF" letter-spacing="1">QRIS KAMPUS</text>
      <rect x="12" y="32" width="28" height="28" rx="3" fill="none" stroke="#16241C" stroke-width="4"/>
      <rect x="20" y="40" width="12" height="12" fill="#16241C"/>
      <rect x="94" y="32" width="28" height="28" rx="3" fill="none" stroke="#16241C" stroke-width="4"/>
      <rect x="102" y="40" width="12" height="12" fill="#16241C"/>
      <rect x="12" y="114" width="28" height="28" rx="3" fill="none" stroke="#16241C" stroke-width="4"/>
      <rect x="20" y="122" width="12" height="12" fill="#16241C"/>
      ${cells}
      ${amountText ? `<text x="67" y="150" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700" fill="#145320">${escapeHtml(amountText)}</text>` : ''}
    </svg>
  `;
}

/** Generate ilustrasi bukti transfer QRIS pembeli (untuk data seed) */
export function renderProofSampleSvg(orderCode, amount) {
  return `
    <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bukti transfer ${escapeHtml(orderCode)}">
      <rect width="320" height="240" fill="#EEF4F0"/>
      <rect x="34" y="18" width="252" height="204" rx="12" fill="#FFFFFF" stroke="#CFD9D2" stroke-width="2"/>
      <rect x="34" y="18" width="252" height="44" rx="12" fill="#15803D"/>
      <rect x="34" y="48" width="252" height="14" fill="#15803D"/>
      <text x="160" y="45" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">TRANSFER QRIS BERHASIL</text>
      <text x="160" y="96" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="22" font-weight="700" fill="#145320">${escapeHtml(formatRupiah(amount))}</text>
      <text x="160" y="118" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" fill="#4E5D55">Ref: ${escapeHtml(orderCode)}</text>
      <line x1="58" y1="138" x2="262" y2="138" stroke="#E2E6E2" stroke-dasharray="4 4"/>
      <text x="60" y="160" font-family="DM Sans, sans-serif" font-size="10.5" fill="#4E5D55">Status</text>
      <text x="260" y="160" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="700" fill="#15803D">TERVERIFIKASI BANK</text>
      <text x="60" y="182" font-family="DM Sans, sans-serif" font-size="10.5" fill="#4E5D55">Metode</text>
      <text x="260" y="182" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="600" fill="#16241C">QRIS Statis Kampus</text>
      <text x="60" y="204" font-family="DM Sans, sans-serif" font-size="10.5" fill="#4E5D55">Tanggal</text>
      <text x="260" y="204" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#16241C">31 Des 2026</text>
    </svg>
  `;
}

/** Generate ikon brand Danusaurus (dino-leaf minimal) */
export function renderBrandLogo(solid = false) {
  return `
    <span class="brand-icon ${solid ? 'brand-icon--solid' : ''}" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3c4.5 0 7.5 3.2 7.5 7.5 0 5.2-4 9.5-9.5 10.5C6.5 18 5 14.5 5 10.5 5 6.2 8 3 12 3Z"/>
        <path d="M9.5 14.5c2-2.2 4.5-4.3 7-5.5"/>
      </svg>
    </span>
  `;
}

/** Ikon WhatsApp inline */
export function iconWa(size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>`;
}

/** Ikon pencarian */
export function iconSearch() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
}
