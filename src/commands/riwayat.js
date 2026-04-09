const { getRecentExpenses } = require('../database/db');
const { formatRupiah, formatDateTime, getEmoji, separator } = require('../utils/formatter');

/**
 * Command: #riwayat [n]
 * Contoh: #riwayat 10  (default: 10)
 */
function handleRiwayat(msg, args, phone) {
  let limit = 10;
  if (args.length > 0) {
    const parsed = parseInt(args[0], 10);
    if (!isNaN(parsed) && parsed > 0 && parsed <= 50) {
      limit = parsed;
    }
  }

  const expenses = getRecentExpenses(phone, limit);

  if (expenses.length === 0) {
    return `📋 *Riwayat Pengeluaran*\n\n${separator()}\n\n😊 Belum ada pengeluaran tercatat.\n\nCatat pengeluaran dengan \`#catat\``;
  }

  let totalAmount = 0;
  let response = `📋 *Riwayat ${expenses.length} Pengeluaran Terakhir*\n\n${separator()}\n\n`;

  expenses.forEach((exp, i) => {
    const emoji = getEmoji(exp.category);
    const date = formatDateTime(exp.created_at);
    response += `*${i + 1}.* 🆔 _ID: ${exp.id}_\n`;
    response += `   ${emoji} ${exp.category} - *${formatRupiah(exp.amount)}*\n`;
    if (exp.description) {
      response += `   📝 ${exp.description}`;
      if (exp.store_name) response += ` (${exp.store_name})`;
      response += `\n`;
    } else if (exp.store_name) {
      response += `   🏪 ${exp.store_name}\n`;
    }
    response += `   🕐 ${date}\n\n`;
    totalAmount += exp.amount;
  });

  response += `${separator()}\n`;
  response += `💰 *Total: ${formatRupiah(totalAmount)}*\n\n`;
  response += `_Hapus dengan \`#hapus [id]\`_`;

  return response;
}

module.exports = handleRiwayat;
