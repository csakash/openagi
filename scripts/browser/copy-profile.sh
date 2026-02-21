#!/bin/bash
# =============================================================================
# AGI Platform — Chrome Profile Copier
# =============================================================================
# Copies the Chrome profile so agents can use it without Chrome being closed.
# This creates a snapshot of your sessions that agents can use independently.
#
# Usage: bash scripts/browser/copy-profile.sh [project-path]
#
# Output: Creates a profile copy and saves the path to .project/.chrome-agent-profile
# =============================================================================

set -e

PROJECT_PATH=${1:-.}

# Ensure project path has .project directory
if [ ! -d "$PROJECT_PATH/.project" ]; then
    mkdir -p "$PROJECT_PATH/.project"
fi

# Detect Chrome profile location
CHROME_PROFILE=""
for path in \
    "$HOME/Library/Application Support/Google/Chrome" \
    "$HOME/.config/google-chrome" \
    "$HOME/.config/chromium"; do

    if [ -d "$path" ]; then
        CHROME_PROFILE="$path"
        break
    fi
done

if [ -z "$CHROME_PROFILE" ]; then
    echo "Error: No Chrome profile found"
    echo ""
    echo "Looked in:"
    echo "  - $HOME/Library/Application Support/Google/Chrome (macOS)"
    echo "  - $HOME/.config/google-chrome (Linux)"
    echo "  - $HOME/.config/chromium (Linux/Chromium)"
    exit 1
fi

# Create unique temp directory for agent profile
AGENT_PROFILE="/tmp/agi-chrome-profile-$(date +%s)"

echo ""
echo "============================================================"
echo " Copying Chrome Profile for Agent Use"
echo "============================================================"
echo ""
echo "  Source:      $CHROME_PROFILE"
echo "  Destination: $AGENT_PROFILE"
echo ""

# Check disk space (profile can be large)
PROFILE_SIZE=$(du -sh "$CHROME_PROFILE/Default" 2>/dev/null | cut -f1 || echo "unknown")
echo "  Profile size: $PROFILE_SIZE"
echo ""

# Create destination directory
mkdir -p "$AGENT_PROFILE"

# Copy only essential profile data (Default profile, Local State)
echo "  Copying Default profile..."
if [ -d "$CHROME_PROFILE/Default" ]; then
    # Copy the Default profile - contains cookies, sessions, etc.
    cp -r "$CHROME_PROFILE/Default" "$AGENT_PROFILE/Default" 2>/dev/null || {
        echo "  Warning: Some files couldn't be copied (may be locked)"
    }
else
    echo "  Warning: Default profile not found, copying first available profile"
    # Try to find any profile
    FIRST_PROFILE=$(ls -d "$CHROME_PROFILE/Profile"* 2>/dev/null | head -1 || echo "")
    if [ -n "$FIRST_PROFILE" ]; then
        cp -r "$FIRST_PROFILE" "$AGENT_PROFILE/Default" 2>/dev/null || true
    fi
fi

echo "  Copying Local State..."
if [ -f "$CHROME_PROFILE/Local State" ]; then
    cp "$CHROME_PROFILE/Local State" "$AGENT_PROFILE/Local State" 2>/dev/null || true
fi

# Remove lock files that would prevent browser launch
echo "  Removing lock files..."
rm -f "$AGENT_PROFILE/Default/SingletonLock" 2>/dev/null || true
rm -f "$AGENT_PROFILE/Default/SingletonSocket" 2>/dev/null || true
rm -f "$AGENT_PROFILE/Default/SingletonCookie" 2>/dev/null || true
rm -f "$AGENT_PROFILE/SingletonLock" 2>/dev/null || true
rm -f "$AGENT_PROFILE/SingletonSocket" 2>/dev/null || true
rm -f "$AGENT_PROFILE/SingletonCookie" 2>/dev/null || true

# Save the path for agents to use
echo "$AGENT_PROFILE" > "$PROJECT_PATH/.project/.chrome-agent-profile"

echo ""
echo "============================================================"
echo " Profile Copy Complete"
echo "============================================================"
echo ""
echo "  Agent profile created at: $AGENT_PROFILE"
echo "  Path saved to: $PROJECT_PATH/.project/.chrome-agent-profile"
echo ""
echo "  Agents should use:"
echo "  CHROME_USER_DATA_DIR=\"$AGENT_PROFILE\" node scripts/browser/read-page.js <url>"
echo ""
echo "  Note: This is a SNAPSHOT of your sessions."
echo "  If sessions expire, re-run this script after logging in again."
echo ""
echo "============================================================"
