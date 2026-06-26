const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const generateQRs = async () => {
  const qrDirectory = path.join(__dirname, 'qrcodes');
  
  // Ensure the directory exists
  if (!fs.existsSync(qrDirectory)) {
    fs.mkdirSync(qrDirectory);
  }

  const baseFrontendUrl = 'http://localhost:5173/menu';
  const totalTables = 10;

  console.log(`Generating QR Codes for ${totalTables} tables...`);

  for (let tableNo = 1; tableNo <= totalTables; tableNo++) {
    const tableUrl = `${baseFrontendUrl}?table=${tableNo}`;
    const filePath = path.join(qrDirectory, `table_${tableNo}.png`);

    try {
      await QRCode.toFile(filePath, tableUrl, {
        color: {
          dark: '#1e1b18', // Warm dark charcoal accent
          light: '#ffffff' // White background
        },
        width: 300,
        margin: 2
      });
      console.log(`[Generated] Table ${tableNo} -> ${filePath}`);
    } catch (err) {
      console.error(`Failed to generate QR for Table ${tableNo}:`, err);
    }
  }

  console.log('\nAll QR codes have been successfully generated inside "backend/qrcodes/"!');
};

generateQRs();
