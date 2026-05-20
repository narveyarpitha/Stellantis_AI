const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Simple AccessPage login implementation
class AccessPage {
  constructor(page) {
    this.page = page;
  }

  async navigate(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await this.page.getByRole('textbox').waitFor({ state: 'visible', timeout: 30000 });
  }

  async enterPassword(password) {
    const passwordInput = this.page.getByRole('textbox');
    await passwordInput.waitFor({ state: 'visible', timeout: 30000 });
    await passwordInput.click();
    await passwordInput.fill(password);
  }

  async clickGo() {
    const goButton = this.page.getByRole('button', { name: 'GO' });
    await goButton.waitFor({ state: 'visible', timeout: 30000 });
    await goButton.click();
  }

  async login(url, password) {
    await this.navigate(url);
    await this.enterPassword(password);
    await this.clickGo();
  }
}

// Import login test data
const loginTestData = [
  {
    name: 'ramtruck',
    url: 'https://uat.ramtrucks.com/universal/protect/access.html',
    password: 'Ironman88$',
    targetUrl: 'https://www-preview.ramtrucks.com/2025/ram-chassis-cab.html',
  },
  {
    name: 'Dodge',
    url: 'https://uat.dodge.com/universal/protect/access.html',
    password: 'Ironman88$',
    targetUrl: 'https://www-preview.dodge.com/durango/performance.html',
  },
  {
    name: 'Chrysler',
    url: 'https://uat.chrysler.com/universal/protect/access.html',
    password: 'Ironman88$',
    targetUrl: 'https://www-preview.chrysler.com/news/2027-pacifica-orders-open.html',
  },
  {
    name: 'Jeep',
    url: 'https://uat.jeep.com/universal/protect/access.html',
    password: 'Ironman88$',
    targetUrl: 'https://www-preview.jeep.com/jeep-life/concept-vehicles.html',
  },
  {
    name: 'MXJeep',
    url: 'https://www-preview.jeep.com.mx/universal/protect/access.html',
    password: 'Ironman88$',
    targetUrl: 'https://es.jeep.com/jeep-101/benefits-of-electric-vehicles.html',
  },
  {
    name: 'MXRam',
    url: 'https://www-preview.ram.com/mx/universal/protect/access.html',
    password: 'Moonstone87$',
    targetUrl: 'https://www-preview.jeep.com.mx/commander/diseno.html',
  },
];

async function extractMXJeepText() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  // Get MXJeep credentials
  const mxJeep = loginTestData.find(data => data.name === 'MXJeep');
  
  if (!mxJeep) {
    throw new Error('MXJeep credentials not found in login test data');
  }
  
  console.log(`Found MXJeep credentials:`);
  console.log(`  Login URL: ${mxJeep.url}`);
  console.log(`  Target URL: ${mxJeep.targetUrl}`);
  
  try {
    // Step 1: Login using AccessPage
    console.log(`\n1. Logging in with MXJeep credentials...`);
    const accessPage = new AccessPage(page);
    await accessPage.login(mxJeep.url, mxJeep.password);
    console.log(`   ✓ Login successful`);
    
    // Wait for navigation to complete
    await page.waitForTimeout(2000);
    
    // Step 2: Navigate to target URL
    console.log(`\n2. Navigating to target URL...`);
    await page.goto(mxJeep.targetUrl, { waitUntil: 'networkidle' });
    
    // Wait for dynamic content to load
    await page.waitForTimeout(2000);
    
    // Step 3: Extract text content
    console.log(`3. Extracting text content...`);
    const textContent = await page.evaluate(() => {
      return document.body.innerText;
    });
    
    // Save to file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFile = path.join(__dirname, '../tests_output', `mxjeep-page-text-${timestamp}.txt`);
    
    fs.writeFileSync(outputFile, textContent, 'utf-8');
    
    console.log(`\n✓ Text content extracted successfully!`);
    console.log(`  Saved to: ${outputFile}`);
    console.log(`  Total characters: ${textContent.length}`);
    console.log(`\n--- First 800 characters ---\n`);
    console.log(textContent.substring(0, 800));
    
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
  extractMXJeepText()
    .then(() => process.exit(0))
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { extractMXJeepText };
