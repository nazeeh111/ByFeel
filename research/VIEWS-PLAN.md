# Can a direction survive a change of view?

## Before the test

The development material consists of the masked CaptainCook4D corn example, generated moving patches and the human–human reactive stirring snapshot from [CoMaD](https://github.com/portal-cornell/comad/tree/f6dd03d060b96141cb91cfdfca31b691e1f6b597). The first two informed implementation and example choices. The stirring snapshot was inspected for data shape, missing values, spatial units and correspondence to video. None is a test case. The angle and mark limits are engineering choices. No external registration or participant study is implied.

Use all **nine remaining** snapshot motion files in that revision. For stirring this means the interaction with a robot. For the cart, handover, cabinet and tabletop activities it means both interaction types. Use the human trajectories only. Read the chest and both outside hand markers from the published mapping. We have no annotated intent and do not match video frames to motion capture.

## Observation and target

For each human, side and pair of times 60 samples apart starting at 0, 60, 120, … at the stated 120 Hz, take the vector from chest to hand. Skip an interval if either endpoint has a missing, nonfinite or all-zero marker or a 3D separation outside 6 to 110 cm. Adjacent intervals can share endpoints. We measure *net change in the gap over half a second*. There can be an unobserved reversal within that time.

The primary target is whether horizontal reach, the length in the x–z plane, increased or decreased. A visual comparison with no change in the target to within 10⁻⁹ m cannot establish either direction. Count calls on ties separately as incorrect. Include all eligible intervals even for tiny changes. Report the count of raw and eligible intervals, not just those receiving a call.

## Camera and marks

These are simulated views of real trajectories. They are not a camera tracking test. Rotate the horizontal vector by each of 0, 22.5, …, 157.5 degrees and multiply its second coordinate by **0.8**. Mirror the first coordinate for odd rotation indices. Use 120 pixels per meter in a 288 by 288 square, chest at the center. Add a deterministic 1.5 pixel displacement separately to each mark, cycling among 16 directions with indices (5i + 3j + 7k) mod 16 for eligible interval i, rotation index j and mark k (chest, hand, chest, hand in time order). Round coordinates to the nearest pixel. The combined displacement is within the allowed radius of 2.88 pixels. Keep the same camera within an interval. Report the observed accuracy of calls, coverage, and correct and incorrect calls per eligible projected case. Eight views share a single trajectory. No independence or significance claims.

## Comparisons

* **As seen.** Call by the sign of the difference in measured distances. Leave exact ties open.
* **Allow for taps.** Require a difference greater than four mark radii.
* **Independent lengths.** Apply the tap bounds and the full camera correction to just the shorter gap. Require that the longer distance minus two mark radii exceeds 1.25 times the shorter distance plus its own two mark radii.
* **Shared view.** Use the app's geometric check at a maximum stretch of 1.25 and its default mark radius. Only a stable call counts.

The main test is whether the last method issues more correct calls than independent lengths with **zero** wrong calls at the stated projection. One wrong call violates the proposed guarantee. Include a control with no compression. Stress the same, unchanged decision rule on compression to **0.55** and separately on the 0.8 views with full 3D distance as the target. Both change the problem outside the guarantee. Keep the failures. A change in height can make a 2D judgment inappropriate.

For every reversible result in the primary condition independently reconstruct the proposed pair of relative marks, check each displacement against the allowed two radii, and apply the recorded axis and stretch to verify that the ordering actually reverses. Keep unresolved cases separate from constructive reversals. Publish aggregate results and code only. Motion capture cannot tell us whether someone would choose differently here, whether a search found the right tool, or whether a novice learned the skill.
