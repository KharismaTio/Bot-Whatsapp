const { deleteExpense } = require('../database/db');

/**
 * Command: #hapus [id]
 * Contoh: #hapus 5
 */
function handleHapus(msg, args, phone) {
  if (args.length < 1) {
    return `❌ *Format salah!*\n\nGunakan: \`#hapus [id]\`\n\nContoh: \`#hapus 5\`\n\nCek ID di riwayat pengeluaran dengan \`#riwayat\``;
  }

  const id = parseInt(args[0], 10);

  if (isNaN(id) || id <= 0) {
    return `❌ ID "${args[0]}" tidak valid. Gunakan angka ID dari riwayat.`;
  }

  const deleted = deleteExpense(id, phone);

  if (deleted) {
    return `✅ Pengeluaran dengan ID *${id}* berhasil dihapus!`;
  } else {
    return `❌ Pengeluaran dengan ID *${id}* tidak ditemukan.\n\nPastikan ID yang benar dengan \`#riwayat\``;
  }
}

module.exports = handleHapus;
