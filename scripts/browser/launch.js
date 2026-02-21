#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Browser Launch
 * =============================================================================
 * Launches Chrome with the user's profile and keeps it open for interactive use.
 * This is useful for debugging and manual testing.
 *
 * Usage:
 *   CHROME_USER_DATA_DIR="/path/to/profile" node launch.js [--headless]
 *
 * Options:
 *   --headless    Run in headless mode (default: headed)
 *   --url <url>   Navigate to a specific URL after launch
 *
 * Example:
 *   CHROME_USER_DATA_DIR="$HOME/.config/google-chrome" node launch.js --url "https://github.com"
 * =============================================================================
 */

import { chromium } from 'playwright';
import fs from 'fs';

const args = process.argv.slice(2);
const isHeadless = args.includes('--headless');
const urlIndex = args.indexOf('--url');
const initialUrl = urlIndex !== -1 ? args[urlIndex + 1] : null;

const chromeUserDataDir = process.env.CHROME_USER_DATA_DIR;

if (!chromeUserDataDir) {
    console.error('ERROR: CHROME_USER_DATA_DIR environment variable not set');
    console.error('');
    console.error('Usage:');
    console.error('  CHROME_USER_DATA_DIR="/path/to/chrome/profile" node launch.js [options]');
    console.error('');
    console.error('Options:');
    console.error('  --headless    Run in headless mode');
    console.error('  --url <url>   Navigate to URL after launch');
    process.exit(1);
}

const STATE_FILE = '/tmp/agi-browser-session.json';

async function main() {
    console.log('='.repeat(60));
    console.log(' AGI Platform — Browser Session');
    console.log('='.repeat(60));
    console.log('');
    console.log(`  Profile: ${chromeUserDataDir}`);
    console.log(`  Mode: ${isHeadless ? 'headless' : 'headed'}`);
    if (initialUrl) {
        console.log(`  URL: ${initialUrl}`);
    }
    console.log('');

    try {
        // Launch browser with user profile
        const browser = await chromium.launchPersistentContext(chromeUserDataDir, {
            headless: isHeadless,
            channel: 'chrome',
            args: [
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        const page = await browser.newPage();
        await page.setViewportSize({ width: 1280, height: 720 });

        // Navigate to URL if provided
        if (initialUrl) {
            console.log(`Navigating to: ${initialUrl}`);
            await page.goto(initialUrl, {
                waitUntil: 'domcontentloaded',
                timeout: 30000
            });
        }

        // Save session info
        const sessionInfo = {
            started_at: new Date().toISOString(),
            profile: chromeUserDataDir,
            headless: isHeadless,
            pid: process.pid
        };
        fs.writeFileSync(STATE_FILE, JSON.stringify(sessionInfo, null, 2));

        console.log('Browser launched successfully!');
        console.log(`Session info saved to: ${STATE_FILE}`);
        console.log('');

        if (!isHeadless) {
            console.log('The browser will remain open for interaction.');
            console.log('Press Ctrl+C to close the browser and exit.');
            console.log('');

            // Keep the process running
            await new Promise(() => {});
        } else {
            console.log('Running in headless mode. Closing after initial load.');
            await browser.close();
        }

    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
}

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
    console.log('\nClosing browser...');
    process.exit(0);
});

main();
