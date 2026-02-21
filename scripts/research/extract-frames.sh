#!/bin/bash
# =============================================================================
# AGI Platform — Extract Video Frames
# =============================================================================
# Extracts frames from a video file using ffmpeg.
#
# Usage:
#   bash scripts/research/extract-frames.sh <video-file> <output-dir> [fps]
#
# Arguments:
#   video-file  - Path to the video file
#   output-dir  - Directory to save extracted frames
#   fps         - Frames per second to extract (default: 1)
#
# Example:
#   bash scripts/research/extract-frames.sh video.mp4 frames/ 1
#   bash scripts/research/extract-frames.sh video.mp4 frames/ 0.5  # Every 2 seconds
#
# Requires: ffmpeg
# =============================================================================

VIDEO=$1
OUTPUT_DIR=$2
FPS=${3:-1}

if [ -z "$VIDEO" ] || [ -z "$OUTPUT_DIR" ]; then
    echo "Usage: bash scripts/research/extract-frames.sh <video-file> <output-dir> [fps]"
    echo ""
    echo "Arguments:"
    echo "  video-file  - Path to the video file"
    echo "  output-dir  - Directory to save extracted frames"
    echo "  fps         - Frames per second to extract (default: 1)"
    echo ""
    echo "Example:"
    echo "  bash scripts/research/extract-frames.sh video.mp4 frames/ 1"
    echo "  bash scripts/research/extract-frames.sh video.mp4 frames/ 0.5"
    exit 1
fi

# Check if ffmpeg is installed
if ! command -v ffmpeg &> /dev/null; then
    echo "Error: ffmpeg is not installed"
    echo ""
    echo "Install with:"
    echo "  macOS: brew install ffmpeg"
    echo "  Linux: sudo apt install ffmpeg"
    exit 1
fi

# Check if video file exists
if [ ! -f "$VIDEO" ]; then
    echo "Error: Video file not found: $VIDEO"
    exit 1
fi

# Create output directory
mkdir -p "$OUTPUT_DIR"

echo "=== Extracting Frames ==="
echo ""
echo "  Video:  $VIDEO"
echo "  Output: $OUTPUT_DIR"
echo "  FPS:    $FPS"
echo ""

# Get video info
DURATION=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$VIDEO" 2>/dev/null)
if [ -n "$DURATION" ]; then
    echo "  Video duration: ${DURATION}s"
fi

# Extract frames
ffmpeg -i "$VIDEO" -vf "fps=$FPS" "$OUTPUT_DIR/frame_%04d.png" -y 2>/dev/null

if [ $? -eq 0 ]; then
    FRAME_COUNT=$(ls -1 "$OUTPUT_DIR"/frame_*.png 2>/dev/null | wc -l | tr -d ' ')
    echo ""
    echo "=== Extraction Complete ==="
    echo ""
    echo "  Total frames extracted: $FRAME_COUNT"
    echo "  Output directory: $OUTPUT_DIR"
    echo ""

    # List first few frames
    echo "  Files:"
    ls -1 "$OUTPUT_DIR"/frame_*.png 2>/dev/null | head -5 | while read f; do
        echo "    $f"
    done
    if [ "$FRAME_COUNT" -gt 5 ]; then
        echo "    ... and $((FRAME_COUNT - 5)) more"
    fi
else
    echo "Error: Frame extraction failed"
    exit 1
fi
