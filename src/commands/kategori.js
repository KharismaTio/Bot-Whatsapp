const moment = require('moment');
const { getExpensesByCategory } = require('../database/db');
const { formatRupiah, getEmoji, separator } = require('../utils/formatter');

/**
 * Command: #kategori
 * Ringkasan pengeluaran per kategori bulan ini
 */
function handleKategori(msg, args, phone) {
  const today = moment();
  const startDate = today.clone().startOf('month').format('YYYY-MM-DD');
  const endDate = today.clone().endOf('month').format('YYYY-MM-DD');

  const categories = getExpensesByCategory(phone, startDate, endDate);

  if (categories.length === 0) {
    return `📊 *Ringkasan Per Kategori*\n📅 ${today.format('MMMM YYYY')}\n\n${separator()}\n\n😊 Belum ada pengeluaran bulan ini.\n\nCatat pengeluaran dengan \`#catat\``;
  }

  const grandTotal = categories.reduce((sum, c) => sum + c.total, 0);

  let response = `📊 *Ringkasan Per Kategori*\n📅 ${today.format('MMMM YYYY')}\n\n${separator()}\n\n`;

  categories.forEach((cat, i) => {
    const emoji = getEmoji(cat.category);
    const percentage = Math.round((cat.total / grandTotal) * 100);
    const bar = generateBar(percentage);

    response += `${emoji} *${cat.category}*\n`;
    response += `   ${formatRupiah(cat.total)} (${cat.count}x)\n`;
    response += `   ${bar} ${percentage}%\n\n`;
  });

  response += `${separator()}\n`;
  response += `💰 *Grand Total: ${formatRupiah(grandTotal)}*`;

  return response;
}

/**
 * Generate bar visual sederhana dari persentase
 */
function generateBar(percentage) {
  const filled = Math.round(percentage / 10);
  const empty = 10 - filled;
  return '▓'.repeat(filled) + '░'.repeat(empty);
}

module.exports = handleKategori;
