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

For the final submission (this folder), the site was shortened to lead readers to "What should I do?" faster. Readers first choose how they usually travel; three story charts then highlight that group and add a "For you" line: a waffle of 100 people by road user, 100% stacked bars of what each road user hit, and paired bars of share of admissions vs share of deaths. The page ends with one dashboard per road user: three research-backed action cards (with a speed what-if tool and 30 vs 50 km/h icon arrays) and a "Narrow it down" filter by age and home area.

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
| `js/dashboard.js` | "What should I do?" tabs: one dashboard per road user, action cards, "Narrow it down" filters |
| `js/whatif.js` | Speed what-if tool (Power Model) and 30 vs 50 km/h icon arrays |
| `js/page.js` | Hero counter, travel chooser and section entrances |
| `js/main.js` | Loads the CSV files, draws the charts and redraws on resize or a new choice |
| `data/*.csv` | Chart data (see `data/README.md`) |
| `assets/` | Two openly licensed photographs; `credits.json` lists each source and licence (also credited in the page footer) |

Every chart is an SVG `role="group"` with a title and a description generated from the data, focusable marks (Tab, then arrow keys), a live-region announcement of the focused value, and a "Show the data" table. All motion is inside `prefers-reduced-motion: no-preference`: with reduced motion the page is shown complete and still.

## Data notes

Seven CSV files in `data/` feed the charts. `data/README.md` lists each file, its columns and how it was derived. The team must rebuild each file in KNIME with a CSV Writer node, using the same file names and columns. The three newest files (`collisions.csv`, `age_by_road_user.csv`, `explore.csv`) were first produced with a Python script from the BITRE raw workbook so the numbers could be checked; the KNIME workflow must reproduce them.

## Important Data Limitations

The findings use absolute counts, which do not account for differences in population size or travel exposure. Changes in hospital admission criteria also affect comparisons across some years.

Bed days per hospitalisation is calculated as (Bed days − Died_bed_days) / Hospitalisations, so both parts describe the same patients. The group ranking is the same with or without this correction and for 2016–2021 only. It indicates hospital care burden, not clinical severity.

## Use of generative AI

Claude helped draft the code, the page text and the data-preparation script. The team reviewed and edited everything, and checked every number against the BITRE raw data. Each code file starts with a comment summarising the prompt used.
