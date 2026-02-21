#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Extract Text
 * =============================================================================
 * Fetches a URL and extracts the main article text.
 * Strips navigation, ads, footers, and other non-content elements.
 *
 * Usage:
 *   node extract-text.js <url>
 *
 * Example:
 *   node extract-text.js "https://example.com/article"
 * =============================================================================
 */

const url = process.argv[2];

if (!url) {
    console.error('Usage: node extract-text.js <url>');
    console.error('');
    console.error('Example:');
    console.error('  node extract-text.js "https://example.com/article"');
    process.exit(1);
}

async function fetchAndExtract(targetUrl) {
    try {
        // Fetch the page
        const response = await fetch(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const html = await response.text();

        // Simple text extraction without external dependencies
        let text = html;

        // Remove script and style tags
        text = text.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
        text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
        text = text.replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '');

        // Remove nav, header, footer, aside (common non-content elements)
        text = text.replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '');
        text = text.replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '');
        text = text.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '');
        text = text.replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, '');

        // Remove comments
        text = text.replace(/<!--[\s\S]*?-->/g, '');

        // Try to find main content area
        let mainContent = '';
        const mainMatch = text.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        const articleMatch = text.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
        const contentMatch = text.match(/<div[^>]*(?:class|id)="[^"]*(?:content|article|post|entry|main)[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

        if (mainMatch) {
            mainContent = mainMatch[1];
        } else if (articleMatch) {
            mainContent = articleMatch[1];
        } else if (contentMatch) {
            mainContent = contentMatch[1];
        } else {
            // Fall back to body content
            const bodyMatch = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
            mainContent = bodyMatch ? bodyMatch[1] : text;
        }

        // Convert headings to markdown-style
        mainContent = mainContent.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n');
        mainContent = mainContent.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n');
        mainContent = mainContent.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n');
        mainContent = mainContent.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n');
        mainContent = mainContent.replace(/<h5[^>]*>([\s\S]*?)<\/h5>/gi, '\n\n##### $1\n\n');
        mainContent = mainContent.replace(/<h6[^>]*>([\s\S]*?)<\/h6>/gi, '\n\n###### $1\n\n');

        // Convert paragraphs
        mainContent = mainContent.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n$1\n');

        // Convert line breaks
        mainContent = mainContent.replace(/<br\s*\/?>/gi, '\n');

        // Convert list items
        mainContent = mainContent.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '• $1\n');

        // Remove remaining HTML tags
        mainContent = mainContent.replace(/<[^>]+>/g, '');

        // Decode HTML entities
        mainContent = mainContent
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&rsquo;/g, "'")
            .replace(/&lsquo;/g, "'")
            .replace(/&rdquo;/g, '"')
            .replace(/&ldquo;/g, '"')
            .replace(/&mdash;/g, '—')
            .replace(/&ndash;/g, '–')
            .replace(/&#\d+;/g, '');

        // Clean up whitespace
        mainContent = mainContent
            .replace(/\t/g, ' ')
            .replace(/ +/g, ' ')
            .replace(/\n\s*\n\s*\n/g, '\n\n')
            .trim();

        // Extract title
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : 'Untitled';

        // Output
        console.log(`# ${title}`);
        console.log(`Source: ${targetUrl}`);
        console.log('');
        console.log('---');
        console.log('');
        console.log(mainContent);

    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
}

fetchAndExtract(url);
