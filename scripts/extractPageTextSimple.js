const fetch = require('node-fetch');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

async function extractPageTextSimple() {
  const url = 'https://es.jeep.com/jeep-101/benefits-of-electric-vehicles.html';
  
  try {
    console.log(`Fetching ${url}...`);
    const response = await fetch(url);
    const html = await response.text();
    
    const $ = cheerio.load(html);
    
    // Remove script and style tags
    $('script').remove();
    $('style').remove();
    
    // Get text content
    const textContent = $.text();
    
    // Clean up multiple spaces/newlines
    const cleanedText = textContent
      .replace(/\s+/g, ' ')
      .trim();
    
    // Save to file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFile = path.join(__dirname, '../tests_output', `page-text-simple-${timestamp}.txt`);
    
    fs.writeFileSync(outputFile, cleanedText, 'utf-8');
    
    console.log(`Text content extracted successfully!`);
    console.log(`Saved to: ${outputFile}`);
    console.log(`Total characters: ${cleanedText.length}`);
    console.log(`\n--- First 500 characters ---`);
    console.log(cleanedText.substring(0, 500));
    
    return cleanedText;
    
  } catch (error) {
    console.error('Error extracting page text:', error);
    throw error;
  }
}

if (require.main === module) {
  extractPageTextSimple()
    .then(() => process.exit(0))
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { extractPageTextSimple };
