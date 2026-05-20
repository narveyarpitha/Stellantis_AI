import { test, expect } from '@playwright/test';
import { loginTestData } from './data/loginTestData.js';
import { AccessPage } from './pages/AccessPage.js';
import fs from 'fs';
import path from 'path';

// Helper function to extract all disclosures from page
async function extractDisclosures(page) {
  const disclosures = await page.evaluate(() => {
    const foundDisclosures = {
      textContent: [],
      htmlElements: [],
      attributes: [],
      footer: [],
      modal: [],
      banner: [],
    };

    // Keywords to search for disclosures
    const disclosureKeywords = [
      'disclaimer',
      'legal',
      'terms',
      'conditions',
      'warranty',
      'trademark',
      'copyright',
      '©',
      '®',
      'disclosure',
      'notice',
      'warning',
      'caution',
      'important',
      'availability',
      'subject to change',
      'not responsible',
      'liability',
      'indemnif',
      'obligation',
      'agreement',
      'policy',
      'claim',
      'damages',
      'reserved',
      'proprietary',
    ];

    // 1. Search all text content
    document.querySelectorAll('*').forEach((el) => {
      const text = el.innerText || el.textContent || '';
      if (text && text.trim().length > 0) {
        const lowerText = text.toLowerCase();

        disclosureKeywords.forEach((keyword) => {
          if (lowerText.includes(keyword.toLowerCase())) {
            const lines = text.split('\n').filter((line) => line.trim().length > 0);

            lines.forEach((line) => {
              if (line.toLowerCase().includes(keyword.toLowerCase())) {
                foundDisclosures.textContent.push({
                  keyword,
                  element: el.tagName,
                  class: el.className,
                  id: el.id,
                  text: line.trim().substring(0, 300),
                  visible: el.offsetParent !== null,
                  fontSize: window.getComputedStyle(el).fontSize,
                  color: window.getComputedStyle(el).color,
                });
              }
            });
          }
        });
      }
    });

    // 2. Search footer specifically
    const footerSelectors = ['footer', '[role="contentinfo"]', '.footer', '.legal', '.disclaimer'];
    footerSelectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((footer) => {
        const footerInfo = {
          selector,
          html: footer.innerHTML.substring(0, 500),
          text: footer.innerText?.substring(0, 500) || '',
          children: footer.children.length,
          visible: footer.offsetParent !== null,
        };

        // Extract all links from footer
        const links = [];
        footer.querySelectorAll('a').forEach((link) => {
          links.push({
            text: link.textContent.trim(),
            href: link.getAttribute('href'),
          });
        });

        foundDisclosures.footer.push({
          footerInfo,
          links,
        });
      });
    });

    // 3. Search for modals/dialogs with disclosures
    document.querySelectorAll('dialog, [role="dialog"], .modal, .popup, [class*="modal"], [class*="dialog"]').forEach((modal) => {
      const modalText = modal.innerText || '';
      if (modalText.toLowerCase().match(/disclaimer|legal|terms|conditions|warning|notice/)) {
        foundDisclosures.modal.push({
          element: modal.tagName,
          class: modal.className,
          id: modal.id,
          text: modalText.substring(0, 500),
          visible: modal.offsetParent !== null,
          ariaLabel: modal.getAttribute('aria-label'),
        });
      }
    });

    // 4. Search for warning/info banners
    document.querySelectorAll('[class*="banner"], [class*="alert"], [class*="warning"], [class*="notice"], [role="alert"], [role="status"]').forEach((banner) => {
      const bannerText = banner.innerText || '';
      if (bannerText && bannerText.trim().length > 0) {
        foundDisclosures.banner.push({
          element: banner.tagName,
          class: banner.className,
          id: banner.id,
          role: banner.getAttribute('role'),
          text: bannerText.substring(0, 300),
          visible: banner.offsetParent !== null,
        });
      }
    });

    // 5. Check all data attributes for disclosures
    document.querySelectorAll('[data-disclaimer], [data-legal], [data-disclosure], [data-notice], [data-warning], [aria-label*="disclaimer"], [aria-label*="legal"], [aria-label*="terms"]').forEach(
      (el) => {
        foundDisclosures.attributes.push({
          element: el.tagName,
          class: el.className,
          id: el.id,
          attributes: {
            dataDis: el.getAttribute('data-disclaimer'),
            dataLegal: el.getAttribute('data-legal'),
            dataDisclosure: el.getAttribute('data-disclosure'),
            dataNotice: el.getAttribute('data-notice'),
            ariaLabel: el.getAttribute('aria-label'),
          },
          text: el.innerText?.substring(0, 200) || '',
        });
      }
    );

    return foundDisclosures;
  });

  return disclosures;
}

// Helper function to get all links related to legal/disclosures
async function extractLegalLinks(page) {
  const links = await page.evaluate(() => {
    const legalLinks = [];
    const legalKeywords = ['legal', 'disclaimer', 'privacy', 'terms', 'conditions', 'warning', 'notice', 'disclosure', 'warranty'];

    document.querySelectorAll('a').forEach((link) => {
      const text = link.textContent.toLowerCase();
      const href = link.getAttribute('href') || '';
      const hrefLower = href.toLowerCase();

      const isLegal = legalKeywords.some((kw) => text.includes(kw) || hrefLower.includes(kw));

      if (isLegal) {
        legalLinks.push({
          text: link.textContent.trim(),
          href,
          title: link.getAttribute('title'),
          target: link.getAttribute('target'),
          rel: link.getAttribute('rel'),
          visible: link.offsetParent !== null,
        });
      }
    });

    return legalLinks;
  });

  return links;
}

// Helper function to extract meta tags and head info
async function extractHeadDisclosures(page) {
  const headInfo = await page.evaluate(() => {
    const info = {
      title: document.title,
      metaTags: [],
      scripts: [],
    };

    // Check meta tags
    document.querySelectorAll('meta').forEach((meta) => {
      const name = meta.getAttribute('name') || meta.getAttribute('property') || '';
      const content = meta.getAttribute('content') || '';

      if (name.toLowerCase().includes('legal') || content.toLowerCase().match(/disclaimer|legal|terms|conditions|warning|notice/)) {
        info.metaTags.push({
          name,
          content: content.substring(0, 200),
        });
      }
    });

    // Check for specific script tags with disclosure info
    const textContent = document.body.innerText;
    if (textContent.match(/disclaimer|legal|terms|conditions|warning|notice/i)) {
      info.pageHasDisclosure = true;
    }

    return info;
  });

  return headInfo;
}

// Generate comprehensive disclosure report
function generateDisclosureReport(testName, data) {
  const timestamp = new Date().toISOString();
  const reportDir = 'test-results/disclosure-reviews';

  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }

  const report = {
    testName,
    timestamp,
    url: data.url,
    targetUrl: data.targetUrl,
    disclosures: data.disclosures,
    legalLinks: data.legalLinks,
    headInfo: data.headInfo,
    summary: {
      totalDisclosureTexts: data.disclosures.textContent.length,
      footersFound: data.disclosures.footer.length,
      modalsFound: data.disclosures.modal.length,
      bannersFound: data.disclosures.banner.length,
      attributeBasedDisclosures: data.disclosures.attributes.length,
      totalLegalLinks: data.legalLinks.length,
    },
  };

  const filename = path.join(reportDir, `${testName}_disclosure_${Date.now()}.json`);
  fs.writeFileSync(filename, JSON.stringify(report, null, 2));
  console.log(`\n✓ Disclosure Report: ${filename}`);

  return report;
}

// Main test
loginTestData.forEach((testCase) => {
  test(`Extract page disclosures - ${testCase.name}`, async ({ page }) => {
    console.log(`\n========== DISCLOSURE EXTRACTION: ${testCase.name} ==========`);

    const accessPage = new AccessPage(page);

    // Perform login
    console.log('🔐 Logging in...');
    await accessPage.login(testCase.url, testCase.password);

    // Navigate to target URL
    console.log(`📄 Navigating to target page...`);
    await page.goto(testCase.targetUrl, { waitUntil: 'networkidle' });

    // Wait for all content to load
    await page.waitForTimeout(2000);

    // Extract all disclosure information
    console.log('🔍 Extracting disclosures...');
    const disclosures = await extractDisclosures(page);
    const legalLinks = await extractLegalLinks(page);
    const headInfo = await extractHeadDisclosures(page);

    // Generate report
    const report = generateDisclosureReport(`${testCase.name}-disclosures`, {
      url: testCase.url,
      targetUrl: testCase.targetUrl,
      disclosures,
      legalLinks,
      headInfo,
    });

    // Print detailed summary to console
    console.log(`\n${'='.repeat(60)}`);
    console.log(`DISCLOSURE SUMMARY: ${testCase.name}`);
    console.log(`${'='.repeat(60)}`);

    console.log(`\n📊 STATISTICS:`);
    console.log(`   • Disclosure Texts Found: ${report.summary.totalDisclosureTexts}`);
    console.log(`   • Footer Sections: ${report.summary.footersFound}`);
    console.log(`   • Modal/Dialog Disclosures: ${report.summary.modalsFound}`);
    console.log(`   • Banner/Alert Disclosures: ${report.summary.bannersFound}`);
    console.log(`   • Attribute-based Disclosures: ${report.summary.attributeBasedDisclosures}`);
    console.log(`   • Legal Links: ${report.summary.totalLegalLinks}`);

    if (disclosures.textContent.length > 0) {
      console.log(`\n📝 DISCLOSURE TEXT CONTENT (showing first 10):`);
      disclosures.textContent.slice(0, 10).forEach((disc, idx) => {
        console.log(`   ${idx + 1}. [${disc.keyword}] ${disc.element}`);
        console.log(`      "${disc.text.substring(0, 80)}..."`);
      });
      if (disclosures.textContent.length > 10) {
        console.log(`   ... and ${disclosures.textContent.length - 10} more`);
      }
    }

    if (disclosures.footer.length > 0) {
      console.log(`\n🔗 FOOTER CONTENT:`);
      disclosures.footer.forEach((footer, idx) => {
        console.log(`   Footer ${idx + 1}:`);
        console.log(`      Children: ${footer.footerInfo.children}`);
        console.log(`      Links: ${footer.links.length}`);
        footer.links.slice(0, 3).forEach((link) => {
          console.log(`         • ${link.text}`);
        });
      });
    }

    if (legalLinks.length > 0) {
      console.log(`\n⚖️  LEGAL LINKS:`);
      legalLinks.slice(0, 10).forEach((link, idx) => {
        console.log(`   ${idx + 1}. ${link.text}`);
        console.log(`      ${link.href}`);
      });
    }

    if (disclosures.modal.length > 0) {
      console.log(`\n⚠️  MODAL DISCLOSURES:`);
      disclosures.modal.forEach((modal, idx) => {
        console.log(`   ${idx + 1}. ${modal.element} (${modal.visible ? 'visible' : 'hidden'})`);
        console.log(`      "${modal.text.substring(0, 80)}..."`);
      });
    }

    if (disclosures.banner.length > 0) {
      console.log(`\n🚩 BANNER/ALERT DISCLOSURES:`);
      disclosures.banner.forEach((banner, idx) => {
        console.log(`   ${idx + 1}. ${banner.element} [${banner.role || 'no role'}]`);
        console.log(`      "${banner.text.substring(0, 80)}..."`);
      });
    }

    console.log(`\n${'='.repeat(60)}\n`);

    // Assertions
    expect(page).toBeDefined();
  });
});
