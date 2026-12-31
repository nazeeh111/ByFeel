# Can the learner use a different sign?

A cook feels how much a spoon resists. A learner watching the film can see how much the trail spreads and how long it lasts. Suppose the cook's comparisons follow one of those two visible signs, in either direction. Which four comparisons could expose a bad example? Would the alternative sign still point the right way for a different pair?

## Decisions before scoring

Use [chocolate assessments](https://github.com/cran/SensoMineR/blob/c9a159cb445e538c953d27de54288897882b3c91/man/chocolates.Rd) from SensoMineR. Each of 29 panelists rated six products twice. We checked the documentation, column names, dimensions and session structure before computing scores. The file has 18 fields in the sensory table, omitting the separate Form column listed in the documentation. We use only the first table. The [input reader](chocolates.py) checks the exact published object.

Compare every ordered pair of different panelists. Use the first person's **Melting** judgments as the reference. The second person's available signs are **Crunchy** and **Sticky**. Larger numbers mean more of that attribute. Derive a comparison from the two ratings. Equal values leave a tie. These comparisons were never asked as questions by the project. They stand in for recognition by two people who might notice different things.

**Primary replay.** Hold out each pair of products in turn. Use only the other four from session one. Show the planner just the two orderings from the second person. Each comparison must separate both signs. Require two disjoint pairs where they point in the same direction and two disjoint pairs where they point in opposite directions, using the same four products. Prefer the largest weakest rank difference across the four pairs, then the largest sum of the smaller differences in each pair, then sample order. Ranks count steps between distinct levels.

Use only the first person's four corresponding comparisons to choose the sign and direction. Require all four to fit one rule. A tie or contradiction keeps the answer open. Predict the first person's order on the unseen pair in session two using the second person's new ratings of just the selected sign. Also ask if all four original relationships hold again on the second occasion.

**Alternatives.** Compare against the strongest single agreeing and single opposing pair using only two questions, always choosing the less crunchy item, and using the second person's Melting directly if that sign were accessible. Count cases, omissions, ties, correct and wrong answers. Report net correct minus wrong per case and per comparison made. Also compare all methods on the subset where the four-question method makes a prediction.

**Additional checks.** Let the planner choose four from all six using the second person's full initial orderings. Use the two products outside that choice for testing. This exposes the second person's first assessments of these two products to selection. The other person's assessments of those products stay hidden. Also repeat the primary replay for the other assignments of three distinct signs from Crunchy, Melting, Sticky and Granular, treating each pair of candidate signs as unordered.

These are overlapping descriptions of a small panel. No participant learned a skill here. A correct answer would concern one sensory comparison, without establishing causality, a switch of kitchen, or a cook's decision to act. Preserve the failures.
