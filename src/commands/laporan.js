const moment = require('moment');
const { getExpensesByRange, getTotalByRange } = require('../database/db');
const { formatRupiah, formatDate, getEmoji, separator } = require('../utils/formatter');

/**
 * Command: #hari - Laporan pengeluaran hari ini
 * Command: #minggu - Laporan pengeluaran minggu ini
 * Command: #bulan - Laporan pengeluaran bulan ini
 */
function handleLaporan(msg, args, phone, period) {
  let startDate, endDate, periodLabel;

  const today = moment();

  switch (period) {
    case 'hari':
      startDate = today.format('YYYY-MM-DD');
      endDate = today.format('YYYY-MM-DD');
      periodLabel = `📅 Hari Ini (${formatDate(today)})`;
      break;
    case 'minggu':
      startDate = today.clone().startOf('isoWeek').format('YYYY-MM-DD');
      endDate = today.clone().endOf('isoWeek').format('YYYY-MM-DD');
      periodLabel = `📅 Minggu Ini (${formatDate(startDate)} - ${formatDate(endDate)})`;
      break;
    case 'bulan':
      startDate = today.clone().startOf('month').format('YYYY-MM-DD');
      endDate = today.clone().endOf('month').format('YYYY-MM-DD');
      periodLabel = `📅 Bulan Ini (${today.format('MMMM YYYY')})`;
      break;
    default:
      startDate = today.format('YYYY-MM-DD');
      endDate = today.format('YYYY-MM-DD');
      periodLabel = '📅 Hari Ini';
  }

  const { total, count } = getTotalByRange(phone, startDate, endDate);
  const expenses = getExpensesByRange(phone, startDate, endDate);

  if (count === 0) {
    return `📊 *Laporan ${periodLabel}*\n\n${separator()}\n\n😊 Tidak ada pengeluaran tercatat.\n\nCatat pengeluaran dengan \`#catat\``;
  }

  let response = `📊 *Laporan Pengeluaran*\n${periodLabel}\n\n${separator()}\n\n`;
  response += `💰 *Total: ${formatRupiah(total)}*\n`;
  response += `📝 Jumlah transaksi: ${count}\n\n`;
  response += `${separator()}\n\n`;

  // Detail transaksi (max 15)
  const displayExpenses = expenses.slice(0, 15);
  displayExpenses.forEach((exp, i) => {
    const emoji = getEmoji(exp.category);
    const time = moment(exp.created_at).format('HH:mm');
    response += `${i + 1}. ${emoji} ${formatRupiah(exp.amount)} - ${exp.category}`;
    if (exp.description) response += ` (${exp.description})`;
    response += ` _[${time}]_\n`;
  });

  if (expenses.length > 15) {
    response += `\n_...dan ${expenses.length - 15} transaksi lainnya_`;
  }

  return response;
}

module.exports = handleLaporan;
