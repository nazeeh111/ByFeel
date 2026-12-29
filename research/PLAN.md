# Evaluation plan before fitting

## Human food judgments

Use the SensoMineR cream_id data. One benchmark question is whether asking for three judgments helps predict a person's fourth. We use 86 people rating nine products. The labels are derived, never literal answers to our prompts. For each attribute, if perceived intensity differs from the consumer's stated ideal for that product by at most one unit on the ten-point span, use “in range”. Above that is “too much”, below is “too little”. This coarsening is a modeling decision. Repeat at 0.5 and 1.5. The primary attribute is firmness, the closest named variable to our yogurt experiment. Report all 13, including failures.

For each person hold out each product in turn. A model may use the intensity ordering of the nine products and priors from all **other** consumers. Hide all nine of this person's labels and intensities. Reveal three labels for other products, chosen sequentially. The policy may know which sample it will predict. Ask at most once per product. Use direction error (zero for correct, one for either miss, two for the opposite extreme) as primary loss. Also report accuracy. Compare with a product-specific group decision and the same model asking three questions in uniform random order without replacement. A stronger diagnostic uses the same model with no replies. Include the labels only in the answer oracle and scoring. Aggregate within person before resampling people. Report uncertainty as descriptive intervals conditional on this panel, since fitted reference panels overlap. These data contain neither actions nor novices.

## Kitchen footage

Use all five public error-category examples on the CaptainCook4D project website. Each is a 3200 by 360 strip with five views. Evaluate the views separately. Count decodable views and distinct suggestions. No decision times are labeled in these excerpts. No accuracy claim from a count of suggestions. Time the assay, run negative controls and inspect representative clips. Suppress shared montage audio in per-view evaluation. Evaluate sound separately with known signals.

In the public annotation tables, match identical recipe and step identifiers across different people and kitchens. Exclude every recording with a flagged step for the primary slice, missing or nonpositive intervals and repeated instances of the same step in a take. Estimate the error of copying seconds, including all matched pairs and counts by recipe. Also calculate the median absolute relative error using a median of other cooks in other kitchens, excluding the target person and environment. Describe selection and deliberate errors. Timing is a weak proxy for execution variability, never endpoint quality, expertise or causal evidence.

## Mechanism and human pilot

Evaluate local calibration on simulated bowls with different starting points and slopes, curvature, measurement error and out-of-range targets. Compare identical deployment bowls against copying the original dose, a no-change baseline and a calibration with no information about whose endpoint was wanted. Report coverage and misses. Include reversals and conflicting labels. Simulation verifies decisions under assumptions. Only the study in the separate human protocol could answer the teaching question.
