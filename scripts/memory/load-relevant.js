#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Load Relevant Memories
 * =============================================================================
 * Finds and loads relevant memories for a given context.
 * Uses simple keyword matching to find relevant entries from global memory.
 *
 * Usage:
 *   node load-relevant.js "<context>" <memory-dir> [max-tokens]
 *
 * Arguments:
 *   context     - Description of the task/goal to find memories for
 *   memory-dir  - Directory containing memory files (default: global-memory/)
 *   max-tokens  - Maximum tokens to return (default: 2000)
 *
 * Example:
 *   node load-relevant.js "jewelry manufacturing CRM" global-memory/
 *
 * Scans:
 *   - domains/*.json - Domain knowledge
 *   - patterns/patterns.json - Learned patterns
 *   - retrospectives/*.json - Past project analyses
 *   - agent-archetypes/*.md - Successful agent configurations
 * =============================================================================
 */

import fs from 'fs';
import path from 'path';

const context = process.argv[2];
const memoryDir = process.argv[3] || 'global-memory';
const maxTokens = parseInt(process.argv[4]) || 2000;

if (!context) {
    console.error('Usage: node load-relevant.js "<context>" [memory-dir] [max-tokens]');
    console.error('');
    console.error('Example:');
    console.error('  node load-relevant.js "jewelry manufacturing CRM" global-memory/');
    process.exit(1);
}

// Extract keywords from context
function extractKeywords(text) {
    // Remove common words and split into keywords
    const stopWords = new Set([
        'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
        'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
        'should', 'may', 'might', 'must', 'can', 'need', 'to', 'of', 'in',
        'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through',
        'during', 'before', 'after', 'above', 'below', 'between', 'under',
        'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where',
        'why', 'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some',
        'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
        'too', 'very', 's', 't', 'just', 'don', 'now', 'and', 'or', 'but',
        'if', 'because', 'until', 'while', 'build', 'create', 'make', 'get'
    ]);

    return text.toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 2 && !stopWords.has(word));
}

// Calculate relevance score based on keyword matches
function calculateRelevance(text, keywords) {
    const textLower = text.toLowerCase();
    let score = 0;

    for (const keyword of keywords) {
        // Count occurrences
        const regex = new RegExp(keyword, 'gi');
        const matches = textLower.match(regex);
        if (matches) {
            score += matches.length;
        }
    }

    return score;
}

// Rough token estimation (4 chars = 1 token)
function estimateTokens(text) {
    return Math.ceil(text.length / 4);
}

// Recursively find all JSON and MD files in a directory
function findFiles(dir, extensions = ['.json', '.md']) {
    const files = [];

    if (!fs.existsSync(dir)) {
        return files;
    }

    const items = fs.readdirSync(dir);

    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
            files.push(...findFiles(fullPath, extensions));
        } else if (extensions.some(ext => item.endsWith(ext))) {
            files.push(fullPath);
        }
    }

    return files;
}

// Load and score a memory file
function loadAndScoreFile(filePath, keywords) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const score = calculateRelevance(content, keywords);

        if (score === 0) {
            return null;
        }

        // Parse JSON files to extract structured content
        if (filePath.endsWith('.json')) {
            try {
                const data = JSON.parse(content);
                return {
                    path: filePath,
                    score: score,
                    type: 'json',
                    content: JSON.stringify(data, null, 2),
                    tokens: estimateTokens(content)
                };
            } catch (e) {
                // Invalid JSON, treat as text
            }
        }

        return {
            path: filePath,
            score: score,
            type: 'text',
            content: content,
            tokens: estimateTokens(content)
        };
    } catch (e) {
        return null;
    }
}

// Main function
function main() {
    const keywords = extractKeywords(context);

    if (keywords.length === 0) {
        console.error('No keywords extracted from context');
        process.exit(1);
    }

    console.error(`Searching for memories related to: ${context}`);
    console.error(`Keywords: ${keywords.join(', ')}`);
    console.error(`Memory directory: ${memoryDir}`);
    console.error('');

    // Find all memory files
    const files = findFiles(memoryDir);
    console.error(`Found ${files.length} memory files`);

    // Score each file
    const scoredFiles = files
        .map(f => loadAndScoreFile(f, keywords))
        .filter(f => f !== null)
        .sort((a, b) => b.score - a.score);

    console.error(`${scoredFiles.length} relevant files found`);
    console.error('');

    if (scoredFiles.length === 0) {
        console.log('# Relevant Memories');
        console.log('');
        console.log('No relevant memories found for this context.');
        process.exit(0);
    }

    // Build output within token limit
    let output = '# Relevant Memories\n\n';
    output += `Context: ${context}\n\n`;
    output += '---\n\n';

    let tokenCount = estimateTokens(output);

    for (const file of scoredFiles) {
        const section = `## ${path.relative(memoryDir, file.path)}\n\n`;
        const contentPreview = file.content.length > 2000
            ? file.content.substring(0, 2000) + '\n... (truncated)'
            : file.content;

        const sectionContent = section + '```\n' + contentPreview + '\n```\n\n';
        const sectionTokens = estimateTokens(sectionContent);

        if (tokenCount + sectionTokens > maxTokens) {
            output += `\n... (${scoredFiles.length - scoredFiles.indexOf(file)} more files not shown due to token limit)\n`;
            break;
        }

        output += sectionContent;
        tokenCount += sectionTokens;
    }

    console.log(output);
}

main();
