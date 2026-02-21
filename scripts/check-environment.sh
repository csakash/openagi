#!/bin/bash
# =============================================================================
# AGI Platform — Environment Check
# =============================================================================
# Discovers available tools, authenticated services, and Chrome profile.
# The Founder Agent runs this during Access Discovery phase.
#
# Output: Human-readable report of what's available for agents to use.
#
# Usage: bash scripts/check-environment.sh
# =============================================================================

set -e

echo ""
echo "============================================================"
echo " AGI Platform — Environment Discovery"
echo "============================================================"
echo ""
echo " Scanning your system for available tools, services,"
echo " and browser sessions that agents can use..."
echo ""
echo "============================================================"
echo ""

# =============================================================================
# SYSTEM TOOLS
# =============================================================================
echo "=== SYSTEM TOOLS ==="
echo ""

check_tool() {
    local tool=$1
    local version_cmd=$2

    if command -v "$tool" &> /dev/null; then
        if [ -n "$version_cmd" ]; then
            VERSION=$($version_cmd 2>/dev/null | head -1 || echo "installed")
        else
            VERSION=$("$tool" --version 2>/dev/null | head -1 || echo "installed")
        fi
        echo "  ✅ $tool — $VERSION"
        return 0
    else
        echo "  ❌ $tool — not installed"
        return 1
    fi
}

# Essential tools
check_tool "git" || true
check_tool "node" || true
check_tool "npm" || true
check_tool "npx" || true

# Development tools
check_tool "python3" "python3 --version" || true
check_tool "pip3" "pip3 --version" || true
check_tool "docker" "docker --version" || true

# Cloud/Deployment CLIs
check_tool "gh" "gh --version" || true
check_tool "vercel" "vercel --version" || true
check_tool "netlify" "netlify --version" || true
check_tool "aws" "aws --version" || true
check_tool "gcloud" "gcloud --version" || true

# Media tools
check_tool "ffmpeg" "ffmpeg -version" || true
check_tool "whisper" "whisper --help" || true
check_tool "yt-dlp" "yt-dlp --version" || true

# Utility tools
check_tool "curl" "curl --version" || true
check_tool "wget" "wget --version" || true
check_tool "jq" "jq --version" || true

echo ""

# =============================================================================
# AUTHENTICATED SERVICES
# =============================================================================
echo "=== AUTHENTICATED SERVICES ==="
echo ""

# GitHub CLI
if command -v gh &> /dev/null; then
    if gh auth status &> /dev/null 2>&1; then
        GH_INFO=$(gh auth status 2>&1 | grep -E "Logged in|account" | head -1 || echo "authenticated")
        echo "  ✅ GitHub CLI — $GH_INFO"
    else
        echo "  ⚠️  GitHub CLI — installed but NOT authenticated"
        echo "      Run: gh auth login"
    fi
else
    echo "  ❌ GitHub CLI — not installed"
fi

# Vercel
if command -v vercel &> /dev/null; then
    VERCEL_USER=$(vercel whoami 2>/dev/null || echo "")
    if [ -n "$VERCEL_USER" ]; then
        echo "  ✅ Vercel — logged in as: $VERCEL_USER"
    else
        echo "  ⚠️  Vercel — installed but NOT authenticated"
        echo "      Run: vercel login"
    fi
else
    echo "  ❌ Vercel — not installed"
fi

# npm
if command -v npm &> /dev/null; then
    NPM_USER=$(npm whoami 2>/dev/null || echo "")
    if [ -n "$NPM_USER" ]; then
        echo "  ✅ npm — logged in as: $NPM_USER"
    else
        echo "  ⚠️  npm — NOT authenticated (usually fine for most projects)"
    fi
fi

# AWS
if command -v aws &> /dev/null; then
    if aws sts get-caller-identity &> /dev/null 2>&1; then
        AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text 2>/dev/null || echo "authenticated")
        echo "  ✅ AWS — authenticated (account: $AWS_ACCOUNT)"
    else
        echo "  ⚠️  AWS — installed but NOT authenticated"
        echo "      Run: aws configure"
    fi
fi

# Google Cloud
if command -v gcloud &> /dev/null; then
    GCLOUD_ACCOUNT=$(gcloud config get-value account 2>/dev/null || echo "")
    if [ -n "$GCLOUD_ACCOUNT" ] && [ "$GCLOUD_ACCOUNT" != "(unset)" ]; then
        echo "  ✅ Google Cloud — logged in as: $GCLOUD_ACCOUNT"
    else
        echo "  ⚠️  Google Cloud — installed but NOT authenticated"
        echo "      Run: gcloud auth login"
    fi
fi

echo ""

# =============================================================================
# CHROME PROFILE
# =============================================================================
echo "=== CHROME PROFILE ==="
echo ""

CHROME_FOUND=false
CHROME_PROFILE_PATH=""

# Check common Chrome profile locations
for path in \
    "$HOME/Library/Application Support/Google/Chrome" \
    "$HOME/.config/google-chrome" \
    "$HOME/.config/chromium" \
    "${LOCALAPPDATA:-/nonexistent}/Google/Chrome/User Data"; do

    if [ -d "$path" ]; then
        CHROME_PROFILE_PATH="$path"
        CHROME_FOUND=true
        echo "  ✅ Chrome profile found:"
        echo "     $path"
        break
    fi
done

if [ "$CHROME_FOUND" = false ]; then
    echo "  ❌ No Chrome profile found"
    echo "     Agents will not be able to use authenticated browser sessions"
fi

# Check if Chrome is running
if [ "$CHROME_FOUND" = true ]; then
    echo ""
    if pgrep -x "Google Chrome" > /dev/null 2>&1 || \
       pgrep -x "chrome" > /dev/null 2>&1 || \
       pgrep -x "chromium" > /dev/null 2>&1 || \
       pgrep -f "Google Chrome" > /dev/null 2>&1; then
        echo "  ⚠️  Chrome is RUNNING"
        echo "     Agents cannot use your browser sessions while Chrome is open."
        echo "     Options:"
        echo "     a) Close Chrome before spawning agents"
        echo "     b) Use scripts/browser/copy-profile.sh to copy your profile"
    else
        echo "  ✅ Chrome is NOT running"
        echo "     Agents can use your authenticated browser sessions"
    fi
fi

echo ""

# =============================================================================
# PLAYWRIGHT
# =============================================================================
echo "=== PLAYWRIGHT (Browser Automation) ==="
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BROWSER_SCRIPTS_DIR="$SCRIPT_DIR/browser"

if [ -d "$BROWSER_SCRIPTS_DIR/node_modules/playwright" ]; then
    echo "  ✅ Playwright installed"
else
    echo "  ❌ Playwright NOT installed"
    echo "     Run: cd scripts/browser && npm install && npx playwright install chromium"
fi

echo ""

# =============================================================================
# SUMMARY
# =============================================================================
echo "============================================================"
echo " Summary"
echo "============================================================"
echo ""

if [ "$CHROME_FOUND" = true ]; then
    echo "  CHROME_PROFILE_PATH=\"$CHROME_PROFILE_PATH\""
fi

echo ""
echo "  Use this information to create your access-registry.yaml"
echo ""
echo "============================================================"
