const { addExpense } = require('../database/db');
const { formatRupiah, normalizeCategory, getEmoji, parseAmount } = require('../utils/formatter');

/**
 * Command: #catat [jumlah] [kategori] [keterangan]
 * Contoh: #catat 50000 makan nasi goreng
 *         #catat 50k transport grab
 *         #catat 2jt belanja baju
 */
function handleCatat(msg, args, phone) {
  if (args.length < 2) {
    return `❌ *Format salah!*\n\nGunakan: \`#catat [jumlah] [kategori] [keterangan]\`\n\nContoh:\n• \`#catat 50000 makan nasi goreng\`\n• \`#catat 50k transport grab\`\n• \`#catat 2jt belanja baju\``;
  }

  const amountStr = args[0];
  const amount = parseAmount(amountStr);

  if (!amount || amount <= 0) {
    return `❌ Jumlah "${amountStr}" tidak valid.\n\nGunakan angka seperti: 50000, 50k, 50rb, 2jt`;
  }

  const category = normalizeCategory(args[1]);
  const description = args.slice(2).join(' ') || '';
  const emoji = getEmoji(category);

  const id = addExpense(phone, amount, category, description);

  let response = `✅ *Pengeluaran berhasil dicatat!*\n\n`;
  response += `🆔 ID: ${id}\n`;
  response += `💰 Jumlah: *${formatRupiah(amount)}*\n`;
  response += `${emoji} Kategori: ${category}\n`;
  if (description) {
    response += `📝 Keterangan: ${description}\n`;
  }

  return response;
}

module.exports = handleCatat;
