#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Browser Replayer
 * =============================================================================
 * Replays a recorded browser flow with dynamic values.
 *
 * Usage:
 *   CHROME_USER_DATA_DIR="/path/to/profile" \
 *     node replayer.js <recording.json> '<dynamic-values>'
 *
 * Example:
 *   CHROME_USER_DATA_DIR="$HOME/.config/google-chrome" \
 *     node replayer.js recordings/login-flow.json '{"user.email": "test@example.com"}'
 *
 * The replayer:
 *   1. Loads the recording
 *   2. Fills in dynamic slots with provided values
 *   3. Executes each step
 *   4. If primary selector fails, tries fallback selectors
 *   5. Reports success/failure per step
 *   6. Updates the recording's success_rate and times_used
 * =============================================================================
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const recordingPath = process.argv[2];
const dynamicValuesArg = process.argv[3] || '{}';

if (!recordingPath) {
    console.error('Usage: CHROME_USER_DATA_DIR="/path/to/profile" node replayer.js <recording.json> \'<dynamic-values>\'');
    console.error('');
    console.error('Example:');
    console.error('  node replayer.js recordings/login-flow.json \'{"user.email": "test@example.com"}\'');
    process.exit(1);
}

const chromeUserDataDir = process.env.CHROME_USER_DATA_DIR;

if (!chromeUserDataDir) {
    console.error('ERROR: CHROME_USER_DATA_DIR environment variable not set');
    process.exit(1);
}

// Parse dynamic values
let dynamicValues;
try {
    dynamicValues = JSON.parse(dynamicValuesArg);
} catch (e) {
    console.error('Error parsing dynamic values JSON:', e.message);
    process.exit(1);
}

// Load recording
if (!fs.existsSync(recordingPath)) {
    console.error(`Recording not found: ${recordingPath}`);
    process.exit(1);
}

const recording = JSON.parse(fs.readFileSync(recordingPath, 'utf8'));

/**
 * Replace dynamic slots in a string with actual values
 */
function replaceDynamicSlots(str, values) {
    if (typeof str !== 'string') return str;

    return str.replace(/\{\{([^}]+)\}\}/g, (match, slotName) => {
        if (values.hasOwnProperty(slotName)) {
            return values[slotName];
        }
        console.error(`Warning: No value provided for dynamic slot: ${slotName}`);
        return match;
    });
}

/**
 * Execute a single step
 */
async function executeStep(page, step, values) {
    const result = {
        step_number: step.step_number,
        action: step.action,
        description: step.description,
        success: false,
        error: null
    };

    try {
        switch (step.action) {
            case 'navigate':
                await page.goto(step.url, {
                    waitUntil: 'domcontentloaded',
                    timeout: 30000
                });
                await page.waitForTimeout(1000);
                break;

            case 'click':
                // Try primary selector first
                let clicked = false;
                const selectors = [step.selector, ...(step.fallback_selectors || [])];

                for (const selector of selectors) {
                    try {
                        await page.click(selector, { timeout: 5000 });
                        clicked = true;
                        break;
                    } catch (e) {
                        // Try next selector
                    }
                }

                if (!clicked) {
                    throw new Error(`Failed to click. Tried selectors: ${selectors.join(', ')}`);
                }
                await page.waitForTimeout(500);
                break;

            case 'type':
                const typeValue = step.dynamic
                    ? replaceDynamicSlots(step.value, values)
                    : step.value;
                await page.fill(step.selector, typeValue, { timeout: 10000 });
                break;

            case 'select':
                const selectValue = step.dynamic
                    ? replaceDynamicSlots(step.value, values)
                    : step.value;
                await page.selectOption(step.selector, selectValue, { timeout: 10000 });
                break;

            case 'wait':
                await page.waitForSelector(step.selector, {
                    timeout: step.timeout || 30000
                });
                break;

            case 'scroll':
                let deltaX = 0;
                let deltaY = 0;
                switch (step.direction) {
                    case 'down': deltaY = step.amount; break;
                    case 'up': deltaY = -step.amount; break;
                    case 'right': deltaX = step.amount; break;
                    case 'left': deltaX = -step.amount; break;
                }
                await page.mouse.wheel(deltaX, deltaY);
                await page.waitForTimeout(300);
                break;

            case 'screenshot':
                await page.screenshot({
                    path: step.output_path,
                    fullPage: true
                });
                break;

            case 'pause':
                await page.waitForTimeout(step.duration || 1000);
                break;

            default:
                console.error(`Unknown action: ${step.action}`);
        }

        result.success = true;

    } catch (error) {
        result.error = error.message;
    }

    return result;
}

async function main() {
    let browser = null;

    console.log('='.repeat(60));
    console.log(` Replaying: ${recording.name}`);
    console.log('='.repeat(60));
    console.log('');

    // Check for missing dynamic values
    const missingSlots = recording.dynamic_slots.filter(slot => !dynamicValues.hasOwnProperty(slot));
    if (missingSlots.length > 0) {
        console.error('Missing dynamic values for slots:', missingSlots.join(', '));
        console.error('');
        console.error('Provide values like:');
        console.error(`  '{"${missingSlots[0]}": "value"}'`);
        process.exit(1);
    }

    const results = [];
    let successCount = 0;

    try {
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
        await page.setViewportSize({ width: 1280, height: 720 });

        // Execute each step
        for (const step of recording.steps) {
            console.log(`Step ${step.step_number}: ${step.description}`);

            const result = await executeStep(page, step, dynamicValues);
            results.push(result);

            if (result.success) {
                console.log('  ✅ Success');
                successCount++;
            } else {
                console.log(`  ❌ Failed: ${result.error}`);
            }
        }

    } catch (error) {
        console.error(`Fatal error: ${error.message}`);
    } finally {
        if (browser) {
            await browser.close();
        }
    }

    // Calculate success rate
    const successRate = results.length > 0
        ? (successCount / results.length)
        : 0;

    // Update recording stats
    recording.times_used = (recording.times_used || 0) + 1;
    recording.success_rate = recording.success_rate
        ? (recording.success_rate * (recording.times_used - 1) + successRate) / recording.times_used
        : successRate;
    recording.last_used = new Date().toISOString();

    // Save updated recording
    fs.writeFileSync(recordingPath, JSON.stringify(recording, null, 2));

    // Summary
    console.log('');
    console.log('='.repeat(60));
    console.log(` Summary`);
    console.log('='.repeat(60));
    console.log(`  Steps: ${successCount}/${results.length} succeeded`);
    console.log(`  Success rate: ${(successRate * 100).toFixed(1)}%`);
    console.log(`  Times used: ${recording.times_used}`);
    console.log(`  Overall success rate: ${(recording.success_rate * 100).toFixed(1)}%`);
    console.log('');

    // Exit with error if any steps failed
    if (successCount < results.length) {
        process.exit(1);
    }
}

main();
