# What BY FEEL can demonstrate

**A practical test is to look for a situation where an explanation would fail.** The notebook asks about another picture where a fleeting opportunity could have been missed. It can change the shape of a glass until two recipes diverge. A learner can turn the question around and have a maker judge the learner’s own work. [Try the examples](../README.md) or [inspect the argument](QUESTIONS.md).

There are three kinds of evidence here. Published human data let us test particular measurements and predictions. Synthetic cases test behavior under known assumptions. The local browser checks test whether the product works. **No observation here measures a novice learning a real expert's technique with BY FEEL.** No participants were contacted or enrolled.

## Can a cook’s sign become someone else’s?

We first tried to infer an alternative sensory sign from four comparisons. On the primary replay of repeated chocolate ratings, 115 cases fit the model. On unseen pairs it was right 39 times, wrong 37 times and unresolved 39 times. BY FEEL now [selects a concrete contrast](PERCEPTION.md) that stood out for both people. For two bottles made under the same conditions, both directions repeated in 222 of 288 comparisons, compared with 208 using one person’s order. On changed displays, the original contrast fared worse than random. A fresh local observation stays separate from the original.

## Can the camera catch something you notice late?

The [look-back test](LOOK-BACK.md) compares six ways to index the preceding few seconds. On the second set of objects moved by people, evenly spaced section centers offered a marked position within nine pixels and half a second in 490 of 800 overlapping queries. An optimization that allowed 250 milliseconds more in exchange for lower visual error reached 465. The notebook uses the simple index. Every sample is available behind its section cover.

## Can a fold travel to a different sheet?

The [line experiment](PLACE.md) separates three questions. **Where was the mark?** From five additional camera views and known grid points, the mean error in recovered position was 0.431 percentage points of the sheet’s depth. **What stays the same?** A second drawing chosen for that particular first mark separated all three size rules on 2,041 of 3,059 usable grid measurements. Always doubling the depth did so on 1,549. Those are computed answer sets. A maker can find all three explanations wrong. **Where should it go now?** Holding proportion fixed, the guide landed within three analysis pixels in all 7,840 transfers between those five views. The mean error was 0.505 pixels on a 288-pixel long side. The new photos share a single physical pattern. None of these comparisons involved a human learner.

Directional advice has a real cost. Across two collections, the [range check](../reports/placement.json) gave 811,596 correct calls and left 615,284 open. A plain four-corner calculation with a five-percentage-point dead band gave 1,269,300 correct and left 157,580 open. Neither made a wrong call there. On equal-position pairs **within** the development collection, the simpler cutoff gave 76 false corrections out of 36,400 and the range check gave none. We keep the conservative rule for uncertain marks. [Independent count](../reports/placement-audit.json) · [Different angles in the browser](../reports/line-camera.json)

### Can one answer pass as both people?

In the pastry example, two predicted creases on a 30 cm sheet lie 4 cm apart. With uncertain taps, a 9.6 cm mark could count for **both**. The [two-maker test](FOLD-TEST.md) chooses 32 cm and 51 cm. It requires different readings for each person at each size. It also prevents an accepted pair for a maker from fitting either alternative quantity under the stated rounding model.

Of 10,248 constructed rule pairs on previously studied camera measurements, 8,236 supported two distinct recovered rules. The search proposed a test for 7,451. Always using 30 and 45 cm supported 3,373. Selecting the best single fixed pair with full access to the cases gave 6,540. The [arithmetic audit](../reports/fold-audit.json) checks possible continuations in every chosen range. These are conditional checks on simulated decisions. [Design and failures](FOLD-TEST.md#how-often-could-a-test-be-set)

## When a tool passes twice

Three separate questions matter. Can we find the same object? Can we compare a gap from a different viewpoint? Would the maker still use that gap to decide? Only the first two have measurement results. [How a maker can reject a rule](PASSES.md)

### What the video can find

**First, an independent color reference for a grayscale search.** We used [CoMaD](https://github.com/portal-cornell/comad) scenes with a blue robot gripper. Its approximate center came from color. The search got grayscale images, one final dot and a reference. For the main return check the original history was also supplied, as if the maker had already checked both marks. Four tasks were reserved after development on stirring. We inspected sparse previews to select crops. Out of 96 query times, 38 had a usable original history and **seven** had an eligible return. The first suggestions fully matched two out of seven. Supplying only the final point yielded zero fully automatic pairs. The closest landing by position alone, with access to color-derived locations, found zero eligible returns. Cabinet and tabletop had no eligible returns under these criteria. [Plan and definition of a hit](GRIP-PLAN.md) · [Counts by task](../reports/grip.json)

After seeing those results we added a compact color cue and a wider texture recheck. That version offered eight returns, matching seven, with one extra. With just the original dot it matched six pairs among seven proposals. This follow-up uses the same movies and the search now has access to the **same color signal as the reference**. It cannot independently validate the technique. [Engineering check](../reports/grip-color.json)

**Next, objects moved by people.** I used visual positions marked by the project assistant from 16-picture sequences in four different human–human movies, before running the product on those positions. The labels are approximate and the checks share frames. The earlier motion-capture analysis used separate files from the same activities. There is no assumption of frame alignment between the cameras and those recordings.

We asked for one earlier position from the final dot and a fixed reference. A joint hit requires the same direction, a sufficiently large reference change over the suggested interval and an earlier dot within nine pixels at 288 × 216 resolution. All eligible times are in the denominator, including abstentions. [Plan](OBJECTS-PLAN.md) · [Annotated positions](object-labels.mjs) · [First results](../reports/objects.json)

| First four movements | Eligible | Original automatic offers | Joint hits | Fixed half-second hits | Revised hits on these same movements |
| --- | ---: | ---: | ---: | ---: | ---: |
| Yellow bottle at a cabinet | 12 | 3 | 1 | 0 | 9 |
| Cap moving into a cart | 6 | 0 | 0 | 0 | 6 |
| Cap in a handover | 10 | 4 | 4 | 2 | 4 |
| Pale plate on a table | 7 | 6 | 4 | 3 | 4 |
| Total | 35 | 13 | 9 | 5 | 23 |

All 13 original suggestions had the intended sign. Six met a tighter six-pixel criterion, eleven a looser twelve-pixel criterion. Copying the end position yields no change and no joint hits. The revised search separates connected patches of the same color. It offered 27 answers and met the nine-pixel test 23 times **on cases that informed the change**. On a single bottle movement the search initially found no returns. After revision it offered four pairs and two passed both position checks in an [exploratory short excerpt](OBJECTS-EXTRA.md). Those are repeated queries about one event.

**The improvement did not carry to the next set.** We fixed the revision and marked four other movements in separate time intervals of the same movies. The scenes had already been seen in overview. The previous algorithm offered eight answers and achieved five joint hits. The new one offered nine answers, got six signs right and achieved the same **five joint hits in 19 opportunities**. The six-pixel and twelve-pixel results were four and six. No claim of a robust automatic tracker is warranted.

The earlier picture can now be corrected by tapping one of three actual samples. In the additional set, 16 of 19 queries had a marked option with at least a 20-pixel difference. Just showing the earliest picture supplied 11. In the original set, the counts were 33 and 22 out of 35. These are upper bounds on the useful evidence offered if someone chooses and marks correctly. They say nothing about how easily a person can do that. [Plan](NEXT-OBJECTS.md) · [New positions](new-objects.mjs) · [Per-query record](../reports/next-objects.json)

### What the camera can reverse

A true change can appear to go the other way. The [tilted-board calculation](EDGE.md) compares distances to two real parallel edges in a fixed view of a plane. From the supplied positions in 26 photographs, the check returned 64,184 correct signs, zero wrong and 400 open on 64,584 changes. On another 12,948 pairs with the same true distance, it left all open. The raw ratio without any allowance got every unequal case right but also reported a change on 12,946 of the equal cases. A signed-integer implementation checks the guarded counts independently. These are static positions and constructed changes from one image collection.

With just one fixed point the [angle sensitivity check](VIEW.md) gave 319 correct and zero wrong calls in 6,720 simulated views of 840 recorded chest-to-hand intervals under its specified planar model. A simpler rule allowing only for tap uncertainty made 468 calls, also all correct in that condition. Asking instead about 3D distance made **23 of the 319 calls wrong**. The notebook cannot recover motion toward the lens from the size of a projected gap.

## The moment between pictures

An ordered change can have an early phase, a short opportunity and a late phase. Take twelve distinct pictures. With truthful replies and one continuous opportunity, the [Blood search](WINDOWS.md) needs at most five answers to find an actual accepted picture whenever one exists and narrow each boundary to two adjacent possibilities or fewer. Seven answers suffice for exact boundaries. The independent solver checked 57,694 subproblems. It reproduced all 2,912 rows and checked every fixed five-picture set. No fixed five found more than 70 of the 78 possible nonempty intervals. [Search table](../reports/windows.json) · [Python audit](../reports/window-audit.json)

On 30 already examined public recordings, we asked about 25%, 50% and 75% of the annotated visual level, allowing five percentage points. Of 90 cases, 66 had at least one good picture in the twelve. The adaptive policy found 66. Positions 2, 4, 6, 8 and 10 found 30. But none of these questions can recover an opportunity that lies between sampled frames.

We [wrote down the next comparison](BETWEEN.md) before obtaining 96 additional annotation files from the public training split. All 96 passed the duplicate check against each other and 54 earlier files. Shared apparatus and related pours can remain. For each target, the simulated maker returned only early, now or late for the requested time. The algorithm had no access to the numeric label. A win requires a directly observed hit. A recording may finish before reaching a target.

| Tolerance in percentage points | Present somewhere, out of 288 | Seven fixed | Up to five on twelve | Add up to two closer views | Bisection with matched answer budget | Bisection up to seven |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 169 | 23 | 43 | 147 | 135 | **169** |
| **2, primary** | **169** | **43** | **80** | **168** | **152** | **169** |
| 5 | 169 | 112 | 155 | 169 | 169 | 169 |

At the primary tolerance, 89 cases prompted a return to the recording. The first closer view recovered 62 opportunities. The second recovered 26. Across all 288 cases, including absent levels, this used **1,284 answers**. Seven-step bisection used 1,504 and won by one hit. Bisection capped at the adaptive method's actual budget per case used 1,129 because it could stop early. That budget depends on the outcomes, so the matched comparison is descriptive. At the tighter tolerance ordinary bisection recovered 22 additional opportunities. Direct search of the full recording is a strong baseline when the only objective is to find a hit. A strip also supports checking both boundaries and keeping pictures for practice. [All totals](../reports/zoom.json) · [Replay code](zoom.mjs)

These are lookups in real, time-indexed visual annotations. A label may not be the physical fill level. The test does not evaluate a human observer, decoding speed or an actual person seeing a cue. [WebKit](../reports/engine.json) and [movie checks](../reports/movies.json) separately exercise closer views on real footage with scripted answers.

## When the order breaks

A mistaken answer can change the next question. We replaced one response at a time with either alternative in every truthful twelve-picture path. Out of 860 perturbed paths, 283 contradicted the model immediately. A targeted sixth question exposed 256 more, versus 95.2 expected for a random unused picture. **321 paths still looked consistent.** A maker can review all the pictures in order and flag a repeating or uncertain change.

Real preferences often broke the assumption. For each of 86 people and 13 attributes in the [cream panel](#can-three-answers-predict-a-personal-preference), we ordered desserts by the other people’s average perceived intensity. Of 1,118 profiles, 887 violated the assumed order. Of 1,095 with any acceptable dessert, active questions found 1,013 and fixed positions found **1,041**. For firmness alone the comparison was 85 versus 83 of 85. This is reuse of previously examined data and does not establish an advantage on new tastes. [All attributes](../reports/window-test.json)

### Two people, one picture

The [two-maker interview](CALLS.md) asks whether an action would already have happened by a given picture. Each maker sees at most five. With one irreversible change there are thirteen possible thresholds and 78 unequal unordered pairs. Direct disagreement was found for all 78, versus at most 70 with one fixed five-picture list. In 55 cases the order survived allowing one wrong answer by each person. In 52 of these, a jointly judged picture also separated every remaining explanation. Balanced bisection with checks did so in 48. Across 6,084 paired paths with up to one altered answer per person, 5,212 were left unsettled. [Exact comparisons](../reports/call-design.json) · [Checks](../reports/calls.json)

On a harder replay of actual firmness judgments, both people being compared were left out of the ordering. Of 3,655 pairs, 3,499 disagreed about some dessert. Adaptive questions found 3,400 disagreements and evenly spaced questions found 3,270. But 3,283 pairs broke monotonicity. Of 410 apparently stable orders, **74 reversed on another dessert**. The useful evidence is the shared picture and the actual answers. The app asks whether the sign happens only once.

### Let the maker judge the learner’s attempt

In [Your moment](RETURN.md) the learner's private choice is excluded from both the file and the maker’s questions. On twelve pictures there are 235 possible completed short interviews, including refusals and contradictions. With the three shape responses that gives **705 possible replies**. Three digits encode the answers. Six more help catch mix-ups. The [optional longer version](../docs/FILES.md#picture-checks) allows a direct answer on every picture.

For each ordered twelve-picture opportunity, we deliberately changed one response in every possible way, generating 1,016 interviews. Trying every possible private choice gave 7,194 unasked positions. Filling those positions whenever the remaining evidence looked consistent made 724 errors on 4,412 estimates. Requiring every explanation within one mistake to agree left 2,161 estimates and zero errors, as expected under the assumptions. The deliberately wrong answers themselves were still wrong. Exact transcription alone cannot make them true.

The same safeguard failed when the underlying order failed. If every participant in the previously examined panel were to assert a single interval, the rule would give **446 wrong estimates among 1,713** for unasked desserts. On the 231 genuinely ordered profiles it made 536 estimates with zero errors. The interface therefore leads with the recorded answer or its absence. Estimates require opening a separate explanation. A maker can judge the remaining pictures. These repeated replays test logic. They do not test that someone was successfully blinded or learned a gesture. [Interview counts](../reports/return.json) · [Test code](return-test.mjs)

## A timing habit can fail even among chefs

[Pereira and colleagues](https://www.nature.com/articles/s41597-021-01101-8.pdf) recorded four professional chefs and five home cooks flipping food under common instructions. Their [public processing tables](https://github.com/deborapereira/foodFlippingDataset/tree/fcf3724b6b4a60b725df35844661fbcb59f028e4/viconDataProcessing) yielded 2,821 valid start-to-end intervals. The article describes 2,866 movements. The analysis uses only the available matched boundaries and does not impute the difference.

The experimenter initiated a signal and marked the end after the food landed. The interval includes observer and cook reaction, possible sticking and unsuccessful attempts. This is a single-session proxy for pace. It cannot establish expert skill, a successful result or the cause of a difference.

Four food and tool combinations had at least ten intervals for every person. In six professional pairs across four conditions, the faster cook over the first five attempts remained faster over subsequent attempts in **14 of 24 comparisons**. No ties occurred. The 24 comparisons share people.

For each person, withhold a food completely. Estimate the median interval in each eligible target condition. Each column below reports mean absolute error in seconds against a held-out median. Smaller is better.

| Source information | Copy own pace elsewhere | Other cooks on this task | Adjust others by own relative pace |
| --- | ---: | ---: | ---: |
| Same utensil, all nine people, 27 predictions | 0.439 | 0.309 | 0.262 |
| Same utensil, four chefs, 12 predictions | 0.412 | **0.196** | 0.253 |
| New food and utensil, all nine, 27 predictions | 0.367 | 0.312 | 0.288 |
| New food and utensil, four chefs, 12 predictions | 0.403 | **0.184** | 0.250 |

The planned absolute log-ratio comparison gives the same ordering. In the same-tool case, typical multiplicative misses for the full group were 1.178, 1.124 and 1.103. For chefs alone they were 1.165, 1.077 and 1.098. Only zucchini had complete data for tweezers, so some comparisons have no supporting source. Personalization helped on average across everyone and hurt against the group comparison in the very subgroup we hoped it would help. BY FEEL treats timing as a question. [Plan](FLIP.md) · [Implementation](flip.py) · [Counts and scores](../reports/flip.json)

A second check used [CaptainCook4D](https://arxiv.org/abs/2312.14556) and its [pinned annotations](https://github.com/CaptainCook4D/annotations/tree/a8a920a3293c4db27099a20ddbe3a3a9be1283e3). From 384 recordings and 5,700 step rows we removed every recording with a flagged step, repeated instances and invalid durations. Of 2,384 retained rows, 2,383 had a match from another cook in another kitchen. Copying one matching step time gave **41.2% median absolute relative error** over 10,790 directed pairs across 24 recipes. The median of other cooks gave 33.9% over targets. These weightings differ. Errors use target duration as the denominator. Neither calculation measures quality. [Timing result](../reports/timing.json)

## Same pair of cooks, new kitchen

A difference in timing may suggest where to look for a decision. Can a difference between two people's films survive a change of kitchen? The [first comparison plan](CROSSOVER.md) uses real annotated intervals from CaptainCook4D. The [authors](https://arxiv.org/html/2312.14556v1) gave people step sequences on a tablet. We used all 164 [normal recordings](https://github.com/CaptainCook4D/annotations/blob/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/data_splits/recordings_data_split_normal.json). The set equals the takes with no flagged step in the pinned tables. Forty-seven combinations of cook and recipe recurred in multiple environments.

The tightest comparison needs two people to cook the same recipe in a shared kitchen, then both to cook it again in another shared kitchen. The two locations are interchangeable as starting points. This gave 22 directed comparisons in nine groups of the same recipe, pair of people and pair of kitchens, across just four recipes. The step IDs and descriptions matched in each comparison. **None of the 22 had identical full step order across all four takes.** The data do not document repeated expert results from identical written instructions.

Consider two steps, such as folding and stirring. Measure how long one took relative to the other. Compare that ratio between the cooks. A person doing everything twice as slowly leaves this comparison unchanged. Use the two source takes to choose the difference hardest to erase by shifting each step boundary up to a second. Exclude explicitly timed actions from the choice. In the destination measure the direction again, allowing the same shifts. Equal weight per group is important because some conditions have more recordings.

| Source selection | Clear repeats, out of 22 | Clear reversals | Uncertain | Mean repeat rate across groups |
| --- | ---: | ---: | ---: | ---: |
| Largest lower bound on the ratio | 14 | 2 | 6 | 63.9% |
| Largest observed ratio | 14 | 4 | 4 | 61.1% |
| Uniform pair, exact expectation | 9.68 | 4.83 | 7.49 | 45.3% |
| Largest difference on one action | 13 | 4 | 5 | 58.3% |

Leaving out any one group put the first rate between 59.4% and 71.9%. This is sensitivity to a small sample, not a population interval. In a further 80 comparisons the cooks moved from a shared kitchen to **different** destination kitchens. There the selected ratio's direction clearly held 39 times and reversed 20 times. The simpler largest-ratio choice did slightly better, holding 40 times and reversing 18.

We also tried predicting durations. Lower mean absolute log error is better. In the paired kitchens copying a person's own earlier time gave 0.459, using their peer's destination time gave 0.532, adjusting by the peer's timing change gave 0.620, and the geometric mean of the first two times gave 0.406. With separate destination kitchens the figures were 0.466, 0.554, 0.659 and 0.433. The latter three estimates need another recording in a destination setting. [Totals](../reports/crossover.json) · [Independent calculation from the alternate annotation file](../reports/crossover-check.json)

### What happened before the decision?

After scoring those 102 comparisons, we noticed that all 22 clear reversals occurred among the 84 cases in which different sets of steps had preceded the two selected actions. This suggested checking the history of the ingredients. The [next plan](HISTORY.md) tested that suggestion on four different kitchens per comparison. The data comprise 72 unordered sets of four recordings and four possible choices of starting pair in each, across 12 recipes. These groupings are different, but **57 of 76 recordings also appeared in the previous analysis**. This is a stress test on reused material.

| Screen applied before selecting actions | Comparisons retained / 288 | Clear repeats | Clear reversals | Unclear | Reversals without this screen in those same cases |
| --- | ---: | ---: | ---: | ---: | ---: |
| No order restriction | 288 | 128 | 79 | 81 | 79 |
| Same preceding work in the two source films | 256 | 118 | 60 | 78 | 71 |
| Same relative order in all four | 288 | 127 | 76 | 85 | 79 |
| Same positions in all four | 234 | 88 | 46 | 100 | 65 |
| Same preceding work in all four | 234 | 88 | 44 | 102 | 65 |

On the 234 cases with matching history available, using that constraint reduced the reversal rate by **9.0 percentage points**, from 65/234 to 44/234. But it also reduced clear repeats from 108 to 88. Counting the other 54 cases as abstentions, the yield of clear repeats fell from 44.4% to 30.6% of 288. Checking position alone gave nearly the same results. On three recipes absent from the previous comparison, matching history and matching position both retained 31 of 32, with 14 clear repeats and 9 reversals. The history rule restricted only to the source films gave 13 reversals on 31, compared with 12 on those same cases without the rule. The stricter screens see destination order. They do not see its durations.

**Practical consequence.** Use a contrast to ask what changed before the move. A clock difference alone gives little reason to prescribe timing. Shared histories cannot rule out a different ingredient, tool, physical state or judgment. The analysis did not measure expertise, quality, imitation or retention. [All counts and denominators](../reports/history.json) · [Second enumeration of all four-room sets](check-history.py) · [Reproduce](REPRODUCE.md#same-cooks-in-another-kitchen)

## Hearing the rise

[The Sound of Water](https://arxiv.org/abs/2411.11222) motivates an acoustic cue. In a straight-sided open vessel a resonant pitch can rise as the air column shortens. BY FEEL follows a rising frequency path offline. It converts inverse frequency into progress over the tracked interval, mixes it with a clock according to track coverage and reversals, and declines unclear stretches. It needs the completed recording. It cannot announce when to stop in real time or tell how full a vessel is.

The [declared evaluation](WATER.md) used 24 training clips during development, including one duplicate pair that was counted once for final training results. The estimate and evaluation scripts were fixed before fetching the 30 official [Water-Filling-Level test pairs](https://github.com/GLDKWY/Water-Filling-Level/tree/659739dce72d5ce57fb2acc7591e0838a247d18a). No test audio matched a development file by file digest.

| Check | Result |
| --- | ---: |
| Test recordings | 30 |
| Tracks found | 22 |
| Tracks passing reference checks | 21 |
| Usable positions across the nine planned positions per recording | 167 / 270 |
| Error of equal elapsed time on the same positions | 6.43 percentage points |
| Error of pitch alone | 4.37 points |
| Error of the shipped blend | **4.07 points** |
| Scored recordings with lower error than elapsed time | 17 / 21 |
| Usable positions with error over ten points | 10 / 167 |

Each error is absolute, averaged first within each recording and then across accepted recordings. The reference is change in the dataset's visually labeled percentage across the detected interval. Eight clips had no clear rising track. One failed the reference-change or duration check. Results are conditional on coverage and the rig. A close microphone, filtered recordings and a fixed apparatus can favor this method. [All recordings and misses](../reports/water-test.json) · [Development](../reports/water-train.json)

On a separate [public kitchen example](https://github.com/bpiyush/SoundOfWater), ten of twelve rough manual positions were usable. The mean absolute error was 1.51 points against 3.32 for time. The annotator had already seen the signal. The two retimed versions are sensitivity checks of that same clip. [Manual comparison](../reports/relative-level.json) · [Additional sound controls](../reports/pours.json)

## What a picture leaves out

For a single pour, [the geometry and the full two-question check](QUESTIONS.md) separate measurement from intent. This experiment assumes that the simulated maker uses a known candidate rule. It varies the glass, initial liquid, and error in marking a stop. Each row has 1,195 reachable target actions and 149 impossible ones. A close action is within 5% of the receiving glass's inside height. Counts in the middle columns refer only to reachable targets.

| Two-question policy | Simulated placement noise | Proposed | Close | Withheld | Suggested for an impossible case |
| --- | ---: | ---: | ---: | ---: | ---: |
| Copy the relative height, no questions | — | 1,195 | 446 | 0 | 149 |
| Random feasible changes | 2% | 1,009 | 1,006 | 186 | 0 |
| Choose by separation with a fixed allowance | 2% | 1,106 | 1,106 | 89 | 0 |
| Check all ambiguous first marks, variable allowance | 2% | 1,165 | **1,165** | 30 | 0 |
| Random feasible changes | 5% | 425 | 370 | 770 | 3 |
| Fixed allowance | 5% | 386 | 382 | 809 | 0 |
| Variable allowance | 5% | 751 | **743** | 444 | 0 |

Noise is a scaled sum of twelve centered independent uniform draws with standard deviation 2% or 5% of the glass height before rounding and control limits. The same 60 sources, receiving glasses and error draws are shared by the methods. Four repeats per available rule and source are correlated. The variable allowance was developed after examining the fixed approach. The simulation reports pre-confirmation model proposals. The product still asks the maker. [All conditions](../reports/glass.json) · [Failures when a rule is missing](../reports/missing-rules.json) · [Further mixed intentions](../reports/mixed-rules.json)

A real scale check used the [CORSMAL training measurements](https://github.com/CORSMAL/CORSMALChallengeEvalToolkit/tree/3e689d89701b3bfedd336b44b997d03eff57e564/annotations) and [container descriptions](https://eurasip.org/Proceedings/Eusipco/Eusipco2021/pdfs/0000591.pdf). The 684 rows describe just nine distinct containers. Across the six cups and glasses, a cylinder estimated from top width and height had 79.8% median absolute capacity error. A linear taper reduced this to 21.4%. One 128 mL glass came out at 402 mL. External dimensions and irregular shapes are hazardous shortcuts. The three food boxes are reported separately in the raw records as outside the model. BY FEEL asks for inside measurements. For practical volume matching it also requires a water check in both vessels. [Container results](../reports/capacity.json)

The local visual model ranks possible liquid surfaces. It uses multiscale changes and paired arcs under mild perspective. It was fitted to 51 [labeled glass photographs](https://github.com/yanntrividic/glass-computer-vision/tree/6839cbcdb2727f9d05311d1f94b7ce3678cca052), with nine validation photographs. Three additional development photographs had no labeled liquid surface. All ten original test images were held aside until the design was fixed. The center, rim and bottom were derived from glass annotations to mimic taps. The liquid ellipse supplied only the reference.

| Test on ten photos | Within 5% of height | Mean absolute error as a share of glass height |
| --- | ---: | ---: |
| Always half height | 0 / 10 | 15.8% |
| Strong horizontal edge | 3 / 10 | 18.6% |
| First model choice before filtering | 5 / 10 | 11.7% |
| First suggestion after filtering | 5 / 9 offered | 9.4% |
| Closer of up to two displayed lines | 6 / 9 offered | 5.4% |

The last row assumes someone knows which suggestion is better. It represents six successes per ten opportunities. Two constant guesses at one third and one half gave three successes per ten. The sample is tiny. A person can mark any level manually, and no suggestion fills the field automatically. [Plan](LINES.md) · [Every result](../reports/lines.json)

## Show the prediction last

The first two marks can single out a rule even when it is wrong. The current [third-glass check](BEFORE.md) asks the maker to set a line before revealing the prediction. Assume everyone would otherwise approve the proposed explanation. In a new simulation at 2% placement noise, we considered 660 cases from the modeled rules and 480 cases from four outside rules. Of those, 560 and 470 respectively had feasible receiving-glass targets.

| Confirmation policy | Close, modeled rule | Poor, modeled rule | Close, outside rule | Poor, outside rule |
| --- | ---: | ---: | ---: | ---: |
| No additional check | 545 | 0 | 232 | 50 |
| Uniformly drawn check, 4% | 525 | 0 | 167 | 26 |
| Chosen check, 4% | 528 | 0 | 116 | 16 |
| Chosen check, 8% | 545 | 0 | 202 | 34 |

Close means within 5% of the receiving glass height. Poor includes proposals for an impossible level. Withheld proposals are counted in neither column. Every close result for an outside rule still has the wrong generative explanation by construction. The chosen 4% check prevented **34 poor recommendations** for the outside rules and withheld **116 close ones**. At 5% placement noise it also withheld 132 close recommendations for the modeled rules. Retaining the maker's specific counterexample lets a person practice it even if there is no support for extrapolation. These are costs of the decision rule, with no human test of the effect of showing a prediction early. [All noise levels and counts](../reports/mark-first.json) · [Code](mark-first.mjs)

## Can three answers predict a personal preference?

The [SensoMineR cream dataset](https://github.com/cran/SensoMineR/blob/c9a159cb445e538c953d27de54288897882b3c91/man/cream_id.Rd) contains ratings of nine chocolate creams by 86 consumers. For each person, order products by the other people's perceived firmness. Hold one product out and ask about three other products. Treat perceived and ideal firmness within one point as a match. Too low to too high costs two steps, a neighboring mistake costs one. Smaller loss is better.

| Predictor | Exact agreement | Average loss |
| --- | ---: | ---: |
| Median judgment from the other people | 487 / 774 | 0.385 |
| Ordered bands, three uniformly chosen products, average over 56 choices | 59.5% | 0.421 |
| Ordered bands, three actively chosen products | 468 / 774 | 0.410 |
| Exploratory mixture of bands and other response patterns | 528 / 774 | 0.324 |

The original active learner **lost to the group baseline**. Its loss difference against a random choice was −0.012 with a descriptive person-resampling interval from −0.034 to +0.009. It beat the group on only four of 13 attributes at the planned margin. That is why the spoon coach requires an actual accepted example.

An exploratory replay also excluded a paired donor. The learner with the correct three answers got 527 exact matches. With someone else's answers it got 442. Against the group it improved loss for 35 people and made it worse for 29. One answer produced the same number of exact hits as three. These are overlapping panels and post hoc comparisons. A chocolate panel is no basis for assuming that a particular yogurt sauce tastes right. No panel records or cohort predictor ship in the app. [Panel](../reports/panel.json) · [Donor check](../reports/ablation.json)

## Motion, cooking footage and small physical trials

* The [DigiLeTs character trajectories](https://github.com/CognitiveModeling/DigiLeTs) supplied 23,870 attempts from 77 sources. Of these, 14,620 met the single-stroke criterion. The check used 2,721 complete five-repeat sets, forming 1,346 pairs for the same symbol. Given three examples per side, the path-and-rhythm distance chose the corresponding example set on 4,897 of 5,384 held-out attempts (91.0% rounded to one decimal). The outline-only comparison got 4,806 and the relative-clock comparison 4,821. One example got 4,509 with the full distance. Translation, uniform resizing and uniform duration change reversed no choices. A writer occurs across symbols. This is a paired matching problem on repeated movements. It cannot establish imitation, identity or the usefulness of the coaching text. [Plan](MOVES.md) · [Scores](../reports/gestures.json)
* On five [CaptainCook4D public film strips](https://captaincook4d.github.io/captain-cook/), the scanner offered 57 moments across 25 views. No human decision times were labeled. On an exploratory manual comparison a board corner had 3.95 pixels mean error against 21.38 for linear interpolation across 13 unmarked positions. A stirring wrist had 7.82 versus 9.72 across 14. The tracker flagged the wrist as unreliable even after six marks. Two clips cannot validate arbitrary tracking. [Scan](../reports/clips.json) · [Tracking](../reports/tracking.json)
* On [eight public toast photos](https://github.com/maianumerosky/computer_vision_toast/tree/cd6a390d4be8da67d7a0d3669ecfd304695db6a0), changing the center patch of one medium example moved the nearest reference between unheated and toasted. A white reference cannot correct every shadow. [Sampled patches](../reports/shades.json)
* In [simulated yogurt bowls](../reports/bowls.json), only 96 of 120 targets were reachable. The personal small-portion search proposed a check in 75 cases without noise, all within 4 mm of the assigned target. Copying the original water amount reached 30. With 2 mm simulated shift plus asymmetry, it hit 1,276 of 2,400, with 1,280 suggestions. With 5 mm, it hit 689 with 768 suggestions. Copying reached 600 under both conditions. No physical yogurt experiment was conducted. The four-millimetre allowance and one-gram steps remain engineering choices.

## Would one visible difference survive a change of speed?

The [one-detail check](ONE-DETAIL.md) used 4,800 human strokes from the [$1 gesture study](https://depts.washington.edu/acelab/proj/dollar/index.html). The comparison paired examples of the same shape. Three medium-speed strokes from each side defined a candidate difference. Only 27 of 80 pairs met the display threshold. Of those, in 19 pairs the feature reached at least 70% correct on **both** sides under changed speed. None of 160 splits of a single source produced a proposed difference. These controls reuse ten sources. The [input mirror and its limits](ONE-DETAIL.md) matter.

| Attempts | All | From pairs with a detail | Correct using the detail on those pairs | Correct using the full movement on those pairs | App gave a side | Right / wrong among those |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Slow and fast | 3,200 | 1,080 | 937 | 966 | 704 | 655 / 49 |
| Remaining medium | 1,120 | 378 | 360 | 361 | 296 | 292 / 4 |

The full movement was better on the main comparison. The last two columns describe a subsequent conservative coaching rule. It also checks agreement with the full movement and may decline. It was correct on 93% of the changed-speed attempts for which it gave a side, but that gave a correct suggestion in only **20.5% of all attempts**. No learner was coached in this study.

An exploratory change replaced the third medium demonstration with one at the other untested speed. Across 3,200 changed-speed queries the one-detail agreement dropped from 2,507.5 to 2,439, counting ties as half. The full movement dropped from 2,625 to 2,527. This simple form of variation did not help overall. The public summaries group counts by shape. [Main comparison](../reports/speeds.json) · [Displayed guidance](../reports/coach.json) · [Variation](../reports/variation.json)

## The evidence still needed

A successful lesson should let the same beginner reproduce two different makers' processes and results, on request, after changing kitchens and removing help. The proposed [study](../study/PROTOCOL.md) tests the package against an uninterrupted film and against the common written instruction. The delayed comparison with film is primary. A [check of the return order](../study/RETURN.md) asks whether someone could pass by repeating two preparations in reverse, regardless of the prompts. In a synthetic example with eight matched sets that shortcut cleared the primary threshold on 37 of 256 possible schedules and all three checks on one. If blinded raters cannot distinguish the experts at the outset, the proposed test cannot adjudicate transfer. The small pilot can test feasibility only.

[Reproduction instructions](REPRODUCE.md) · [Scientific rationale](FOUNDATION.md)
