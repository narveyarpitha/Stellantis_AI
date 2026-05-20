const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function extractPageText() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  const url = 'https://es.jeep.com/jeep-101/benefits-of-electric-vehicles.html';
  
  try {
    console.log(`Navigating to ${url}...`);
    await page.goto(url, { waitUntil: 'networkidle' });
    
    // Wait a bit for dynamic content to load
    await page.waitForTimeout(2000);
    
    // Extract all text content
    const textContent = await page.evaluate(() => {
      // Get all text nodes from the body
      return document.body.innerText;
    });
    
    // Save to file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFile = path.join(__dirname, '../tests_output', `page-text-${timestamp}.txt`);
    
    fs.writeFileSync(outputFile, textContent, 'utf-8');
    
    console.log(`Text content extracted successfully!`);
    console.log(`Saved to: ${outputFile}`);
    console.log(`\n--- First 500 characters ---`);
    console.log(textContent.substring(0, 500));
    
    return textContent;
    
  } catch (error) {
    console.error('Error extracting page text:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run if executed directly
if (require.main === module) {
  extractPageText()
    .then(() => process.exit(0))
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { extractPageText };
