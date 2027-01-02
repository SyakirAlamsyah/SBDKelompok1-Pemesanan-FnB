/**
 * Danusaurus — Utilities & Safe Visual Renderers (selaras ENUM db_danusaurus)
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return 'Rp' + num.toLocaleString('id-ID');
}

export function formatDateId(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(String(dateStr).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeSql(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function normalizeWa(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '6285211110001';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return '62' + digits;
}

export function buildWaLink(phone, message) {
  return `https://wa.me/${normalizeWa(phone)}?text=${encodeURIComponent(message || '')}`;
}

/** Pemetaan badge untuk ENUM toko.status_verifikasi */
export function statusVerifikasiMeta(status) {
  if (status === 'Disetujui') return { label: 'Disetujui', cls: 'badge--approved' };
  if (status === 'Menunggu Verifikasi') return { label: 'Menunggu Verifikasi', cls: 'badge--pending' };
  if (status === 'Ditolak') return { label: 'Ditolak', cls: 'badge--rejected' };
  return { label: status || '-', cls: 'badge--out' };
}

/** Pemetaan badge & langkah stepper untuk 6 nilai ENUM pesanan.status_pesanan */
export function statusPesananMeta(status) {
  const map = {
    'Menunggu Konfirmasi': { label: 'Menunggu Konfirmasi', cls: 'badge--pending', step: 1 },
    'Diproses':            { label: 'Diproses',            cls: 'badge--info',     step: 2 },
    'Siap Meet-up':        { label: 'Siap Meet-up',        cls: 'badge--approved', step: 3 },
    'Dalam Pengiriman':    { label: 'Dalam Pengiriman',    cls: 'badge--approved', step: 3 },
    'Selesai':             { label: 'Selesai',             cls: 'badge--approved', step: 4 },
    'Dibatalkan':          { label: 'Dibatalkan',          cls: 'badge--rejected', step: 0 },
  };
  return map[status] || { label: status || '-', cls: 'badge--out', step: 0 };
}

/** Pemetaan badge untuk ENUM produk.status_produk */
export function statusProdukMeta(status, stok) {
  if (status === 'Nonaktif') return { label: 'Nonaktif', cls: 'badge--out' };
  if (Number(stok) <= 0) return { label: 'Stok Habis', cls: 'badge--rejected' };
  return { label: 'Aktif', cls: 'badge--approved' };
}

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

export function validatePermitFile(file, maxMB = 5) {
  if (!file) return { ok: false, error: 'File surat izin wajib diunggah.' };
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  if (!allowed.includes(file.type)) {
    return { ok: false, error: 'Format surat harus PDF, JPG, atau PNG.' };
  }
  if (file.size > maxMB * 1024 * 1024) {
    return { ok: false, error: `Ukuran dokumen maksimal ${maxMB}MB.` };
  }
  return { ok: true };
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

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

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback */ }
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

/** Resolve preset ilustrasi 4:3 dari nama file `foto_produk` (02_seed.sql) atau upload data URL */
export function renderProductVisual(product, altText) {
  const src = String(product?.foto_produk || '');
  if (src.startsWith('data:') || src.startsWith('http')) {
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(altText || product.nama_produk)}" loading="lazy" />`;
  }

  const lower = src.toLowerCase() + ' ' + String(product?.nama_produk || '').toLowerCase();
  let preset = 'snack';
  if (lower.includes('risol')) preset = 'risol';
  else if (lower.includes('teh')) preset = 'tea';
  else if (lower.includes('nasi')) preset = 'katsu';
  else if (lower.includes('pudding')) preset = 'pudding';
  else if (lower.includes('kopi')) preset = 'coffee';
  else if (lower.includes('croissant')) preset = 'bread';
  else if (lower.includes('matcha')) preset = 'matcha';
  else if (lower.includes('walik') || lower.includes('tahu')) preset = 'tahu';

  const styles = {
    risol: {
      bg: '#F7EFE2', accent: '#B45309', tag: 'RISOL MAYO',
      shape: `
        <rect x="78" y="114" width="244" height="106" rx="18" fill="#FFFFFF" stroke="#DFD6C5" stroke-width="3"/>
        <rect x="100" y="132" width="90" height="32" rx="16" fill="#D9913B" transform="rotate(-4 145 148)"/>
        <rect x="196" y="134" width="94" height="32" rx="16" fill="#CA822D" transform="rotate(3 243 150)"/>
        <rect x="116" y="170" width="94" height="32" rx="16" fill="#C97C26" transform="rotate(2 163 186)"/>
        <rect x="208" y="170" width="84" height="32" rx="16" fill="#E19B45" transform="rotate(-3 250 186)"/>
        <circle cx="96" cy="186" r="14" fill="#B91C1C"/>
      `,
    },
    tea: {
      bg: '#ECF3EC', accent: '#145320', tag: 'ES TEH MANIS',
      shape: `
        <path d="M156 96 L244 96 L232 224 L168 224 Z" fill="#FFFFFF" stroke="#CBD8CD" stroke-width="3"/>
        <path d="M162 126 L238 126 L228 218 L172 218 Z" fill="#C46A1A" opacity="0.88"/>
        <rect x="175" y="136" width="22" height="20" rx="4" fill="#FFFFFF" opacity="0.52" transform="rotate(-10 186 146)"/>
        <rect x="202" y="150" width="20" height="18" rx="4" fill="#FFFFFF" opacity="0.52" transform="rotate(12 212 159)"/>
        <circle cx="232" cy="112" r="18" fill="#FACC15"/>
        <path d="M148 118 Q130 96 156 92 Q166 106 148 118Z" fill="#15803D"/>
      `,
    },
    katsu: {
      bg: '#F4EDE0', accent: '#15803D', tag: 'NASI BAKAR',
      shape: `
        <ellipse cx="200" cy="176" rx="116" ry="70" fill="#FFFFFF" stroke="#DDD6C7" stroke-width="3"/>
        <path d="M112 182 Q200 112 288 182 Q200 228 112 182Z" fill="#145320"/>
        <path d="M126 178 Q200 124 274 178" stroke="#22C55E" stroke-width="4" fill="none" opacity="0.55"/>
        <ellipse cx="200" cy="172" rx="54" ry="26" fill="#FAF6EC"/>
        <ellipse cx="200" cy="170" rx="28" ry="12" fill="#B45309"/>
        <circle cx="192" cy="166" r="4" fill="#DC2626"/>
        <circle cx="212" cy="174" r="3" fill="#15803D"/>
      `,
    },
    pudding: {
      bg: '#F3EAE2', accent: '#6B3E26', tag: 'PUDDING COKLAT',
      shape: `
        <ellipse cx="200" cy="204" rx="88" ry="22" fill="#FFFFFF" stroke="#DFD6C7" stroke-width="3"/>
        <path d="M146 198 L162 124 Q200 112 238 124 L254 198 Z" fill="#5A3320"/>
        <path d="M162 124 Q200 112 238 124 L232 146 Q200 156 168 146 Z" fill="#FBF5E9"/>
        <circle cx="200" cy="112" r="10" fill="#B91C1C"/>
      `,
    },
    coffee: {
      bg: '#EFE7DC', accent: '#5C3A21', tag: 'KOPI SUSU AREN',
      shape: `
        <path d="M150 96 L250 96 L236 226 L164 226 Z" fill="#FFFFFF" stroke="#D5C8B8" stroke-width="3"/>
        <path d="M158 134 L242 134 L232 220 L168 220 Z" fill="#B78356"/>
        <path d="M161 176 L239 176 L232 220 L168 220 Z" fill="#5D371E"/>
        <rect x="172" y="142" width="22" height="20" rx="5" fill="#FFFFFF" opacity="0.55" transform="rotate(-12 183 152)"/>
        <ellipse cx="200" cy="96" rx="54" ry="12" fill="#FFFFFF" stroke="#D5C8B8" stroke-width="3"/>
        <rect x="196" y="48" width="9" height="84" rx="4" fill="#145320" transform="rotate(8 200 90)"/>
      `,
    },
    bread: {
      bg: '#F8F0E3', accent: '#845309', tag: 'CROISSANT',
      shape: `
        <ellipse cx="200" cy="182" rx="112" ry="52" fill="#FFFFFF" stroke="#E0D6C4" stroke-width="3"/>
        <path d="M118 182 Q132 118 200 116 Q268 118 282 182 Q242 198 200 186 Q158 198 118 182Z" fill="#C4792B"/>
        <path d="M164 126 Q156 160 162 188 M200 118 L200 184 M236 126 Q244 160 238 188" stroke="#8C4E12" stroke-width="3.5" fill="none" opacity="0.6"/>
        <ellipse cx="200" cy="176" rx="28" ry="8" fill="#4A2713" opacity="0.75"/>
      `,
    },
    matcha: {
      bg: '#E8F2E8', accent: '#145320', tag: 'MATCHA LATTE',
      shape: `
        <path d="M150 96 L250 96 L236 226 L164 226 Z" fill="#FFFFFF" stroke="#C5D8C6" stroke-width="3"/>
        <path d="M158 134 L242 134 L232 220 L168 220 Z" fill="#F4F6F0"/>
        <path d="M158 134 L242 134 L238 176 L162 176 Z" fill="#4F8A47"/>
        <rect x="196" y="48" width="9" height="84" rx="4" fill="#145320" transform="rotate(-7 200 90)"/>
        <ellipse cx="200" cy="96" rx="54" ry="12" fill="#FFFFFF" stroke="#C5D8C6" stroke-width="3"/>
      `,
    },
    tahu: {
      bg: '#F7F0E4', accent: '#845309', tag: 'TAHU WALIK',
      shape: `
        <rect x="82" y="116" width="236" height="104" rx="16" fill="#FFFFFF" stroke="#DFD6C5" stroke-width="3"/>
        <polygon points="116,196 150,130 184,196" fill="#C97C29"/>
        <polygon points="168,196 202,126 236,196" fill="#D98B2B"/>
        <polygon points="220,196 254,132 288,196" fill="#B96A1E"/>
        <circle cx="150" cy="176" r="5" fill="#B91C1C"/>
        <circle cx="202" cy="174" r="5" fill="#15803D"/>
      `,
    },
    snack: {
      bg: '#F5F2EA', accent: '#845309', tag: 'MENU DANUS',
      shape: `
        <rect x="86" y="114" width="228" height="106" rx="16" fill="#FFFFFF" stroke="#DED6C7" stroke-width="3"/>
        <circle cx="148" cy="166" r="34" fill="#E39D3E"/>
        <circle cx="148" cy="166" r="14" fill="#F5F2EA"/>
        <polygon points="212,200 250,128 288,200" fill="#D98B2B"/>
      `,
    },
  };

  const s = styles[preset] || styles.snack;
  return `
    <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(altText || product?.nama_produk || 'Menu')}">
      <rect width="400" height="300" fill="${s.bg}"/>
      <circle cx="340" cy="48" r="78" fill="${s.accent}" opacity="0.06"/>
      ${s.shape}
      <rect x="18" y="252" width="128" height="28" rx="6" fill="#16241C" opacity="0.82"/>
      <text x="82" y="270" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="700" fill="#FFFFFF" letter-spacing="0.8">${s.tag}</text>
    </svg>
  `;
}

export function renderQrisVisual(toko, amountText = '') {
  if (toko?.qris_image_url && (toko.qris_image_url.startsWith('data:') || toko.qris_image_url.startsWith('http'))) {
    return `<img src="${escapeHtml(toko.qris_image_url)}" alt="QRIS ${escapeHtml(toko.nama_toko)}" style="width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:6px;" />`;
  }
  const seed = String(toko?.nama_toko || 'DANUSAURUS');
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
      <text x="67" y="21" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="800" fill="#FFFFFF" letter-spacing="1">QRIS OPSIONAL</text>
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

export function renderProofSampleSvg(kodePesanan, totalHarga) {
  return `
    <svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bukti transfer ${escapeHtml(kodePesanan)}">
      <rect width="320" height="240" fill="#EEF4F0"/>
      <rect x="34" y="18" width="252" height="204" rx="12" fill="#FFFFFF" stroke="#CFD9D2" stroke-width="2"/>
      <rect x="34" y="18" width="252" height="44" rx="12" fill="#15803D"/>
      <rect x="34" y="48" width="252" height="14" fill="#15803D"/>
      <text x="160" y="45" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12.5" font-weight="700" fill="#FFFFFF">BUKTI QRIS (OPSIONAL)</text>
      <text x="160" y="96" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="22" font-weight="700" fill="#145320">${escapeHtml(formatRupiah(totalHarga))}</text>
      <text x="160" y="118" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" fill="#4E5D55">Ref: ${escapeHtml(kodePesanan)}</text>
      <line x1="58" y1="138" x2="262" y2="138" stroke="#E2E6E2" stroke-dasharray="4 4"/>
      <text x="60" y="162" font-family="DM Sans, sans-serif" font-size="10.5" fill="#4E5D55">Status</text>
      <text x="260" y="162" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="700" fill="#15803D">TERVERIFIKASI</text>
      <text x="60" y="186" font-family="DM Sans, sans-serif" font-size="10.5" fill="#4E5D55">Kolom Migrasi</text>
      <text x="260" y="186" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="#16241C">bukti_qris_url</text>
    </svg>
  `;
}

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

export function iconWa(size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>`;
}

export function iconSearch() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
}
