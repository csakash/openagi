#!/bin/bash
# =============================================================================
# AGI Platform — Transcribe Audio/Video
# =============================================================================
# Transcribes audio or video to text using OpenAI Whisper.
#
# Usage:
#   bash scripts/research/transcribe.sh <media-file> <output-file> [model]
#
# Arguments:
#   media-file  - Path to audio/video file
#   output-file - Path to save transcription
#   model       - Whisper model (tiny, base, small, medium, large) default: base
#
# Example:
#   bash scripts/research/transcribe.sh video.mp4 transcript.txt
#   bash scripts/research/transcribe.sh audio.wav transcript.txt small
#
# Requires: ffmpeg, whisper (pip install openai-whisper)
# =============================================================================

INPUT=$1
OUTPUT=$2
MODEL=${3:-base}

if [ -z "$INPUT" ] || [ -z "$OUTPUT" ]; then
    echo "Usage: bash scripts/research/transcribe.sh <media-file> <output-file> [model]"
    echo ""
    echo "Arguments:"
    echo "  media-file  - Path to audio/video file"
    echo "  output-file - Path to save transcription"
    echo "  model       - Whisper model (tiny, base, small, medium, large)"
    echo "                Default: base"
    echo ""
    echo "Example:"
    echo "  bash scripts/research/transcribe.sh video.mp4 transcript.txt"
    echo "  bash scripts/research/transcribe.sh audio.wav transcript.txt small"
    exit 1
fi

# Check if input file exists
if [ ! -f "$INPUT" ]; then
    echo "Error: Input file not found: $INPUT"
    exit 1
fi

# Check dependencies
if ! command -v ffmpeg &> /dev/null; then
    echo "Error: ffmpeg is not installed"
    echo ""
    echo "Install with:"
    echo "  macOS: brew install ffmpeg"
    echo "  Linux: sudo apt install ffmpeg"
    exit 1
fi

if ! command -v whisper &> /dev/null; then
    echo "Error: whisper is not installed"
    echo ""
    echo "Install with:"
    echo "  pip install openai-whisper"
    exit 1
fi

echo "=== Transcribing ==="
echo ""
echo "  Input:  $INPUT"
echo "  Output: $OUTPUT"
echo "  Model:  $MODEL"
echo ""

# Create temp directory for intermediate files
TEMP_DIR=$(mktemp -d)
AUDIO_FILE="$TEMP_DIR/audio.wav"

# Extract audio from input (works for both audio and video)
echo "Extracting audio..."
ffmpeg -i "$INPUT" -vn -acodec pcm_s16le -ar 16000 -ac 1 "$AUDIO_FILE" -y 2>/dev/null

if [ $? -ne 0 ]; then
    echo "Error: Failed to extract audio from input file"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Run Whisper transcription
echo "Running transcription (this may take a while)..."
echo ""

OUTPUT_DIR=$(dirname "$OUTPUT")
if [ ! -d "$OUTPUT_DIR" ]; then
    mkdir -p "$OUTPUT_DIR"
fi

# Get the base name without extension for whisper output
WHISPER_OUTPUT_NAME="whisper_output"

whisper "$AUDIO_FILE" \
    --model "$MODEL" \
    --output_format txt \
    --output_dir "$TEMP_DIR" \
    --task transcribe \
    2>/dev/null

if [ $? -eq 0 ]; then
    # Find the generated txt file and move it to the desired output
    GENERATED_FILE=$(find "$TEMP_DIR" -name "*.txt" -type f | head -1)

    if [ -n "$GENERATED_FILE" ]; then
        mv "$GENERATED_FILE" "$OUTPUT"

        echo ""
        echo "=== Transcription Complete ==="
        echo ""
        echo "  Output saved to: $OUTPUT"
        echo ""

        # Show word count
        WORD_COUNT=$(wc -w < "$OUTPUT" | tr -d ' ')
        echo "  Word count: $WORD_COUNT"
        echo ""

        # Show preview
        echo "  Preview:"
        echo "  --------"
        head -10 "$OUTPUT" | while read line; do
            echo "  $line"
        done
        echo ""
    else
        echo "Error: Transcription file not generated"
        rm -rf "$TEMP_DIR"
        exit 1
    fi
else
    echo "Error: Transcription failed"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Clean up
rm -rf "$TEMP_DIR"
