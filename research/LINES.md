# Can the camera suggest a liquid level?

Use the original [university glass photo repository](https://github.com/yanntrividic/glass-computer-vision/tree/6839cbcdb2727f9d05311d1f94b7ce3678cca052). Each LabelMe file has a glass outline, a surface ellipse and an embedded source image. Do not redistribute the photographs. This is a side-view liquid recognition problem. It does not measure volume or recover the intent of a pour.

## Split and reference

Use at most the 53 train images for fitting, 10 validation images for features and operating choices, and 10 official test images only once the proposal is fixed. Inspect failure cases after scoring and do not tune against them. Keep the three splits separate. Report unavailable inputs, missing annotations and duplicate images if present. Restrict input to a single annotated glass and surface per photo. Use the midpoint of the left and right extremes and the vertical extremes of the glass mask to simulate supplied centerline and top and bottom marks. For the reference, take the midpoint between the highest and lowest surface labels, in units of glass height. The glass outline themselves and the level annotations are never visible to the predictor. In use the maker supplies the approximate center at rim and bottom. Evaluate a small fixed horizontal perturbation as sensitivity, not additional photographs.

## Checks

Report errors as the absolute difference in height divided by outline height. State mean, median and fraction within 5% on every eligible image. Compare always choosing halfway and choosing a strong horizontal edge without learned appearance. If a gate is used, report coverage, full-cohort yield, and misses among those offered. The application may offer a visible candidate for correction only, never silently store it as testimony. Require an explicit choice or a manual mark. No tested claim about human performance or the safety of a pour. A tiny holdout is a reality check and very uncertain.

## Design locked before opening test labels

51 training pictures with liquid annotations and 9 validation pictures were available. The first model used only horizontal strips. The second also uses the paired arcs expected when looking slightly down on a liquid surface. Choose the second model, with regularization 8, after trying penalties 1, 8, 32, and 128 on both. Mean validation error went from 0.094 for the best strip-only fit to 0.058. Both had 5 of 9 first suggestions close. The second model placed a close line among two candidates on 8 of 9.

The code ranks rows at 128 intervals down the marked height. For each candidate, combine multiscale changes and curved edge support in a small linear model fitted to distributions over rows, using a blurred label and an L2 penalty. Summing scores after a softmax within five rows rewards a neighborhood. Make no suggestion if its leading region has less than 0.23 of that mass, and include a second line only at 0.12 or higher, separated from the first by over 0.11 of height. These are engineering thresholds, selected on development data. Neither is a calibrated probability of being right. In the stress check, shift the two center marks together by plus or minus three percent of the glass height. Also compare the best match of two constant guesses at one third and half the way down the glass. Two guesses give an upper bound only, since a real user still has to pick the right one.

These local checksums record the chosen model before retrieving the test inputs. This is not an independent preregistration.

    1fc60ec56ad553091b1096f39150364e01aef883ad3300b15f2fc1b857432c68  app/ellipse.mjs
    e4b1470d10043cd1e68e09c6506e3b6036f86f8430bc2cc463f2b6e1bf8150bd  app/line-fit.mjs
    43ba135f9164f21ed8543d4d013c1ba9ef3f703efe752ca39b6b18f311df2e39  app/line.mjs
    5e29c32d33dc74ba8eb573c3bf7dc02a89f2e5e2325a8eade14c8a995599a6c6  app/find-line.mjs
    0150ec57b474ba16a5c11a5e1ada2d55ba8dd5ef34571c6b5d1d9154e06f1b4b  research/line-eval.mjs
