# Which cook did you ask for?

A learner arrives a week later and makes two unmistakably different sauces. Does the order depend on which cook the learner was asked to reproduce? There is a way to check without requiring any extra batches.

## A way the earlier design could be fooled

[Protocol 2](https://github.com/nazeeh111/ByFeel/blob/v0.4.0/study/PROTOCOL.md) always reversed the order on the second visit. Someone who remembers two preparations as “first” and “last” could make the last one first, ignore the prompt, and still get full credit. A film group producing just one generic sauce would get zero. This is a real difference on the original outcome, even if nobody learned to associate a preparation with a particular cook.

Protocol 3 draws the second visit's order afresh for each matched set, like flipping a coin. The coordinator keeps it private. The learner hears one prompt at a time. Judges receive individually shuffled coded clips and never see the prompt. An order-only routine could still be lucky. The new check measures how much that matters.

## Read each pair both ways

For each batch decode the judge's **result** and **technique** votes separately. A judge must choose the same cook on both. Two such judges must agree to identify the batch. Two separate majorities could share only one judge. That is insufficient here. A tie or a split vote gives neither cook credit.

Suppose the learner hears “A”, then “B”.

| Blind judgments of the two batches | Pair label | Score |
| --- | --- | ---: |
| A then B | Both requested cooks | +1 |
| B then A | Both opposite cooks | −1 |
| A twice or B twice | Same cook twice | 0 |
| Either unresolved | Unclear | 0 |
| Either attempt invalid | Invalid, regardless of votes | 0 |

For the other prompt order, swap the first two scores. Clock eligibility uses the **whole visit**. Every delayed completion must fall between 6 and 8 days after both immediate completions. A target-dependent clock check might include a pair under one prompt order and exclude it under the other.

## Three questions about the return visit

1. **Did more learners make both requested versions after a lesson than after film?** This is the primary comparison. Count a valid +1 as success. In each matched set subtract film success from lesson success. Report the mean difference, including ties, and the exact two-sided probability of a total at least as extreme under within-set support swaps.
2. **Did the lesson group respond to the requested order?** Compare its +1 and −1 counts. Under the sharp null that changing the prompt order would leave the two performances, their validity and blind judgments unchanged, either orientation of a distinct pair is equally likely. Keep the observed informative pairs and count the fraction of fair order assignments giving at least as many +1s. This is one-sided. With no informative pairs the probability is 1. There is one lesson learner per set. The other two learners share that set's prompt coin, so do not count them as two more independent draws.
3. **Did the lesson improve the balance of requested over opposite pairs compared with film?** Subtract the film score from the lesson score in each matched set. Changes can be one **or two** units. Count the exact fraction of label swaps whose absolute total is at least as large as the observed absolute total, preserving these magnitudes. The software builds counts of possible totals by adding and subtracting each difference in turn. A mean difference of 0.2 here means 0.2 score units per learner.

Both support comparisons condition on who received text and on the chosen prompt order. They test the respective sharp null of no individual change in that scored outcome when exchanging lesson and film, using the [paired randomized experiment argument](https://faculty.wharton.upenn.edu/wp-content/uploads/2013/05/Rosenbaum_2012_Testing_One_1.pdf). Assignment, concealment, consistent delivery and lack of interference between people matter. The exact probabilities do not test a general null of equal average effects with arbitrary individual variation.

Require all three probabilities to be at most 0.05 with positive differences for both support comparisons. This is a conjunction. If any one of the three sharp nulls is true, passing all three requires rejecting that true null. No independence between tests is claimed. Report every component even when another one fails. The thresholds cannot establish that the learners used a specific cue. Leaked prompts, differential dropout or a cook's predictable label could mislead the check. Keep incidents and assignment-level bounds alongside the results. Do not rerun with a friendlier set of judges, order, exclusions or sample size.

## A test of the test

Consider eight matched sets. In every lesson slot a scripted routine prepares the two original versions in reverse. Every film slot makes A twice. Assume perfect blind recognition, valid clocks and no missing batches. With the old schedule the routine gets 8 of 8 and the primary two-sided probability is 2/256. With a fresh fair order, we can enumerate all **256** schedules.

| Criterion met by the same reverse-only routine | Schedules |
| --- | ---: |
| Higher primary success and two-sided probability at most 0.05 | 37 |
| One-sided prompt check alone | 9 |
| All three requirements | 1 |

For example, six fortunate order matches give six primary wins and no losses. The other two lesson learners made the opposite versions. Counting these reversals changes the conclusion. The remaining lucky schedule is the one that happens to request the reverse order in **every** set.

These counts describe this constructed case only. They are neither a general false-positive rate nor evidence about a person. [Reproduce the enumeration](check_switch.py) with `python3 -B study/check_switch.py`. The same script directly enumerates all support swaps for 1,286 distinct sorted vectors of one to eight signed differences, including zeros and both magnitudes. [Ballot tests](test_trial.py) cover independent left/right codes, conflicting judges, validity, clock boundaries and a replay through the scoring files.

The one-block pilot has four matched sets. Even four requested pairs out of four give a one-sided prompt probability of 1/16 and the best primary two-sided probability is 2/16. Its purpose is to find problems running the study. No human study of BY FEEL has been run.
