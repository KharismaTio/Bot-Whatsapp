const { getPendingReceipt, deletePendingReceipt, addExpense } = require('../database/db');
const { formatRupiah, getEmoji } = require('../utils/formatter');

/**
 * Command: #ya - Konfirmasi pending receipt dari scan struk
 * Command: #tidak / #batal - Batalkan pending receipt
 */
function handleKonfirmasi(msg, args, phone, action) {
  const pending = getPendingReceipt(phone);

  if (!pending) {
    return `❌ Tidak ada struk yang menunggu konfirmasi.\n\nKirim foto struk belanja untuk di-scan.`;
  }

  if (action === 'ya') {
    // Simpan ke database
    const id = addExpense(
      phone,
      pending.amount,
      pending.category,
      pending.description,
      pending.store_name
    );

    // Hapus pending
    deletePendingReceipt(phone);

    const emoji = getEmoji(pending.category);
    let response = `✅ *Pengeluaran dari struk berhasil dicatat!*\n\n`;
    response += `🆔 ID: ${id}\n`;
    response += `💰 Jumlah: *${formatRupiah(pending.amount)}*\n`;
    response += `${emoji} Kategori: ${pending.category}\n`;
    if (pending.store_name) {
      response += `🏪 Toko: ${pending.store_name}\n`;
    }

    return response;
  } else {
    // Batalkan
    deletePendingReceipt(phone);
    return `🚫 Scan struk dibatalkan.\n\nAnda bisa catat manual dengan \`#catat [jumlah] [kategori] [keterangan]\``;
  }
}

module.exports = handleKonfirmasi;
