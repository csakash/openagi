#!/bin/bash
# =============================================================================
# AGI Platform — Web Search
# =============================================================================
# Simple web search via DuckDuckGo.
# Returns a list of URLs and snippets.
#
# Usage: bash scripts/research/search.sh "query"
#
# Example:
#   bash scripts/research/search.sh "jewelry manufacturing software"
# =============================================================================

QUERY="$1"

if [ -z "$QUERY" ]; then
    echo "Usage: bash scripts/research/search.sh \"query\""
    echo ""
    echo "Example:"
    echo "  bash scripts/research/search.sh \"jewelry manufacturing software\""
    exit 1
fi

# URL encode the query
ENCODED_QUERY=$(echo "$QUERY" | sed 's/ /+/g' | sed 's/"/%22/g' | sed 's/&/%26/g')

echo "Searching for: $QUERY"
echo ""

# Fetch search results from DuckDuckGo HTML version
RESULTS=$(curl -s -A "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
    "https://html.duckduckgo.com/html/?q=$ENCODED_QUERY" 2>/dev/null)

if [ -z "$RESULTS" ]; then
    echo "Error: Failed to fetch search results"
    exit 1
fi

# Extract URLs from the results
echo "=== Search Results ==="
echo ""

# Parse the HTML to extract links and snippets
echo "$RESULTS" | \
    grep -oP 'href="//duckduckgo.com/l/\?uddg=[^"]+' | \
    sed 's/href="\/\/duckduckgo.com\/l\/?uddg=//' | \
    head -20 | \
    while read -r url; do
        # URL decode
        DECODED=$(echo "$url" | python3 -c "import sys, urllib.parse; print(urllib.parse.unquote(sys.stdin.read().strip()))" 2>/dev/null || echo "$url")
        # Extract the actual URL (before any ampersand)
        ACTUAL_URL=$(echo "$DECODED" | cut -d'&' -f1)
        if [ -n "$ACTUAL_URL" ]; then
            echo "$ACTUAL_URL"
        fi
    done

echo ""
echo "=== End Results ==="
