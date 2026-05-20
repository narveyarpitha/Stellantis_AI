import { test, expect } from '@playwright/test';
import { loginTestData } from './data/loginTestData.js';
import { AccessPage } from './pages/AccessPage.js';
import * as fs from 'fs';
import * as path from 'path';

// Get brand from environment variable or default to Jeep
const brandName = process.env.BRAND || 'Dodge';
const testCase = loginTestData.find(tc => tc.name === brandName);

test(`Extract data-lid, href, data-context for Buttons/Links - ${brandName}`, async ({ page, browserName }) => {
  // Only run on Chrome
  test.skip(browserName !== 'chromium', 'This test runs on Chrome only');

  const accessPage = new AccessPage(page);

  console.log(`\n${'═'.repeat(140)}`);
  console.log(`📊 EXTRACT BUTTONS & LINKS: data-lid, href, data-context FOR ${brandName.toUpperCase()}`);
  console.log(`${'═'.repeat(140)}\n`);

  try {
    if (!testCase) {
      throw new Error(`Brand "${brandName}" not found in loginTestData`);
    }

    if (!testCase.targetUrl) {
      throw new Error(`No targetUrl defined for ${brandName} in loginTestData`);
    }

    // Step 1: Login
    console.log(`🔐 Step 1: Logging into ${brandName}...`);
    await accessPage.login(testCase.url, testCase.password);
    await page.waitForLoadState('networkidle');
    console.log('✅ Login successful\n');

    // Step 2: Navigate to target page
    console.log(`🌐 Step 2: Navigating to ${brandName} page...`);
    const targetUrl = testCase.targetUrl;
    await page.goto(targetUrl, { waitUntil: 'networkidle' });
    console.log('✅ Page loaded\n');

    // Wait for dynamic content to load
    await page.waitForTimeout(3000);

    // Step 3: Find all elements matching ANY of the selectors
    console.log('🔘 Step 3: Finding elements with data-fe-id="Button" OR role="link" OR role="button"...\n');

    const selectors = [
      '[data-fe-id="Button"]',
      '[role="button"]',
      '[role="link"]',
    ];

    // Collect all unique elements using a Set with data-lid as key
    const elementSet = new Set();
    const elementMap = new Map();

    for (const selector of selectors) {
      const elements = await page.locator(selector).all();
      console.log(`   Found ${elements.length} elements with selector: "${selector}"`);
      
      for (const element of elements) {
        const dataLid = await element.getAttribute('data-lid');
        const role = await element.getAttribute('role');
        const feId = await element.getAttribute('data-fe-id');
        
        // Create unique key
        const key = `${feId || 'none'}-${role || 'none'}-${dataLid || 'none'}`;
        
        if (!elementMap.has(key)) {
          elementMap.set(key, element);
          elementSet.add(element);
        }
      }
    }

    const elements = Array.from(elementSet);
    console.log(`\n📊 Total unique elements found: ${elements.length}\n`);

    // Step 4: Extract detailed data
    console.log('📋 Step 4: Extracting data-lid, href, and data-context...\n');
    const buttonData = [];

    for (let i = 0; i < elements.length; i++) {
      const element = elements[i];
      const dataLid = await element.getAttribute('data-lid');
      const dataContext = await element.getAttribute('data-context');
      const href = await element.getAttribute('href');
      const text = await element.textContent();
      const feId = await element.getAttribute('data-fe-id');
      const role = await element.getAttribute('role');
      const ariaLabel = await element.getAttribute('aria-label');
      const title = await element.getAttribute('title');
      const id = await element.getAttribute('id');
      const className = await element.getAttribute('class');
      const tagName = await element.evaluate(el => el.tagName.toLowerCase());
      const target = await element.getAttribute('target');
      const isVisible = await element.isVisible({ timeout: 1000 }).catch(() => false);

      // Get all data-* attributes
      const allDataAttributes = await element.evaluate(el => {
        return Array.from(el.attributes)
          .filter(attr => attr.name.startsWith('data-'))
          .reduce((obj, attr) => {
            obj[attr.name] = attr.value;
            return obj;
          }, {});
      });

      buttonData.push({
        index: i + 1,
        dataFeId: feId || '(NO DATA-FE-ID)',
        role: role || '(no role)',
        dataLid: dataLid || '(NO DATA-LID)',
        dataContext: dataContext || '(NO DATA-CONTEXT)',
        href: href || '(no href)',
        target: target || '(no target)',
        tagName: tagName,
        text: (text || '').trim().substring(0, 100) || '(no text)',
        ariaLabel: ariaLabel || '(no aria-label)',
        title: title || '(no title)',
        id: id || '(no id)',
        className: className || '(no class)',
        isVisible: isVisible,
        allDataAttributes: allDataAttributes,
      });
    }

    // Step 5: Display results in table format
    const headerTitle = `${brandName.toUpperCase()} - BUTTONS & LINKS EXTRACTION REPORT`;
    console.log('═'.repeat(140));
    console.log(headerTitle.padStart(headerTitle.length + (140 - headerTitle.length) / 2));
    console.log('═'.repeat(140));
    console.log();

    console.log('📋 **SUMMARY:**\n');
    console.log('| Metric | Count |');
    console.log('|--------|-------|');
    console.log(`| Total elements (data-fe-id="Button" OR role="link" OR role="button") | ${buttonData.length} |`);
    console.log(`| With Data-LID | ${buttonData.filter(b => b.dataLid !== '(NO DATA-LID)').length} |`);
    console.log(`| Missing Data-LID | ${buttonData.filter(b => b.dataLid === '(NO DATA-LID)').length} |`);
    console.log(`| With data-context | ${buttonData.filter(b => b.dataContext !== '(NO DATA-CONTEXT)').length} |`);
    console.log(`| Missing data-context | ${buttonData.filter(b => b.dataContext === '(NO DATA-CONTEXT)').length} |`);
    console.log(`| With href | ${buttonData.filter(b => b.href !== '(no href)').length} |`);
    console.log(`| Visible | ${buttonData.filter(b => b.isVisible).length} ✅ |`);
    console.log(`| Hidden | ${buttonData.filter(b => !b.isVisible).length} ❌ |`);
    console.log();

    // Count by selector type
    const withFeId = buttonData.filter(b => b.dataFeId !== '(NO DATA-FE-ID)').length;
    const withButton = buttonData.filter(b => b.role === 'button').length;
    const withLink = buttonData.filter(b => b.role === 'link').length;

    console.log('| Selector Breakdown | Count |');
    console.log('|----------|-------|');
    console.log(`| data-fe-id="Button" | ${withFeId} |`);
    console.log(`| role="button" | ${withButton} |`);
    console.log(`| role="link" | ${withLink} |`);
    console.log();

    console.log('📊 **DETAILED TABLE - All Elements:**\n');
    console.log('| # | data-fe-id | role | data-lid | data-context | href | Text | Visible |');
    console.log('|---|-----------|------|----------|----------|------|------|---------|');

    buttonData.forEach(btn => {
      const num = btn.index;
      const feId = btn.dataFeId === '(NO DATA-FE-ID)' ? '-' : btn.dataFeId;
      const role = btn.role === '(no role)' ? '-' : btn.role;
      const dataLid = btn.dataLid.substring(0, 20) + (btn.dataLid.length > 20 ? '...' : '');
      const dataContext = btn.dataContext === '(NO DATA-CONTEXT)' ? '-' : btn.dataContext.substring(0, 20) + (btn.dataContext.length > 20 ? '...' : '');
      const href = btn.href === '(no href)' ? '-' : btn.href.substring(0, 25) + (btn.href.length > 25 ? '...' : '');
      const text = btn.text.substring(0, 20) + (btn.text.length > 20 ? '...' : '');
      const visible = btn.isVisible ? '✅' : '❌';

      console.log(`| ${num} | ${feId} | ${role} | ${dataLid} | ${dataContext} | ${href} | ${text} | ${visible} |`);
    });

    console.log();
    console.log('═'.repeat(140));

    // Step 6: Display detailed view (sample of first 20)
    console.log('\n🔍 **DETAILED VIEW - Sample Elements (First 20):**\n');
    
    buttonData.slice(0, 20).forEach((btn) => {
      const hasDataLid = btn.dataLid !== '(NO DATA-LID)' ? '✅' : '⚠️';
      const hasContext = btn.dataContext !== '(NO DATA-CONTEXT)' ? '✅' : '-';
      
      console.log(`${hasDataLid} Button ${btn.index}:`);
      console.log(`    data-fe-id: "${btn.dataFeId}"`);
      console.log(`    role: "${btn.role}"`);
      console.log(`    data-lid: "${btn.dataLid}"`);
      console.log(`    data-context: "${btn.dataContext}"`);
      if (btn.href !== '(no href)') {
        console.log(`    href: "${btn.href}"`);
      }
      console.log(`    text: "${btn.text}"`);
      console.log(`    visible: ${btn.isVisible ? '👁️ Yes' : '👁️ No'}`);
      console.log();
    });

    if (buttonData.length > 20) {
      console.log(`... (${buttonData.length - 20} more elements - see full output in JSON/CSV files)\n`);
    }

    console.log('═'.repeat(140) + '\n');

    // Step 7: Save data to JSON file
    const outputDir = 'tests_output';
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFile = path.join(outputDir, `button-link-extraction-${brandName.toLowerCase()}-${timestamp}.json`);

    const jsonOutput = {
      brand: brandName,
      timestamp: new Date().toISOString(),
      targetUrl: targetUrl,
      selectors: {
        primary: '[data-fe-id="Button"] OR [role="button"] OR [role="link"]',
        breakdown: [
          '[data-fe-id="Button"]',
          '[role="button"]',
          '[role="link"]',
        ],
      },
      summary: {
        totalElements: buttonData.length,
        withDataLid: buttonData.filter(b => b.dataLid !== '(NO DATA-LID)').length,
        missingDataLid: buttonData.filter(b => b.dataLid === '(NO DATA-LID)').length,
        withDataContext: buttonData.filter(b => b.dataContext !== '(NO DATA-CONTEXT)').length,
        missingDataContext: buttonData.filter(b => b.dataContext === '(NO DATA-CONTEXT)').length,
        withHref: buttonData.filter(b => b.href !== '(no href)').length,
        visibleElements: buttonData.filter(b => b.isVisible).length,
        hiddenElements: buttonData.filter(b => !b.isVisible).length,
        withDataFeId: withFeId,
        withRoleButton: withButton,
        withRoleLink: withLink,
      },
      buttons: buttonData,
    };

    fs.writeFileSync(outputFile, JSON.stringify(jsonOutput, null, 2));
    console.log(`✅ JSON saved to: ${outputFile}`);

    // Save CSV
    const csvFile = path.join(outputDir, `button-link-extraction-${brandName.toLowerCase()}-${timestamp}.csv`);
    const csvHeaders = ['Index', 'data-fe-id', 'role', 'data-lid', 'data-context', 'href', 'target', 'tag', 'text', 'id', 'aria-label', 'visible'];
    const csvRows = buttonData.map(btn => [
      btn.index,
      btn.dataFeId,
      btn.role,
      btn.dataLid,
      btn.dataContext,
      btn.href,
      btn.target,
      btn.tagName,
      `"${btn.text}"`,
      btn.id,
      `"${btn.ariaLabel}"`,
      btn.isVisible ? 'Yes' : 'No',
    ]);

    const csvContent = [csvHeaders.join(','), ...csvRows.map(row => row.join(','))].join('\n');
    fs.writeFileSync(csvFile, csvContent);
    console.log(`✅ CSV saved to: ${csvFile}\n`);

    // Assert that we found elements
    expect(buttonData.length).toBeGreaterThan(0);

  } catch (error) {
    console.error(`\n❌ Error during test: ${error.message}`);
    throw error;
  }
});
