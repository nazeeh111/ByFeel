# Recovering a moment after it happens

A cook may signal after the spoon has turned. Show six pictures covering up to six seconds, then the neighboring samples behind any one of them. This is an index for a person to search. It is never a decision about what the cook intended.

## Before scoring

Divide the samples into six contiguous nonempty groups, or as many groups as samples if shorter. Show an actual sample from each group. First minimize the longest time between any sample and its representative. Permit up to a quarter of a second more than this optimum. Under that limit, minimize the largest visual distance from a sample to its representative. Then minimize the sum of squared visual distances, then squared time differences.

Use a small luminance image (32 by 24) with the mean removed. Compare absolute residuals clipped at 64 levels. Include both the average across the image and the largest mean in one of twelve 8 by 8 regions, weighting the overall mean four times as much. The additive brightness correction can discard a real color or light change. An obstructing hand can dominate. Use exact integer distances for the search and actual sample times rounded to milliseconds.

Check the search on short sequences by enumerating every contiguous partition and every choice of representatives. Check degenerate and irregular inputs. Stress camera closure, permission delays, cancellation, old frames, a pause in sampling, and explicit capture with prerecorded frames. No real camera access in these checks. A browser or device may not grant camera access or keep up with the schedule.

## A position the search does not see

Use the [reserved object markings](NEXT-OBJECTS.md) and the [initial object markings](OBJECTS-PLAN.md) on the same previously studied four CoMaD recordings. These are approximate visual marks from the project assistant. The search receives pixels and times only. Positions are never supplied to the selection algorithm. Use the 288 by 216 crops at six samples per second. Average 9 by 9 blocks into the 32 by 24 grid with integer rounding.

For each 16-picture interval end the six-second view at the last picture, then at each of the following fifteen pictures while available. Use up to 36 pictures, truncating only at the beginning of the movie. For each marked position in the interval, ask whether any of the six representatives has a marked position within half a second and nine pixels. Do not assign a position to any unmarked frame. Also report six and twelve pixels and exact sampled frame recovery. Count the opportunities and group by movement. Repeated overlapping queries concern the same physical moments.

Use all five earlier [gripper movies](GRIP-PLAN.md) as a second check, including the development one. Use every other sample from the 12-per-second crops starting at zero. Use all consecutive 36-picture views, or the whole sequence for a shorter movie. Use the existing blue-color reference for positions. All eligible marked samples in the view count. No color enters the selection algorithm.

Compare with six evenly spaced midpoints, six evenly spaced pictures including both ends, and the six largest adjacent changes using that same distance. Include a purely time-constrained version with zero extra time and a purely visual search with the time constraint removed. Report coverage, exact hits and worst temporal miss separately. An available picture is an upper bound on what an attentive person could locate on the first screen. Selecting a neighboring group may still recover a different moment. This check cannot establish human relevance or learning.
