import { test, expect } from '@playwright/test';
import { loginTestData } from './data/loginTestData.js';
import { AccessPage } from './pages/AccessPage.js';
import fs from 'fs';
import path from 'path';

// Helper function to check content spacing
async function checkContentSpacing(page) {
  const spacingIssues = await page.evaluate(() => {
    const issues = [];
    const elements = document.querySelectorAll('body *');

    elements.forEach((el) => {
      const style = window.getComputedStyle(el);
      const marginTop = parseFloat(style.marginTop);
      const marginBottom = parseFloat(style.marginBottom);
      const paddingTop = parseFloat(style.paddingTop);
      const paddingBottom = parseFloat(style.paddingBottom);

      // Flag elements with excessive or zero spacing that should have content
      if (el.textContent.trim().length > 0) {
        if (marginTop === 0 && marginBottom === 0 && paddingTop === 0 && paddingBottom === 0) {
          if (el.scrollHeight > 20) {
            issues.push({
              type: 'ZERO_SPACING',
              element: el.tagName,
              class: el.className,
              text: el.textContent.substring(0, 100),
              marginTop,
              marginBottom,
              paddingTop,
              paddingBottom,
            });
          }
        }

        // Flag text overlapping (elements too close together)
        if (el.offsetHeight > 0 && marginBottom < 5 && marginTop < 5) {
          const nextElement = el.nextElementSibling;
          if (nextElement && nextElement.offsetHeight > 0) {
            issues.push({
              type: 'CLOSE_SPACING',
              element: el.tagName,
              class: el.className,
              text: el.textContent.substring(0, 100),
              marginBottom,
              nextElement: nextElement.tagName,
            });
          }
        }
      }
    });

    return issues;
  });

  return spacingIssues;
}

// Helper function to find disclaimers on page
async function findDisclaimers(page) {
  const disclaimers = await page.evaluate(() => {
    const disclaimerPatterns = [
      /disclaimer/i,
      /legal/i,
      /terms|conditions/i,
      /warranty/i,
      /trademarks|©|®/i,
      /all rights reserved/i,
      /not responsible|liability/i,
      /product availability/i,
      /pricing.*subject/i,
    ];

    const foundDisclaimers = [];
    const bodyText = document.body.innerText;
    const pageHTML = document.body.innerHTML;

    // Search for disclaimer text in page content
    document.querySelectorAll('body *').forEach((el) => {
      const text = el.innerText || el.textContent;
      if (text) {
        disclaimerPatterns.forEach((pattern) => {
          if (pattern.test(text)) {
            foundDisclaimers.push({
              element: el.tagName,
              class: el.className,
              id: el.id,
              text: text.substring(0, 200).trim(),
              visible: el.offsetParent !== null,
              computedDisplay: window.getComputedStyle(el).display,
            });
          }
        });
      }
    });

    return foundDisclaimers;
  });

  return disclaimers;
}

// Helper function to check footer content
async function checkFooterContent(page) {
  const footerContent = await page.evaluate(() => {
    const footerSelectors = ['footer', '[class*="footer"]', '[id*="footer"]', '.legal', '.disclaimer'];
    const content = {
      footerElements: [],
      disclaimerText: [],
      legalLinks: [],
    };

    footerSelectors.forEach((selector) => {
      const elements = document.querySelectorAll(selector);
      elements.forEach((el) => {
        if (el.offsetHeight > 0) {
          content.footerElements.push({
            selector,
            tag: el.tagName,
            class: el.className,
            text: el.innerText?.substring(0, 300) || '',
          });
        }
      });
    });

    // Find all legal/disclaimer links
    document.querySelectorAll('a').forEach((link) => {
      const href = link.getAttribute('href') || '';
      const text = link.textContent.trim();
      if (
        /legal|disclaimer|privacy|terms|conditions|warranty/i.test(text) ||
        /legal|disclaimer|privacy|terms|conditions|warranty/i.test(href)
      ) {
        content.legalLinks.push({
          text,
          href,
          visible: link.offsetParent !== null,
        });
      }
    });

    return content;
  });

  return footerContent;
}

// Helper function to generate detailed report
function generateReport(testName, data) {
  const timestamp = new Date().toISOString();
  const reportDir = 'test-results/content-review';

  // Create directory if it doesn't exist
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }

  const report = {
    testName,
    timestamp,
    url: data.url,
    targetUrl: data.targetUrl,
    spacingIssues: data.spacingIssues,
    disclaimers: data.disclaimers,
    footerContent: data.footerContent,
    summary: {
      totalSpacingIssues: data.spacingIssues.length,
      disclaimersFound: data.disclaimers.length,
      footerElementsFound: data.footerContent.footerElements.length,
      legalLinksFound: data.footerContent.legalLinks.length,
    },
  };

  const filename = path.join(reportDir, `${testName}_${Date.now()}.json`);
  fs.writeFileSync(filename, JSON.stringify(report, null, 2));
  console.log(`\n✓ Report generated: ${filename}`);

  return report;
}

// Main test
loginTestData.forEach((testCase) => {
  test(`Review content and disclaimers - ${testCase.name}`, async ({ page }) => {
    console.log(`\n========== Testing ${testCase.name} ==========`);

    const accessPage = new AccessPage(page);

    // Perform login
    console.log('Logging in...');
    await accessPage.login(testCase.url, testCase.password);

    // Navigate to target URL
    console.log(`Navigating to ${testCase.targetUrl}...`);
    await page.goto(testCase.targetUrl, { waitUntil: 'networkidle' });

    // Wait for page to fully load
    await page.waitForTimeout(2000);

    // Check for spacing issues
    console.log('Checking content spacing...');
    const spacingIssues = await checkContentSpacing(page);

    // Find disclaimers
    console.log('Finding disclaimers...');
    const disclaimers = await findDisclaimers(page);

    // Check footer content
    console.log('Checking footer content...');
    const footerContent = await checkFooterContent(page);

    // Generate detailed report
    const report = generateReport(`${testCase.name}-content-review`, {
      url: testCase.url,
      targetUrl: testCase.targetUrl,
      spacingIssues,
      disclaimers,
      footerContent,
    });

    // Print summary to console
    console.log(`\n--- CONTENT REVIEW SUMMARY: ${testCase.name} ---`);
    console.log(`Total Spacing Issues: ${report.summary.totalSpacingIssues}`);
    console.log(`Disclaimers Found: ${report.summary.disclaimersFound}`);
    console.log(`Footer Elements Found: ${report.summary.footerElementsFound}`);
    console.log(`Legal Links Found: ${report.summary.legalLinksFound}`);

    if (spacingIssues.length > 0) {
      console.log(`\n⚠️  Spacing Issues Found:`);
      spacingIssues.slice(0, 5).forEach((issue, idx) => {
        console.log(`  ${idx + 1}. ${issue.type} - ${issue.element}(${issue.class})`);
        console.log(`     Text: "${issue.text.substring(0, 50)}..."`);
      });
      if (spacingIssues.length > 5) {
        console.log(`  ... and ${spacingIssues.length - 5} more spacing issues`);
      }
    }

    if (disclaimers.length > 0) {
      console.log(`\n✓ Disclaimers Found:`);
      disclaimers.slice(0, 5).forEach((disc, idx) => {
        console.log(`  ${idx + 1}. ${disc.element} (${disc.visible ? 'visible' : 'hidden'})`);
        console.log(`     Text: "${disc.text.substring(0, 60)}..."`);
      });
      if (disclaimers.length > 5) {
        console.log(`  ... and ${disclaimers.length - 5} more disclaimers`);
      }
    } else {
      console.log(`\n⚠️  No explicit disclaimers found on page`);
    }

    if (footerContent.legalLinks.length > 0) {
      console.log(`\n✓ Legal Links Found:`);
      footerContent.legalLinks.slice(0, 5).forEach((link, idx) => {
        console.log(`  ${idx + 1}. ${link.text} -> ${link.href}`);
      });
    }

    // Assertions
    expect(page).toBeDefined();
    expect(disclaimers.length + footerContent.legalLinks.length).toBeGreaterThan(0);
  });
});
