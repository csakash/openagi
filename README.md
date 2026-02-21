# AGI Platform

**The System That Builds Anything**

A general-purpose AGI platform where a human gives a goal in natural language, and the system autonomously delivers tangible artifacts — working software, research reports, presentations, analysis, anything.

## The Key Insight

**Claude Code IS the runtime.** There is no custom framework. There is no separate API key. Every agent is a Claude Code process. The Founder Agent is the main Claude Code session (defined by CLAUDE.md). Sub-agents are spawned using the `claude` CLI.

The "platform" is really just:
- A `CLAUDE.md` file that defines the Founder Agent
- Utility scripts for browser automation and research
- File conventions for coordination
- Memory systems for learning

## How It Works

```
1. Human opens Claude Code in this directory
2. Claude Code reads CLAUDE.md → becomes the Founder Agent
3. Human gives a goal: "Build me a CRM for jewelry manufacturing"
4. Founder plans, discovers access, creates team
5. Founder spawns sub-agents as `claude` CLI processes
6. Sub-agents execute, write outputs to disk, exit
7. Founder reviews, orchestrates, delivers
```

## Prerequisites

### Required
- **Claude Code** subscription (Max or Team plan recommended)
- **Node.js** (v18+) for browser automation scripts
- **Git** for version control
- **Chrome** for browser automation

### Optional (for specific capabilities)
- **FFmpeg** for video processing
- **Whisper** for audio transcription (`pip install openai-whisper`)
- **yt-dlp** for video downloads
- **Python 3** for some data analysis

## Quick Start

### 1. Install Dependencies

```bash
# Install Playwright for browser automation
cd scripts/browser
npm install
npx playwright install chromium
cd ../..
```

### 2. Verify Environment

```bash
# Check what tools are available
bash scripts/check-environment.sh
```

### 3. Start Using

Open Claude Code in this directory:
```bash
claude
```

Give it a goal:
```
"Research the top 5 jewelry manufacturing software platforms
and create a PRD for a better alternative."
```

The Founder Agent will:
1. Plan the project
2. Check your environment and access
3. Ask for confirmation
4. Execute autonomously
5. Deliver results

## Directory Structure

```
agi-platform/
├── CLAUDE.md                    # The Platform (Founder Agent definition)
│
├── scripts/
│   ├── spawn-agent.sh           # Spawn sub-agents
│   ├── check-environment.sh     # Discover available tools/access
│   │
│   ├── browser/                 # Browser automation (Playwright)
│   │   ├── read-page.js         # Extract page content
│   │   ├── screenshot.js        # Take screenshots
│   │   ├── interact.js          # Click, type, scroll
│   │   ├── recorder.js          # Record browser flows
│   │   ├── replayer.js          # Replay recorded flows
│   │   └── copy-profile.sh      # Copy Chrome profile
│   │
│   ├── research/                # Research utilities
│   │   ├── search.sh            # Web search
│   │   ├── extract-text.js      # Extract article text
│   │   ├── extract-frames.sh    # Extract video frames
│   │   └── transcribe.sh        # Transcribe audio
│   │
│   └── memory/                  # Memory utilities
│       ├── load-relevant.js     # Find relevant memories
│       └── promote-to-global.js # Save learnings
│
├── templates/
│   ├── agent-identities/        # Agent personality templates
│   │   ├── pm.md
│   │   ├── designer.md
│   │   ├── developer.md
│   │   ├── tester.md
│   │   ├── researcher.md
│   │   ├── analyst.md
│   │   └── writer.md
│   │
│   └── project-structures/      # Project scaffolds
│       ├── software.yaml
│       ├── research.yaml
│       └── content.yaml
│
├── global-memory/               # Persistent cross-project memory
│   ├── domains/                 # Domain knowledge
│   ├── site-recordings/         # Browser flow recordings
│   ├── agent-archetypes/        # Proven agent configs
│   ├── project-templates/       # Proven project patterns
│   ├── patterns/                # Learned patterns
│   └── retrospectives/          # Post-project analyses
│
└── projects/                    # All projects live here
```

## Project Types

| Type | Description | Team |
|------|-------------|------|
| SOFTWARE | Build applications | PM → Designer → Developer → Tester |
| RESEARCH | Deep investigation | Researcher → Analyst → Writer |
| CONTENT | Create documents/media | Researcher → Writer → Designer |
| ANALYSIS | Analyze data | Researcher → Analyst |
| TASK_EXECUTION | Execute specific tasks | Single agent |

## How Agents Work

### The Founder Agent
- Defined by `CLAUDE.md`
- The main Claude Code session you interact with
- Receives goals, plans projects, spawns sub-agents
- Only entity that talks to the human

### Sub-Agents
- Spawned as `claude` CLI processes
- Each has an `identity.md` (who they are) and `task-prompt.md` (what to do)
- Execute autonomously, write outputs to disk, exit
- Founder reviews their work and orchestrates handoffs

## Access Discovery

Before spawning any agent, the Founder:
1. Runs `scripts/check-environment.sh` to discover available tools
2. Analyzes what the project needs
3. Presents an access checklist to you
4. Saves the access registry for agents to use

This prevents agents from getting stuck on login screens or missing tools.

## Browser Automation

Agents use your actual Chrome profile for browser access. This means:
- All your logged-in sessions are available
- No need to re-authenticate
- Agents browse as you

Before using the browser, close Chrome or run:
```bash
bash scripts/browser/copy-profile.sh
```

## Memory & Learning

The platform learns over time:
- **Per-project**: Each agent logs their actions, decisions, and learnings
- **Global**: After each project, knowledge is promoted to `global-memory/`
- **Retrieval**: Relevant memories are loaded for new projects

## Example Projects

### Build Software
```
"Build a task management app with:
- User authentication
- CRUD operations for tasks
- Due dates and priorities
- Tag-based organization"
```

### Research & Analysis
```
"Research the top 10 electric vehicle battery companies in India.
Compare their technology, capacity, and market share.
Create a detailed comparison report."
```

### Content Creation
```
"Create a pitch deck for an AI-powered customer support tool.
Include market analysis, product features, and competitive advantages."
```

## Troubleshooting

### "claude command not found"
Ensure Claude Code is installed and `claude` is in your PATH.

### Browser scripts fail
1. Check `scripts/browser/node_modules` exists (run `npm install`)
2. Verify Chrome profile path in access registry
3. Close Chrome before running browser scripts

### Agent gets stuck
- Check the agent's `execution-log.txt`
- Review `status.yaml` for blockers
- Founder will attempt recovery automatically

## Contributing

This platform is designed to be extended:
- Add new agent identities to `templates/agent-identities/`
- Add new project structures to `templates/project-structures/`
- Add new utility scripts to `scripts/`
- The Founder will automatically discover and use them

## License

MIT
