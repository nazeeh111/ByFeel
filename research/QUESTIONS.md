# Which glass should the maker see next?

Someone tops up a familiar drink. In one recording, preserving its strength, adding the usual amount of water, raising the level by a familiar depth, leaving room at the top, filling to a fraction of the height and making the usual total amount all predict the exact same stop.

The opportunity is to find a second situation in which it would be hard for those rules to look alike. Then try to prove the chosen rule wrong. The same search can teach a relative who is making a plausible mistake.

## Try the ambiguity

Open **Teach a pour** in [the notebook](../README.md) or the **One pour** quick start. The original glass is 10 cm high. The starting level is 2 cm and the stop is 6 cm. Mark **8.6 cm** in the taller glass. Both preserving the mix and preserving the fraction of height fit that answer within the working allowance. In this branch the next glass is 8.8 cm tall, with a flat bottom, a 6.4 cm inside width and 0.9 cm of starting liquid.

* At **2.8 cm**, the remaining rule is to keep the mix.
* At **5.3 cm**, it is to keep the relative height.

The first pour is identical in both cases. Before revealing the prediction, the app asks for a final mark. In the two branches above try 5.7 cm and 4.4 cm respectively. For a counterexample try 3.8 cm in the first branch. The maker can keep the discrepancy and describe an unresolved cue. In guided practice, the learner has to make a call on another glass before seeing the suggested line. A close result concerns only this drawing.

## What the model calculates

Assume a round container with a flat interior base, a level surface, straight sides and liquids with additive volumes. Let the inside diameters at the bottom and rim be *b* and *t*, the height be *h*, and the level be *y*, all in millimetres. The width at the level is *d = b + (t − b)y/h*. Integrating the circular cross section gives the volume up to that level.

**V(y) = π y (b² + b d + d²) / 12,000 mL.**

A water check rescales the curve to match a measured volume at a measured height. It cannot repair an incorrect shape. The program uses monotone bisection to turn a volume into a level, and a separate verifier inverts the cubic analytically. Stop values outside a defined working range are rejected. Neither foams nor tapered or curved bottoms are modeled. The shape supports a taper in the side walls only. This is a practice aid for familiar, cool, water-like liquids.

For a start *s* and finish *f*, the six candidate constants are V(f)/V(s), V(f) − V(s), f − s, h − f, f/h and V(f). With less than 5 mm to start, omit the ratio and total amount from the comparison and use empty follow-up glasses. The simplified set can miss real intentions. A tiny positive base is not a reliable anchor for a ratio.

## A conditional guarantee for two questions

The program tries 5 heights, 4 rim widths, 3 tapers and up to 4 starting proportions in combination. It removes duplicate, infeasible and very similar repeat queries. It tries placement tolerances of 8%, then 6%, then 4% of each new height, always allowing at least 3 mm. These are engineering choices.

**Claim.** Take the finite set of proposed rules and exact source measurements used by the program. Suppose one rule is fixed, every answer is an available whole-millimetre slider position, and its distance from the rule's predicted line is within the selected tolerance. For any plan marked as separated, at most two answers identify that rule.

**Reason.** For each allowed mark on the first picture, keep all rules whose predicted lines lie within tolerance of the mark. The true rule remains. A singleton already determines the answer. For each remaining group of two or more, the planner requires a feasible second glass in which every pair of predictions is separated by strictly more than twice the second allowance, with a small numerical margin. The closed intervals of allowed second answers are therefore disjoint. An answer within tolerance of the true rule belongs to exactly one of them. The optional check against a singleton must also be feasible. If the search fails, the app can still ask a useful contrast and preserve an unresolved answer.

This is a statement about the computed predictions and the finite menu. It gives no guarantee about a person, a new liquid or an uncertain physical measurement. The planner uses an ordering heuristic to break ties and looks for a sufficient condition. There is no claim of finding the globally best question or maximum possible noise tolerance.

**Check.** [JavaScript](question-table.mjs) recorded the actual first and second branches. [An independent Python calculation](check-questions.py) derived the admissible marks from the geometry. It checked all integer first marks and acceptable second intervals for 212 separated designs out of 217. The other five are retained as failures of separation. The check covered 24,611 first positions, including 3,032 ambiguous ones, and 302,374 compatible answer pairs. The widest working band was 8% in 96 designs, 6% in 13, and 4% in 103. [Raw summary and the example decision table](../reports/questions.json)

## A correct deduction can still teach the wrong rule

The assumption most likely to fail is the menu of intentions. In [440 synthetic cases with four omitted rules](../reports/missing-rules.json), 39 needed an impossible picture answer, 286 gave no match, and **115 fit a single wrong explanation**. Acting directly on a match would have proposed 114 levels. Of these, 64 happened to be close, 46 missed and four were inappropriate because the intended pour could not fit. Agreement on a particular action can hide the error.

The [confirmation picture](../app/surprise.mjs) varies a combination of height, average width, taper and starting fraction that the first two questions barely tested. It discounts changes along the directions already explored by a regularized covariance update. In the current version the maker marks this picture first. A close mark and explicit acceptance of the explanation are both required. A failure can travel as an example. The app withholds the rule. [Mark-first comparison](BEFORE.md)

With an ideal observer who rejects an incompatible line beyond 4% of height or 3 mm, the check would have caught **93/115**, versus **62.3** expected if a feasible glass were drawn uniformly. Allowing 8% reduces those figures to 51 and 30.5. In a [second sensitivity set with different mixed intentions](../reports/mixed-rules.json), the corresponding counts are 139 of 243 versus 91.3 at 4%, and 37 versus 14.7 at 8%. The first stress set motivated the change. Both are simulations. These initial comparisons assumed a judge who saw the suggestion. Rejecting 139 still leaves 104 plausible false matches. The [later comparison](RESULTS.md#show-the-prediction-last) measures the coverage cost of an extra, separately placed mark.

## How this relates to prior work

[Counterfactual Reasoning and Environment Design for Active Preference Learning](https://yi-shiuan-tung.github.io/cred/) changes the environment to make preference queries informative. [Merker, Walker and Bobu](https://arxiv.org/abs/2610.22285) study which dimensions of a reward are poorly covered by teaching data. BY FEEL contributes a specific end-to-end implementation for people. It combines a bounded-error test on physical stop levels, a check for overlooked changes, selective preservation, and practice against a different glass. The work does not establish priority for active querying or a general theory of human skill.
