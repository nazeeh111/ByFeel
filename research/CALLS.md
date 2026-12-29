# Where two cooks part ways

Start with the same silent replay and a single action, such as “let the spoonful fall.” At each picture ask whether, by that point, a person would already have made the move. Let them answer independently. Can we find a picture both actually judged, on which one would already have acted and the other would still have waited? Can we establish an order that survives treating one answer from each person as mistaken?

## Design before comparing policies

The replay contains twelve pictures. Keep the first of any run of identical pictures. Decline clips with repeated pictures outside a run, or with fewer than four distinct pictures. Order the remaining pictures by time but hide their positions and the clock during questions. Assume a single change from wait to act. For *n* pictures there are *n+1* possibilities for the first “act”, including none. A threshold of zero means that the first picture is already late enough. A threshold of *n* means that even the last is too early.

Each person gets at most five different pictures. The policy sees only that person's answers and the length of the sequence. All choices of the first person stay hidden from the second. A decision to wait again after previously acting, in chronological order, challenges the model. “Can’t tell” is missing evidence. Keep the distinction between a direct answer and an estimate.

For each person, keep every threshold consistent with all but at most one definite answer. A strong comparison needs two things.

* A common picture that the two people explicitly judged differently.
* All remaining thresholds of one person come before every remaining threshold of the other. With this model, even if each made one mistake, we can still tell who would have acted earlier. This does not certify a particular time, cause or other kitchen.

If only the first condition holds, show that picture and the answers with a weaker interpretation. Never describe lack of a shared difference as proof of identical choices. Ask about evidence outside the picture if the sequence goes backward or answers are missing.

## Comparisons

First, among policies that can distinguish all thresholds with fully observed consistent answers, maximize the number of pairs meeting both conditions under those same clean answers. Weight each distinct unordered pair equally. Break ties by total uncertainty after allowing a mistake, then prefer a balanced first question. Compare with the best fixed set of five, with balanced bisection followed by nearby checks, and with the maximum possible for a fixed list. Enumerate the clean pairs. Check every pair with zero or one intentionally wrong response per person. Verify strong ordering cannot reverse under the declared conditions. Stress uncertain and nonmonotone responses separately.

Second, run a deliberately difficult real-data replay on the [cream panel](https://github.com/cran/SensoMineR/blob/c9a159cb445e538c953d27de54288897882b3c91/man/cream_id.Rd) already studied for another question. For every pair of people, order the nine samples by mean perceived firmness among the other 84. Form the binary outcome “at least as firm as my stated ideal for this product” from the two actual ratings. Ask each policy to find directly conflicting answers in at most five queries per person. Count all pairs, all with any disagreement, all that violate monotonicity, and how often each policy finds a direct difference. For any strong order check whether some unqueried product actually has the opposite direction of disagreement. Also count when the full profiles, allowing one error on each, fail to support the order. No information about these two participants enters the ordering or policy. Report equality within one point as sensitivity by treating a shortfall up to one point as sufficient. These labels are derived. They do not measure a decision to stop cooking. This is an exploratory falsification attempt on reused data.

All demonstrations built into the app are scripted interpretations of licensed footage. Private answers, stored examples and any synthetic test inputs do not constitute a study.
