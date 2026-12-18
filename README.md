# CLASS Duplication Flags: design mockup

A clickable mockup of the **Duplication** view under the **Coherence flags** tab proposed
for CLASS (UC2). It shows
flagged pairs of assessments in a district's inventory and a dialog for deciding what to
do about each pair. It exists to collect feedback before anything is built in the CLASS
application.

**Sample data only.** The district, its assessments, vendors, people, dates and figures
are invented (`src/sampleData.ts`). Do not add real district data to this repository:
the page is meant to be opened by people outside LDI.

## What is in it

- A worklist of flagged pairs, with filters, and a second view with one row per assessment.
- A dialog per pair: the two assessments side by side, three fixed follow-up questions,
  then one of four decisions (keep both, consolidate, the inventory is wrong, decide later).
- Markers to help weigh a flag: how many grades the pair shares, and whether both are
  required by the state.
- The header, the other tabs and the Alignment and Interventions sub-tabs are there for
  context and do nothing.

Decisions are saved in the browser only. "Reset sample decisions" clears them.

The flagging rule (`src/lib/flags.ts`) is the first version: two assessments are a
*likely duplicate* when they share a grade, subject, student group, use and type, and a
*possible overlap* when everything matches except type. The criteria are expected to
change.

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm test         # the flagging rule's tests
npm run build    # static site in dist/
```

## Publish it

`.github/workflows/pages.yml` builds and deploys to GitHub Pages on every push to `main`.
One-time setup: in the repository's Settings > Pages, set Source to "GitHub Actions".
