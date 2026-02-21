#!/usr/bin/env node
/**
 * =============================================================================
 * AGI Platform — Browser Recorder
 * =============================================================================
 * Records browser actions to a JSON file for later replay.
 *
 * Usage:
 *   node recorder.js start <task-name>   - Start recording
 *   node recorder.js log <action> <args> - Log an action
 *   node recorder.js stop                - Stop and save recording
 *
 * Example:
 *   node recorder.js start "login-flow"
 *   node recorder.js log navigate "https://example.com"
 *   node recorder.js log click "#login-btn"
 *   node recorder.js log type "#email" "{{user.email}}" --dynamic
 *   node recorder.js stop
 *
 * This creates recordings/login-flow.json that can be replayed with replayer.js
 * =============================================================================
 */

import fs from 'fs';
import path from 'path';

const command = process.argv[2];
const RECORDING_STATE_FILE = '/tmp/agi-recording-state.json';
const RECORDINGS_DIR = 'recordings';

function ensureRecordingsDir() {
    if (!fs.existsSync(RECORDINGS_DIR)) {
        fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
    }
}

function getState() {
    if (fs.existsSync(RECORDING_STATE_FILE)) {
        return JSON.parse(fs.readFileSync(RECORDING_STATE_FILE, 'utf8'));
    }
    return null;
}

function saveState(state) {
    fs.writeFileSync(RECORDING_STATE_FILE, JSON.stringify(state, null, 2));
}

function clearState() {
    if (fs.existsSync(RECORDING_STATE_FILE)) {
        fs.unlinkSync(RECORDING_STATE_FILE);
    }
}

if (!command) {
    console.error('Usage:');
    console.error('  node recorder.js start <task-name>   - Start recording');
    console.error('  node recorder.js log <action> <args> - Log an action');
    console.error('  node recorder.js stop                - Stop and save recording');
    console.error('');
    console.error('Example:');
    console.error('  node recorder.js start "login-flow"');
    console.error('  node recorder.js log navigate "https://example.com"');
    console.error('  node recorder.js log click "#login-btn"');
    console.error('  node recorder.js log type "#email" "{{user.email}}" --dynamic');
    console.error('  node recorder.js stop');
    process.exit(1);
}

if (command === 'start') {
    const taskName = process.argv[3];

    if (!taskName) {
        console.error('Error: Task name is required');
        console.error('Usage: node recorder.js start <task-name>');
        process.exit(1);
    }

    // Check if already recording
    const existingState = getState();
    if (existingState) {
        console.error(`Error: Already recording "${existingState.name}"`);
        console.error('Run "node recorder.js stop" first');
        process.exit(1);
    }

    // Initialize recording
    const recording = {
        name: taskName,
        created_at: new Date().toISOString(),
        steps: [],
        dynamic_slots: [],
        times_used: 0,
        success_rate: null
    };

    saveState(recording);
    console.log(`Started recording: ${taskName}`);
    console.log('Use "node recorder.js log <action> <args>" to add steps');
    console.log('Use "node recorder.js stop" to save the recording');

} else if (command === 'log') {
    const action = process.argv[3];
    const args = process.argv.slice(4);

    if (!action) {
        console.error('Error: Action is required');
        console.error('Usage: node recorder.js log <action> <selector> [value] [--dynamic]');
        process.exit(1);
    }

    const state = getState();
    if (!state) {
        console.error('Error: No recording in progress');
        console.error('Start a recording first with: node recorder.js start <task-name>');
        process.exit(1);
    }

    // Parse arguments
    const isDynamic = args.includes('--dynamic');
    const filteredArgs = args.filter(a => a !== '--dynamic');

    const step = {
        action: action,
        step_number: state.steps.length + 1
    };

    // Handle different action types
    switch (action) {
        case 'navigate':
            step.url = filteredArgs[0];
            step.description = `Navigate to ${step.url}`;
            break;

        case 'click':
            step.selector = filteredArgs[0];
            step.fallback_selectors = filteredArgs.slice(1);
            step.description = `Click ${step.selector}`;
            break;

        case 'type':
            step.selector = filteredArgs[0];
            step.value = filteredArgs[1];
            step.dynamic = isDynamic;
            step.description = `Type "${step.value}" into ${step.selector}`;
            if (isDynamic) {
                // Extract dynamic slot name
                const matches = step.value.match(/\{\{([^}]+)\}\}/g);
                if (matches) {
                    matches.forEach(match => {
                        const slotName = match.replace(/[{}]/g, '');
                        if (!state.dynamic_slots.includes(slotName)) {
                            state.dynamic_slots.push(slotName);
                        }
                    });
                }
            }
            break;

        case 'select':
            step.selector = filteredArgs[0];
            step.value = filteredArgs[1];
            step.dynamic = isDynamic;
            step.description = `Select "${step.value}" in ${step.selector}`;
            break;

        case 'wait':
            step.selector = filteredArgs[0];
            step.timeout = parseInt(filteredArgs[1]) || 30000;
            step.description = `Wait for ${step.selector}`;
            break;

        case 'scroll':
            step.direction = filteredArgs[0];
            step.amount = parseInt(filteredArgs[1]) || 500;
            step.description = `Scroll ${step.direction} by ${step.amount}px`;
            break;

        case 'screenshot':
            step.output_path = filteredArgs[0] || `step_${state.steps.length + 1}.png`;
            step.description = `Take screenshot: ${step.output_path}`;
            break;

        case 'pause':
            step.duration = parseInt(filteredArgs[0]) || 1000;
            step.description = `Pause for ${step.duration}ms`;
            break;

        default:
            // Generic step
            step.args = filteredArgs;
            step.description = `${action} ${filteredArgs.join(' ')}`;
    }

    state.steps.push(step);
    saveState(state);

    console.log(`Logged step ${step.step_number}: ${step.description}`);

} else if (command === 'stop') {
    const state = getState();

    if (!state) {
        console.error('Error: No recording in progress');
        process.exit(1);
    }

    if (state.steps.length === 0) {
        console.error('Warning: Recording has no steps');
    }

    // Save recording to file
    ensureRecordingsDir();
    const fileName = `${state.name.replace(/[^a-zA-Z0-9-_]/g, '-')}.json`;
    const filePath = path.join(RECORDINGS_DIR, fileName);

    fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
    clearState();

    console.log(`Recording saved: ${filePath}`);
    console.log(`Total steps: ${state.steps.length}`);
    if (state.dynamic_slots.length > 0) {
        console.log(`Dynamic slots: ${state.dynamic_slots.join(', ')}`);
    }
    console.log('');
    console.log('Replay with:');
    console.log(`  node scripts/browser/replayer.js ${filePath} '{"slot": "value"}'`);

} else if (command === 'status') {
    const state = getState();

    if (!state) {
        console.log('No recording in progress');
    } else {
        console.log(`Recording: ${state.name}`);
        console.log(`Steps: ${state.steps.length}`);
        console.log(`Dynamic slots: ${state.dynamic_slots.join(', ') || 'none'}`);
        console.log('');
        console.log('Steps:');
        state.steps.forEach((step, i) => {
            console.log(`  ${i + 1}. ${step.description}`);
        });
    }

} else if (command === 'cancel') {
    clearState();
    console.log('Recording cancelled');

} else {
    console.error(`Unknown command: ${command}`);
    console.error('Valid commands: start, log, stop, status, cancel');
    process.exit(1);
}
