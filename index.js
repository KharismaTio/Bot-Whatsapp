const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const handleMessage = require('./src/handlers/messageHandler');

// ==================== INISIALISASI CLIENT ====================

console.log('🤖 Bot Pencatatan Pengeluaran WhatsApp');
console.log('━'.repeat(40));
console.log('⏳ Menginisialisasi bot...\n');

const client = new Client({
  authStrategy: new LocalAuth({
    dataPath: './session',
  }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--disable-gpu',
    ],
  },
});

// ==================== EVENT HANDLERS ====================

// QR Code event - tampilkan di terminal untuk di-scan
client.on('qr', (qr) => {
  console.log('📱 Scan QR Code di bawah ini dengan WhatsApp:\n');
  qrcode.generate(qr, { small: true });
  console.log('\n💡 Buka WhatsApp > Menu > Linked Devices > Link a Device');
});

// Loading screen
client.on('loading_screen', (percent, message) => {
  console.log(`⏳ Loading: ${percent}% - ${message}`);
});

// Authenticated
client.on('authenticated', () => {
  console.log('✅ Autentikasi berhasil!');
});

// Authentication failure
client.on('auth_failure', (error) => {
  console.error('❌ Autentikasi gagal:', error);
  console.log('🔄 Coba hapus folder "session" dan jalankan ulang bot.');
});

// Ready - bot siap digunakan
client.on('ready', () => {
  console.log('\n' + '━'.repeat(40));
  console.log('✅ Bot WhatsApp sudah terhubung dan siap!');
  console.log('━'.repeat(40));
  console.log('\n📝 Command tersedia:');
  console.log('   #catat [jumlah] [kategori] [keterangan]');
  console.log('   #hapus [id]');
  console.log('   #hari / #minggu / #bulan');
  console.log('   #riwayat [n]');
  console.log('   #kategori');
  console.log('   #help');
  console.log('   📸 Kirim foto struk belanja');
  console.log('\n⚡ Menunggu pesan masuk...\n');
});

// Message event - handle semua pesan masuk
client.on('message', async (msg) => {
  await handleMessage(msg);
});

// Disconnected
client.on('disconnected', (reason) => {
  console.log('❌ Bot terputus:', reason);
  console.log('🔄 Mencoba menghubungkan ulang...');
  client.initialize();
});

// ==================== ERROR HANDLING ====================

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason) => {
  console.error('💥 Unhandled Rejection:', reason);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Mematikan bot...');
  await client.destroy();
  process.exit(0);
});

// ==================== START BOT ====================

client.initialize();
