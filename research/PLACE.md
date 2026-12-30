# A line that travels between kitchens

Someone shows you a fold 8 cm into a 20 cm sheet of pastry. You have 30 cm of dough. Where do you put the crease?

| What the maker might keep | First sheet, 20 cm | Ask about 40 cm | Your sheet, 30 cm |
| --- | ---: | ---: | ---: |
| The gap from the starting edge | 8 cm | 8 cm | 8 cm |
| The proportion | 8 cm | 16 cm | 12 cm |
| The room left on the other side | 8 cm | 28 cm | 18 cm |

All distances are measured from the same edge. Even an ideal camera cannot pick the right row from the first example. In **One fold** you choose on a blank second sheet before seeing a proposed rule. Then you try it at another angle. The choices in the table are illustrations.

BY FEEL takes the first mark from a paused video or a photo. For a fixed margin it also needs the depth of the original sheet. A fraction travels without a ruler. The maker can reject all three explanations. A real lesson keeps the rule only with permission. **Check my line** works with a different photograph or a ruler. The learner chooses before the camera guide appears.

## Which second sheet should we draw?

Let the first line fall between fractions **a** and **b** from the starting edge, allowing for all five tap errors. On a sheet **k** times as deep, the three candidates for a particular fraction **t** are

* **t / k** for a constant starting margin,
* **t** for the same proportion,
* **1 − (1 − t) / k** for a constant remaining margin.

All increase with t. Evaluate each at a and b. Extend by three percentage points for the second mark. Intersect with the whole-percent slider, 1 through 99. This working allowance is a design choice. It has not been measured in families.

Choose the smallest of 1.25, 1.5, 2, 2.5 and 3 that separates all three sets. If none works, maximize the smallest gap. An answer in exactly one set gives a **proposal**. An overlap or miss gives no rule. A different filling, an irregular border or a lift can invalidate all three. The drawing cannot reduce the measured uncertainty of the original photograph.

On the 3,059 usable grid measurements from both collections, the planner separated all three sets for **2,041**. Always doubling the sheet did so for **1,549**. Across 302,841 combinations of source measurement and slider answer, ambiguous answers fell from 9,087 to 4,511. Outside all three sets fell from 190,278 to 190,094. An inverse check agreed on the compatible set for every answer. These are possibilities, not frequencies of human responses. [Question code](../app/placement.mjs) · [Recorded counts](../reports/placement.json)

## How to measure the first line

Use four corners of a **flat rectangle**. Start with the edge of interest and follow the perimeter. Mark any point on the proposed crease. It has to be on the surface. A point on a raised rolling pin will not do. Assume an ideal perspective view with negligible lens distortion. The calculation also works for a parallelogram. It does not require the camera's intrinsic parameters.

The geometry of single-view measurement is established. See [Criminisi, Reid and Zisserman](https://www.robots.ox.ac.uk/~vgg/publications/1999/Criminisi99/) and the analysis of calibration perturbations by [Szulc and Iwanowski](https://arxiv.org/abs/2604.10805). The unguarded estimate here is the ordinary four-corner homography. The evaluation checks numerical agreement with a separate eight-parameter solve.

Label the physical corners **A, B, D, C** in that order around the sheet. A and B are on the first edge at depth 0, C and D on the opposite edge at depth 1. For a pictured point X let **L(X)** be the absolute double area of triangle ABX in the image, and **R(X)** that of DCX. Only points inside the four sides are considered.

For the marked point P form two positive products

**F = L(P) R(A) R(B)**

**G = R(P) L(C) L(D)**

The physical fraction from the first edge is **t = F / (F + G)**.

**Reason.** Under planar projection an oriented double area in the image is the physical double area times a common determinant divided by the three corner depths in camera coordinates. This follows by taking a determinant of three projected homogeneous points and dividing each column by its last coordinate. Denote the positive projection denominators by z. Then L(P) and R(P) have physical area factors proportional to t and 1 − t. All four corner triangles have the same physical area. Both F and G have the very same camera denominator, **z(A)² z(B)² z(C)² z(D)² z(P)**. Taking their ratio cancels it.

This is why plain distances to the two lines can order gaps in a single image but need the [four corners](EDGE.md) to compare fractions across views. For a chosen fraction, **(1 − t) F − t G = 0** is linear in P. Intersect that line with the two side edges in the receiving photo to draw the guide.

## What if a finger slipped?

The small picture's longer side is 288. Start with an independent square of radius 2.88 analysis pixels on each axis of each mark. Refuse a crossed outline, an uncertain corner order or a point that might touch an edge. Each relevant signed triangle area is affine in each position separately. Its sign can be checked at all combinations of the extremes of its three squares.

It would be tempting to calculate the final fraction at just 4⁵ extreme placements. **That shortcut lacks the same justification.** Each corner appears twice in each product. Instead use a positive polynomial expansion, related to [Bernstein bounds for rational functions](https://www-home.htwg-konstanz.de/~garloff/pamm_gss.pdf).

1. Express each location as a convex combination of the four corners of its error square. The weights are nonnegative and sum to one. Use the same weights in every occurrence of a mark.
2. Expand the three triangles in each product separately. Each term now picks two extremes per sheet corner and one for the line point. Since the signs were checked, all resulting areas are positive.
3. Swapping the two extremes of any repeated mark leaves the **weight** unchanged. Add the coefficients belonging to the same weight before dividing. There are ten unordered pairs of four extremes with repetition. Four corners and the single interior mark give **10⁴ × 4 = 40,000** groups. Both products use the same groups.
4. Write the two sums as ∑ wᵢ fᵢ and ∑ wᵢ gᵢ. The true fraction is a weighted average of **fᵢ / (fᵢ + gᵢ)** with weights proportional to **wᵢ (fᵢ + gᵢ)**. The smallest and largest grouped ratios therefore enclose it. They need not be attained. This argument applies throughout the squares.

The [browser implementation](../app/sheet.mjs) computes the determinants in hundredths of a pixel. Integer coordinates keep those determinants exact in binary64. Products and sums use floating point, with at most 16 positive terms per group and no subtraction in those sums. The code expands each end by a further 10⁻¹¹ in fraction units before rounding outward to ten-thousandths. The [separate C++ check](placement-bounds.cpp) uses signed 128-bit integers and counts exchanges in a different order. It checks all 40,000 grouped inequalities at each accepted primary input. The [Python check](check-placement.py) also reconstructs the input and decision counts. [Audit](../reports/placement-audit.json)

For a clear, high-resolution source the app asks which particular tap would most reduce the range if checked again. It shows a threefold close-up. Only a confirmed new tap gets the smaller allowance of 1.5 analysis pixels. The new coordinates are used. A blurry detail cannot justify the assumption. On the five new views, revisiting the line point alone tied the adaptive strategy in **every case**. At unchanged tap centers the mean width fell from 8.78 to 7.17 percentage points. Checking the first corner gave 8.12. This calculation assumes a more precise mark. It does not show that zoom made a person's tap more accurate.

## Does a real photograph behave this way?

We used the existing [OpenCV views](EDGE.md) for development. The separate test uses five uncorrected image point tables from [Zhang’s calibration study](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf), section 5.2. The [toolbox notes](https://robots.stanford.edu/cs223b04/JeanYvesCalib/htmls/example2.html) describe the five photographs, physical model and extracted points. Reproduction uses a [pinned third-party copy](https://github.com/simonwan1980/A-flexible-new-technique-for-camera-calibration/tree/d8faf99f024167e7e5da9151dc30d482463662f2/Matlab). We checked file identifiers and layout. We did not compare its bytes with the original archive. The point tables are not distributed here.

The model has 256 points in a 16 by 16 arrangement. For every view the outer four establish the rectangle. The 196 interior points each give two questions, one in each orientation. Scale the 640 by 480 image coordinates to 288 by 216 and round. No fit to lens distortion or extra points goes to the predictor.

| Error in fraction of depth, percentage points | OpenCV, 1,456 positions | Zhang, 1,960 positions |
| --- | ---: | ---: |
| Projection along the line joining the edge midpoints, mean | 3.284 | 1.421 |
| Ratio of apparent distances to the sum, mean | 3.122 | 1.353 |
| Four-corner estimate, mean | **0.923** | **0.431** |
| Four-corner estimate, worst | 4.722 | 1.213 |
| Full uncertainty range, mean width | 16.261 | 8.776 |

All 3,416 ranges contained the known physical fraction. For the product we chose to leave ranges wider than 18 percentage points open, keeping 1,099 of 1,456 development cases and all 1,960 in the second set. This limit concerns measurement ambiguity. A cook may need much finer precision.

**Project the guide into a new view.** Use each source position and its corresponding point in every other photograph of the same board. The reference is the observed position in the second photograph. We used this direct test from the [plan](PLACE-PLAN.md) in place of estimating hypothetical reference points through a second fitted model. The score is perpendicular distance to the drawn line. In the five new views, **7,840 of 7,840** lines came within three analysis pixels. Mean error was **0.505 pixels**, about 0.175% of the long side. Worst was 2.288. On the development views the app offered 21,816 of 36,400 guides. Of those, 21,383 were within three pixels. Mean was 0.931, worst 5.180.

**Decide whether to suggest moving the mark.** Pair each OpenCV point with every Zhang point measured along the same axis. Use the original fraction as the target in the new view. Only give directional advice when both positions are usable and their intervals are disjoint. For this comparison no size judgment from a maker is assumed.

| Method | Correct | Wrong | Open |
| --- | ---: | ---: | ---: |
| Midpoints | 1,365,687 | 61,193 | 0 |
| Apparent distance ratio | 1,371,987 | 54,893 | 0 |
| Ordinary four-corner estimate | 1,409,551 | 17,329 | 0 |
| Same estimate, ignore differences up to five points | **1,269,300** | 0 | 157,580 |
| Check both uncertainty ranges | 811,596 | 0 | 615,284 |

**A simpler cutoff gave more correct calls with no observed mistakes in this comparison.** The cost of allowing uncertain taps is substantial. Of 844,480 pairs at least 20 percentage points apart, the range check advised on 644,000. It declined every one of 80,080 pairs within two points.

Why retain the conservative option? A change of view alone should never trigger a correction. On the equal-position controls, the five-point cutoff made no errors in the five new views, but gave **76 false corrections** in 36,400 development pairs. The range check gave none in either collection. [A small controlled example](../tests/placement.test.mjs) also shows how two-pixel slips can fool a five-point cutoff on a flat 120-pixel-deep rectangle.

## What these results leave out

These are repeated calculations on **31 views** from two collections. They do not measure corner selection by people, novice ability, food deformation or whether the inferred decision is what an expert intended. A raised edge, nonparallel sides, a crease in a curved wrapper, an extreme camera lens or the wrong starting side can all produce bad instructions. The range is conditional on tap and camera assumptions. It is neither a probability nor the range the maker would accept.

The [browser exercise](../reports/line-camera.json) independently puts two real photographs through the file chooser, tests the transfer, switches units, checks for an impossible margin, and withholds an overlapping comparison. It uses scripted taps. Only a prospective [human trial](../study/PROTOCOL.md) could show whether family members benefit.

[Design choices](PLACE-BOUNDS.md) · [Measurements and counts](../reports/placement.json) · [Implementation](placement-score.mjs) · [How to rerun](REPRODUCE.md#check-a-line-in-another-view)
