const axios = require('axios');
const fs = require('fs');
const path = require('path');

// download photo 

async function downloadPhoto(bot, fileId) {
  try {
    
    const file = await bot.telegram.getFile(fileId);
    const fileUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file.file_path}`;
    
    
    if (!fs.existsSync('./temp')) {
      fs.mkdirSync('./temp');
    }
    
    const filePath = path.join('./temp', `${fileId}.jpg`);
    const response = await axios({
      method: 'GET',
      url: fileUrl,
      responseType: 'stream'
    });
    
    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve(filePath));
      writer.on('error', reject);
    });
  } catch (error) {
    console.error('Error downloading photo:', error);
    throw error;
  }
};

// cleanup 
function cleanupFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error('Error cleaning up file:', error);
  }
};

module.exports = {
  downloadPhoto,
  cleanupFile
};