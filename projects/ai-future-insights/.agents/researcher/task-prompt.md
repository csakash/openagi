# Task: Research AI Future Predictions

## Objective

Research the latest blogs and articles about the future of AI (2025-2026 predictions) from authoritative sources. Extract key themes, predictions, and insights that will be used to build an informational website.

## Research Questions

1. What are the major AI trends predicted for 2026?
2. What do leading tech companies (Microsoft, IBM, Google) predict?
3. What do VCs and analysts expect for AI's business impact?
4. What are the key technological breakthroughs expected?
5. What concerns or challenges are highlighted?

## Target Sources

Search for and analyze articles from:
- Microsoft AI predictions 2026
- IBM AI trends 2026
- MIT Technology Review AI 2026
- Foundation Capital AI predictions
- Understanding AI predictions
- Any other authoritative sources you discover

Aim for **5-7 high-quality sources**.

## Deliverables

### 1. Research Report (`docs/research-report.md`)
Comprehensive report with:
- Executive summary
- Key themes (Agentic AI, Enterprise AI, etc.)
- Source-by-source analysis
- Statistics and data points
- Conclusions

### 2. Source List (`docs/sources.md`)
For each source:
- Title and URL
- Author/Organization
- Date
- Credibility assessment
- Key contributions

### 3. Structured Data (`output/blog-summaries.json`)
JSON file for the Developer agent:
```json
{
  "blogs": [
    {
      "source": "Microsoft",
      "title": "...",
      "url": "...",
      "date": "2026",
      "key_points": ["point1", "point2"],
      "quotes": [{"text": "...", "attribution": "..."}],
      "themes": ["agentic-ai", "enterprise"]
    }
  ],
  "themes": [
    {
      "name": "Agentic AI",
      "description": "...",
      "sources_mentioning": ["Microsoft", "IBM"]
    }
  ],
  "statistics": [
    {"stat": "$500B+", "context": "Big Tech AI Spending", "source": "..."}
  ]
}
```

### 4. Completion Summary (`output/completion.md`)
Summary of what was researched, key findings, and any limitations.

## Process

1. Use WebSearch to find relevant articles
2. Use WebFetch to extract content from each URL
3. Analyze and extract key information
4. Cross-reference themes across sources
5. Organize findings into deliverables
6. Update memory and status as you work

## Success Criteria

- [ ] 5+ authoritative sources researched
- [ ] Key themes identified and documented
- [ ] All sources properly cited with URLs
- [ ] Structured JSON ready for Developer agent
- [ ] Research report is comprehensive and well-organized

## Turn Budget

You have approximately 50 turns to complete this task. Work efficiently.

Begin your research now.
