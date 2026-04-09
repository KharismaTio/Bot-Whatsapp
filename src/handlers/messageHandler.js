const handleCatat = require('../commands/catat');
const handleHapus = require('../commands/hapus');
const handleLaporan = require('../commands/laporan');
const handleRiwayat = require('../commands/riwayat');
const handleKategori = require('../commands/kategori');
const handleKonfirmasi = require('../commands/konfirmasi');
const handleHelp = require('../commands/help');
const { scanReceipt } = require('../services/receiptScanner');
const { savePendingReceipt } = require('../database/db');
const { formatRupiah, getEmoji, separator } = require('../utils/formatter');

const PREFIX = '#';

/**
 * Handle semua pesan masuk
 * @param {import('whatsapp-web.js').Message} msg
 */
async function handleMessage(msg) {
  try {
    // Abaikan pesan dari grup (opsional - bisa diaktifkan kalau mau)
    // const chat = await msg.getChat();
    // if (chat.isGroup) return;

    // Abaikan pesan dari bot sendiri
    if (msg.fromMe) return;

    const phone = msg.from;

    // ==================== HANDLE FOTO (SCAN STRUK) ====================
    if (msg.hasMedia) {
      await handleImageMessage(msg, phone);
      return;
    }

    // ==================== HANDLE TEXT COMMAND ====================
    const body = msg.body?.trim();
    if (!body || !body.startsWith(PREFIX)) return;

    const fullCommand = body.slice(PREFIX.length).trim();
    const parts = fullCommand.split(/\s+/);
    const command = parts[0]?.toLowerCase();
    const args = parts.slice(1);

    let response = '';

    switch (command) {
      case 'catat':
      case 'tambah':
      case 'add':
        response = handleCatat(msg, args, phone);
        break;

      case 'hapus':
      case 'delete':
      case 'del':
        response = handleHapus(msg, args, phone);
        break;

      case 'hari':
      case 'today':
        response = handleLaporan(msg, args, phone, 'hari');
        break;

      case 'minggu':
      case 'week':
        response = handleLaporan(msg, args, phone, 'minggu');
        break;

      case 'bulan':
      case 'month':
        response = handleLaporan(msg, args, phone, 'bulan');
        break;

      case 'riwayat':
      case 'history':
      case 'list':
        response = handleRiwayat(msg, args, phone);
        break;

      case 'kategori':
      case 'category':
        response = handleKategori(msg, args, phone);
        break;

      case 'ya':
      case 'yes':
      case 'ok':
      case 'confirm':
        response = handleKonfirmasi(msg, args, phone, 'ya');
        break;

      case 'tidak':
      case 'batal':
      case 'no':
      case 'cancel':
        response = handleKonfirmasi(msg, args, phone, 'batal');
        break;

      case 'help':
      case 'bantuan':
      case 'menu':
        response = handleHelp();
        break;

      default:
        response = `❓ Command *#${command}* tidak dikenal.\n\nKetik \`#help\` untuk melihat daftar command.`;
    }

    if (response) {
      await msg.reply(response);
    }
  } catch (error) {
    console.error('Error handling message:', error);
    try {
      await msg.reply('⚠️ Terjadi kesalahan. Silakan coba lagi.');
    } catch (e) {
      console.error('Error sending error reply:', e);
    }
  }
}

/**
 * Handle pesan gambar (scan struk belanja)
 */
async function handleImageMessage(msg, phone) {
  try {
    const media = await msg.downloadMedia();

    if (!media || !media.mimetype?.startsWith('image/')) {
      return; // Abaikan non-image media
    }

    // Informasi ke user bahwa sedang proses
    await msg.reply('📸 _Sedang memproses struk belanja..._\n⏳ Mohon tunggu sebentar.');

    // Convert base64 ke Buffer
    const imageBuffer = Buffer.from(media.data, 'base64');

    // Scan struk
    const result = await scanReceipt(imageBuffer);

    if (!result.total) {
      await msg.reply(
        `❌ *Gagal membaca struk!*\n\n` +
        `Bot tidak bisa menemukan total belanja dari foto.\n\n` +
        `💡 *Tips:*\n` +
        `• Pastikan foto struk jelas dan tidak buram\n` +
        `• Pastikan area "Total" terlihat jelas\n` +
        `• Coba foto ulang dengan pencahayaan yang baik\n\n` +
        `Atau catat manual: \`#catat [jumlah] [kategori] [keterangan]\``
      );
      return;
    }

    // Default kategori untuk struk = belanja
    const category = 'belanja';
    const description = result.storeName ? `Belanja di ${result.storeName}` : 'Scan struk';

    // Simpan sebagai pending receipt
    savePendingReceipt(phone, result.total, category, description, result.storeName, result.items);

    // Kirim ringkasan
    let response = `📸 *Hasil Scan Struk:*\n\n${separator()}\n\n`;

    if (result.storeName) {
      response += `🏪 Toko: *${result.storeName}*\n`;
    }
    if (result.date) {
      response += `📅 Tanggal: ${result.date}\n`;
    }

    if (result.items && result.items.length > 0) {
      response += `\n📋 *Item yang terbaca:*\n`;
      result.items.forEach((item) => {
        response += `• ${item.name}  ${formatRupiah(item.price)}\n`;
      });
    }

    response += `\n💰 *TOTAL: ${formatRupiah(result.total)}*\n`;
    response += `${getEmoji(category)} Kategori: ${category}\n`;

    if (result.confidence < 60) {
      response += `\n⚠️ _Akurasi rendah (${Math.round(result.confidence)}%). Periksa kembali totalnya._\n`;
    }

    response += `\n${separator()}\n\n`;
    response += `Balas *#ya* untuk simpan\n`;
    response += `Balas *#tidak* untuk batalkan\n`;
    response += `Atau \`#catat [jumlah] [kategori]\` untuk input manual`;

    await msg.reply(response);
  } catch (error) {
    console.error('Error processing image:', error);
    await msg.reply(
      `⚠️ *Error memproses gambar!*\n\n` +
      `${error.message}\n\n` +
      `Coba kirim ulang foto yang lebih jelas, atau catat manual:\n` +
      `\`#catat [jumlah] [kategori] [keterangan]\``
    );
  }
}

module.exports = handleMessage;
