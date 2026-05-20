# Button Data-LID Extraction Tests

This documentation explains how to use the button data-lid extraction test scripts for the Stellantis Automation project.

## Overview

These test scripts automatically extract `data-lid` attributes from buttons on Stellantis brand websites (Jeep, Dodge, Chrysler, RAM Truck). The `data-lid` is a unique identifier used for tracking and analytics purposes.

## Test Files

### 1. **buttonDataLid.spec.js** (Single Brand Test)
- **Purpose**: Extract button data-lid for a specific brand (Jeep by default)
- **Use Case**: When you need detailed analysis for one brand at a time
- **Output**: Console report + JSON file + CSV file
- **Default Brand**: Jeep

**Run single test:**
```bash
npx playwright test buttonDataLid.spec.js
```

**Run for a specific brand:**
```bash
BRAND=Jeep npx playwright test buttonDataLid.spec.js
```

Supported brands in loginTestData.js:
- `Jeep`
- `Dodge`
- `Chrysler`
- `ramtruck`

### 2. **buttonDataLidMultiBrand.spec.js** (Multiple Brands Test)
- **Purpose**: Extract button data-lid for multiple brands in a single test run
- **Use Case**: When you need to compare data across brands
- **Output**: Console reports + JSON files + CSV files (one set per brand)
- **Configurable**: Edit `BRANDS_TO_TEST` array in the file

**Run multiple brands test:**
```bash
npx playwright test buttonDataLidMultiBrand.spec.js
```

**Modify BRANDS_TO_TEST to change which brands are tested:**
```javascript
const BRANDS_TO_TEST = ['Jeep', 'Dodge', 'Chrysler'];
```

## Helper Utilities

Located in `tests/utils/buttonDataLidHelpers.js`, these functions can be imported into any test:

### Functions Available

- **extractButtonDataLid(page, brand)** - Extract all button data-lid information
- **printButtonDataReport(buttonData, brand)** - Print formatted console report
- **saveButtonDataToJSON(buttonData, brand, url, outputDir)** - Save to JSON
- **saveButtonDataToCSV(buttonData, brand, outputDir)** - Save to CSV
- **findButtonsByDataLid(buttonData, dataLidValue)** - Search by data-lid
- **findButtonsByText(buttonData, textValue)** - Search by button text
- **getButtonsMissingDataLid(buttonData)** - Get buttons without data-lid
- **getVisibleButtons(buttonData)** - Get only visible buttons
- **generateDataLidMapping(buttonData)** - Create ID to data-lid mapping

### Example Usage

```javascript
import { extractButtonDataLid, printButtonDataReport, saveButtonDataToJSON } from './utils/buttonDataLidHelpers.js';

const buttonData = await extractButtonDataLid(page, 'Jeep');
printButtonDataReport(buttonData, 'Jeep');
saveButtonDataToJSON(buttonData, 'Jeep', targetUrl);
```

## Output Files

The tests generate outputs in the `tests_output/` directory:

### JSON Output
- **Filename**: `button-data-lid-jeep-YYYY-MM-DDTHH-MM-SS-sssZ.json`
- **Contains**:
  - Brand name
  - Timestamp
  - Target URL
  - Summary statistics
  - Complete button data with all attributes

### CSV Output
- **Filename**: `button-data-lid-jeep-YYYY-MM-DDTHH-MM-SS-sssZ.csv`
- **Contains**:
  - Index, Data-LID, Tag Name, Text, ID, Class, ARIA Label, Title, Href, Type, Visible

### Console Output
- Formatted table with all button information
- Summary statistics
- Missing data-lid warnings
- ID to Data-LID mapping

## Data Extraction Details

### Selectors Used
The tests look for buttons using multiple selectors:
- `button` - Regular button HTML tags
- `input[type="button"]` - Button input elements
- `[role="button"]` - Elements with ARIA button role
- `a[data-lid]` - Links with data-lid attribute
- `[data-lid][onclick]` - Any element with data-lid and onclick

### Attributes Collected
For each button, the following information is extracted:
- **dataLid** - The unique data-lid identifier
- **tagName** - HTML tag (button, a, input, etc.)
- **text** - Button display text
- **id** - Element ID attribute
- **className** - CSS class(es)
- **ariaLabel** - ARIA accessibility label
- **title** - Title attribute (usually for tooltips)
- **href** - Link href (for button-styled links)
- **type** - Button type (submit, reset, etc.)
- **isVisible** - Whether button is visible on page

## Login Credentials

All tests use credentials from `tests/data/loginTestData.js`:

```javascript
{
  name: 'Jeep',
  url: 'https://uat.jeep.com/universal/protect/access.html',
  password: 'Ironman88$',
  targetUrl: 'https://www-preview.jeep.com/buzz-models/85-anniversary-lineup.html',
}
```

## Example Output

### Console Output Sample:
```
════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
                              JEEP PAGE - BUTTON DATA-LID EXTRACTION REPORT
════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

✅  Button 1:
    Data-LID: "btn-hero-shop"
    Tag: <button>
    Text: "Shop Now"
    ID: "hero-btn"
    ARIA Label: "Shop our inventory"
    Status: 👁️  Visible

⚠️   Button 2:
    Data-LID: "(NO DATA-LID)"
    Tag: <a>
    Text: "Learn More"
    Status: 👁️  Visible

════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

📊 Summary:
   Total Buttons Found: 45
   Buttons with Data-LID: 42
   Buttons Missing Data-LID: 3
   Visible Buttons: 38
   Hidden Buttons: 7

✅ Data saved to: tests_output/button-data-lid-jeep-2026-04-06T10-30-45-123Z.json
```

## Running All Tests

To run all button data-lid tests:
```bash
npx playwright test button
```

## Environment Variables

- **BRAND** - Specify which brand to test (used in buttonDataLid.spec.js)
  ```bash
  BRAND=Dodgeplaywright test buttonDataLid.spec.js
  ```

- **Browser** - Tests run on Chromium only (as per test configuration)

## Debugging

For more verbose output, use Playwright's debug mode:
```bash
PWDEBUG=1 npx playwright test buttonDataLid.spec.js
```

## Adding New Brands

1. Add brand to `tests/data/loginTestData.js`:
```javascript
{
  name: 'NewBrand',
  url: 'https://uat.newbrand.com/universal/protect/access.html',
  password: 'YourPassword$',
  targetUrl: 'https://www.newbrand.com/target-page.html',
}
```

2. Update test brand in `buttonDataLid.spec.js` or add to `BRANDS_TO_TEST` in `buttonDataLidMultiBrand.spec.js`

## Troubleshooting

### No buttons found
- Check that the page has fully loaded (wait times may need adjustment)
- Verify the target URL is correct
- Check if buttons are loaded dynamically (may need longer waits)

### buttons missing data-lid
- This is expected and reported as a warning
- Use the CSV/JSON output to identify which buttons need data-lid added

### Login timeout
- Verify credentials in loginTestData.js are correct
- Check network connectivity to UAT environment
- Increase timeout values if needed

## Integration with CI/CD

These tests can be integrated into CI/CD pipelines:

```bash
# Run and generate report
npx playwright test buttonDataLidMultiBrand.spec.js --reporter=json

# Or with HTML report
npx playwright test buttonDataLidMultiBrand.spec.js --reporter=html
```

## Notes

- Tests are configured to run on Chromium only (Chrome-like browser)
- Default wait time for dynamic content is 3 seconds (adjustable)
- Each test generates timestamped output files to avoid overwrites
- Tests skip gracefully if brand is not found in test data
- Data-lid extraction uses intelligent deduplication to avoid counting the same button twice
