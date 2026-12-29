# When is it just right?

A mark on a timeline cannot say how late a fold can come or what goes wrong if you wait. Ask a maker to judge specific pictures from one passage. Each answer can be “too early,” “right now,” “too late” or “can’t tell.” A lesson can preserve the first hint, a good example and the moment when the opportunity has passed.

## The finite question

Take twelve distinct pictures in chronological order. Assume there is at most one stretch of acceptable pictures, possibly empty, and that all definite replies are consistent with its opening and closing. The recording can miss the entire stretch. Each of its two boundaries lies in one of thirteen gaps, including both ends. There are 91 possible ordered pairs of boundaries. Thirteen pairs are equal, so 78 windows contain at least one good picture. These are possibilities we can enumerate, not measurements of a population.

We require an actual “right now” answer whenever such a picture exists. At the end, consider every pair of boundaries that still fits the answers. The span of a boundary is the difference between its largest and smallest possible positions. A span of one means two adjacent positions remain possible. Nothing here bounds physical time between sampled frames or the accuracy of someone looking at a picture.

## A sharp limit

**Five questions are necessary and sufficient to find a directly accepted picture for every nonempty window and to reduce both spans to one or less. Seven are necessary and sufficient to know both boundaries exactly in the worst case.** In the five-question case the selected policy fully resolves 49 of 91 windows. In the remaining cases the app can ask about either unresolved edge directly. No fixed set of five can find more than 70 of the 78 nonempty windows. The [independent calculation](../policy/audit.py) enumerates all 792 fixed sets.

Here is one way to see why. With a known good picture, the two boundaries lie on opposite sides and their possible positions are independent. Any useful question on the left is a binary search for the first acceptable picture. Any useful question on the right is the analogous search for the last acceptable picture. With *m* unresolved pictures on a side there are *m+1* possible positions. For an allowance *d* the minimum worst-case number of questions on that side is

**B(m) = max(0, ceil(log₂((m+1)/(d+1)))).**

One more binary answer can at most double the number of groups of size *d+1* we can distinguish. Splitting as evenly as possible reaches that bound. A question on one side reveals nothing about the other. An adversary may take a harder branch on each side independently, so the two costs add even if questions are interleaved.

Before finding a good picture let *A(n)* be the minimum worst-case cost for *n* unresolved pictures. Set *A(0) = 0*. For every choice leaving *l* pictures to the left and *r* to the right, where *l + r = n − 1*, “too late” leaves the left span, “too early” leaves the right span and “right now” gives two binary searches. Thus

**A(n) = 1 + min over splits of max(A(l), A(r), B(l) + B(r)).**

Each branch is possible. The recurrence both gives an attainable strategy and rules out a cheaper strategy by induction. Stopping before any good picture with an unqueried region would risk missing a one-frame window. Evaluating the recurrence at twelve gives five for *d = 1* and seven for *d = 0*.

The Blood program uses a different objective after enforcing this maximum span and the requirement of a direct example. It maximizes the number of cases resolved exactly, then minimizes the sum of the squared number of possibilities at each leaf, then the sum of the number of questions across all cases. These are additive across branches. Under equal weighting this favors smaller unresolved groups and fewer questions. The [source](../policy/window.blood) enumerates feasible splits, and the [audit](../policy/audit.py) works directly on literal sets of boundary pairs. It reproduces all 2,912 table rows, including empty and infeasible states, from 57,694 distinct subproblems. [Table summary](../reports/windows.json) · [Audit](../reports/window-audit.json)

## What could go wrong

Five labels selected to fit an ordered model can agree by construction while the seven other pictures tell a different story. A cook can be unsure, an ingredient can come in and out of view or the right moment can occur more than once. The maker sees a review strip in time order and can decline the assumption. A question about an untested frame may expose a reversal. When the evidence is incomplete, keep the actual pictures and leave the rest open.

## Before the additional replays

Use three complementary checks. First enumerate all 91 windows, change one answer at a time and compare a recheck chosen where still-plausible windows disagree with a random unasked picture. Keep the main five-answer procedure separate from the check. A single erroneous tap can lead to a completely different branch. Never score the additional check as if it were free.

Second, reuse the [86-person dessert panel](PLAN.md) as a deliberately difficult proxy. For each person, rank products by the average perceived intensity among everyone else. Use the one-point margin against their stated ideal to form three-way labels. Report all 13 attributes and firmness separately. Count non-ordered rows, missed positive examples, and unseen answers incompatible with the five chosen labels. Evaluate a single optional follow-up where possible and compare with the exact average over remaining positions. Treat the results as exploratory. These people did not judge video or use BY FEEL.

Third, sample twelve equally spaced positions from each of the 30 public [water recording annotations](WATER.md). Derive windows of ±5 percentage points around 25, 50 and 75 percent of the dataset's visual percentage. Keep empty windows and reversals. Use the visual labels only, separately from the acoustic model. Report the number of nonempty windows found by active questions and by fixed positions 2, 4, 6, 8 and 10 (numbered from one). A window may fall entirely between frames. These are proxy tasks. Neither replay can demonstrate skill acquisition or retention.
