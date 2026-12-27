# Tests, written before running them

Written 2026-12-27, before the solver has seen a single real medicine list.

**Lists.** People aged 65 and over in the US national health survey (NHANES), taking 2 or more prescriptions. 2017 to 2020 is for building. 2013 to 2016 is held out and run once.
**Pills.** Current US labels from DailyMed. Each medicine on a list gets a strength and a maker drawn by how often Medicaid paid for it in 2025. 20 draws per person, seed 1.
**Look-alike.** Same color, same shape, sizes within 2 mm.

| Check | Pass mark |
|---|---|
| A circled mark that is also on the other pill, read either way up | 0 |
| Look-alike pills that get a mark to look for | 95% or more |
| Two different medicines called the same on a refill | 0 |
| A pill named from a stamp two medicines share | 0 |

The first check is done by a second program that shares no code with the solver.
Whatever fails gets listed here with the pills involved.
