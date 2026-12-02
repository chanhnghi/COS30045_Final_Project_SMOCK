# Data files

All files come from BITRE's *Hospitalised Injury* publication (September 2023), sheet `raw`, filtered to `Cause of injury = Traffic` (410,884 admissions, 2011 to 2021). Blank `Count of cases`, `Died_cases` and `Died_bed_days` cells are zero.

Every file is written by a **CSV Writer** node (the last row of each section box) in `Final/SMOCK_FinalProject_v2.knwf` into the workflow's `data/export/` folder, then copied here unchanged. All 5,943 values were checked against an independent recalculation from the BITRE raw sheet.

| File | Columns | How it was derived |
| --- | --- | --- |
| `yearly_total.csv` | `year, hospitalisations` | Sum of `Hospitalisations` by calendar year |
| `road_users_by_year.csv` | `year, road_user, hospitalisations` | Sum by year and road user, five road users |
| `severity_by_road_user.csv` | `road_user, hospitalisations, bed_days_per_case, deaths_per_1000, share_of_cases_pct, share_of_deaths_pct` | `bed_days_per_case = (Bed days - Died_bed_days) / Hospitalisations`; `deaths_per_1000 = Died_cases / Count of cases * 1000`; shares are of all traffic admissions and all traffic deaths |
| `first_nations_by_remoteness.csv` | `year, area, first_nations, non_indigenous, first_nations_share_pct` | From `First-Nations-hospitalised-injuries-2023.xlsx`; the share leaves out unknown Indigenous status |
| `collisions.csv` (28 rows) | `road_user, counterparty_group, hospitalisations` | Five road users; `Counterparty` grouped to: Car, pick-up or van; Heavy vehicle or bus; Fixed object; No collision; Other vehicle or person (2/3-wheeled vehicle, pedal cycle, other non-motor vehicle, pedestrian or animal, train); Other or unspecified |
| `age_by_road_user.csv` (35 rows) | `age_group, road_user, hospitalisations, bed_days_per_case` | Sum by age group and road user; "Missing" age dropped; `bed_days_per_case` as above |
| `explore.csv` (1,131 rows) | `year, road_user, age_group, area, hospitalisations, bed_days, died_bed_days, count_of_cases, died_cases` | Sums by year, road user, age group and remoteness area; five road users; rows with "Missing" age group or area dropped (376,255 admissions remain) |

The five road users are Car driver, Car passenger, Motorcyclist, Pedal cyclist and Pedestrian. Age groups are 0-7, 8-16, 17-25, 26-39, 40-64, 65-74 and 75+. Areas are Major Cities, Regional and Remote.
