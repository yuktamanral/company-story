# Company Story
Static site, no build step. Open `index.html`, or publish the folder with GitHub Pages. Tests: `node --test`.

## Architecture
- `core.js`: validation, classification, unit conversion, ratios
- `index.html`: layout, charts (SVG), timeline, filing history
- `data.js`: sample shown on load; `filings.json`: the same source data

## Data model and assumptions
- `filedDate` orders events. `reportedFY` (from the filing) drives comparisons. `eventFY` is the April to March year containing `filedDate`. Neither replaces the other.
- The later of two sets of accounts is used.
- A year about 1/100 of both neighbours gets a separate crore estimate. Filed values are kept. The original document is unverified.
- Findings are information, revision, data-quality issue, possible concern or missing information. None is a finding of wrongdoing.
- Limit: 5,000 filings.
