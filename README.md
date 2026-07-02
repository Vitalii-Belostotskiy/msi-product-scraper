# MSI Product Page Scraper

A small Playwright-based scraper that extracts product data from a single MSI product detail page and saves it as a normalized JSON object.

Target page: https://us-store.msi.com/Motherboards/Intel-Platform-Motherboard/INTEL-Z890/MAG-Z890-TOMAHAWK-WIFI

## Requirements

- Node.js
- Google Chrome installed (the scraper launches via Playwright's `channel: "chrome"`, see Notes below)

## Setup

```bash
npm install
npx playwright install chromium
```

## Run

```bash
npm run scrape
```

This opens the product page, extracts the data, and writes the result to `output/product.json`.

## Notes

- The target site is protected by Akamai bot detection, which blocks Playwright's default headless Chromium (its fingerprint gets flagged). Launching with `channel: "chrome"` (the real installed Chrome binary) avoids this. Because of this, Chrome must be installed on the machine running the scraper.
- Fields not present on the page (e.g. `gtin`, `sale_price` when there's no discount) are set to `null` rather than guessed, per the task requirements.
- `mpn` is filled from the "Manufacturer Number" spec row, since the page doesn't expose a separately labeled MPN field.
