import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// ─────────────────────────────────────────────────────────────────────────────
// Target page (override via env: TARGET_URL=<url> npx playwright test)
// ─────────────────────────────────────────────────────────────────────────────
const TARGET_URL =
  process.env.TARGET_URL ||
  'https://www.ramtrucks.com/towing/engine-performance/2027/ram-1500-trx-srthtml';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function slugFromUrl(url) {
  return url.replace(/https?:\/\//, '').replace(/[^a-z0-9]/gi, '-').slice(0, 60);
}

function severity(critical, serious, moderate, minor) {
  if (critical > 0) return '🔴 CRITICAL';
  if (serious  > 0) return '🟠 SERIOUS';
  if (moderate > 0) return '🟡 MODERATE';
  if (minor    > 0) return '🔵 MINOR';
  return '✅ PASS';
}

// ─────────────────────────────────────────────────────────────────────────────
// Test suite
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Accessibility Audit', () => {

  test(`WCAG 2.1 checks – ${TARGET_URL}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility audit runs on Chromium only');

    const report = {
      url: TARGET_URL,
      timestamp: new Date().toISOString(),
      checks: {},
    };

    console.log('\n');
    console.log('═'.repeat(110));
    console.log('  ACCESSIBILITY AUDIT REPORT');
    console.log(`  URL : ${TARGET_URL}`);
    console.log(`  Date: ${report.timestamp}`);
    console.log('═'.repeat(110));

    // ── Navigate ──────────────────────────────────────────────────────────────
    console.log('\n🌐 Loading page…');
    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3000); // allow JS to finish rendering
    console.log('   ✅ Page loaded\n');

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 1 – <html lang> attribute (WCAG 3.1.1 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const htmlLang = await page.evaluate(() =>
      document.documentElement.getAttribute('lang') || ''
    );
    const langPass = htmlLang.trim().length > 0;
    report.checks.htmlLang = { lang: htmlLang, pass: langPass };
    console.log(`[1] HTML lang attribute (WCAG 3.1.1)`);
    console.log(`    lang="${htmlLang}" → ${langPass ? '✅ Present' : '🔴 MISSING – screen readers cannot determine language'}`);

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 2 – <title> element (WCAG 2.4.2 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const pageTitle = await page.title();
    const titlePass = pageTitle.trim().length > 0;
    report.checks.pageTitle = { title: pageTitle, pass: titlePass };
    console.log(`\n[2] Page <title> (WCAG 2.4.2)`);
    console.log(`    "${pageTitle}" → ${titlePass ? '✅ Present' : '🔴 MISSING'}`);

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 3 – Heading structure (WCAG 1.3.1, 2.4.6 – Level A / AA)
    //           • At least one <h1> must exist
    //           • No heading levels should be skipped
    // ══════════════════════════════════════════════════════════════════════════
    const headings = await page.evaluate(() => {
      const nodes = document.querySelectorAll('h1,h2,h3,h4,h5,h6');
      return Array.from(nodes).map(h => ({
        level: parseInt(h.tagName[1]),
        text: (h.innerText || h.textContent || '').trim().slice(0, 100),
        id: h.id || null,
      }));
    });

    const h1Count    = headings.filter(h => h.level === 1).length;
    const skippedLevels = [];
    for (let i = 1; i < headings.length; i++) {
      const gap = headings[i].level - headings[i - 1].level;
      if (gap > 1) {
        skippedLevels.push({
          from: `H${headings[i - 1].level} "${headings[i - 1].text.slice(0, 40)}"`,
          to:   `H${headings[i].level} "${headings[i].text.slice(0, 40)}"`,
        });
      }
    }

    report.checks.headings = { count: headings.length, h1Count, skippedLevels };
    console.log(`\n[3] Heading structure (WCAG 1.3.1 / 2.4.6)`);
    console.log(`    Total headings : ${headings.length}`);
    console.log(`    H1 count       : ${h1Count} → ${h1Count === 1 ? '✅' : h1Count === 0 ? '🔴 NO H1' : '🟡 MULTIPLE H1s'}`);
    if (skippedLevels.length === 0) {
      console.log('    Heading order  : ✅ No skipped levels');
    } else {
      skippedLevels.forEach(s =>
        console.log(`    🟠 Skipped level : ${s.from}  →  ${s.to}`)
      );
    }
    headings.forEach(h =>
      console.log(`      H${h.level}: "${h.text || '(empty)'}"`)
    );

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 4 – Images missing alt text (WCAG 1.1.1 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const imgIssues = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img')).map(img => ({
        src: img.getAttribute('src') || '(no src)',
        alt: img.getAttribute('alt'),       // null = attribute absent
        role: img.getAttribute('role'),
        ariaLabel: img.getAttribute('aria-label') || img.getAttribute('aria-labelledby'),
        isDecorative: img.getAttribute('role') === 'presentation' || img.getAttribute('role') === 'none',
      })).filter(img => {
        // Fail: no alt attr AND not explicitly decorative via role
        if (img.alt === null && !img.isDecorative && !img.ariaLabel) return true;
        return false;
      });
    });

    report.checks.images = { missingAlt: imgIssues.length, items: imgIssues };
    console.log(`\n[4] Images missing alt text (WCAG 1.1.1)`);
    if (imgIssues.length === 0) {
      console.log('    ✅ All images have alt attributes');
    } else {
      imgIssues.slice(0, 20).forEach((img, i) =>
        console.log(`    🔴 [${i + 1}] src="${img.src.slice(0, 80)}"`)
      );
      if (imgIssues.length > 20)
        console.log(`    … and ${imgIssues.length - 20} more`);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 5 – Empty / non-descriptive links (WCAG 2.4.4 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const linkIssues = await page.evaluate(() => {
      const vague = new Set(['click here', 'here', 'read more', 'learn more', 'more', 'link', 'click']);
      return Array.from(document.querySelectorAll('a[href]')).map(a => {
        const text       = (a.innerText || a.textContent || '').trim();
        const ariaLabel  = (a.getAttribute('aria-label') || '').trim();
        const title      = (a.getAttribute('title') || '').trim();
        const ariaLbBy   = a.getAttribute('aria-labelledby');
        const hasImgAlt  = a.querySelector('img[alt]') !== null;
        const accessible = ariaLabel || title || ariaLbBy || hasImgAlt || text;
        return {
          href: a.getAttribute('href') || '',
          text,
          ariaLabel,
          issue: !accessible ? 'EMPTY' : vague.has(text.toLowerCase()) ? 'VAGUE' : null,
        };
      }).filter(l => l.issue !== null);
    });

    report.checks.links = { issues: linkIssues.length, items: linkIssues };
    console.log(`\n[5] Link accessibility (WCAG 2.4.4)`);
    if (linkIssues.length === 0) {
      console.log('    ✅ All links have descriptive text');
    } else {
      linkIssues.slice(0, 20).forEach((l, i) =>
        console.log(`    ${l.issue === 'EMPTY' ? '🔴' : '🟡'} [${i + 1}] ${l.issue}: href="${l.href.slice(0, 80)}" text="${l.text}"`)
      );
      if (linkIssues.length > 20) console.log(`    … and ${linkIssues.length - 20} more`);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 6 – Buttons missing accessible names (WCAG 4.1.2 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const buttonIssues = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button, [role="button"]')).map(btn => {
        const text      = (btn.innerText || btn.textContent || '').trim();
        const ariaLabel = (btn.getAttribute('aria-label') || '').trim();
        const title     = (btn.getAttribute('title') || '').trim();
        const ariaLbBy  = btn.getAttribute('aria-labelledby');
        const hasImgAlt = btn.querySelector('img[alt]') !== null;
        const accessible = text || ariaLabel || title || ariaLbBy || hasImgAlt;
        return { outerHTML: btn.outerHTML.slice(0, 120), accessible: !!accessible };
      }).filter(b => !b.accessible);
    });

    report.checks.buttons = { issues: buttonIssues.length, items: buttonIssues };
    console.log(`\n[6] Buttons with no accessible name (WCAG 4.1.2)`);
    if (buttonIssues.length === 0) {
      console.log('    ✅ All buttons have accessible names');
    } else {
      buttonIssues.slice(0, 20).forEach((b, i) =>
        console.log(`    🔴 [${i + 1}] ${b.outerHTML}`)
      );
      if (buttonIssues.length > 20) console.log(`    … and ${buttonIssues.length - 20} more`);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 7 – Form inputs without labels (WCAG 1.3.1, 4.1.2 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const inputIssues = await page.evaluate(() => {
      const labelable = 'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]), select, textarea';
      return Array.from(document.querySelectorAll(labelable)).map(el => {
        const id        = el.id;
        const hasLabel  = id ? document.querySelector(`label[for="${id}"]`) !== null : false;
        const ariaLabel = (el.getAttribute('aria-label') || '').trim();
        const ariaLbBy  = el.getAttribute('aria-labelledby');
        const title     = (el.getAttribute('title') || '').trim();
        const placeholder = (el.getAttribute('placeholder') || '').trim();
        const accessible = hasLabel || ariaLabel || ariaLbBy || title;
        return {
          tag: el.tagName,
          type: el.getAttribute('type') || '',
          id,
          placeholder,
          accessible,
        };
      }).filter(el => !el.accessible);
    });

    report.checks.formInputs = { issues: inputIssues.length, items: inputIssues };
    console.log(`\n[7] Form inputs without labels (WCAG 1.3.1 / 4.1.2)`);
    if (inputIssues.length === 0) {
      console.log('    ✅ All form inputs are labelled');
    } else {
      inputIssues.slice(0, 20).forEach((el, i) =>
        console.log(`    🔴 [${i + 1}] <${el.tag.toLowerCase()} type="${el.type}" id="${el.id || '(none)'}" placeholder="${el.placeholder}">`)
      );
      if (inputIssues.length > 20) console.log(`    … and ${inputIssues.length - 20} more`);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 8 – ARIA landmark regions (WCAG 1.3.6 / best practice)
    //           Expects at least: main, navigation
    // ══════════════════════════════════════════════════════════════════════════
    const landmarks = await page.evaluate(() => {
      const roles = ['main', 'navigation', 'banner', 'contentinfo', 'search', 'complementary'];
      return roles.reduce((acc, role) => {
        const elements = document.querySelectorAll(
          `[role="${role}"], ${
            { main: 'main', navigation: 'nav', banner: 'header', contentinfo: 'footer', search: 'search', complementary: 'aside' }[role]
          }`
        );
        acc[role] = elements.length;
        return acc;
      }, {});
    });

    report.checks.landmarks = landmarks;
    console.log(`\n[8] ARIA landmark regions`);
    Object.entries(landmarks).forEach(([role, count]) => {
      const icon =
        (role === 'main' || role === 'navigation') && count === 0 ? '🔴' :
        count > 0 ? '✅' : '⚪';
      console.log(`    ${icon} ${role.padEnd(14)} : ${count} found`);
    });

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 9 – Duplicate IDs (WCAG 4.1.1 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const duplicateIds = await page.evaluate(() => {
      const idMap = {};
      document.querySelectorAll('[id]').forEach(el => {
        idMap[el.id] = (idMap[el.id] || 0) + 1;
      });
      return Object.entries(idMap)
        .filter(([, count]) => count > 1)
        .map(([id, count]) => ({ id, count }));
    });

    report.checks.duplicateIds = { count: duplicateIds.length, items: duplicateIds };
    console.log(`\n[9] Duplicate IDs (WCAG 4.1.1)`);
    if (duplicateIds.length === 0) {
      console.log('    ✅ No duplicate IDs found');
    } else {
      duplicateIds.slice(0, 20).forEach(({ id, count }) =>
        console.log(`    🔴 id="${id}" appears ${count} times`)
      );
      if (duplicateIds.length > 20) console.log(`    … and ${duplicateIds.length - 20} more`);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 10 – Skip navigation link (WCAG 2.4.1 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const skipLink = await page.evaluate(() => {
      const candidates = Array.from(document.querySelectorAll('a[href^="#"]'));
      const skipKeywords = /skip|jump|bypass|main.?content/i;
      return candidates.some(a =>
        skipKeywords.test(a.textContent || '') ||
        skipKeywords.test(a.getAttribute('aria-label') || '')
      );
    });

    report.checks.skipLink = { found: skipLink };
    console.log(`\n[10] Skip navigation link (WCAG 2.4.1)`);
    console.log(`     ${skipLink ? '✅ Skip link detected' : '🟡 No skip link found – recommended for keyboard users'}`);

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 11 – Focus visible on interactive elements (WCAG 2.4.7 – Level AA)
    //            Checks that interactive elements are not explicitly hiding focus
    // ══════════════════════════════════════════════════════════════════════════
    const hiddenFocusCount = await page.evaluate(() => {
      const selectors = 'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
      let hidden = 0;
      document.querySelectorAll(selectors).forEach(el => {
        const style = window.getComputedStyle(el);
        const focusStyle = window.getComputedStyle(el, ':focus');
        if (style.outline === 'none' || style.outline === '0px none rgb(0, 0, 0)') {
          hidden++;
        }
      });
      return hidden;
    });

    report.checks.focusVisible = { hiddenFocusCount };
    console.log(`\n[11] Focus indicator (WCAG 2.4.7)`);
    console.log(
      hiddenFocusCount === 0
        ? '     ✅ No elements explicitly hide outline'
        : `     🟡 ${hiddenFocusCount} elements suppress outline styles (verify focus styles are replaced with custom indicators)`
    );

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 12 – <iframe> elements with title (WCAG 4.1.2 – Level A)
    // ══════════════════════════════════════════════════════════════════════════
    const iframeIssues = await page.evaluate(() =>
      Array.from(document.querySelectorAll('iframe')).map(f => ({
        src: f.getAttribute('src') || '(no src)',
        title: f.getAttribute('title') || null,
        ariaLabel: f.getAttribute('aria-label') || null,
      })).filter(f => !f.title && !f.ariaLabel)
    );

    report.checks.iframes = { issues: iframeIssues.length, items: iframeIssues };
    console.log(`\n[12] <iframe> titles (WCAG 4.1.2)`);
    if (iframeIssues.length === 0) {
      console.log('     ✅ All iframes have titles (or none present)');
    } else {
      iframeIssues.slice(0, 10).forEach((f, i) =>
        console.log(`     🔴 [${i + 1}] src="${f.src.slice(0, 80)}" – missing title`)
      );
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 13 – Text alternatives for SVG icons (WCAG 1.1.1 – Level A)
    //            SVGs used as icons should carry aria-label, aria-hidden, or <title>
    // ══════════════════════════════════════════════════════════════════════════
    const svgIssues = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('svg')).map(svg => ({
        ariaHidden: svg.getAttribute('aria-hidden'),
        ariaLabel: svg.getAttribute('aria-label'),
        role: svg.getAttribute('role'),
        hasTitle: svg.querySelector('title') !== null,
        outerHTML: svg.outerHTML.slice(0, 80),
      })).filter(svg =>
        svg.ariaHidden !== 'true' &&
        !svg.ariaLabel &&
        !svg.hasTitle &&
        svg.role !== 'presentation' && svg.role !== 'none'
      );
    });

    report.checks.svgs = { issues: svgIssues.length };
    console.log(`\n[13] SVG accessibility (WCAG 1.1.1)`);
    if (svgIssues.length === 0) {
      console.log('     ✅ All SVGs are either hidden or labelled');
    } else {
      console.log(`     🟡 ${svgIssues.length} SVG(s) lack aria-hidden, aria-label, or <title>`);
      svgIssues.slice(0, 10).forEach((s, i) =>
        console.log(`       [${i + 1}] ${s.outerHTML}`)
      );
      if (svgIssues.length > 10) console.log(`       … and ${svgIssues.length - 10} more`);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CHECK 14 – tabindex > 0 (anti-pattern, disrupts natural tab order)
    // ══════════════════════════════════════════════════════════════════════════
    const posTabIndex = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[tabindex]'))
        .map(el => ({ tag: el.tagName, tabindex: el.getAttribute('tabindex'), text: (el.textContent || '').trim().slice(0, 60) }))
        .filter(el => parseInt(el.tabindex) > 0)
    );

    report.checks.positiveTabIndex = { count: posTabIndex.length, items: posTabIndex };
    console.log(`\n[14] Positive tabindex values (disrupts tab order)`);
    if (posTabIndex.length === 0) {
      console.log('     ✅ No positive tabindex values found');
    } else {
      posTabIndex.forEach((el, i) =>
        console.log(`     🟡 [${i + 1}] <${el.tag.toLowerCase()}> tabindex="${el.tabindex}" text="${el.text}"`)
      );
    }

    // ══════════════════════════════════════════════════════════════════════════
    // SUMMARY
    // ══════════════════════════════════════════════════════════════════════════
    const allIssues = {
      critical: 0,
      serious:  0,
      moderate: 0,
      minor:    0,
    };

    // Critical: missing lang, no page title, images missing alt
    if (!langPass)                     allIssues.critical += 1;
    if (!titlePass)                    allIssues.critical += 1;
    if (imgIssues.length > 0)          allIssues.critical += imgIssues.length;
    if (buttonIssues.length > 0)       allIssues.critical += buttonIssues.length;
    if (inputIssues.length > 0)        allIssues.critical += inputIssues.length;
    if (duplicateIds.length > 0)       allIssues.critical += duplicateIds.length;
    if (iframeIssues.length > 0)       allIssues.critical += iframeIssues.length;

    // Serious: missing h1, skipped headings, empty links
    if (h1Count === 0)                 allIssues.serious += 1;
    if (skippedLevels.length > 0)      allIssues.serious += skippedLevels.length;
    if (linkIssues.filter(l => l.issue === 'EMPTY').length > 0)
                                       allIssues.serious += linkIssues.filter(l => l.issue === 'EMPTY').length;

    // Moderate: missing landmarks, vague links, svg issues
    if (landmarks.main === 0)          allIssues.moderate += 1;
    if (landmarks.navigation === 0)    allIssues.moderate += 1;
    if (svgIssues.length > 0)          allIssues.moderate += svgIssues.length;
    if (linkIssues.filter(l => l.issue === 'VAGUE').length > 0)
                                       allIssues.moderate += linkIssues.filter(l => l.issue === 'VAGUE').length;

    // Minor: no skip link, positive tabindex, hidden focus
    if (!skipLink)                     allIssues.minor += 1;
    if (posTabIndex.length > 0)        allIssues.minor += posTabIndex.length;
    if (hiddenFocusCount > 0)          allIssues.minor += 1;

    report.summary = allIssues;

    const totalIssues = Object.values(allIssues).reduce((a, b) => a + b, 0);

    console.log('\n' + '═'.repeat(110));
    console.log('  SUMMARY');
    console.log('═'.repeat(110));
    console.log(`  Overall status : ${severity(allIssues.critical, allIssues.serious, allIssues.moderate, allIssues.minor)}`);
    console.log(`  Total issues   : ${totalIssues}`);
    console.log(`  🔴 Critical    : ${allIssues.critical}`);
    console.log(`  🟠 Serious     : ${allIssues.serious}`);
    console.log(`  🟡 Moderate    : ${allIssues.moderate}`);
    console.log(`  🔵 Minor       : ${allIssues.minor}`);
    console.log('═'.repeat(110) + '\n');

    // ── Save JSON report ──────────────────────────────────────────────────────
    const outputDir = path.resolve('tests_output');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const slug      = slugFromUrl(TARGET_URL);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outFile   = path.join(outputDir, `accessibility-${slug}-${timestamp}.json`);
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
    console.log(`📄 Full report saved to: ${outFile}\n`);

    // ── Assertions (fail the test on critical / serious issues) ───────────────
    expect(
      langPass,
      `WCAG 3.1.1: <html> element must have a lang attribute`
    ).toBe(true);

    expect(
      titlePass,
      `WCAG 2.4.2: Page must have a non-empty <title>`
    ).toBe(true);

    expect(
      imgIssues.length,
      `WCAG 1.1.1: ${imgIssues.length} image(s) are missing alt attributes`
    ).toBe(0);

    expect(
      buttonIssues.length,
      `WCAG 4.1.2: ${buttonIssues.length} button(s) have no accessible name`
    ).toBe(0);

    expect(
      inputIssues.length,
      `WCAG 1.3.1/4.1.2: ${inputIssues.length} form input(s) have no associated label`
    ).toBe(0);

    expect(
      iframeIssues.length,
      `WCAG 4.1.2: ${iframeIssues.length} iframe(s) are missing a title attribute`
    ).toBe(0);
  });
});
