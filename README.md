# Company Story
Static site, no build step. Open `index.html` or publish the folder with GitHub Pages. Tests: `node --test`.
Files: `core.js` (data rules), `index.html` (display), `data.js` and `filings.json` (the same sample), `test.js`.

## Assumptions
- Financial year is April to March. Filing date orders events; the stated financial year drives comparisons.
- Conflicting accounts are replaced only by a strictly later valid date. Ties or unavailable dates stay unresolved and out of trends.
- A year about 1/100 of both neighbours gets a separate crore estimate; filed values are kept.
- Gaps are reported only between supplied years. Absence from this data does not show that nothing was filed.
- "Need attention" counts items to verify and possible concerns. Missing records are counted separately.

## Known limitations
- The original documents are not checked; the company and figures are made up.
- The unit check needs both neighbouring years, so it cannot catch a first or last year.
- Up to 5,000 filings. At most 30 findings per category are listed.
- Printing, screen readers and physical phones are untested.
