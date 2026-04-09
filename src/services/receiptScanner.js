const Tesseract = require('tesseract.js');
const sharp = require('sharp');

/**
 * Pre-process gambar struk untuk meningkatkan akurasi OCR
 * @param {Buffer} imageBuffer
 * @returns {Promise<Buffer>}
 */
async function preprocessImage(imageBuffer) {
  try {
    const processed = await sharp(imageBuffer)
      .greyscale()           // Konversi ke grayscale
      .normalize()           // Normalisasi kontras
      .sharpen()             // Pertajam teks
      .resize(1500, null, {  // Resize lebar max 1500px untuk akurasi
        withoutEnlargement: true,
      })
      .png()                 // Output PNG (lossless)
      .toBuffer();
    return processed;
  } catch (error) {
    console.error('Error preprocessing image:', error.message);
    return imageBuffer; // Return original jika gagal
  }
}

/**
 * Scan struk belanja dan extract data
 * @param {Buffer} imageBuffer
 * @returns {Promise<Object>} { total, storeName, date, items, rawText, confidence }
 */
async function scanReceipt(imageBuffer) {
  console.log('📸 Memproses gambar struk...');

  // 1. Pre-process gambar
  const processed = await preprocessImage(imageBuffer);

  // 2. OCR dengan Tesseract
  console.log('🔍 Membaca teks dari struk...');
  const result = await Tesseract.recognize(processed, 'ind+eng', {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = Math.round((m.progress || 0) * 100);
        if (pct % 25 === 0) console.log(`   OCR progress: ${pct}%`);
      }
    },
  });

  const rawText = result.data.text;
  const confidence = result.data.confidence;

  console.log('📄 Raw OCR text:');
  console.log(rawText);
  console.log(`📊 Confidence: ${confidence}%`);

  // 3. Parse data dari teks
  const total = extractTotal(rawText);
  const storeName = extractStoreName(rawText);
  const date = extractDate(rawText);
  const items = extractItems(rawText);

  return {
    total,
    storeName,
    date,
    items,
    rawText,
    confidence,
  };
}

/**
 * Extract total belanja dari teks OCR
 * Cari keyword: TOTAL, GRAND TOTAL, JUMLAH, AMOUNT, SUBTOTAL, TUNAI
 */
function extractTotal(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // Patterns untuk total (prioritas dari yang paling spesifik)
  const totalPatterns = [
    /(?:GRAND\s*TOTAL|TOTAL\s*BELANJA|TOTAL\s*BAYAR|TOTAL\s*HARGA)[:\s]*(?:Rp\.?\s*)?([0-9][0-9.,]*)/i,
    /(?:TOTAL)[:\s]*(?:Rp\.?\s*)?([0-9][0-9.,]*)/i,
    /(?:JUMLAH)[:\s]*(?:Rp\.?\s*)?([0-9][0-9.,]*)/i,
    /(?:TUNAI|CASH|DEBIT|KREDIT)[:\s]*(?:Rp\.?\s*)?([0-9][0-9.,]*)/i,
    /(?:AMOUNT)[:\s]*(?:Rp\.?\s*)?([0-9][0-9.,]*)/i,
    /(?:SUBTOTAL|SUB\s*TOTAL)[:\s]*(?:Rp\.?\s*)?([0-9][0-9.,]*)/i,
  ];

  // Cari dari bawah (total biasanya di bawah struk)
  const reversedLines = [...lines].reverse();

  for (const pattern of totalPatterns) {
    for (const line of reversedLines) {
      const match = line.match(pattern);
      if (match) {
        const amountStr = match[1].replace(/[.,]/g, '').trim();
        const amount = parseInt(amountStr, 10);
        if (amount > 0 && amount < 100000000) { // Max 100 juta (sanity check)
          return amount;
        }
      }
    }
  }

  // Fallback: cari angka terbesar di struk (kemungkinan total)
  let maxAmount = 0;
  for (const line of lines) {
    const matches = line.match(/(?:Rp\.?\s*)?([0-9][0-9.,]{2,})/g);
    if (matches) {
      for (const m of matches) {
        const cleaned = m.replace(/[^0-9]/g, '');
        const num = parseInt(cleaned, 10);
        if (num > maxAmount && num < 100000000) {
          maxAmount = num;
        }
      }
    }
  }

  return maxAmount > 0 ? maxAmount : null;
}

/**
 * Extract nama toko dari struk (biasanya di baris pertama)
 */
function extractStoreName(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    // Skip baris yang hanya berisi angka, simbol, atau terlalu pendek
    if (line.length < 3) continue;
    if (/^[\d\s\-=*_]+$/.test(line)) continue;
    if (/^(tanggal|date|kasir|cashier|struk|receipt|no\.|trx)/i.test(line)) continue;
    // Return baris pertama yang meaningful (kemungkinan nama toko)
    return line.replace(/[^a-zA-Z0-9\s&.]/g, '').trim().substring(0, 50);
  }

  return '';
}

/**
 * Extract tanggal dari struk
 */
function extractDate(text) {
  // Pattern tanggal umum di struk Indonesia
  const datePatterns = [
    /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/,           // DD/MM/YYYY atau DD-MM-YYYY
    /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des)\w*\s+\d{2,4})/i,  // 09 April 2026
    /(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/,              // YYYY-MM-DD
  ];

  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

/**
 * Extract item-item belanja dari struk
 */
function extractItems(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const items = [];

  // Pattern: nama item diikuti harga
  const itemPattern = /^(.+?)\s+(?:Rp\.?\s*)?(\d[\d.,]{2,})$/;

  for (const line of lines) {
    // Skip baris header/footer
    if (/^(TOTAL|GRAND|JUMLAH|TUNAI|CASH|KEMBALIAN|CHANGE|SUBTOTAL|DISKON|TAX|PPN|PAJAK)/i.test(line)) continue;
    if (/^(TERIMA\s*KASIH|THANK|STRUK|RECEIPT|KASIR|CASHIER|NO\.|TRX)/i.test(line)) continue;

    const match = line.match(itemPattern);
    if (match) {
      const name = match[1].replace(/[^a-zA-Z0-9\s.,&\-]/g, '').trim();
      const priceStr = match[2].replace(/[.,]/g, '');
      const price = parseInt(priceStr, 10);

      if (name.length >= 2 && price > 0 && price < 10000000) {
        items.push({ name: name.substring(0, 40), price });
      }
    }
  }

  return items;
}

module.exports = {
  scanReceipt,
};
