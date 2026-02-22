#!/bin/bash
# =============================================================================
# AGI Platform — Agent Spawner
# =============================================================================
# Spawns a sub-agent as a claude CLI process.
# The agent reads its identity.md as system prompt and task-prompt.md as the task.
# It executes autonomously, writes outputs to its output/ directory, and exits.
#
# Usage: bash scripts/spawn-agent.sh <agent-role> <project-path>
#
# Example:
#   bash scripts/spawn-agent.sh pm projects/jewelry-crm
#
# The agent directory must exist at <project-path>/.agents/<agent-role>/
# with at least identity.md and task-prompt.md files.
# =============================================================================

set -e

AGENT_ROLE=$1
PROJECT_PATH=$2

# Validate arguments
if [ -z "$AGENT_ROLE" ] || [ -z "$PROJECT_PATH" ]; then
    echo "Usage: bash scripts/spawn-agent.sh <agent-role> <project-path>"
    echo ""
    echo "Example:"
    echo "  bash scripts/spawn-agent.sh pm projects/jewelry-crm"
    exit 1
fi

# Resolve to absolute path
PROJECT_PATH=$(cd "$PROJECT_PATH" 2>/dev/null && pwd)
AGENT_DIR="$PROJECT_PATH/.agents/$AGENT_ROLE"

# Verify agent directory exists
if [ ! -d "$AGENT_DIR" ]; then
    echo "Error: Agent directory not found: $AGENT_DIR"
    exit 1
fi

# Verify required files exist
if [ ! -f "$AGENT_DIR/identity.md" ]; then
    echo "Error: identity.md not found for $AGENT_ROLE"
    echo "Expected at: $AGENT_DIR/identity.md"
    exit 1
fi

if [ ! -f "$AGENT_DIR/task-prompt.md" ]; then
    echo "Error: task-prompt.md not found for $AGENT_ROLE"
    echo "Expected at: $AGENT_DIR/task-prompt.md"
    exit 1
fi

# Read task and identity
TASK=$(cat "$AGENT_DIR/task-prompt.md")
IDENTITY=$(cat "$AGENT_DIR/identity.md")

# Create output and memory directories if they don't exist
mkdir -p "$AGENT_DIR/output"
mkdir -p "$AGENT_DIR/memory"
mkdir -p "$AGENT_DIR/context"

# Initialize memory files if they don't exist
[ ! -f "$AGENT_DIR/memory/episodic.json" ] && echo "[]" > "$AGENT_DIR/memory/episodic.json"
[ ! -f "$AGENT_DIR/memory/decisions.json" ] && echo "[]" > "$AGENT_DIR/memory/decisions.json"
[ ! -f "$AGENT_DIR/memory/semantic.json" ] && echo "{}" > "$AGENT_DIR/memory/semantic.json"
[ ! -f "$AGENT_DIR/memory/procedural.json" ] && echo "[]" > "$AGENT_DIR/memory/procedural.json"

# Update status to working
cat > "$AGENT_DIR/status.yaml" << EOF
status: working
agent_role: $AGENT_ROLE
project: $PROJECT_PATH
started_at: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
current_action: "Starting execution"
progress: 0
EOF

echo "============================================================"
echo " AGI Platform — Spawning Agent"
echo "============================================================"
echo ""
echo "  Agent Role: $AGENT_ROLE"
echo "  Project:    $PROJECT_PATH"
echo "  Identity:   $AGENT_DIR/identity.md"
echo "  Task:       $AGENT_DIR/task-prompt.md"
echo "  Output:     $AGENT_DIR/output/"
echo ""
echo "============================================================"
echo ""

# Change to project directory so agent has correct working directory
cd "$PROJECT_PATH"

# Spawn the agent using claude CLI
# We combine identity and task into a single prompt since --system-prompt
# may not be available in all Claude Code versions
COMBINED_PROMPT="<system>
$IDENTITY
</system>

<task>
$TASK
</task>

Begin executing your task now. Remember to:
1. Check the access registry before using any tools or services
2. Log your actions to your memory files
3. Update your status.yaml periodically
4. Write your outputs to your output/ directory
5. Write a completion.md summary when done"

# Try to spawn with claude CLI
# Using -p for non-interactive mode
if command -v claude &> /dev/null; then
    claude -p "$COMBINED_PROMPT" \
        --allowedTools "Bash,Read,Write,Edit,Glob,Grep,WebFetch,WebSearch" \
        --max-turns 100 \
        2>&1 | tee "$AGENT_DIR/execution-log.txt"

    EXIT_CODE=${PIPESTATUS[0]}
else
    echo "Error: claude CLI not found"
    echo "Please ensure Claude Code is installed and the 'claude' command is available"
    EXIT_CODE=1
fi

# Update status based on exit code
if [ $EXIT_CODE -eq 0 ]; then
    # Check if completion.md was created
    if [ -f "$AGENT_DIR/output/completion.md" ]; then
        STATUS="completed"
    else
        STATUS="completed_no_summary"
    fi

    cat >> "$AGENT_DIR/status.yaml" << EOF
completed_at: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
exit_code: $EXIT_CODE
status: $STATUS
progress: 100
EOF

    echo ""
    echo "============================================================"
    echo " Agent $AGENT_ROLE completed successfully"
    echo "============================================================"
    echo ""
    echo "Outputs at: $AGENT_DIR/output/"
    [ -f "$AGENT_DIR/output/completion.md" ] && echo "Summary at: $AGENT_DIR/output/completion.md"
    echo ""
else
    cat >> "$AGENT_DIR/status.yaml" << EOF
completed_at: $(date -u +"%Y-%m-%dT%H:%M:%SZ")
exit_code: $EXIT_CODE
status: error
error_details: "Agent exited with non-zero code"
EOF

    echo ""
    echo "============================================================"
    echo " Agent $AGENT_ROLE exited with errors (code: $EXIT_CODE)"
    echo "============================================================"
    echo ""
    echo "Check execution log at: $AGENT_DIR/execution-log.txt"
    echo ""
fi

exit $EXIT_CODE
