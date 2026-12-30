# Could both cooks get credit for the same mark?

Two cooks show where to press a crease. Each puts it about 8 cm into a 20 cm sheet. On a drawing twice as deep Mira chooses a fifth of the depth. Sam chooses two fifths. In this illustration, Mira wants an 8 cm margin and Sam wants a 40% share. The words and choices are fictional.

At first it seems enough to test both on a 30 cm sheet. The predicted creases are 4 cm apart. But the [first mark is uncertain](PLACE.md). Allowing for tap and measurement error, a learner could mark **9.6 cm twice** and land inside both ranges.

| Sheet depth | Mira’s ruler range | Sam’s ruler range | Could one reading fit both? |
| --- | ---: | ---: | --- |
| 30 cm | 6.3 to 9.8 cm | 9.5 to 14.6 cm | Yes |
| 32 cm | 6.3 to 9.8 cm | 10.2 to 15.6 cm | No |
| 51 cm | 6.3 to 9.8 cm | 16.2 to 24.8 cm | No |

The notebook chooses **32 and 51 cm**. The second choice rules out two further shortcuts for each cook. For instance, repeating any accepted short-sheet distance for Sam gives at most 15.7 cm with rounding. The first possible long-sheet reading is 16.2 cm.

Open **One fold.html → Test two makers from memory**. Or use **Practice → Test two makers** with your own two saved lessons. The requested order is shuffled at each depth. Mark the drawing or measure your own work. The app hides both comparisons until all four answers are in. Closing the exercise discards the readings.

## What the test can promise

A maker endorses one quantity to preserve, either the gap from the starting edge, the gap from the opposite edge or the fraction of the depth. The [first photo and changed drawing](PLACE.md) supply evidence for that choice. Two line guides used together must come from separate lessons with the same written instruction. The person setting up the comparison confirms that both concern the same task and edge.

Each ruler tick is a tenth of the selected unit. Treat a recorded reading **x** as the closed interval from **x − ½** to **x + ½** in ticks. The same applies to a measured depth. Exact ties can round either way. For each proposed depth use the existing [ruler guide](../app/place-ruler.mjs) to get outward-rounded intervals of whole readings. Reject marks on a boundary or guides too wide for the measurement rule. Require at least one unclaimed reading between the makers’ ranges at both sizes.

**Test a possible shortcut.** Let the first accepted readings for one maker run from **l** through **h**, inclusive. The new measured depths in ticks are **n** and **m**, with m greater than n. To give the shortcut every chance, test it over the full first band before seeing the learner's actual answer.

| Habit carried from the first attempt | Possible second readings, in ticks |
| --- | --- |
| Repeat the same starting gap | l − 1 through h + 1 |
| Repeat the same remaining gap | l + m − n − 2 through h + m − n + 2 |
| Repeat the same proportion | Multiply l − ½ by (m − ½)/(n + ½) for the lower limit, and h + ½ by (m + ½)/(n − ½) for the upper. Extend by half a tick each way and keep all integers inside. |

The first row allows two rounding errors. The second also allows rounding both depths. The last follows by monotonicity of the ratio for positive measurements. Each row encloses every compatible continuation, even when the endpoint assumptions are pessimistic. For **each** maker, both alternatives to the endorsed habit must miss that maker’s entire second band. The [planner](../app/fold-test.mjs) searches increasing pairs of whole depths between 5 and 80 cm, or 2 and 32 inches, with a user-adjustable maximum. It prefers a first size near 30 cm or 12 inches and the smallest qualifying second size. It can decline to set a test. A second round in the same session can exclude previously used sizes.

**Check consistency too.** Getting inside each band separately is insufficient. Convert each of the two recorded marks to an interval for the proposed quantity, such as a fraction of the measured depth. Intersect those intervals with the original maker’s interval. There must be a common value, checked by integer cross-products. With no common value the result stays unresolved even if both marks landed in the correct separate ranges. This is a strict test of a simple rule. A cook need not be that consistent.

**Limits.** This conditional check excludes repeating one reading for both people and continuing one of the two specified wrong quantities *exactly*, subject to rounding. It cannot exclude memorization of a formula, guessing, looking back, following a different rule, shifting a starting edge, or assistance from someone else. In particular, it does not certify how someone handled dough. The app’s diagram is a translated action on a slider. Paper readings are self-reports. No timing, identity or learning claim follows from four numbers.

## How often could a test be set?

We replayed the [local plan](FOUR-MARKS.md) using 3,416 previously studied positions on 31 calibration views. Each was the common mark for three constructed pairs of rules, with the source depth set to 20 cm. The grid coordinate supplied the underlying physical fraction. Each rule gave a calculated response to the chosen second drawing. The planner saw only the estimated ranges and responses.

* Of 10,248 constructed pairs, 1,071 had an unusable starting measurement. Another 941 did not give two unique rules. That left 8,236 eligible pairs.
* The algorithm found a qualifying exercise for **7,451**. The other 785 eligible pairs had no solution on this menu. The median chosen depths were 30 and 46 cm.
* The fixed 30 and 45 cm pair supported 3,373. We also let a competing fixed design look at **every case** and choose any of the 2,850 pairs. Its best choice was 33 and 80 cm, supporting **6,540**. Selecting separately for each example improved coverage by 911 cases. This is an in-sample comparison of feasibility. No learner performance entered the choice.
* Restricting the maximum to 40 cm allowed 4,802 exercises. A 60 cm cap allowed 6,778. Guaranteed separation can demand more material.

| Constructed contrast | Both rules available | Two sizes found |
| --- | ---: | ---: |
| Proportion and starting margin | 2,813 | 2,449 |
| Proportion and remaining margin | 2,833 | 2,412 |
| Starting and remaining margin | 2,590 | 2,590 |

The original evaluation script supplied a distance where the second drawing expected a percentage. Its first run rejected every pair. We corrected the unit conversion, checked the example by hand and used a second formula for every generated response before rerunning the complete test. The application already used percentages.

All 7,451 sets of ideal rounded responses passed. Swapping the makers in each, copying one person twice in 14,902 checks or carrying one wrong quantity forward in 29,804 checks produced no passes. A [separate calculation](check-folds.py) read the selected sizes, checked their ruler bands and compared **35,071,062** combinations of readings and alternative habits directly. [Replay](fold-replay.mjs) · [Scores](../reports/fold-replay.json) · [Arithmetic audit](../reports/fold-audit.json)

The [browser test](../tests/line-camera.mjs) puts two actual grid photographs through the file controls, saves two separate guides with the same written instruction and exercises the comparison using scripted measurements. The photos are real. The decisions are supplied by the test. [Browser results](../reports/line-camera.json)

## A paper version

The [A4](../paper/Paper-folds-A4.pdf) and [US Letter](../paper/Paper-folds-Letter.pdf) versions use a smaller example to fit an ordinary page. Both makers first mark 3 cm on a 7.5 cm sheet. The same algorithm, with a 22 cm maximum, selects **13 cm and 22 cm**. The worksheet uses a fixed order. It can be used with the phone put away.

The [source](../paper/folds.mjs) generates the lookup key by evaluating each pair of readings in the original scoring function. The printed key omits empty rows and checks for holes before showing a range. A separate [PDF check](../paper/check.py) reads the actual typeset values, checks all 56,502 interior reading pairs against rational arithmetic, and measures the 704 ticks and alignment of the strips. The physical printer can still introduce error. Print at 100% and measure the square first. [File checks](../reports/print.json) · [Reproduction](REPRODUCE.md#check-the-four-mark-exercise)
