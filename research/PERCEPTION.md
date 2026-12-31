# The spoon feels heavy. What can I see?

In **Four moments**, watch a scoop of corn. Try D, C, B, A for the amount of bare spoon showing. The maker in this illustration felt more weight in C than A. You saw more of the spoon in C too. Try the second pair. The maker felt more weight in B than C, even though more metal showed in C. “More metal means more weight” fails on an actual choice in this example. So does the reverse rule. The [pictures](../examples/README.md) are from a real recording. We supplied the judgments.

That failure is useful. A family can keep a comparison they both recognize, along with the case that would make a general rule misleading. The [guide](../docs/GUIDE.md#four-moments) describes the handoff, including what happens when the maker is absent.

## First attempt, infer an alternative sign

Can you tell how someone would judge a third pair if you know how they compared four examples? We tried to make that inference hard to fool.

Imagine four samples. A learner orders them twice, once by spread and once by the height of the peak. For each comparison, ask whether the two signs point to the same sample. Ignore ties. Seek two comparisons where they agree and two where they disagree. Within each pair of questions, every sample must appear exactly once.

Now ask a maker four questions in private about a sign only they perceive. Test four explanations. Their answers might follow either visible sign, in either direction. If all four answers match one explanation, then under this model **one misleading sample cannot silently change the answer**. Here is why.

* Two explanations using opposite directions of one sign disagree on every question.
* Two explanations using different signs disagree on at least one pair of disjoint questions. Changing the answers involving one sample can affect only one of that pair.

This detects inconsistency. It cannot correct an arbitrary mistake. It presumes that at least one explanation represented the actual judgment before corruption. Most real sensory judgments have no obligation to follow a visible sign perfectly.

There is also a cost. Of 24 strict ways to order the second sign with the first fixed, just four support this design. [Tests](../tests/signs.test.mjs) check all 5,625 pairs of orderings including ties, independently delete each possible bad example, and test the minimum number of replacement examples needed under free choice of the two orders.

### The actual panel defeated the inference

We used the repeated sensory assessments of six chocolates by 29 people in [SensoMineR](https://github.com/cran/SensoMineR/blob/c9a159cb445e538c953d27de54288897882b3c91/man/chocolates.Rd). Give each ordered pair of different panelists each of 15 possible pairs of unseen products. Use the first session's other four products only. Derive comparisons from the first person's Melting ratings and the other person's Crunchy and Sticky ratings. Ask which of the two withheld products the first person would rate higher in the second session, using the other person's chosen sign then. [Plan](OTHER-SIGN-PLAN.md)

| What happened | Cases |
| --- | ---: |
| No suitable set of questions | 11,648 |
| A tie in an answer | 242 |
| Answers conflicted | 175 |
| Four answers fit one rule | 115 |
| Total | 12,180 |

Among those **115**, the rule got the new pair right 39 times, wrong 37 times, and encountered a tie on one or both sides 39 times. Just **three** kept all four of their original comparison relationships on reassessment. Always choosing the less crunchy product also gave 39 right and 37 wrong on the 97 cases where the inferred rule made a choice. Over all cases that simpler guess had 5,377 right, 3,006 wrong and 3,797 involving ties.

Even allowing selection to use the second person's initial judgments of all six chocolates, the result on the two unasked products was 15 right, 17 wrong and 21 tied among 53 proposals. The [full table](../reports/other-sign.json) includes two-question and same-attribute comparisons and the other assignments of texture attributes. [Experimental code](signs.mjs) stays out of the notebook. Four answers can identify a rule inside a small model while that model fails outside it.

## Second attempt, choose an example they can both read

Keep the maker’s chosen example fixed. Compare it to each alternative on the **maker’s** sign and on the **learner’s** sign. No conversion of units, names, or personal rating scales is needed.

A tie gives no evidence of a difference. Otherwise, the gap is one plus the number of items strictly between the two in that person's order. If the maker’s gap is three and the learner's is one, the weaker gap is one. [Choose](../app/notice.mjs) the pair with the largest weaker gap, breaking ties by the total gap, then by the original sample order. An increasing relabeling of either scale leaves this decision unchanged. Neither person's choice overrides a tie from the other.

Preserve each person's direction. If the source contains a comparison where the two signs line up the other way, use the strongest such comparison as the next challenge. It can disprove a tempting shortcut on these examples. An absent counterexample proves nothing about new work.

### Repeat the same contrast

Apply the [second plan](NOTICE-PLAN.md) to ratings from an earlier occasion. Then check **both people independently keeping their original directions**. If both reverse, count a failure. Compare with the first person's strongest contrast alone and with a uniformly chosen alternative. Count even those targets for which no pair could be chosen.

| Same fixed target in each comparison | Both orders used | First person alone | Uniform expectation | Opportunities |
| --- | ---: | ---: | ---: | ---: |
| Chocolate texture, reused data | 2,404 | 2,185 | 1,319.6 | 4,872 |
| Bitterness, another bottle under the same condition | 222 | 208 | 172 | 288 |
| Sharpness and contrast, repeat on the same products | 580 | 529 | 398.7 | 672 |
| Same picture labels, another display | 242 | 229 | 251.3 | 1,344 |

The [bottle experiment](https://github.com/cran/ordinal/blob/1a2775c6622ce0fa3ef695cffbb6776d6f7a6501/man/wine.Rd) has nine judges and four treatment combinations with two bottles each. We used odd bottle numbers to choose and their paired even numbers to check. The [display experiment](https://github.com/cran/lmerTest/blob/a90e9399c9c7569bd6fdf9e24a48f308ac782f0c/man/TVbo.Rd) has eight trained assessors, three displays and four picture labels. We used the first repeat to choose and the second to check. Changing displays holds the label fixed, with no guarantee that picture content or appearance was constant.

Using both people increased the total kept on all 16 assignments of two chocolate texture attributes. This includes choosing the same attribute for both. On the primary chocolate assignment it also increased the number with a reversal from 1,348 to 1,576. The single-person rule often chose a pair tied for the second person, so it made fewer usable choices in the first place. The [full results](../reports/notice.json) distinguish coverage, reversed comparisons and ties.

**The different display is the important failure.** Merely recognizing a difference on one display did little to establish it on another. We would not want to treat a pair of plausible spoonfuls as a rule for every kitchen.

## When something changes

The notebook asks the learner again before showing the previous comparison. With the maker present, each can answer in private. When someone changes their mind or cannot tell, the notebook can offer the next alternative. It reports what the two people actually said. The original card is unchanged.

After the sharpness and contrast check we reserved the other thirteen display characteristics for [a further replay](RECHECK-PLAN.md). For every ordered choice of two distinct remaining attributes, start with ratings on one display. Use the first repeat on another display to check the old pair or choose an alternative. Grade against the second repeat there. We reused the same people, labels and screens. There were 156 attribute combinations and **209,664 overlapping comparison opportunities**.

| Policy | Pairs offered | Both answers repeated | At least one reversed | Tied at check | Questions per opportunity |
| --- | ---: | ---: | ---: | ---: | ---: |
| Trust original pair | 207,700 | 76,270 | 120,044 | 11,386 | 0 |
| Ask the second person, at most two pairs | 173,923 | 72,372 | 91,476 | 10,075 | 1.27 |
| Ask both, require both to confirm | 103,300 | 51,502 | 46,024 | 5,774 | 1.98 |
| Allow one alternative, still require both to confirm | 136,106 | 64,914 | 63,138 | 8,054 | 2.92 |
| Allow one alternative in random order | 136,791 | 62,243 | 65,728.3 | 8,819.7 | 2.97 |

One question is one person's comparison. Random order uses the exact expectation over the possible orders, hence the fractional counts. In the earlier sharpness/contrast comparison random order actually retained more than choosing by the two gaps, 221.5 versus 214. [Earlier cases](../reports/display.json) · [Additional attributes](../reports/display-other.json)

We also tried preserving a **new local answer** from each person, even if it differed from before, allowing a second pair after a tie. This changed the prediction target. Both local answers recurred on 93,052 of 203,618 offers. Of 94,662 changed pairs, just 39,120 kept the revised answers on reassessment. Neither a single agreement nor a single disagreement settles a transferable rule. The [product](../app/notice-check.mjs) keeps these observations separate and never fills in a missing maker's answer.

## What the numbers mean

The source studies recorded ratings. We derived pairwise choices, split occasions and simulated the sequence of questions. No participant used this notebook or received our coaching. A difference between two ratings is an imperfect proxy for a direct choice. People and products recur many times. The large counts do not increase the number of independent participants. These results address the **selection of teaching examples**. Only a [prospective study](../study/PROTOCOL.md) could establish that this helps people learn.

[Reproduce the checks](REPRODUCE.md#repeat-the-sensory-comparisons) · [Independent arithmetic](check-perception.py) · [Question replay](other-sign.mjs) · [Example selection](notice-score.mjs) · [Another setting](display-score.mjs)
