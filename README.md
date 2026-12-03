# Road Safety Is Everyone's Job: Hospitalised Road Crash Injuries in Australia, 2011–2021

**COS30045 Data Visualisation — Final Project · Team SMOCK · Swinburne University of Technology, Fall 2026**

| Team member | Student ID |
| --- | --- |
| Châu Chánh Nghị | 106216641 |
| Ngô Gia Hy | 106217563 |

**Live website:** https://mercury.swin.edu.au/cos30045/s106216641/smock_v3/
(the Stand-up 3 version used in our usability test stays online at https://mercury.swin.edu.au/cos30045/s106216641/smock/)

## About the project

About 102 people a day were admitted to an Australian hospital after a road traffic crash between 2011 and 2021 (410,884 in total). Our D3.js website turns BITRE's hospital data into a short interactive story with one message, **road safety is everyone's job**, and one action, **slow down**.

Readers first choose how they usually travel (driver, passenger, motorcyclist, cyclist or on foot). The page then highlights their group in every chart and ends on a dashboard of research-backed actions for that group. The story answers five questions:

1. **Who is admitted?** A waffle of 100 people: 46 of every 100 were in a car; cyclist admissions grew fastest (+51%).
2. **What do people hit?** 100% stacked bars: about 4 in 10 admissions involved no other vehicle.
3. **Who is hurt most severely?** Paired bars: pedestrians are 7% of admissions but 26% of deaths in hospital, with the longest stays (9.1 days).
4. **What about remote areas?** Almost half (45.6%) of remote patients in 2021 were First Nations people, up from 29.5% in 2011; official sources point to conditions and access, not different road rules.
5. **Why is it hard to fix, and what can I do?** Speed links every cause. One dashboard per road user offers three actions, a speed what-if tool (how much a few km/h slower helps) and a filter by age group and home area.

## Repository structure

| Folder or file | What it holds |
| --- | --- |
| `Final/Website_v3/` | **Submitted website** (HTML, CSS, D3 v7 modules, data, photos). See its `README.md` for the code structure, accessibility and change log |
| `Final/Website_v2/` | Hy's redesign after the Stand-up 3 feedback (v2) |
| `Final/Website/` | Stand-up 3 story with seven charts (v1), used in the usability test |
| `Final/SMOCK_FinalProject_v2.knwf` | **Final KNIME workflow** (69 nodes, team name in the file and workflow name). It holds the raw BITRE workbooks and writes all seven CSV files the website loads |
| `Final/SMOCK_FinalProject.knwf` | Earlier export of the same workflow before the layout was tidied |
| `Stand Up 3/` | Stand-up 3 snapshot: website, Design Book draft and workflow |
| `Standup2/` | Stand-up 2 materials: slides, dashboard prototype, Design Book draft and workflow |

The final Design Book (PDF) is submitted on Canvas.

## Data

- Bureau of Infrastructure and Transport Research Economics (BITRE). (2023). [*Hospitalised injury*](https://www.bitre.gov.au/resource/road-safety/hospitalised-injury) [Data set], based on the AIHW National Hospital Morbidity Database. See the [data dictionary](https://www.bitre.gov.au/sites/default/files/documents/hospitalised-injury-data-dictionary-september-2023.pdf).
- Traffic crashes only, 2011–2021: the national workbook (road user, age group, remoteness, counterparty, bed days, deaths in hospital) and the First Nations workbook (Indigenous status by remoteness).
- All processing is done in KNIME 5.12. Every CSV in `Final/Website_v3/data/` is a CSV Writer output, copied unchanged; an independent recalculation from the raw sheets matched 5,943 of 5,943 values.

**Limitations.** The values are counts of hospital admissions, not population rates, so the site compares groups without claiming one is at higher risk. Victoria (from 2012) and NSW (from June 2017) changed what they count, and the bed-day rules changed in July 2015. Days in hospital leave out stays that ended in death. Remoteness is where the patient usually lives, not where the crash happened. First Nations shares leave out cases with unknown Indigenous status.

## Running the website locally

`d3.csv` cannot read files opened straight from disk, so serve the folder:

```
cd Final/Website_v3
python -m http.server 8000
```

Then open http://localhost:8000 (or use the Live Server extension in VS Code).

## Accessibility

Charts are SVGs with generated titles and descriptions, keyboard-focusable marks, a live region for screen readers and a "Show the data" table. The dashboards use WAI-ARIA tabs, and all motion respects "reduce motion". An axe-core 4.10 scan (WCAG 2.2 AA and best practice) reports no violations on the live site at phone and desktop widths.

## GenAI

Claude (Anthropic) helped draft code and text, check sources and run automated checks; each code file starts with a comment summarising the prompt used. The team chose the topic, questions and design, reviewed and edited all code and text, and checked every number against the BITRE data. Details are in the Design Book's GenAI declaration.

## Credits

Photographs from Wikimedia Commons under Creative Commons licences (DO'Neil, CC BY-SA 3.0; Stephan, CC BY 2.0; Bidgee, CC BY-SA 3.0); full credits are in `Final/Website_v3/assets/credits.json` and the website footer. Research sources are listed in the website's reference list.

We acknowledge Aboriginal and Torres Strait Islander peoples as the Traditional Custodians of the lands where this project was made and where the roads in this story run.
