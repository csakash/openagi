#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Browser Interact
 * =============================================================================
 * Performs interactions on a webpage (click, type, select, scroll).
 * Uses the user's Chrome profile for authenticated sessions.
 *
 * Usage:
 *   CHROME_USER_DATA_DIR="/path/to/profile" node interact.js <action> <selector> [value]
 *
 * Actions:
 *   click <selector>           - Click an element
 *   type <selector> <text>     - Type text into an input
 *   select <selector> <value>  - Select option in dropdown
 *   scroll <direction> <amount> - Scroll (direction: up/down/left/right)
 *   wait <selector>            - Wait for element to appear
 *   hover <selector>           - Hover over element
 *
 * Examples:
 *   node interact.js click "#submit-btn"
 *   node interact.js type "#search-input" "query text"
 *   node interact.js select "#country" "India"
 *   node interact.js scroll down 500
 * =============================================================================
 */

import { chromium } from 'playwright';

const action = process.argv[2];
const selector = process.argv[3];
const value = process.argv[4];

if (!action || !selector) {
    console.error('Usage: CHROME_USER_DATA_DIR="/path/to/profile" node interact.js <action> <selector> [value]');
    console.error('');
    console.error('Actions:');
    console.error('  click <selector>           - Click an element');
    console.error('  type <selector> <text>     - Type text into an input');
    console.error('  select <selector> <value>  - Select option in dropdown');
    console.error('  scroll <direction> <amount> - Scroll (up/down/left/right)');
    console.error('  wait <selector>            - Wait for element to appear');
    console.error('  hover <selector>           - Hover over element');
    console.error('');
    console.error('Examples:');
    console.error('  node interact.js click "#submit-btn"');
    console.error('  node interact.js type "#search-input" "query"');
    console.error('  node interact.js select "#country" "India"');
    console.error('  node interact.js scroll down 500');
    process.exit(1);
}

const chromeUserDataDir = process.env.CHROME_USER_DATA_DIR;

if (!chromeUserDataDir) {
    console.error('ERROR: CHROME_USER_DATA_DIR environment variable not set');
    process.exit(1);
}

// File to store browser state between calls
const STATE_FILE = '/tmp/agi-browser-state.json';
import fs from 'fs';

async function main() {
    let browser = null;
    let page = null;

    try {
        // Check if there's an existing browser session
        let currentUrl = null;
        if (fs.existsSync(STATE_FILE)) {
            try {
                const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
                currentUrl = state.url;
            } catch (e) {
                // Ignore state file errors
            }
        }

        // Launch browser with user profile
        browser = await chromium.launchPersistentContext(chromeUserDataDir, {
            headless: false, // Use headed mode for interactions
            channel: 'chrome',
            args: [
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-blink-features=AutomationControlled'
            ]
        });

        // Get or create page
        const pages = browser.pages();
        if (pages.length > 0) {
            page = pages[0];
        } else {
            page = await browser.newPage();
        }

        // If we have a URL from state, navigate to it (unless it's the scroll action with direction)
        if (action === 'navigate') {
            console.error(`Navigating to: ${selector}`);
            await page.goto(selector, {
                waitUntil: 'domcontentloaded',
                timeout: 30000
            });
            await page.waitForTimeout(1000);

            // Save state
            fs.writeFileSync(STATE_FILE, JSON.stringify({ url: page.url() }));

            console.log(`Navigated to: ${page.url()}`);
            console.log(`Title: ${await page.title()}`);

        } else if (action === 'click') {
            console.error(`Clicking: ${selector}`);
            await page.click(selector, { timeout: 10000 });
            await page.waitForTimeout(500);

            console.log(`Clicked: ${selector}`);
            console.log(`Current URL: ${page.url()}`);

        } else if (action === 'type') {
            if (!value) {
                console.error('Error: type action requires a value');
                process.exit(1);
            }
            console.error(`Typing into: ${selector}`);
            await page.fill(selector, value, { timeout: 10000 });

            console.log(`Typed "${value}" into ${selector}`);

        } else if (action === 'select') {
            if (!value) {
                console.error('Error: select action requires a value');
                process.exit(1);
            }
            console.error(`Selecting in: ${selector}`);
            await page.selectOption(selector, value, { timeout: 10000 });

            console.log(`Selected "${value}" in ${selector}`);

        } else if (action === 'scroll') {
            const direction = selector; // Repurpose selector as direction
            const amount = parseInt(value) || 500;

            let deltaX = 0;
            let deltaY = 0;

            switch (direction) {
                case 'down':
                    deltaY = amount;
                    break;
                case 'up':
                    deltaY = -amount;
                    break;
                case 'right':
                    deltaX = amount;
                    break;
                case 'left':
                    deltaX = -amount;
                    break;
                default:
                    console.error('Invalid scroll direction. Use: up, down, left, right');
                    process.exit(1);
            }

            await page.mouse.wheel(deltaX, deltaY);
            await page.waitForTimeout(300);

            console.log(`Scrolled ${direction} by ${amount}px`);

        } else if (action === 'wait') {
            console.error(`Waiting for: ${selector}`);
            await page.waitForSelector(selector, { timeout: 30000 });

            console.log(`Element found: ${selector}`);

        } else if (action === 'hover') {
            console.error(`Hovering over: ${selector}`);
            await page.hover(selector, { timeout: 10000 });

            console.log(`Hovered over: ${selector}`);

        } else {
            console.error(`Unknown action: ${action}`);
            console.error('Valid actions: click, type, select, scroll, wait, hover, navigate');
            process.exit(1);
        }

        // Save current URL to state
        fs.writeFileSync(STATE_FILE, JSON.stringify({ url: page.url() }));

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
