# Task: Build AI Future Insights Website

## Objective

Build a modern, visually appealing static website that presents AI future predictions for 2026 based on research from 6 authoritative sources.

## Step 1: Read Input Files

Before coding, read these files:
1. `.project/handoffs/researcher-to-developer.md` - Handoff with requirements
2. `.agents/researcher/output/blog-summaries.json` - ALL content data

## Step 2: Build Website

Create the following files in `/src/`:

### Files to Create

```
src/
├── index.html       # Main HTML file
├── css/
│   └── styles.css   # All styles
└── js/
    └── main.js      # Animations and interactivity
```

### Required Sections

Using data from `blog-summaries.json`:

1. **Hero Section**
   - Headline: "The Future of AI: 2026 and Beyond"
   - Subheadline from the central thesis
   - 3-4 key statistics (use `statistics` array)
   - CTA button to scroll to content

2. **Key Themes Section**
   - Grid of 8 theme cards (use `themes` array)
   - Each card: icon, name, description, key insight
   - Hover effects

3. **Blog Insights Section**
   - Cards for each of 6 sources (use `blogs` array)
   - Source name, title, key_points, link to original
   - Featured quotes where available

4. **Statistics Section**
   - Animated number displays
   - Use top statistics from `statistics` array

5. **Expert Quotes**
   - Use `key_quotes` array
   - Attribution with name, role, organization

6. **Timeline Section**
   - Visual timeline 2026-2030
   - Use `timeline_milestones` array

7. **Footer**
   - Source citations with links
   - "Data curated from..." note

### Design Requirements

- Dark theme (background: #0f172a or similar)
- Gradient accents (purple #6366f1 → pink #ec4899 → cyan #06b6d4)
- Google Fonts: Inter (body), Space Grotesk (headings)
- Fully responsive (mobile-first)
- Smooth scroll behavior
- Subtle fade-in animations on scroll

### Technical Requirements

- Semantic HTML5
- CSS Grid/Flexbox for layout
- CSS custom properties for colors
- Vanilla JavaScript (no frameworks)
- Mobile responsive breakpoints
- Accessible (proper headings, alt text, contrast)

## Step 3: Verify

Test the website:
```bash
cd src && python3 -m http.server 8080
```

Verify:
- [ ] All sections render correctly
- [ ] All 6 sources are represented
- [ ] All 8 themes are displayed
- [ ] Statistics are visible
- [ ] Responsive on mobile viewport
- [ ] All source links work

## Step 4: Complete

Write completion summary to `output/completion.md`:
- What was built
- File structure
- How to run locally
- Any notes

## Success Criteria

- [ ] Modern, polished UI
- [ ] All research data incorporated
- [ ] All sources cited with links
- [ ] Fully responsive
- [ ] Works with simple HTTP server

## Turn Budget

You have approximately 50 turns. Work efficiently - read the JSON data once and build the complete website.

Begin by reading the handoff document and JSON data.
