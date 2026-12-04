# Hospitalised Injuries from Road Crashes in Australia

**COS30045 Data Visualisation — Final Project**  
**Team: SMOCK**
## Team Members

- Châu Chánh Nghị
- Ngô Gia Hy

## Project Overview

This project explores hospitalised injuries from road traffic crashes in Australia using data published by the Bureau of Infrastructure and Transport Research Economics (BITRE). The dataset covers the period from 2011 to 2021.

Our goal is to develop an interactive data visualisation that helps road users and the wider public explore patterns in road crash hospitalisations and become more aware of road safety.

## Initial Questions

- How have hospitalisations changed over time for different road user groups?
- How does the bed-days-to-hospitalisations ratio differ between road user groups?
- How have recorded hospitalisations involving First Nations people changed over time, and how are they distributed across remoteness areas?

These questions are preliminary and may be refined as the project develops.

## Data Source

The project uses BITRE's *Hospitalised Injury* datasets, based on hospital data sourced from the Australian Institute of Health and Welfare (AIHW).

- [BITRE Hospitalised Injury datasets](https://www.bitre.gov.au/resource/road-safety/hospitalised-injury)
- [Hospitalised Injury Data Dictionary](https://www.bitre.gov.au/sites/default/files/documents/hospitalised-injury-data-dictionary-september-2023.pdf)

## Current Progress

For Stand-up 1, the team has:

- Identified the datasets and reviewed the data dictionary.
- Created a KNIME workflow to filter and explore the national data.
- Examined annual hospitalisations, trends across selected road user groups, and a preliminary bed-days-to-hospitalisations ratio.
- Prepared a draft Design Book.

For Stand-up 3, the team rebuilt the website around the theme "Road safety is everyone's job": a guided story for every road user and for First Nations people in remote Australia, with pedestrians as one surprising highlight. It has seven charts (yearly trend, road user lines, 100% stacked bars of what each road user hit, severity bars, age by road user heatmap, First Nations by remoteness, and an Explore panel with filters). A global road-user selector highlights the chosen group across four of them.

For the final submission, the team iterated in three versions kept side by side in `Final/`: **v1** (`Website`, the seven-chart story used in the usability test on 2 December 2026), **v2** (`Website_v2`, Hy's redesign after the Stand-up 3 feedback) and **v3** (`Website_v3`, this folder, the submitted version). v2 shortened the site to lead readers to "What should I do?" faster. Readers first choose how they usually travel; three story charts then highlight that group and add a "For you" line: a waffle of 100 people by road user, 100% stacked bars of what each road user hit, and paired bars of share of admissions vs share of deaths. The page ends with one dashboard per road user: three research-backed action cards (with a speed what-if tool and 30 vs 50 km/h icon arrays) and a "Narrow it down" filter by age and home area.

v3 starts from v2 and adds:

- **Data from KNIME:** the seven CSV files are the ones written by `Final/SMOCK_FinalProject.knwf`.
- **Usability fixes (v1 test, 3 participants):** the hero shows the real 102 admissions a day; a "how to read it" line under the severity chart; filtered dashboard numbers say they cover the five main groups and explain why they are lower.
- **Tutor feedback (Stand-ups 1 and 3):** the remote-areas section from v1 (First Nations share in dark callouts, road-rules research box, photo) without an extra chart; a "Why it is hard to fix" section that leads to one action, slowing down; a 40 km/h school-zone photo.
- **Team review:** the age and home-area filter sits right under the dashboard numbers it changes. A white, outlined "unspecified" segment with whole-number labels in the stacked bars was tried and reverted: v2's grey shades and one-decimal labels showed more detail.
- **Team review (Hy):** one big number per section (the 75+ figure lives in the pedestrian dashboard card; the city and regional shares are in the remote text); pedestrians stay red in the severity chart and the reader's group gets a bold label; the "how to read it" line is one sentence in the text column; notes on limits sit inside "Show the data" and "About these numbers"; the road-rules box opens on request; a shorter "Why it is hard to fix" with the school-zone photo.
- **References:** in-text citations use APA style (author, year) and jump to the reference list in the footer, which opens automatically; each entry's DOI or web link opens in a new tab.
- **Source check:** every research number was checked against its source; the motorcyclist speed-zone figure was corrected.
- **Nav chip (Hy's request):** "You: … · Change" in the top bar opens a small road-user menu in place, so a reader mid-story can switch group without being sent back to the top; the part of the page they are reading stays still while the charts above it redraw. It closes on a choice, Escape, or a click or Tab outside.

## Running the website

`d3.csv` cannot read files opened straight from disk, so serve the folder:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Code structure

| File | Purpose |
| --- | --- |
| `index.html` | Story text, sections, chart containers and "Show the data" tables |
| `css/style.css` | Layout, palette (white, near-black, soft red focus, soft yellow bands), type, motion |
| `js/shared-constants.js` | Shared colours, formats, road-user selector state, accessibility helpers (SVG title/desc, keyboard marks, live announcer, data tables) |
| `js/tooltip.js` | One tooltip shared by all charts |
| `js/chart-trend-users.js` | Waffle: of every 100 people admitted, how many in each road user group |
| `js/chart-collisions.js` | 100% horizontal stacked bars: what each road user hit |
| `js/chart-severity.js` | Paired bars: share of admissions vs share of deaths in hospital |
| `js/dashboard.js` | "What should I do?" tabs: one dashboard per road user, age and home-area filter under the numbers, action cards |
| `js/whatif.js` | Speed what-if tool (Power Model) and 30 vs 50 km/h icon arrays |
| `js/page.js` | Hero counter, travel chooser, nav chip menu and section entrances |
| `js/a11y.js` | "Display" settings button (bottom right): text size, higher contrast, reduce motion, hide photos, bigger buttons and links |
| `js/main.js` | Loads the CSV files, draws the charts and redraws on resize or a new choice |
| `data/*.csv` | Chart data (see `data/README.md`) |
| `assets/` | Three openly licensed photographs; `credits.json` lists each source and licence (also credited in the page footer). `favicon.svg` is the tab icon (a shield with a road, in the site colours), drawn for this project with Claude, so it needs no credit |

Every chart is an SVG `role="group"` with a title and a description generated from the data, focusable marks (Tab, then arrow keys), a live-region announcement of the focused value, and a "Show the data" table. All motion is inside `prefers-reduced-motion: no-preference`: with reduced motion the page is shown complete and still. An axe-core 4.10 scan (WCAG 2.2 AA and best-practice rules) reports no violations at 375, 822 and 1,440 px on the live site (3 December 2026), with every disclosure open and each of the five dashboards checked.

On 4 December 2026 the team added, after a manual WCAG 2.2 review:

- **AA fixes:** the chart tooltip can be dismissed with Escape and hovered itself (it stays while the pointer moves onto it), so it meets 1.4.13; the action-card citations sit one per line with at least 24 px tap areas, so two links no longer overlap (2.5.8).
- **More AA fixes (second pass):** in "What did they hit?", the rows of the other road users used to fade with 30% opacity, which also faded their labels to about 1.0 to 1.9:1; the bars are now mixed with the background instead, so every label keeps full contrast (1.4.3). A focused item that lands under the sticky nav or the Display button is scrolled fully into view (2.4.11). At 320 px wide with 130% text and bigger buttons, the hero, the road-user chooser and the nav chip now fit without sideways scrolling (1.4.10); on phones the chip shows a shorter label ("Car driver · Change"), and screen readers still hear "You: Car driver · Change".
- **"Display" settings:** a button in the bottom-right corner lets each reader set text size (100, 115 or 130%), higher contrast (grey text and red reach 7:1, the AAA level; bars get an outline), reduce motion (the same as the system setting), hide photos, and bigger buttons and links (at least 48 px tall, above the 44 x 44 px AAA target size, with bigger text on buttons and menus). Choices are kept in the browser (`localStorage`) and applied before the first paint. On phones the charts keep their default text size, because they have no room for bigger labels; the page text and data tables still grow.
- **Checks:** axe-core 4.10.2 (WCAG 2.0, 2.1 and 2.2 A and AA rules) reports no violations at 375 and 830 px, with the default look and with every Display setting on, with and without a chosen road user. Text inside the charts, which axe cannot judge, was checked with a script: all 59 chart labels reach 4.5:1 in every selection.
- **Known limits:** the light bar fills (light red, sage, light grey) are below 3:1 against white in the default look; every value also has a label, a tooltip and a table, and the higher-contrast setting outlines each bar. The page was not tested with a real screen reader or on Safari for iPhone.

## Data notes

Seven CSV files in `data/` feed the charts. `data/README.md` lists each file, its columns and how it was derived. Each file is written by a CSV Writer node in `Final/SMOCK_FinalProject.knwf` (the last row of each section box) and copied here unchanged; all 5,943 values match an independent recalculation from the BITRE raw sheet.

## Important Data Limitations

The findings use absolute counts, which do not account for differences in population size or travel exposure. Changes in hospital admission criteria also affect comparisons across some years.

Bed days per hospitalisation is calculated as (Bed days − Died_bed_days) / Hospitalisations, so both parts describe the same patients. The group ranking is the same with or without this correction and for 2016–2021 only. It indicates hospital care burden, not clinical severity.

## Use of generative AI

Claude helped draft the code, the page text and the data-preparation script. The team reviewed and edited everything, and checked every number against the BITRE raw data. Each code file starts with a comment summarising the prompt used.
