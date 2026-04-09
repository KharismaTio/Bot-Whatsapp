const moment = require('moment');
moment.locale('id');

// Mapping kategori ke emoji
const KATEGORI_MAP = {
  makan: '🍔',
  transport: '🚗',
  belanja: '🛒',
  kesehatan: '💊',
  hiburan: '🎮',
  pulsa: '📱',
  internet: '📱',
  rumah: '🏠',
  pendidikan: '📚',
  kerja: '💼',
  lainnya: '🔧',
};

// Daftar kategori yang valid
const VALID_CATEGORIES = Object.keys(KATEGORI_MAP);

/**
 * Format angka ke format Rupiah
 * @param {number} amount
 * @returns {string} e.g. "Rp 50.000"
 */
function formatRupiah(amount) {
  const num = Math.abs(Number(amount));
  if (isNaN(num)) return 'Rp 0';
  return 'Rp ' + num.toLocaleString('id-ID');
}

/**
 * Format tanggal ke format Indonesia
 * @param {string|Date} date
 * @returns {string} e.g. "09 April 2026"
 */
function formatDate(date) {
  return moment(date).format('DD MMMM YYYY');
}

/**
 * Format tanggal + waktu
 * @param {string|Date} date
 * @returns {string} e.g. "09 April 2026, 14:30"
 */
function formatDateTime(date) {
  return moment(date).format('DD MMMM YYYY, HH:mm');
}

/**
 * Dapatkan emoji berdasarkan kategori
 * @param {string} category
 * @returns {string}
 */
function getEmoji(category) {
  const key = category?.toLowerCase().trim();
  return KATEGORI_MAP[key] || '🔧';
}

/**
 * Normalisasi nama kategori
 * @param {string} category
 * @returns {string}
 */
function normalizeCategory(category) {
  const key = category?.toLowerCase().trim();
  if (VALID_CATEGORIES.includes(key)) return key;
  // Coba cari partial match
  const match = VALID_CATEGORIES.find(c => c.startsWith(key));
  return match || 'lainnya';
}

/**
 * Parse angka dari string (support format 50.000, 50000, 50k, 50rb)
 * @param {string} str
 * @returns {number|null}
 */
function parseAmount(str) {
  if (!str) return null;
  let cleaned = str.replace(/[rp\s.]/gi, '');
  // Support 50k, 50rb
  if (/\d+k$/i.test(cleaned)) {
    cleaned = cleaned.replace(/k$/i, '000');
  }
  if (/\d+rb$/i.test(cleaned)) {
    cleaned = cleaned.replace(/rb$/i, '000');
  }
  if (/\d+jt$/i.test(cleaned)) {
    cleaned = cleaned.replace(/jt$/i, '000000');
  }
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? null : num;
}

/**
 * Generate separator line
 * @param {number} length
 * @returns {string}
 */
function separator(length = 30) {
  return '─'.repeat(length);
}

module.exports = {
  KATEGORI_MAP,
  VALID_CATEGORIES,
  formatRupiah,
  formatDate,
  formatDateTime,
  getEmoji,
  normalizeCategory,
  parseAmount,
  separator,
};
