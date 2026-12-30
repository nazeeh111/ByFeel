# What happens when a dot stands in for an edge?

## Before measuring the gaps

A novice can faithfully copy a point on a tool and still use the wrong reference. Sliding along a board may increase the distance to one dot on the edge even while the gap to the **edge itself** shrinks. The intended target here is **perpendicular distance to a straight line**. The maker must choose that quantity. An arbitrary point on the line is a deliberately incomplete specification, not a competing algorithm with the same information.

Use all 26 numbered left and right photographs listed in the [OpenCV samples](https://github.com/opencv/opencv/tree/53d52fcf5008fbf4a577beec21bc67b8e025111a/samples/data). We saw the left overview while choosing the grid layout. The [OpenCV camera tutorial](https://docs.opencv.org/4.x/dc/dbb/tutorial_py_calibration.html) describes camera calibration from known patterns and explains lens distortion. This check uses the actual **uncorrected** pictures, including perspective and lens effects. It does not infer a metric homography for the app.

Read the nine by six interior intersections. Start from four approximate outermost interior corners, refine intersections by local contrast in a checker pattern and inspect the grid overlay against each photograph. Use the full photograph fitted within 288 pixels on its long side. Round to the nearest pixel. Record any uncertain grid or missed picture before scoring. Keep photos outside the repository. A calibration board supplies ground truth about rows and columns but no performing hands or action choices.

## Challenge

In each photograph take each of the four outer lines of the interior grid, and use its two extreme intersections as the line marks. Consider every unordered pair of other grid points strictly off the line and on different rows of perpendicular distance. Orient each pair with the physically farther point first to simplify counting. Evaluate **both** orientations in code and require opposite calls or two abstentions. The target sign comes solely from the row or column indices. These are constructed displacements, not filmed movements. Perspective can reverse the distance ordering of points with different positions along a line. Nothing in an image can establish that a camera is orthographic.

Count calls, correct, wrong and open for four methods, on the same pairs.

* Hold just the first endpoint of the line and use the notebook's point check, including its angle and mark bounds.
* Use both endpoints and measure the unsigned perpendicular gap as seen, with no allowance. Abstain only on an exact tie.
* Use both endpoints, leaving out differences at or below four tap radii in apparent perpendicular distance.
* Use the [shared-edge test](../app/straight-edge.mjs) including the line orientation and the uncertainty in each dot. No orientation error is charged twice for the fixed edge. No coaching when the two pictures could cross or touch the line.

Primary outcome is the count of **wrong calls and correct calls per opportunity** on the real pictures. Report the number of photographs with an error. An error in these uncorrected views would bound practical usefulness without contradicting an affine result. Report results separately on pairs with no sideways movement, on those moving at least three cells sideways and on the whole set. Include a second diagnostic with the grid exactly front-on, then after a fixed shear, reflection and vertical compression with offsets and rounding. The shared-edge rule must not issue a wrong call in that controlled case. Reusing one grid does not create independent samples.
