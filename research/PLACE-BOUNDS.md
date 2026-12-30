# A follow-up on how much a tap matters

The [earlier plan](PLACE-PLAN.md) fixed the target and image sources. Before reading the five point tables we tried two ways to propagate tap uncertainty on the existing OpenCV boards. All measurements use the longer side of the image set to 288 and one unit of depth set to 10,000. The primary comparison declines a range spanning more than 1,800 units, or 18 percentage points. This limit was chosen before the first development comparison. It is a product choice, not a measurement of an acceptable error for a craft.

An initial expansion kept the constant and linear terms together across all triangles but bounded the remaining terms separately. Only 144 of 1,456 OpenCV positions met the width limit. The tighter calculation shares the weights of each mark between every occurrence of it. On this known set it allowed 1,099 of the same positions. Both included the true value on all retained positions. Use the latter with an error box of radius 2.88 pixels on each axis of each tap. Withhold advice on uncertain inside tests, overlapping ranges or ranges above the width limit. Report the counts separately.

## An extra look

If someone can use a real close-up, which of five locations should they check? For each candidate, reduce its assumed error to 1.5 analysis pixels and recalculate the range. This corresponds to a threefold view with the original 2.88-pixel pointing allowance divided by three, plus up to half a pixel for rounding. It requires enough source detail, an identifiable feature, and the user's agreement. The camera cannot check the assumption. Suggest the mark giving the narrowest range. Recalculate using the new tap, including if the person moved it.

On the five additional boards run a conditional analysis of the potential gain if the center stays exactly fixed and the tighter assumption holds. Compare one proposed check to always revisiting the line point and always revisiting the first corner. Record usable counts, widths and cases in which the true value falls outside the revised bounds. This is sensitivity analysis, not improved empirical accuracy or a result with human tappers.

## What changes with size

Ask for a mark on a flat sheet made 1.25, 1.5, 2, 2.5 or 3 times as deep, using the smallest factor separating all three answer sets when possible. Otherwise maximize the worst separation. The three candidates preserve a proportion, the first margin or the remaining margin. Use whole percent answers 1 through 99, with a three-point allowance and outward bounds for the source mark. Always show ambiguity and disagreement instead of guessing. Compare with always using twice the depth. Check the continuum of possible source fractions using interval endpoints in integer arithmetic, then consider every slider value. Keep the counterfactual drawing separate from the observed image. Do not narrow the source bounds based on a hypothetical answer.
