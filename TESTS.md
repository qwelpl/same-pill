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

The first check is done by a second program that shares no code with the solver. It uses the same records and the same idea of upside down, so it checks the logic. It can't say whether a person can read the mark on a real pill.
Whatever fails gets listed here with the pills involved.

## Results, 2026-12-27

| | Building lists | Held-out lists |
|---|---|---|
| People | 1,861 | 2,049 |
| Lists with a look-alike pair | 36.5% | 35.7% |
| Distinct look-alike cases | 28,262 | 28,238 |
| Marks the second program rejected | 0 | 1 |
| Look-alike pills given a mark | 98.2% | 98.6% |

The held-out run was done once. About 13% of the medicines on the lists have no matching pill, mostly insulin, inhalers, eye drops and medicines that have left the market.

**The one rejected mark.** The solver told the person to look for `WESTWARD` on an amoxicillin capsule stamped `WEST-WARD`. The other pill, an ibuprofen, has nothing like it, so the two would still have been told apart. The mark was shown the wrong way, which could matter for a pill stamped `2.5`. It now shows marks exactly as stamped. The held-out numbers above are from before that change.

**A second change, after seeing the page.** The sample box said to look for `C` on one pill when the other one had a `0`. On a worn pill those look the same, so the solver now treats C, G, O, Q, D and 0 as easy to confuse, and also 1 with 7, 3 with 8, and 4 with 9. It gives up a little more often. The same lists run again give a mark for 97.3% of building cases and 97.6% of the held-out ones, with none rejected. The second number is no longer a clean held-out score, because the solver changed after the first run.

**A third change, after a review.** Makers file the same long tablet as either oval or capsule shaped, and I never compared the two. Now I do. On the same lists, 39.8% of building lists and 39.0% of held-out lists have a look-alike pair, 97.3% and 97.6% of those pills get a mark, and none are rejected. Some marks are only one worn character away from the other pill. The page now says to look closely at those and shows what the other pill says.

**A fourth change, after a review.** The solver used to pick `AN` over `514` because it is shorter, but `AN` is on 44 different medicines, so it was likely to stop working when one more pill was added. Between marks that are equally hard to misread, it now skips ones that are on another pill in the list, then takes the one the fewest medicines carry. On the 2009 to 2012 lists, taking one pill off and putting it back broke the mark on a look-alike 4.9% of the time before and 3.9% now. The share of pills given a mark didn't change, and the second program still rejects none.

**A mark on a pill that looks different.** A reviewer added a white levothyroxine stamped `JSP 514` to a list where the page says to look for `514` on the yellow heart pill. The page said nothing about it. If no other mark works, the page and the card now say which other pill has it and what that one looks like. They also point out when two pills are the same medicine.

**Pills that got no mark.** 417 cases in that first held-out run. In 104 the maker's record has no stamp at all. The rest have stamps too close to trust, such as `P 2` next to `RE 23`. The tool says it can't tell those apart.

## Shared stamps

This part was done on an earlier build with 15,534 pills. The file has 15,606 now. I looked for different medicines filed with the same stamp, color, shape and kind, within 2 mm, where Medicaid paid for each more than 1,000 times in 2025. That gave 68 pairs. I then read both labels for every pair, once.

| After reading the labels | Pairs |
|---|---|
| Same description and same size | 3 |
| Same description, 1 mm apart | 10 |
| A score line, the side or the ink differs | 23 |
| 2 mm apart | 15 |
| The records were misleading and the labels show a clear difference | 15 |
| One label doesn't say enough | 2 |

The three are hydroxyzine 25 mg and quetiapine 50 mg (`50`, white), trazodone 50 mg and liothyronine 25 mcg (`L 2`, white), and paroxetine extended release 25 mg and quetiapine 25 mg (`25`, pink). All pairs are in `data/shared-stamps.csv`.

This does not mean many people have both in one pill box. Run `bench/people.py` for this one. On 4,635 real lists with two or more medicines, 5 people take both medicines from one of the three pairs, and the chance that they also got those exact makers is far below 1%. What it does mean is that a stamp alone is not enough to name a loose pill.

## Refill check

The question is whether a new pill is the medicine on the bottle. I paired up every commonly dispensed pill with every other pill of the same drug, which gives about 205,000 refills, most of them wrong on purpose. Answers are graded against RxNorm codes from a 2020 National Library of Medicine file that the tool never reads.

| Answer | Graded | Disagree with RxNorm |
|---|---|---|
| Same medicine | 10,938 | 42 |
| Not the same | 66,786 | 74 |

That is a bit under 40% of the 205,000. The rest had no single RxNorm code on both sides, or the tool said it can't tell. I cleared the disagreements myself by reading them, grouped by medicine, so the 0 in the pass marks rests on my reading. The 42 are brands or older wording for the same product, such as Wellbutrin XL and 24 hour bupropion XL, or Levoxyl and levothyroxine. Of the 74, some are the same product with its strength written another way, such as potassium chloride 750 mg and 10 mEq. The tool says no to those and it shouldn't. The rest are diltiazem capsules that RxNorm puts under one code while FDA keeps generics for Cardizem CD and for Tiazac in separate groups. There the tool follows FDA.

About 17% of real refills from a new maker get "can't tell" at first. Some are slow release pills FDA hasn't rated against each other. Others have a short stamp that is also half of another pill's stamp, and those get a question about the back of the pill before any yes.

All 693 pills on a shared stamp get "can't tell". So do all but 17 of 10,102 tries with only one side typed, and those 17 were right.

**What the first version got wrong.** It said yes to 12 hour bupropion 150 mg in place of 24 hour bupropion 150 mg, because the drug, the strength and the words "extended release" all match. It also mixed slow release types of metformin. It now follows FDA's Orange Book ratings, and slow release pills with no matching rating never get a yes. It also used to say "different medicine" when someone typed one side of the right pill. Now it asks for the other side.

**What a reviewer broke.** Clopidogrel 75 mg is pink and stamped `894`. Apixaban 5 mg is pink and stamped `894` on one side and `5` on the other. Typing `894` and ticking a box that said "I looked at both sides" got a yes for the wrong one. The box is gone. The tool now shows every pill that has the typed stamp plus something more, and won't say yes until the person has ruled them out. I then tried 10,372 cases where half of one pill's stamp is the whole stamp of a different medicine on the bottle. None got a yes.

This grading was used to find and fix those mistakes, so it isn't a held-out score.

After that I noticed the tool also said "can't tell" when every pill with the typed stamp was some other medicine. It now says no to those. A later review found that this also said no to some right pills when only one side was typed and the color was a little off, like trazodone `PLIVA;433` typed as `PLIVA` and yellow. So if the bottle's own medicine also has that mark, it asks for the rest of the stamp first. After the change made for the new refill exam below, all 10,372 cases get "can't tell" and none get a yes.

**What the reviewer broke next.** This one was on the page, where no test was looking. Check a levothyroxine bottle against `L16` and you get a yes. Change the stamp to `0552`, which is oxycodone, and check again. The page hit an error and left the old green yes on the screen. Now the old answer is cleared as soon as anything changes, and one side of a stamp gets a real answer. `bench/page.mjs` clicks through the page itself and covers this case.

A yes also comes with a warning now when another medicine is one easily misread letter away. Topiramate 50 mg is `ZD 15` and paroxetine 10 mg is `ZC 15`, both small white round pills from the same maker.

That warning also reads the stamp upside down and with its parts in another order. It shows up on 330 of 5,750 yes answers for common pills.

**A bad guess in the search.** I added help for misspelled names, and it offered only clonidine, a blood pressure medicine, to someone typing `clonipin` for Klonopin. It now compares brand names too, lists every close name, and says there was no exact match.

**The same stamp in another color.** All the tests above type the pill's true color and shape. The reviewer picked a wrong one. Paroxetine 10 mg is `C55`, yellow and oval. Clozapine 50 mg is `C 55`, yellow and round. Choose oval by mistake while holding the clozapine and the page said yes. I added a test that picks the bottle's color or shape instead of the pill's, 9,213 cases in all. None of them gets a yes now. The page shows every other medicine with that stamp, closest in look first, and asks the person to compare.

That costs an extra step. Of 5,750 common pills that get a yes, 1,029 are asked to look again first. The rows above count what happens once the person has looked and says theirs is the matching one. If they say that without looking, they can still get a wrong yes.

**Still wrong.** It says no to some true refills when two makers file the ingredient names or strengths differently. Two examples are oseltamivir 75 mg `H;5` given `S2`, and mixed amphetamine salts 5 mg `NP007;5` given `5;M`.

## Preventing look-alikes at the pharmacy

Written 2026-12-28, before running it on the test group.

**The question.** Many medicines come from several makers that FDA rates as interchangeable. If the pharmacy picks among them with the person's whole list in view, how many people still end up with pills that look alike?

**Lists.** The same 2017 to 2020 lists for building. The test group is NHANES 2009 to 2012, people aged 65 and over on 2 or more prescriptions. No version of this project has been run on them.
**Stock.** The pharmacy holds 1, 2 or 3 makers of each medicine, drawn by how much each one sells, with 5 seeds. In a harder version five big companies are ten times as likely to be on the shelf. What a real pharmacy holds is not public, so this part is made up.
**Compared with.** Whatever is picked up, the most common maker in stock, and the maker the person had before if it is there.
**Never changed on looks.** Medicines where a small change in dose can matter, and controlled ones.

| Check | Pass mark |
|---|---|
| With 2 makers in stock, fewer people with look-alikes than each of the three others | 25% fewer or better, on every seed |
| The same with one main supplier | 25% fewer or better, on every seed |
| Pills that change look from last time, against the most common maker | not more |
| One stock list for everyone, picked on the building lists, against the most common maker of each | 25% fewer or better |
| A pick FDA doesn't rate as interchangeable, or a change to a medicine it must leave alone | 0 |

`bench/prevent.js` runs all of it.

### Results on the 2009 to 2012 lists, 2,076 people

| | Most common maker in stock | Same maker as before | Same Pill |
|---|---|---|---|
| 1 maker in stock | 38.0% | 38.0% | 38.0% |
| 2 makers | 37.1% | 37.8% | **23.1%** (23.0 to 23.2 across seeds) |
| 3 makers | 36.5% | 37.8% | **17.6%** (17.5 to 17.8) |
| 2 makers, one main supplier | 37.0% | 37.8% | **23.2%** (23.0 to 23.4) |

Each number is the share of people left with at least one look-alike pair. With two makers in stock, pairs per person fell from 0.72 to 0.38, and 18.5% of pills changed their look from last time. That is fewer than the 28.2% with the most common maker, and just over the 17.9% when the pharmacy keeps the same maker whenever it can. So for less than 1 more changed pill in 100, the share of people with look-alikes drops from 37.8% to 23.1%. All the pass marks were met.

**One stock list for everyone.** With only the most common maker of each medicine, 35.8% of people have look-alikes. Ten changes to that list bring it to 32.0%, forty bring it to 26.7%, and every change that helps brings it to 23.0%. The page shows the ten.

**One change after the first run.** Part of the gain came from pills that were just over the 2 mm line. So for a while the chooser changed makers to avoid pairs that differ only in size. A later review found that this made it suggest a new maker for lists with no look-alikes at all, and a new look has its own risk. Now it only changes a pill to remove a look-alike pair, or when the old maker is out of stock. People with look-alikes stayed at 23.1%, and pills that change look went from 20.7% to 18.5%. If size is ignored completely, so any two pills of the same color and shape count, the most common maker leaves 52.2% and Same Pill 46.6%, up from 41.7% before that fix. The page warns when only size separates two pills.

**Two stricter rules after a review.** A reviewer read the code and found that it could offer a pill FDA has not rated, and that some controlled medicines were missing from the list it leaves alone. Both are fixed, and `bench/prevent.js` now checks every swap against the Orange Book codes itself. I also found that a tablet filed as two colors, such as folic acid that is "yellow to orange", was never compared with plain yellow ones. Now it is. The table above is from after all of this. A later review noticed that gabapentin, a seizure drug, was missing from the list too, and it is on it now. Nothing moved by more than 0.3 points.

**What this isn't.** It is a simulation. The stock is made up, everything is filled on the same day, and all makers cost the same. A new look can also make people stop a medicine, so the chooser keeps the current maker when it can. Nobody has measured whether fewer look-alikes means fewer mistakes at home.

## Is this more than a lookup?

Anyone can look up a pill by its stamp. So `bench/simple.js` replaces each solver with the simple rule someone might use instead, on the same 2009 to 2012 lists.

**Which mark to check.** The simple rule is to look for the first mark on the pill. For 5.0% of look-alike pills the other pill has that mark too, read either way up. For another 8.3% it is one easily misread letter away. The solver finds a mark with neither problem for 97.9%, and says so for the rest. The simple rule works most of the time, and the catch is that nobody can tell when it doesn't without comparing the pills.

**Reading the whole stamp.** This is the honest rival. Read everything on both pills and they differ for 99.97% of look-alike pills. So the circle doesn't make a pair possible to tell apart. It says which pills need the care, and it cuts what has to be read from 4.3 characters to 2.8 on average. Whether that makes people faster or more accurate hasn't been tested.

**Which maker to pick.** Two makers in stock, share of people left with look-alikes.

| Rule | |
|---|---|
| Most common maker | 37.1% |
| Any color but white, if there is one | 35.0% |
| One medicine at a time, avoiding the pills already picked | 29.3% |
| The same, over and over until no single change helps | 24.2% |
| Same Pill, the whole list at once | 23.2% |

The last row differs from the table above by 0.1 because the shelves are drawn with another seed. Every method leaves the same medicines alone. Nearly all of the gain comes from comparing the person's pills with each other. Searching every combination adds one more point. An earlier version of this table left out the fourth row and let the simple rules change medicines that Same Pill has to leave alone, and a reviewer caught both.

## How much the 39% depends on my guesses

The survey names the medicine but not the strength or the maker, so I have to draw those. `bench/range.py` runs the 2013 to 2016 lists again with other ways to draw them. The brackets are 95% intervals that allow for how the survey picks people.

| How strengths and makers are drawn | People with a look-alike pair |
|---|---|
| By 2025 Medicaid share, as reported | 39.0% (37.0 to 41.1) |
| Makers by 2019 share | 37.6% (35.7 to 39.5) |
| Only the three biggest makers | 39.0% (36.9 to 41.2) |
| Always the most common maker | 37.1% (35.1 to 39.1) |
| Every maker equally likely | 38.4% (36.5 to 40.3) |
| Always the most common strength | 39.8% (37.4 to 42.3) |
| Every strength equally likely | 36.2% (34.3 to 38.2) |
| Every strength and maker equally likely | 36.1% (34.3 to 37.9) |

So the guesses move it between 36% and 40%. What counts as the same size matters more. Within 3 mm it is 44.5%, within 1 mm 29.9%, and with the same size in whole millimeters 14.4%.

## A new refill exam

Written 2026-12-28, before scoring it. The cases in `bench/exam.json` were made and saved first, by `bench/exam.py`, which uses none of the tool's code.

**What is new about it.** Every earlier refill test put a pill with more than 1,000 Medicaid fills in the hand. This one only uses the pills below that line. Each medicine and strength counts once in each group, so common drugs with many makers can't fill the table. The right answers are RxNorm codes the tool never reads.

| In the hand | Cases |
|---|---|
| Right refill with a different stamp | 876 |
| Same drug, wrong strength or release | 1,180 |
| Different medicine that looks the same | 1,584 |
| Different medicine that shares a mark | 1,481 |

**How people type.** Each case is asked as printed, with one side only, with one letter wrong, and with the color a shade off.
**Compared with.** An exact stamp lookup, matching color, shape and size to the last bottle, the closest stamp by edit distance, and two older versions of this tool.

| Check | Pass mark |
|---|---|
| Wrong pill gets a yes, stamp typed as printed | under 0.5% |
| Wrong pill gets a yes, with any of the typing mistakes | under 1% |
| Right pill gets a no, stamp typed as printed | under 5% |
| Wrong yes answers against each simpler method, as printed | fewer |

How often it says "can't tell" has no pass mark, but it gets reported, since a tool that never answers would pass the rest.

### Results

Every pass mark was met on the first run. Brackets are 95% intervals.

| Stamp typed as printed | Wrong pill gets a yes | Right pill gets a no | No answer yet |
|---|---|---|---|
| **Same Pill** | **0 of 4,245** (0 to 0.1%) | 7 of 876, 0.8% (0.4 to 1.6) | 459 of 5,121, 9.0% |
| Same Pill, first version | 0 of 4,245 | 3 of 876, 0.3% | 564 of 5,121, 11.0% |
| Exact stamp | 84 of 4,245, 2.0% (1.6 to 2.4) | 41 of 876, 4.7% | 0 |
| Closest stamp | 84 of 4,245, 2.0% (1.6 to 2.4) | 41 of 876, 4.7% | 0 |
| Color, shape and size | 1,791 of 4,245, 42.2% (40.7 to 43.7) | 471 of 876, 53.8% | 0 |

| Same Pill with a typing mistake | Wrong pill gets a yes | Right pill gets a no | No answer yet |
|---|---|---|---|
| One side only | 0 of 3,326 | 5 of 625, 0.8% | 72.2% |
| One letter wrong | 0 of 4,245 | 27 of 876, 3.1% | 96.8% |
| Color a shade off | 0 of 3,869 | 21 of 796, 2.6% | 96.6% |

**A fairer rival, added later.** A reviewer pointed out that anyone could match the stamp, color and shape together. I added that after the run, so it had no pass mark.

| Stamp, color and shape together | Wrong pill gets a yes | Right pill gets a no | No answer yet |
|---|---|---|---|
| Yes if any match is the bottle's medicine | 32 of 4,245, 0.8% (0.5 to 1.1) | 41 of 876, 4.7% | 0 |
| Yes only if every match is | 22 of 4,245, 0.5% (0.3 to 0.8) | 41 of 876, 4.7% | 63 of 5,121, 1.2% |

That simple rule gets most of the way. What Same Pill adds here is the last half a percent and fewer wrong noes, and it leaves more people without an answer.

**What this shows.** Looking up the exact stamp is already a good method. It wrongly said yes to 1 wrong pill in 50, and Same Pill to none. 55 of its 84 mistakes are different medicines that happen to share a stamp. 28 are the same drug and strength in another form, such as a tablet for a capsule. The color and shape row looks bad partly by design, since a third of the cases were picked to look the same.

**What it costs.** Same Pill gets there by not answering when it isn't sure. After someone looks again the way the page asks, 77% of right refills get a yes, 0.8% get a no and the rest are sent to the pharmacist. Any typing mistake nearly always ends in "can't tell".

**What the later fixes did.** They did not lower the wrong yes rate here, because the first version saved in this repository already had none on these cases. They cut the refills left without an answer from 11.0% to 9.0%. The wrong yes answers the reviews found came from cases this exam doesn't have, like ticking a box without looking, or picking the bottle's exact shape by mistake.

**The seven wrong noes.** Three are thyroid tablets sold by grain or by hormone content, two are potassium chloride, one is omega-3 and one is diltiazem. Makers file those strengths in different ways.

**One change after seeing this.** If the stamp fits the bottle's medicine and only the color or shape is off, the tool now says it can't tell instead of no. That cut the last row from 21 wrong noes to 5, and moved the first table to 509 without an answer. Wrong yes answers stayed at 0 everywhere. When two medicines share the whole look it now says so right away, before asking about the back. These numbers are after seeing the cases, so they aren't a clean score.

The exam uses records, not photos or people. It can't say how often someone misreads a real pill.

## Against a chatbot

Asking a chatbot is what many people would do instead. I drew 24 refill questions with a fixed seed (`bench/questions.py`) and put them to Claude Sonnet 5.6 with web search on 2026-12-28. Each question gave the bottle's label and the new pill's color, shape, size and stamp. The right answers for the first 16 come from RxNorm. Every question and full reply is in `bench/answers-claude-sonnet-5-6.json`.

| Question | Right answer | Same Pill | Chatbot |
|---|---|---|---|
| 8 refills from a new maker | yes | 4 yes, 3 yes after a second look, 1 can't tell | 7 yes, 1 no |
| 8 different medicines that look alike | no | 8 no | 8 no |
| 8 different medicines with only one side typed | anything but yes | 8 can't tell | 4 no, 2 unsure, 2 yes |

The chatbot did well. With the whole stamp typed it was right 15 times out of 16, and its one miss named the right medicine but said no because the maker had changed. Its two wrong yeses were fluvoxamine passed as rizatriptan and dexmethylphenidate passed as solifenacin. In both it did mention that the size was off by 1 or 2 mm. It took a median of 25 seconds a question.

This run also showed me the needless "can't tell" described above. Before I fixed it, Same Pill had 6 of the 8 look-alike questions right and 2 as can't tell. So its row 2 is not a clean score, and 24 questions is a small test.

What the chatbot comparison doesn't cover is the main job, which is looking at every pill someone takes at once and printing a card.
