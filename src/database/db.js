const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Buat folder data jika belum ada
const dataDir = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'expenses.db');
const db = new Database(dbPath);

// Enable WAL mode untuk performa lebih baik
db.pragma('journal_mode = WAL');

// ==================== CREATE TABLES ====================

db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL,
    amount INTEGER NOT NULL,
    category TEXT NOT NULL DEFAULT 'lainnya',
    description TEXT DEFAULT '',
    store_name TEXT DEFAULT '',
    created_at DATETIME DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS pending_receipts (
    phone TEXT PRIMARY KEY,
    amount INTEGER NOT NULL,
    category TEXT NOT NULL DEFAULT 'belanja',
    description TEXT DEFAULT '',
    store_name TEXT DEFAULT '',
    items TEXT DEFAULT '',
    created_at DATETIME DEFAULT (datetime('now', 'localtime'))
  );

  CREATE INDEX IF NOT EXISTS idx_expenses_phone ON expenses(phone);
  CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses(created_at);
`);

// ==================== EXPENSE FUNCTIONS ====================

/**
 * Tambah pengeluaran baru
 */
function addExpense(phone, amount, category, description = '', storeName = '') {
  const stmt = db.prepare(`
    INSERT INTO expenses (phone, amount, category, description, store_name)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(phone, amount, category, description, storeName);
  return result.lastInsertRowid;
}

/**
 * Hapus pengeluaran berdasarkan ID + phone (keamanan)
 */
function deleteExpense(id, phone) {
  const stmt = db.prepare('DELETE FROM expenses WHERE id = ? AND phone = ?');
  const result = stmt.run(id, phone);
  return result.changes > 0;
}

/**
 * Ambil pengeluaran berdasarkan rentang waktu
 * @param {string} phone
 * @param {string} startDate - format: 'YYYY-MM-DD'
 * @param {string} endDate - format: 'YYYY-MM-DD'
 */
function getExpensesByRange(phone, startDate, endDate) {
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE phone = ? 
      AND date(created_at) >= date(?) 
      AND date(created_at) <= date(?)
    ORDER BY created_at DESC
  `);
  return stmt.all(phone, startDate, endDate);
}

/**
 * Ambil total pengeluaran berdasarkan rentang waktu
 */
function getTotalByRange(phone, startDate, endDate) {
  const stmt = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count
    FROM expenses 
    WHERE phone = ? 
      AND date(created_at) >= date(?) 
      AND date(created_at) <= date(?)
  `);
  return stmt.get(phone, startDate, endDate);
}

/**
 * Ambil ringkasan per kategori dalam rentang waktu
 */
function getExpensesByCategory(phone, startDate, endDate) {
  const stmt = db.prepare(`
    SELECT category, SUM(amount) as total, COUNT(*) as count
    FROM expenses
    WHERE phone = ?
      AND date(created_at) >= date(?)
      AND date(created_at) <= date(?)
    GROUP BY category
    ORDER BY total DESC
  `);
  return stmt.all(phone, startDate, endDate);
}

/**
 * Ambil N pengeluaran terakhir
 */
function getRecentExpenses(phone, limit = 10) {
  const stmt = db.prepare(`
    SELECT * FROM expenses 
    WHERE phone = ? 
    ORDER BY created_at DESC 
    LIMIT ?
  `);
  return stmt.all(phone, limit);
}

// ==================== PENDING RECEIPT FUNCTIONS ====================

/**
 * Simpan pending receipt (dari scan struk) untuk konfirmasi
 */
function savePendingReceipt(phone, amount, category, description, storeName, items) {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO pending_receipts (phone, amount, category, description, store_name, items)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(phone, amount, category, description, storeName, JSON.stringify(items || []));
}

/**
 * Ambil pending receipt
 */
function getPendingReceipt(phone) {
  const stmt = db.prepare('SELECT * FROM pending_receipts WHERE phone = ?');
  const row = stmt.get(phone);
  if (row && row.items) {
    try {
      row.items = JSON.parse(row.items);
    } catch {
      row.items = [];
    }
  }
  return row;
}

/**
 * Hapus pending receipt setelah dikonfirmasi/ditolak
 */
function deletePendingReceipt(phone) {
  const stmt = db.prepare('DELETE FROM pending_receipts WHERE phone = ?');
  stmt.run(phone);
}

module.exports = {
  db,
  addExpense,
  deleteExpense,
  getExpensesByRange,
  getTotalByRange,
  getExpensesByCategory,
  getRecentExpenses,
  savePendingReceipt,
  getPendingReceipt,
  deletePendingReceipt,
};
