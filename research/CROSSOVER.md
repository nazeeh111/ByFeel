# Does the difference between two cooks survive a new kitchen?

## A plan before comparing timing contrasts

This is a secondary analysis. We know from the [previous timing analysis](RESULTS.md#a-timing-habit-can-fail-even-among-chefs) that raw seconds transfer poorly between unrelated cooks and kitchens. We also know the sample size and matching structure below. We have not used the paired timing contrasts or their performance to choose a method. This is an internal analysis plan, not a registration or a new human study.

[CaptainCook4D](https://arxiv.org/html/2312.14556v1) recorded people carrying out recipes in multiple kitchens. In the normal condition, a tablet presented one permissible sequence of steps. There were multiple possible sequences for a recipe. The dataset does not supply two experts selected for demonstrably different outcomes, a novice learning either version or an independent judgment of the result. We can ask a narrower question about a necessary property of an alleged habit. If a lesson says “this person spends relatively more time on this part”, does that contrast still exist next time?

## Eligible records

Use the pinned [metadata](https://github.com/CaptainCook4D/annotations/blob/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/metadata/video_information.csv), [step annotations](https://github.com/CaptainCook4D/annotations/blob/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/annotation_csv/step_annotations.csv) and [normal recording list](https://github.com/CaptainCook4D/annotations/blob/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/data_splits/recordings_data_split_normal.json). Pool published splits to examine the design. Confirm that the 164 normal IDs equal the set after removing every take with a flagged step. Keep positive finite intervals starting at or after zero with a unique step ID in the take.

Within each recipe, take every unordered pair of different people with at least two kitchens each. Choose one complete recording per person in a common source kitchen, then another recording of each person in a shared, different destination kitchen. Include both directions and all choices of repeated recordings. This yields 22 directed comparisons across nine recipe, person-pair and unordered kitchen-pair groups. Give each group equal weight in the headline average, giving equal weight to each directed comparison within that group. Count comparisons, groups and recipes separately. Perform a sensitivity check with the same starting conditions but different destination kitchens for the two people, both away from the source (80 comparisons). In that check use one group per recipe, pair, source kitchen and assigned pair of destination kitchens.

Match by recipe ID, step ID and trimmed step description. The 102 comparisons all have the same set of eligible step IDs across the four takes. Report how often the complete ordered lists also match, sorting on start time then integer step ID. Equal sets cannot establish that participants saw identical text or used the same sequence. Do not use sequence as evidence for a personal choice.

## A single question to investigate

Use just the two source takes to select **one pair of steps**. Exclude steps explicitly mentioning seconds, minutes or hours in English, including common abbreviations. A step with a timing instruction can still escape this filter. The two steps may occur in either order. Let A and B denote the two cooks in one comparison. For each pair of steps i and j, compute the contrast

**R = (time A spends on i / time A spends on j) / (time B spends on i / time B spends on j).**

Orient the steps so that R is at least one on the source. A value of two means that A spent twice the time on i relative to j that B did. Uniform changes of pace, one for each person, leave this unchanged. The question for the next take is whether the direction remains the same. This is a way of choosing what to inspect together, never a timing instruction.

Allow either endpoint of each interval to shift by one second in either direction. This is an engineering sensitivity setting. It is not an estimate of annotation noise. The conservative lower bound for the contrast is

**L = max(0, Ai − 2) × max(0, Bj − 2) / ((Aj + 2) × (Bi + 2)).**

Here Ai means A’s duration for step i, measured in seconds. The numerator uses the shortest allowed durations and the denominator uses the longest. This rectangular bound remains conservative if the boundaries share timing errors. Select the pair with largest L for which L is greater than one. Break ties by the larger R then smaller ordered pair of numeric IDs. Abstain if none qualifies.

**Primary endpoint** for a comparison is one if the selected direction survives in the destination at the same uncertainty (L greater than one), zero otherwise, including abstentions. Also report nominal direction, robustly reversed direction, uncertain direction and abstention. Compare against choosing the greatest observed R with no guard and against the exact average over all source-oriented pairs. Include a source-independent order of i and j when the two ratios tie. For nominal direction, a destination tie counts as half. All scores include abstentions in the denominator.

## Controls and limits

* Compare with the single untimed action with the greatest absolute log duration ratio across the two people. Orient so A’s side is longer. Use the same ±2 seconds per duration for a robust destination win. This raw comparison is sensitive to overall pace.
* Check whether selected source pairs retain the same two actions in the same order in all four sequences. Independently count whether the preceding sets of steps agree in all four recordings at both selected actions. A different preparation state can change duration without any change of judgment.
* For each matched untimed step, predict one person's destination duration using their own source time, the other person's destination time, the source time multiplied by the other person's ratio of destination to source duration for the same step, and the geometric mean of the first two estimates. Repeat with the roles exchanged. Report mean absolute log error, averaged over actions and roles within comparison and then over groups. The last three methods need another person’s new-kitchen recording. They cannot be available from the original film alone.
* No individual lists, raw inputs, source identities or per-take summaries go into the report. Report all eligible comparisons. Opposite directions, shared participants, repeated recipes, adjacent intervals and kitchens induce dependence. Give a leave-one-group-out range for the primary descriptive mean, with no independent-trials probability or attribution of a cause. Never infer that a participant was an expert or that a given pace produced a good dish.
