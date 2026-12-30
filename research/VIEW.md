# When “closer” can turn into “farther away”

A cook pushes a spoon through the middle of the bowl. A moment later the spoon comes back. A still can make those two moments look interchangeable. The maker might lift on the first pass and keep stirring on the second. A learner can move faster, switch hands or work at a different scale. Replaying the cook’s coordinates or matching the clock can teach the wrong thing.

**Two passes** asks the maker to identify the moving part and a reference. It looks for another pass with a similar landing and the opposite change in the gap. The maker checks both pairs of marks and says whether the direction matters, another cue matters, or both passes work. A learner can rewind the two landings before deciding. If the maker really uses direction, a learner can mark an attempt on their own video and look for a different pass there.

A reversal of direction is a candidate question, not a causal explanation. Material on the spoon, the previous stroke, contact, heat, sound and pressure can all differ. Two frames establish only the net change. An intermediate turn may be invisible. Words from a maker remain a report of their judgment.

## What is measured

Each picture gives two points, a moving part and its reference. Subtract the second from the first. Translation drops out separately in each picture. Compare the length of this vector before and now. A single rotation, reflection, offset or uniform resize of a clip cannot change which length is greater. The two clips can have different transformations. Different speeds are fine if the marked pictures still show the same phase. Within a pair the viewpoint and scale must stay steady. This is a test for planar motion seen roughly straight on. No calculation here can tell whether the camera met those conditions.

A mark can be off by **e**, the larger of 1.5 image pixels and one percent of the longer image dimension. This is an engineering assumption about the four marks, not a confidence interval or a measured tapping accuracy. The relative vector in either picture can then shift by up to **r = 2e**. The triangle inequality establishes the ordering on screen if the gap between the two lengths exceeds **2r**. Otherwise ask for another observation.

## A single unknown view affects both pictures

An oblique view of a plane can shorten distances in one direction. Allow a common inverse transformation that stretches one unknown axis by up to **K = 1.25**. This covers an axis shortened to four fifths of its length in an orthographic view. Overall scale is irrelevant. It includes all planar linear changes of coordinates with a largest to smallest singular value ratio of at most K. It cannot cover strong perspective, parallax, a changing camera angle or motion out of the plane.

One conservative test stretches just the shorter of the two measured distances and adds the full mark uncertainty. That wastes evidence. For motions along the same line the shared camera has to stretch both gaps by the same fraction. For motions at right angles it can reverse them. Can we use that distinction **without knowing which axis was shortened**?

### A check with an explicit counterexample

Write **a** for the longer measured vector and **b** for the shorter one. Vertical bars denote length. For now, consider exact vectors. Let **D = |a|² − |b|²** and **C = |a₁b₂ − a₂b₁|**, the area spanned by the vectors. Then the ordering survives all those views precisely when

**D > (K − 1/K) C.**

To see why, form the two by two symmetric matrix **aaᵀ − bbᵀ**. Its trace is D and its determinant is −C². Its eigenvalues are **(D ± √(D² + 4C²)) / 2**. Write them as λ₊ and λ₋, larger first. After ignoring a common scale and rotations, the most adverse view stretches the eigenvector of the smaller eigenvalue by K. The minimum squared difference is **λ₊ + K² λ₋**. Requiring this to be positive gives the inequality above, including the collinear case. This geometry is related to classical [bounds on angular distortion](https://www.math.uwo.ca/faculty/sinnamon/pdf/wielandt.pdf) applied to the sum and difference of the vectors.

Now include uncertainty. Write **c = (K − 1/K) / 2**, **s = (K + 1/K) / 2** and let **R** turn a vector by 90 degrees. Let **x** be the true longer-side vector somewhere in the disk of radius r around a. Completing the square in the previous inequality shows that all plausible shorter vectors have to fit inside **both** disks with centers **±cRx** and radius **s|x|**. So check that

**f(x) = s|x| − max(|b + cRx|, |b − cRx|) − r**

stays strictly positive on the whole first disk. This eliminates the error on b exactly. If f is negative anywhere, extend b directly away from the farther center by r. This is a possible shorter-side mark. Stretch along the smaller eigenvector as above, and the ordering reverses. A relative error of at most r is attainable by shifting each of the two marked points by at most e in opposite directions.

The minimum of f is on the boundary. Along any ray out from the origin it increases by at least **s − c = 1/K** per unit of length. The first disk excludes the origin because the earlier on-screen test passed. The function can change by at most **K = s + c** per unit of movement. A center check therefore handles easy cases. With n evenly spaced boundary samples, the distance to the nearest sample is at most **2r sin(π / (2n))**. Subtract K times that distance from the lowest sampled margin. Only a strictly positive result after a numerical allowance counts as stable. Double n from 32 up to 512 as needed. Borderline results stay open.

[Browser implementation](../app/view-angle.mjs) · [Independent calculation eliminating the other vector first](check-views.py) · [Tests of returned counterexamples](../tests/passes.test.mjs)

This is a derivation for a specified model. The implementation uses floating point arithmetic and a small guard around zero. It is not a formally verified interval arithmetic implementation. The visible bars compare the two measured gaps with one possible reversal constructed from the marks. They do not claim to reconstruct the room.

## A check using human motion

Read the [test plan](VIEWS-PLAN.md) and [format amendment](VIEWS-SCHEMA.md) first. We used nine [CoMaD](https://github.com/portal-cornell/comad) snapshots. The positions are from people doing tasks. We projected these records ourselves. **No camera, expertise judgment, intention label or learning result is scored here.** Each interval contributes eight related views. Adjacent intervals share endpoints. Observe how often a method issues any call as well as how often it is wrong.

At one-fifth compression, with a horizontal target, the following entries show **correct / wrong / left open**. A correct answer means the sign of the change in horizontal reach agrees with the unprojected horizontal motion.

| Policy | Chest to hand, 840 intervals × 8 | Upper back to hand, 210 intervals × 8 |
| --- | ---: | ---: |
| As seen | 5,126 / 1,489 / 105 | 1,312 / 347 / 21 |
| Allow for the four marks | 468 / 0 / 6,252 | 138 / 0 / 1,542 |
| Bound the two lengths independently | 137 / 0 / 6,583 | 41 / 0 / 1,639 |
| Same uncertain view for both | 319 / 0 / 6,401 | 90 / 0 / 1,590 |

**The shared-view test made more than twice as many calls as bounding each length independently.** It still answered less than 6% of all projected intervals in either group. Most hand movements in half a second did not give a large enough change in this wide view. The simpler tap-only test made more correct calls than either, with no errors here. The stricter test earns its place by checking possible reversals within explicit limits. The data do not establish that every such reversal happens frequently.

### Where the assumptions fail

* Compress an axis to 55% of its length. The shared-view test made 323 correct and 2 wrong calls on the first group, and 97 correct with none wrong on the second. The tap-only rule made 9 and 5 wrong calls respectively.
* Keep the original views but ask about the **full 3D distance**. On the same calls the shared-view test made 296 correct and **23 wrong** in the first group, then 84 correct and **6 wrong** in the second. A hand can lift while moving toward the reference on the work surface. For a lift, a visible in-plane change cannot tell us whether height increased.
* The tap-only comparison gave 44 and 23 wrong answers on that 3D target. Error counts at different coverage levels are not a like-for-like risk comparison.

The independent implementation caught ties in integer distances that a direct comparison of two floating point square roots broke differently. The simple “as seen” policy now uses squared integer lengths. Both implementations agree on all four primary comparisons, including the counts of calls per task for the shared-view result. [Aggregate counts](../reports/views.json) · [Replay](views.mjs)

A learner wants an answer about *one actual decision*. Coverage on arbitrary half-second intervals is a reason to seek a more informative picture, check for a turn, or leave the question open. It is not a reason to quietly assume smaller errors.
