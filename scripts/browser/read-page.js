#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Read Page
 * =============================================================================
 * Navigates to a URL and extracts semantic content from the page.
 * Uses the user's Chrome profile to inherit authenticated sessions.
 *
 * CRITICAL: CHROME_USER_DATA_DIR environment variable MUST be set.
 * This points to the user's actual Chrome profile (or a copy of it).
 * Without this, the browser has no sessions and will hit login walls.
 *
 * Usage:
 *   CHROME_USER_DATA_DIR="/path/to/chrome/profile" node read-page.js <url>
 *
 * Output:
 *   Semantic representation of the page to stdout
 *   - Page title
 *   - Headings hierarchy
 *   - Paragraph text
 *   - Links (text + href)
 *   - Forms and inputs
 *   - Buttons
 *   - Images (alt text)
 * =============================================================================
 */

import { chromium } from 'playwright';

const url = process.argv[2];

if (!url) {
    console.error('Usage: CHROME_USER_DATA_DIR="/path/to/profile" node read-page.js <url>');
    console.error('');
    console.error('Error: URL is required');
    process.exit(1);
}

const chromeUserDataDir = process.env.CHROME_USER_DATA_DIR;

if (!chromeUserDataDir) {
    console.error('='.repeat(60));
    console.error(' ERROR: CHROME_USER_DATA_DIR environment variable not set');
    console.error('='.repeat(60));
    console.error('');
    console.error('This script requires the user\'s Chrome profile to access');
    console.error('authenticated sessions. Without it, the browser has no');
    console.error('logged-in sessions and will hit login walls everywhere.');
    console.error('');
    console.error('Usage:');
    console.error('  CHROME_USER_DATA_DIR="/path/to/chrome/profile" node read-page.js <url>');
    console.error('');
    console.error('Common Chrome profile locations:');
    console.error('  macOS:  ~/Library/Application Support/Google/Chrome');
    console.error('  Linux:  ~/.config/google-chrome');
    console.error('');
    process.exit(1);
}

/**
 * Detects if the page is a login/authentication page
 */
function detectAuthPage(content, pageUrl) {
    const authIndicators = [
        // URL patterns
        /\/login/i,
        /\/signin/i,
        /\/auth/i,
        /\/sso/i,
        /\/oauth/i,
        /accounts\./i,
        /\/session/i,

        // Content patterns
        /sign\s*in/i,
        /log\s*in/i,
        /enter\s*password/i,
        /forgot\s*password/i,
        /create\s*account/i,
        /sign\s*up/i,
    ];

    // Check URL
    for (const pattern of authIndicators.slice(0, 7)) {
        if (pattern.test(pageUrl)) {
            return true;
        }
    }

    // Check for password fields in content
    if (content.includes('type="password"') || content.includes("type='password'")) {
        // Multiple password fields or login-specific elements
        const passwordCount = (content.match(/type=["']password["']/g) || []).length;
        if (passwordCount >= 1) {
            // Check for login form context
            const lowerContent = content.toLowerCase();
            if (lowerContent.includes('sign in') ||
                lowerContent.includes('log in') ||
                lowerContent.includes('login') ||
                lowerContent.includes('signin')) {
                return true;
            }
        }
    }

    return false;
}

/**
 * Extracts semantic content from the page
 */
async function extractPageContent(page) {
    return await page.evaluate(() => {
        const result = {
            title: document.title,
            url: window.location.href,
            headings: [],
            paragraphs: [],
            links: [],
            buttons: [],
            forms: [],
            images: [],
            lists: [],
            tables: []
        };

        // Helper to clean text
        const cleanText = (text) => {
            return text ? text.replace(/\s+/g, ' ').trim() : '';
        };

        // Helper to check if element is visible
        const isVisible = (el) => {
            const style = window.getComputedStyle(el);
            return style.display !== 'none' &&
                   style.visibility !== 'hidden' &&
                   style.opacity !== '0' &&
                   el.offsetParent !== null;
        };

        // Extract headings
        document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(h => {
            if (isVisible(h)) {
                const text = cleanText(h.textContent);
                if (text) {
                    result.headings.push({
                        level: parseInt(h.tagName[1]),
                        text: text
                    });
                }
            }
        });

        // Extract paragraphs
        document.querySelectorAll('p').forEach(p => {
            if (isVisible(p)) {
                const text = cleanText(p.textContent);
                if (text && text.length > 20) { // Skip very short paragraphs
                    result.paragraphs.push(text);
                }
            }
        });

        // Extract links
        document.querySelectorAll('a[href]').forEach(a => {
            if (isVisible(a)) {
                const text = cleanText(a.textContent);
                const href = a.getAttribute('href');
                if (text && href && !href.startsWith('javascript:')) {
                    result.links.push({
                        text: text.substring(0, 100),
                        href: href
                    });
                }
            }
        });

        // Extract buttons
        document.querySelectorAll('button, input[type="submit"], input[type="button"], [role="button"]').forEach(btn => {
            if (isVisible(btn)) {
                const text = cleanText(btn.textContent || btn.value || btn.getAttribute('aria-label') || '');
                if (text) {
                    result.buttons.push(text);
                }
            }
        });

        // Extract forms
        document.querySelectorAll('form').forEach(form => {
            const formData = {
                action: form.action,
                method: form.method,
                inputs: []
            };

            form.querySelectorAll('input, select, textarea').forEach(input => {
                if (isVisible(input)) {
                    const inputData = {
                        type: input.type || input.tagName.toLowerCase(),
                        name: input.name || '',
                        placeholder: input.placeholder || '',
                        label: ''
                    };

                    // Try to find associated label
                    if (input.id) {
                        const label = document.querySelector(`label[for="${input.id}"]`);
                        if (label) {
                            inputData.label = cleanText(label.textContent);
                        }
                    }

                    formData.inputs.push(inputData);
                }
            });

            if (formData.inputs.length > 0) {
                result.forms.push(formData);
            }
        });

        // Extract images
        document.querySelectorAll('img[alt]').forEach(img => {
            if (isVisible(img)) {
                const alt = cleanText(img.alt);
                if (alt && alt.length > 2) {
                    result.images.push({
                        alt: alt,
                        src: img.src ? img.src.substring(0, 200) : ''
                    });
                }
            }
        });

        // Extract lists
        document.querySelectorAll('ul, ol').forEach(list => {
            if (isVisible(list)) {
                const items = [];
                list.querySelectorAll(':scope > li').forEach(li => {
                    const text = cleanText(li.textContent);
                    if (text) {
                        items.push(text.substring(0, 200));
                    }
                });
                if (items.length > 0 && items.length <= 20) {
                    result.lists.push(items);
                }
            }
        });

        // Extract tables
        document.querySelectorAll('table').forEach(table => {
            if (isVisible(table)) {
                const tableData = {
                    headers: [],
                    rows: []
                };

                table.querySelectorAll('th').forEach(th => {
                    tableData.headers.push(cleanText(th.textContent));
                });

                table.querySelectorAll('tbody tr').forEach((tr, i) => {
                    if (i < 10) { // Limit rows
                        const row = [];
                        tr.querySelectorAll('td').forEach(td => {
                            row.push(cleanText(td.textContent).substring(0, 100));
                        });
                        if (row.length > 0) {
                            tableData.rows.push(row);
                        }
                    }
                });

                if (tableData.headers.length > 0 || tableData.rows.length > 0) {
                    result.tables.push(tableData);
                }
            }
        });

        return result;
    });
}

/**
 * Formats extracted content for output
 */
function formatOutput(content, isAuthPage) {
    let output = '';

    if (isAuthPage) {
        output += '='.repeat(60) + '\n';
        output += ' WARNING: AUTH_REQUIRED\n';
        output += '='.repeat(60) + '\n';
        output += 'This page appears to be a login/authentication page.\n';
        output += 'The session may have expired or you may not be logged in.\n';
        output += '\n';
    }

    output += `# ${content.title}\n`;
    output += `URL: ${content.url}\n`;
    output += '\n';

    // Headings
    if (content.headings.length > 0) {
        output += '## Page Structure\n\n';
        content.headings.forEach(h => {
            const indent = '  '.repeat(h.level - 1);
            output += `${indent}${'#'.repeat(h.level)} ${h.text}\n`;
        });
        output += '\n';
    }

    // Main content (paragraphs)
    if (content.paragraphs.length > 0) {
        output += '## Content\n\n';
        content.paragraphs.slice(0, 20).forEach(p => {
            output += `${p}\n\n`;
        });
    }

    // Links
    if (content.links.length > 0) {
        output += '## Links\n\n';
        const uniqueLinks = [...new Map(content.links.map(l => [l.text + l.href, l])).values()];
        uniqueLinks.slice(0, 30).forEach(link => {
            output += `[LINK: "${link.text}" → ${link.href}]\n`;
        });
        output += '\n';
    }

    // Buttons
    if (content.buttons.length > 0) {
        output += '## Interactive Elements\n\n';
        const uniqueButtons = [...new Set(content.buttons)];
        uniqueButtons.forEach(btn => {
            output += `[BUTTON: "${btn}"]\n`;
        });
        output += '\n';
    }

    // Forms
    if (content.forms.length > 0) {
        output += '## Forms\n\n';
        content.forms.forEach((form, i) => {
            output += `Form ${i + 1}:\n`;
            form.inputs.forEach(input => {
                const label = input.label || input.placeholder || input.name || 'unnamed';
                output += `  [INPUT: ${label} (type=${input.type})]\n`;
            });
            output += '\n';
        });
    }

    // Tables
    if (content.tables.length > 0) {
        output += '## Tables\n\n';
        content.tables.forEach((table, i) => {
            output += `Table ${i + 1}:\n`;
            if (table.headers.length > 0) {
                output += `  Headers: ${table.headers.join(' | ')}\n`;
            }
            table.rows.slice(0, 5).forEach(row => {
                output += `  Row: ${row.join(' | ')}\n`;
            });
            output += '\n';
        });
    }

    // Lists
    if (content.lists.length > 0) {
        output += '## Lists\n\n';
        content.lists.slice(0, 5).forEach((list, i) => {
            output += `List ${i + 1}:\n`;
            list.slice(0, 10).forEach(item => {
                output += `  - ${item}\n`;
            });
            output += '\n';
        });
    }

    // Images
    if (content.images.length > 0) {
        output += '## Images\n\n';
        content.images.slice(0, 10).forEach(img => {
            output += `[IMAGE: "${img.alt}"]\n`;
        });
        output += '\n';
    }

    return output;
}

async function main() {
    let browser = null;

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

        // Navigate to URL
        console.error(`Navigating to: ${url}`);
        await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: 30000
        });

        // Wait a bit for dynamic content
        await page.waitForTimeout(2000);

        // Get page HTML for auth detection
        const html = await page.content();
        const finalUrl = page.url();

        // Detect if this is a login page
        const isAuthPage = detectAuthPage(html, finalUrl);

        // Extract content
        const content = await extractPageContent(page);

        // Format and output
        const output = formatOutput(content, isAuthPage);
        console.log(output);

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
