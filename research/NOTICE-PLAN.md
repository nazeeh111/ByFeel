# Which difference will both people notice again?

After [trying to infer an alternative sign](OTHER-SIGN-PLAN.md), only three of 115 proposals in the primary check kept all four comparisons on reassessment. Test a narrower question. If a maker can show one target, which other example would reveal a concrete contrast that **both** people can recognize on another occasion? Let them notice different things. Make no prediction about a third example.

## Rule fixed before this replay

For each item in turn treat it as the target. For every alternative, calculate the gap in each person's own ordering. A tie has gap zero. Otherwise the gap is one plus the number of samples **strictly between** the two ratings. Disallow ties on either side. Maximize the smaller gap, then the sum, then prefer the first alternative in sample order. Keep each person's original direction separately, even when the two point opposite ways.

Compare with choosing the biggest gap for the first person alone or the second person alone. Use sample order to break ties. Include expected scores for uniform selection of any alternative and uniform selection among those separated in both initial orders. Score **both people preserving their respective directions** on the second encounter. If either reverses, even if the other ties, count a reversal. Otherwise a second tie is unresolved. If either person tied initially or no pair could be chosen, give zero credit and count the omission.

Use all targets as the main comparison. Repeat for a free choice of any pair and for the first item attaining the first person's maximum. Also require minimum gaps of two, and of at least half the number of items rounded up. Include every case in the denominator. For the selected pair, look for the strongest pair with the opposite relationship between the two orderings under the same target restriction. Ask if **both** pairs repeat in full. Report unavailability. This last check is about a possible exception to a shortcut.

## Records

* Revisit the [chocolates](OTHER-SIGN-PLAN.md). Use Melting for one person and Crunchy for the other, and report all ordered choices of two of the four texture attributes, including the same attribute. This is development on a panel whose reassessments have already been analyzed for another task.
* Use the [Randall experiment](https://github.com/cran/ordinal/blob/1a2775c6622ce0fa3ef695cffbb6776d6f7a6501/man/wine.Rd) in the ordinal package. Both people rate bitterness. Four combinations of temperature and contact have two bottles each. Select from the odd-numbered bottles, check the next bottle within each condition. Use the original numerical response.
* Use the [Bang & Olufsen assessment](https://github.com/cran/lmerTest/blob/a90e9399c9c7569bd6fdf9e24a48f308ac782f0c/man/TVbo.Rd) in lmerTest. Pair Sharpness with Contrast on twelve picture and display combinations. Select on repeat 0, check repeat 1. Also select on four picture labels on one display and check those labels on **another** display, for every ordered change. The documentation describes product factors. A common picture label need not guarantee identical physical material.

For both additional panels, we checked the descriptions and index structure before scoring. Use every ordered pair of distinct assessors. Both are external checks of a selection procedure. People, conditions and measurements recur across comparisons. Do not pool the panels or treat the comparisons as independent trials. These ratings were not elicited by BY FEEL. They cannot demonstrate that a novice acquired a skill.
