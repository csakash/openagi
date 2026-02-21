#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Screenshot
 * =============================================================================
 * Takes a screenshot of a webpage.
 * Uses the user's Chrome profile for authenticated sessions.
 *
 * Usage:
 *   CHROME_USER_DATA_DIR="/path/to/profile" node screenshot.js <url> <output-path>
 *
 * Example:
 *   CHROME_USER_DATA_DIR="$HOME/.config/google-chrome" \
 *     node screenshot.js "https://github.com" screenshots/github.png
 * =============================================================================
 */

import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const url = process.argv[2];
const outputPath = process.argv[3];

if (!url || !outputPath) {
    console.error('Usage: CHROME_USER_DATA_DIR="/path/to/profile" node screenshot.js <url> <output-path>');
    console.error('');
    console.error('Example:');
    console.error('  node screenshot.js "https://github.com" screenshots/github.png');
    process.exit(1);
}

const chromeUserDataDir = process.env.CHROME_USER_DATA_DIR;

if (!chromeUserDataDir) {
    console.error('ERROR: CHROME_USER_DATA_DIR environment variable not set');
    console.error('');
    console.error('This script requires the user\'s Chrome profile to access');
    console.error('authenticated sessions.');
    console.error('');
    console.error('Usage:');
    console.error('  CHROME_USER_DATA_DIR="/path/to/chrome/profile" node screenshot.js <url> <output>');
    process.exit(1);
}

async function main() {
    let browser = null;

    try {
        // Ensure output directory exists
        const outputDir = path.dirname(outputPath);
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        // Launch browser with user profile
        browser = await chromium.launchPersistentContext(chromeUserDataDir, {
            headless: true,
            channel: 'chrome',
            args: [
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        const page = await browser.newPage();

        // Set viewport
        await page.setViewportSize({ width: 1280, height: 720 });

        // Navigate to URL
        console.error(`Navigating to: ${url}`);
        await page.goto(url, {
            waitUntil: 'networkidle',
            timeout: 30000
        });

        // Wait a bit for dynamic content
        await page.waitForTimeout(2000);

        // Take screenshot
        await page.screenshot({
            path: outputPath,
            fullPage: true
        });

        console.log(`Screenshot saved: ${outputPath}`);

    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

main();
