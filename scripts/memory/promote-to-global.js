#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Promote to Global Memory
 * =============================================================================
 * Copies learnings from a project to global memory.
 * This makes knowledge accumulated in one project available to future projects.
 *
 * Usage:
 *   node promote-to-global.js <project-path>
 *
 * What it promotes:
 *   - Agent identities that worked well → agent-archetypes/
 *   - Domain knowledge learned → domains/
 *   - Browser recordings → site-recordings/
 *   - Project patterns → patterns/patterns.json
 *   - Retrospectives → retrospectives/
 *
 * Example:
 *   node promote-to-global.js projects/jewelry-crm
 * =============================================================================
 */

import fs from 'fs';
import path from 'path';

const projectPath = process.argv[2];

if (!projectPath) {
    console.error('Usage: node promote-to-global.js <project-path>');
    console.error('');
    console.error('Example:');
    console.error('  node promote-to-global.js projects/jewelry-crm');
    process.exit(1);
}

// Resolve paths
const globalMemoryDir = path.resolve('global-memory');
const projectDir = path.resolve(projectPath);

if (!fs.existsSync(projectDir)) {
    console.error(`Error: Project not found: ${projectDir}`);
    process.exit(1);
}

if (!fs.existsSync(globalMemoryDir)) {
    console.error(`Error: Global memory directory not found: ${globalMemoryDir}`);
    process.exit(1);
}

// Get project name from path
const projectName = path.basename(projectDir);

console.log('='.repeat(60));
console.log(' Promoting Project Learnings to Global Memory');
console.log('='.repeat(60));
console.log('');
console.log(`  Project: ${projectName}`);
console.log(`  Path: ${projectDir}`);
console.log('');

let promoted = 0;

// 1. Promote successful agent identities
function promoteAgentIdentities() {
    const agentsDir = path.join(projectDir, '.agents');

    if (!fs.existsSync(agentsDir)) {
        console.log('  No agents directory found');
        return;
    }

    const agents = fs.readdirSync(agentsDir).filter(f => {
        return fs.statSync(path.join(agentsDir, f)).isDirectory();
    });

    console.log(`  Found ${agents.length} agents`);

    for (const agentRole of agents) {
        const agentDir = path.join(agentsDir, agentRole);
        const statusPath = path.join(agentDir, 'status.yaml');
        const identityPath = path.join(agentDir, 'identity.md');

        // Check if agent completed successfully
        if (fs.existsSync(statusPath) && fs.existsSync(identityPath)) {
            const status = fs.readFileSync(statusPath, 'utf8');

            if (status.includes('status: completed') || status.includes('status: done')) {
                // This agent was successful - promote its identity
                const archetypePath = path.join(
                    globalMemoryDir,
                    'agent-archetypes',
                    `${projectName}-${agentRole}.md`
                );

                // Add project context to the identity
                let identity = fs.readFileSync(identityPath, 'utf8');
                const header = `# Agent Archetype: ${agentRole}\n\n`;
                const meta = `*Derived from project: ${projectName}*\n\n---\n\n`;

                fs.writeFileSync(archetypePath, header + meta + identity);
                console.log(`    ✅ Promoted ${agentRole} identity → agent-archetypes/`);
                promoted++;
            }
        }
    }
}

// 2. Promote domain knowledge
function promoteDomainKnowledge() {
    const agentsDir = path.join(projectDir, '.agents');

    if (!fs.existsSync(agentsDir)) {
        return;
    }

    const combinedKnowledge = {};

    // Collect semantic memory from all agents
    const agents = fs.readdirSync(agentsDir).filter(f => {
        return fs.statSync(path.join(agentsDir, f)).isDirectory();
    });

    for (const agentRole of agents) {
        const semanticPath = path.join(agentsDir, agentRole, 'memory', 'semantic.json');

        if (fs.existsSync(semanticPath)) {
            try {
                const semantic = JSON.parse(fs.readFileSync(semanticPath, 'utf8'));

                if (Object.keys(semantic).length > 0) {
                    combinedKnowledge[agentRole] = semantic;
                }
            } catch (e) {
                // Invalid JSON, skip
            }
        }
    }

    if (Object.keys(combinedKnowledge).length > 0) {
        const domainPath = path.join(
            globalMemoryDir,
            'domains',
            `${projectName}.json`
        );

        fs.writeFileSync(domainPath, JSON.stringify({
            project: projectName,
            promoted_at: new Date().toISOString(),
            knowledge: combinedKnowledge
        }, null, 2));

        console.log(`    ✅ Promoted domain knowledge → domains/${projectName}.json`);
        promoted++;
    }
}

// 3. Promote browser recordings
function promoteRecordings() {
    const recordingsDir = path.join(projectDir, 'recordings');

    if (!fs.existsSync(recordingsDir)) {
        return;
    }

    const recordings = fs.readdirSync(recordingsDir).filter(f => f.endsWith('.json'));

    for (const recording of recordings) {
        const srcPath = path.join(recordingsDir, recording);

        try {
            const data = JSON.parse(fs.readFileSync(srcPath, 'utf8'));

            // Skip recordings with low success rate
            if (data.success_rate && data.success_rate < 0.5) {
                continue;
            }

            // Extract domain from first navigate step
            const navigateStep = data.steps?.find(s => s.action === 'navigate');
            if (navigateStep) {
                try {
                    const url = new URL(navigateStep.url);
                    const domain = url.hostname;

                    const destDir = path.join(globalMemoryDir, 'site-recordings', domain);
                    fs.mkdirSync(destDir, { recursive: true });

                    const destPath = path.join(destDir, recording);
                    fs.copyFileSync(srcPath, destPath);

                    console.log(`    ✅ Promoted recording → site-recordings/${domain}/${recording}`);
                    promoted++;
                } catch (e) {
                    // Invalid URL, skip
                }
            }
        } catch (e) {
            // Invalid JSON, skip
        }
    }
}

// 4. Promote patterns
function promotePatterns() {
    const decisionsPath = path.join(projectDir, '.project', 'decisions-log.json');

    if (!fs.existsSync(decisionsPath)) {
        return;
    }

    try {
        const decisions = JSON.parse(fs.readFileSync(decisionsPath, 'utf8'));

        if (!Array.isArray(decisions) || decisions.length === 0) {
            return;
        }

        // Load existing patterns
        const patternsPath = path.join(globalMemoryDir, 'patterns', 'patterns.json');
        let patterns = { learned_patterns: [], anti_patterns: [], last_updated: null };

        if (fs.existsSync(patternsPath)) {
            try {
                patterns = JSON.parse(fs.readFileSync(patternsPath, 'utf8'));
            } catch (e) {
                // Use default
            }
        }

        // Extract high-confidence decisions as patterns
        const highConfidenceDecisions = decisions.filter(d => d.confidence >= 0.8);

        for (const decision of highConfidenceDecisions) {
            const pattern = {
                project: projectName,
                context: decision.context,
                decision: decision.decision,
                reasoning: decision.reasoning,
                confidence: decision.confidence,
                added_at: new Date().toISOString()
            };

            // Check if similar pattern already exists
            const exists = patterns.learned_patterns.some(p =>
                p.context === pattern.context && p.decision === pattern.decision
            );

            if (!exists) {
                patterns.learned_patterns.push(pattern);
            }
        }

        patterns.last_updated = new Date().toISOString();
        fs.writeFileSync(patternsPath, JSON.stringify(patterns, null, 2));

        if (highConfidenceDecisions.length > 0) {
            console.log(`    ✅ Promoted ${highConfidenceDecisions.length} patterns → patterns/patterns.json`);
            promoted++;
        }
    } catch (e) {
        // Invalid JSON, skip
    }
}

// 5. Create retrospective
function createRetrospective() {
    const projectDefPath = path.join(projectDir, '.project', 'definition.yaml');
    const statusPath = path.join(projectDir, '.project', 'status.yaml');
    const decisionsPath = path.join(projectDir, '.project', 'decisions-log.json');

    const retrospective = {
        project: projectName,
        created_at: new Date().toISOString(),
        definition: null,
        final_status: null,
        decision_count: 0,
        agents_used: [],
        key_learnings: []
    };

    // Load project info
    if (fs.existsSync(projectDefPath)) {
        retrospective.definition = fs.readFileSync(projectDefPath, 'utf8');
    }

    if (fs.existsSync(statusPath)) {
        retrospective.final_status = fs.readFileSync(statusPath, 'utf8');
    }

    if (fs.existsSync(decisionsPath)) {
        try {
            const decisions = JSON.parse(fs.readFileSync(decisionsPath, 'utf8'));
            retrospective.decision_count = decisions.length;
        } catch (e) {
            // Skip
        }
    }

    // List agents used
    const agentsDir = path.join(projectDir, '.agents');
    if (fs.existsSync(agentsDir)) {
        retrospective.agents_used = fs.readdirSync(agentsDir).filter(f => {
            return fs.statSync(path.join(agentsDir, f)).isDirectory();
        });
    }

    // Save retrospective
    const retroPath = path.join(
        globalMemoryDir,
        'retrospectives',
        `${projectName}-${Date.now()}.json`
    );

    fs.writeFileSync(retroPath, JSON.stringify(retrospective, null, 2));
    console.log(`    ✅ Created retrospective → retrospectives/`);
    promoted++;
}

// Run all promotions
console.log('Promoting learnings...');
console.log('');

promoteAgentIdentities();
promoteDomainKnowledge();
promoteRecordings();
promotePatterns();
createRetrospective();

console.log('');
console.log('='.repeat(60));
console.log(`  Promotion complete: ${promoted} items promoted`);
console.log('='.repeat(60));
