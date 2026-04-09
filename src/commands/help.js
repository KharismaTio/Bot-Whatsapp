const { separator, VALID_CATEGORIES, getEmoji } = require('../utils/formatter');

/**
 * Command: #help
 * Tampilkan daftar command yang tersedia
 */
function handleHelp() {
  let response = `🤖 *Bot Pencatatan Pengeluaran*\n\n${separator()}\n\n`;

  response += `📝 *CATAT PENGELUARAN*\n`;
  response += `\`#catat [jumlah] [kategori] [keterangan]\`\n`;
  response += `Contoh:\n`;
  response += `• \`#catat 50000 makan nasi goreng\`\n`;
  response += `• \`#catat 50k transport grab\`\n`;
  response += `• \`#catat 2jt belanja laptop\`\n\n`;

  response += `📸 *SCAN STRUK BELANJA*\n`;
  response += `Kirim foto struk belanja langsung ke chat ini.\n`;
  response += `Bot akan otomatis membaca & mencatat pengeluaran.\n\n`;

  response += `🗑️ *HAPUS PENGELUARAN*\n`;
  response += `\`#hapus [id]\` - Hapus berdasarkan ID\n\n`;

  response += `📊 *LAPORAN*\n`;
  response += `\`#hari\` - Pengeluaran hari ini\n`;
  response += `\`#minggu\` - Pengeluaran minggu ini\n`;
  response += `\`#bulan\` - Pengeluaran bulan ini\n`;
  response += `\`#riwayat [n]\` - N pengeluaran terakhir\n`;
  response += `\`#kategori\` - Ringkasan per kategori\n\n`;

  response += `${separator()}\n\n`;

  response += `📂 *KATEGORI TERSEDIA:*\n`;
  VALID_CATEGORIES.forEach((cat) => {
    response += `${getEmoji(cat)} ${cat}\n`;
  });

  response += `\n💡 _Tips: Gunakan singkatan jumlah seperti 50k, 50rb, 2jt_`;

  return response;
}

module.exports = handleHelp;
