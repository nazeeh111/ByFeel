# When the camera gets the direction backwards

A baker is moving a scraper toward the front of a board. A phone off to the side sees the gap **grow from 65 to 78 pixels**. Did the tool really move away?

Open **Compare → Try the tilted board** to make a choice before seeing the answer. The exercise plots two actual intersections from [OpenCV’s left02 calibration photograph](https://github.com/opencv/opencv/blob/53d52fcf5008fbf4a577beec21bc67b8e025111a/samples/data/left02.jpg) with a rotated view of the grid and a drawn board. At the first location there are four rows to the chosen edge. At the second there are three. The physical gap shrank. The apparent gap grew. Slide the second mark to row four to try an even harder case. Both physical gaps are now equal, although the phone sees roughly 65 and 104 pixels.

The scraper story and motion between the photographed locations are illustrative. The exercise contains twelve pairs of measured coordinates and no photograph. [Source for the interactive example](../app/board-example.mjs)

## Which reference does the maker mean?

Before following a tool, a learner needs to know what to follow it *relative to*. There are three supported answers.

* **One fixed point.** Use a distinct, stable reference. Compare changes in the distance between the dot and the square. A [sensitivity test](VIEW.md) checks whether a modest change of view could reverse the apparent direction.
* **One straight edge, from above.** Mark two points on the same line. This asks about the gap to the whole line. Sliding along the line can increase the distance to either endpoint without increasing the gap. Use this only for a steady view with negligible perspective.
* **Two parallel edges, viewed at an angle.** Mark the line that matters first. Then mark a second line parallel to it in the real world. The lines may appear to converge on screen. Both positions of the tool must lie strictly between them and in the same plane. No ruler, focal length, known board shape or common camera position across kitchens is required.

The second edge changes the measurement, without changing the maker's question. A learner can use a different board, spacing, tool, scale, orientation or camera. The two positions must be compared **within** each recording. A single numerical ratio is not generally comparable **between** recordings. Order is the transferable property here.

## Why one extra edge helps

[Criminisi, Reid and Zisserman](https://www.robots.ox.ac.uk/~vgg/publications/1999/Criminisi99/) describe how geometric information in a single view enables measurements without complete camera calibration. We use a narrower task. We want the sign of a change in one planar gap, with the option of refusing a call. We make no claim of priority for projective invariance or for optimizing over a box.

Let the target edge be the line at physical height zero and its parallel be at height **H**. A point on the surface has height **t** strictly between zero and H. Assume an ideal fixed pinhole camera with negligible distortion and a nonsingular view of the plane. Write its planar projection as a matrix **M** acting on homogeneous coordinates. This means a point **X = (x, t, 1)** is seen as **p = MX / z** where z is the third coordinate of MX. Choose a consistent sign so that z is positive over the visible work area.

Lines in the image are linear equations. Pulling the target line back through M gives a multiple of the physical equation **t = 0**. Pulling the other back gives a multiple of **H − t = 0**. The two positive apparent distances to those lines are therefore

**d₁(p) = c₁ t / z** and **d₂(p) = c₂ (H − t) / z**

for positive constants c₁ and c₂, fixed within this camera view. Divide and the position-dependent denominator disappears.

**d₁(p) / d₂(p) = (c₁ / c₂) t / (H − t)**

This increases strictly as t increases. Two true positions ordered by their distance to the target edge have the same order in the ratio, however different the apparent widths of the two ends of the board. Sideways motion at constant t leaves the ratio unchanged. Using d₁ alone lacks this guarantee under perspective.

### What happens when a mark is imprecise?

Here is the part the app can check. Denote the two marked endpoints of the first edge by A and B, the opposite edge by C and D, the moving point before by P and the moving point now by Q. Each of these six locations occurs once, even though the four fixed marks appear in two pictures. The camera and the physical edges must stay fixed.

Let **L(X)** be the signed double area of triangle ABX, and **R(X)** the corresponding quantity for CDX. Orient both so that interior points give positive areas. Line lengths cancel from the ratio comparison. The sign of

**F = L(P) R(Q) − L(Q) R(P)**

is positive precisely when the gap to the target edge closed. This comparison can be made using only sums and products of image coordinates.

For each mark allow each coordinate to move independently by up to **e**, the larger of 1.5 pixels or 1% of the longer side of the small analysis picture. The resulting square contains the disk of the same radius. The tolerance is a sensitivity assumption, not a measurement of anyone's tapping error. Short lines, boundary ambiguity and marks that could fall outside the strip cause an abstention.

Fix every coordinate except one. A signed area is affine in that coordinate, and each term of F uses each of the six locations only once. F is therefore affine separately in every coordinate. Its largest and smallest values on a box occur at vertices. This follows by fixing one coordinate at a time at whichever endpoint is more extreme, until every coordinate is fixed. The same argument checks the side of each line. Thus a strict common sign at the **4⁶ = 4,096** combinations of corner perturbations certifies that sign for the entire box.

* The [browser](../app/parallel.mjs) factors this enumeration. For each of 16 pairs of tool corners it finds the extrema of L(P)/L(Q) over the 16 endpoint combinations of the first edge, and likewise for R. It compares the two intervals. The denominators are positive after the side checks. Small numerical guard bands can withhold a nearly tied call.
* The [independent implementation](board-audit.cpp) uses only signed integers for the recorded grid, scaling all coordinates by 25 so that 2.88 pixels becomes 72. It compares the two products of signed areas directly, stopping on the first counterexample. It shares no JavaScript implementation with the app. [Audit results](../reports/board-audit.json)

For a single line, an affine view scales every signed perpendicular gap by the same fixed factor. The [one-edge check](../app/straight-edge.mjs) bounds how far the line normal can rotate if either endpoint slips. With marked length l, the sine of that angle is at most 2e/l. A displacement with normal and tangential components n and u retains its projection sign if **|n| cos(angle) − |u| sin(angle) > 2e**. The same bound keeps both positions unambiguously on one side. The base cancels from the motion difference. This argument cannot remove perspective.

## An image check with a known physical answer

We used all 26 photographs in the [input list](boards.txt). All measurements come from the original, uncorrected images. [OpenCV’s calibration tutorial](https://docs.opencv.org/4.x/dc/dbb/tutorial_py_calibration.html) describes the pattern and effects of lens distortion. The [detector](board-corners.py) searches for alternating quadrant contrast, refines intersections by local gradients and fits a grid for assignment. Four coarse board locations per picture restrict the search. On right11, right13 and right14 the automatic diagonal assignment missed corners. We supplied four approximate starting coordinates for each of these views before scoring. All 54 intersections per view were then detected and assigned. We inspected the overlaid grids. The software never uses a rectified point as a measurement.

**Opportunity.** Select a target edge and two interior locations at different known distances from it. The index difference supplies the correct direction. Each unordered pair is counted once. The test also requires reversing time to reverse each nonzero call. Use the intersection positions rounded to the app's 288 by 216 grid. No individual hand positions or human intentions enter the test.

For both-edge comparisons we exclude points lying on either edge. A negative control moves sideways by at least one column with the same physical gap. Any direction reported on such a pair is wrong.

| Rule | Correct of 64,584 changes | Wrong | Open | False calls on 12,948 sideways comparisons |
| --- | ---: | ---: | ---: | ---: |
| Distance to a single endpoint with angle check | 40,203 | 6,954 | 17,427 | 9,004 |
| Apparent perpendicular distance | 64,524 | 59 | 1 | 12,872 |
| Apparent perpendicular distance with four-radius allowance | 62,460 | 3 | 2,121 | 582 |
| One line with rotation allowance | 63,159 | 3 | 1,422 | 937 |
| Two edges without mark allowance | 64,584 | 0 | 0 | 12,946 |
| **Two edges with all six marks checked together** | **64,184** | **0** | **400** | **0** |

The unguarded ratio already ordered every genuinely unequal pair in this test. The important gain from bounding the marks is on the **no-change** control. It avoids converting small image noise into advice. The independent integer calculation confirms all 26 per-image counts of the two-edge rule. The full [single-edge plan](BOARD-PLAN.md) included locations on the opposite boundary. Over those 94,536 cases the single-line rule gave 92,293 correct, 23 wrong in three photographs, and 2,220 open. All its errors involved at least three cells of sideways motion.

[Additional perspective plan](TWO-EDGES-PLAN.md) · [Detected intersections](../reports/board-points.json) · [Per-view counts and controlled projections](../reports/boards.json) · [Scoring code](board-score.mjs) · [Reproduction](REPRODUCE.md#check-the-tilted-board)

## What could still go wrong?

There are 26 views from one collection, with overlapping scenes and repeated positions. Tens of thousands of comparisons are not tens of thousands of trials with different people. The exercise asks what would happen between two marked positions. It does not score finding the tool in a movie. The [motion search results](RESULTS.md#when-a-tool-passes-twice) show why that distinction matters.

The guarantee requires two physically parallel edges and two actual positions between them in one plane, one fixed projective view, negligible lens distortion and mark errors inside the stated allowance. A raised handle, a curved bowl, a camera moved by a hand, or marks on the wrong object can produce confident errors. In particular it is invalid to infer force, height, pressure, contact or safety. The **maker** decides whether the gap matters and whether another sign overrides it. The learner can test that judgment on a fresh example before trusting the rule again.
