# What should survive a demonstration?

A family member making a sauce can show a stopping point long before they can put the reason into words. A camera sees one ingredient, one utensil and one decision. Several explanations fit. Preserving the video is valuable. Preserving the ability to make the next decision in another kitchen requires a way to distinguish those explanations.

BY FEEL treats a lesson as a question a learner should be able to answer under change. It keeps the maker’s chosen evidence, a contrast, a response, the circumstances in which that response might change, and any open questions. A bigger model could propose better explanations. It would still need evidence of which one this person meant.

## Five research decisions

### 1. Ask for recognition before explanation

The [event-based knowledge elicitation study](https://pubmed.ncbi.nlm.nih.gov/10917144/) uses controlled situations to elicit specific judgments. [A Tacit Understanding](https://ijdesign.org/index.php/IJDesign/article/view/559/275) describes an iterative collaboration around a master craftsperson's activity, including video records and an expert learner. These approaches make the maker's response to a particular event especially valuable.

BY FEEL finds candidate changes in movement and sound. The maker can discard them. For one continuous transition, it checks the end, checks the beginning, and asks about up to three intermediate frames. If both endpoints are already ready, the bracket is misplaced. If the maker cannot tell from pictures, preserve a felt resistance, a sound, a smell or an explicit gap. Repeated beginnings and reversals need a narrower window. [Recognition procedure](../app/bracket.mjs)

Recognition can still select the wrong picture. A good fold may be gone by the time the next frame arrives. The [window search](WINDOWS.md) asks about both edges of the opportunity. The maker's responses can trigger a [closer look](BETWEEN.md) in the original video. An inability to judge from images ends that line of questioning. Sometimes what the learner needs is a different sense.

### 2. Change the situation until the explanations disagree

[Causal Confusion and Reward Misidentification](https://arxiv.org/abs/2204.06601) examines how learned preferences can depend on the wrong feature. [CRED](https://yi-shiuan-tung.github.io/cred/) varies the environment while choosing trajectories that distinguish competing rewards. [Asking Smarter Questions](https://arxiv.org/abs/2610.22285) studies how a person's teaching can emphasize some aspects and leave others uncertain. [Missing Bridges](https://arxiv.org/abs/2609.18004) asks which additional demonstration helps when tasks share structure.

This motivated two kinds of question. With words, the app enumerates simple rules about the cue, the usual time and a possible second sign. It favors a case that splits the largest number of remaining rule pairs. It distinguishes an answer someone actually gave from an inference under the assumed rule class. The class assumes that adding a readiness sign cannot undo a yes. If the order, a maximum or a reversal matters, the rule can fail.

With a physical reference, the app can show a changed situation. In [One pour](QUESTIONS.md), the choice of a second glass accounts for *every allowed first mark*. A separate check varies a combination of features that the first two glasses left relatively untested. The maker places the last line before seeing the prediction. A [failed prediction](BEFORE.md) can still be passed on as a concrete counterexample. Neither answer turns a hypothetical change into an observed causal effect.

### 3. Give a sensor a narrow job

[Ego-Exo4D](https://ego-exo4d-data.org/) and [CaptainCook4D](https://arxiv.org/abs/2312.14556) make rich views of skilled activity and errors available for research. [TAPNext++](https://arxiv.org/abs/2604.10582) studies point tracking over video. [Streaming Interventions](https://arxiv.org/abs/2606.09547) and [Qualcomm Interactive Cooking](https://proceedings.neurips.cc/paper_files/paper/2025/hash/207be3da143f1043336627c5d25aae50-Abstract-Conference.html) investigate the separate problem of deciding when to intervene.

A person may scratch an itch, move the phone or stop to listen. The scanner discounts small camera translations and broad exposure shifts. It surfaces at most three temporal changes for inspection. For a short movement, local patches followed forward and backward can disagree. In that case the maker sees the frame where a corrective mark would help. A weak path can be refused. The app stores a maker-approved stroke with its order and timing normalized, preserving direction. It does not estimate force or identify a person. The cited large models do not run inside this app.

### 4. Ask for the missing physical observation

[HeteroPhys](https://arxiv.org/abs/2612.09069) investigates recovery of spatially varying material properties from multiple views of deformation. A single everyday camera view leaves many forces and internal states ambiguous. [The Sound of Water](https://arxiv.org/abs/2411.11222) shows why sound can contain information about the physical state. The [glass perception study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6198940/) is a caution that people can also misjudge volume when the shape changes.

Choose an accessible additional observation. A second glass can test what a mark means. A known amount of cool water checks the scale. The acoustic estimate can help review when the hand changed the stream. It describes the tracked rise of a particular recording, and only the visible marks can establish whether the intervals correspond.

[Research on line spread](https://pubmed.ncbi.nlm.nih.gov/18755328/) and a [review of yogurt texture](https://onlinelibrary.wiley.com/doi/10.1111/jtxs.70006) motivate a small sample test and caution about material dependence. The household spoon test is our own provisional protocol. The maker judges sample drops. A learner probes a fresh 25 g portion, measures the result, and decides whether another small change would narrow the gap. The program rejects reversals and ambiguous measurements. An accepted width still needs the maker's other cue. There is no claim that width measures viscosity or predicts food safety.

### 5. Give the decision back

[AI Coaching for Accelerating Human Skill Development](https://arxiv.org/abs/2606.25337) examines when an assistant should step back. Feedback frequency and retention are empirical questions, as illustrated by [work on a postural control task](https://pubmed.ncbi.nlm.nih.gov/38474940/) and a [meta-analysis of procedural skill loss](https://pubmed.ncbi.nlm.nih.gov/40455501/). These studies concern different tasks. They cannot establish when a family member has learned a kitchen skill.

In practice the learner commits before seeing the answer. A movement comparison gives one correction at a time. A missed glass mark can motivate another example where the apparent shortcut and the intended result would diverge. The original drawing can disappear. A subsequent real attempt starts with the screen put away. The learner's reflection stays private. The [proposed study](../study/PROTOCOL.md) asks independent raters to judge both process and outcome after a change of kitchen and a delay.

## Where this sits among current systems

[Vid2Coach](https://arxiv.org/abs/2506.00717) studies the difficulty of following a highly visual tutorial, including for blind and low-vision learners. [ExpertAF](https://arxiv.org/abs/2408.00672) studies actionable feedback from expert video. [ExpertEdit](https://arxiv.org/abs/2604.10466) learns motion changes from unpaired examples. [Profy](https://arxiv.org/abs/2606.10627) studies how to locate useful differences within a performance from much coarser labels. These directions suggest making evidence easier to find and feedback easier to act on. Finding a plausible correction is only part of this project's task. Two experienced people could give opposite corrections for the same frame, with good reason.

BY FEEL addresses this by asking for **a picture both people actually judged**. The [two-maker comparison](CALLS.md) separates that fact from any model-dependent ordering. The [return interview](RETURN.md) asks about the learner’s own attempt. The prompts are independent of the moment the learner picked. A short reply recovers the entire interview without requiring any service to store it. This is different from asking the learner to pick the same answer twice from a remembered example. Whether this difference helps people learn remains open.

The underlying idea is to preserve examples on which a better future explanation would have to agree. [Work on documenting craft](https://arxiv.org/abs/2506.10891) highlights situated changes and improvisation. [Research on expert cognition](https://arxiv.org/abs/2605.11393) asks what an account of observable behavior can miss. Observable agreement need not reveal a unique mental model. BY FEEL can keep a first-person cue beside a conflicting example and let the source of the disagreement remain unknown. A future model could propose new tests without rewriting the family's record.

The [observational learning study by Crone and colleagues](https://pubmed.ncbi.nlm.nih.gov/33639354/) separated assisted practice from an unassisted dance performance. That distinction motivates a separate endpoint here. No data from that study are included in our scores. A person doing well while the app is present can still fail to transfer the skill another day.

## Preserve the reference, then invite a disagreement

A dot on a spoon conveys little without a reference. A cook might watch the gap to one fixed landmark or to an entire straight edge. Under a tilted camera those can recommend different actions. [Single-view metrology](https://www.robots.ox.ac.uk/~vgg/publications/1999/Criminisi99/) provides a useful starting point. Ask for just enough geometry to decide whether the gap closed. With [two physically parallel edges](EDGE.md) there is an order comparison that requires no real-world dimensions. A stronger camera model will not decide **which gap this person cares about**.

A different question is where to put a line when the material changes size. [One fold](PLACE.md) asks for the four actual corners. The repeated appearance of each corner in a projective measurement makes a simple extreme-point check inadequate. A grouped positive expansion gives a conditional range. Changing the sheet’s depth then tests what the maker preserves. A photographic measurement, an imagined second choice and a confirmed rule are three different kinds of evidence.

[Two passes](PASSES.md) looks for an alternative the maker might decline even though the tool appears to be in the same place. A revised lesson can stop endorsing a direction after one contradictory example. The original examples remain available. A learner can try a new pair from the same film before making a real attempt. None of this establishes that an observed sign caused the result. A persuasive test would change that sign while holding competing explanations as steady as possible and measure the outcome on fresh attempts.

## Two people may need different evidence

A relative watching a film cannot feel the resistance of a spoon. Start with four shared examples and let the two people order them independently on signs they can each use. The [first test of replacing a sign](PERCEPTION.md) failed on repeat assessments. The ordering can still locate an example where both people notice a difference, and possibly a second where one sign would be misleading. The lesson can preserve both facts without making a prediction about a new batch.

Timing can also get in the way of recognition. If someone points out a decision just after it happened, [a short rolling history](LOOK-BACK.md) allows a second look. We chose the time-based index after an image-based objective overemphasized changes unrelated to the marked position in some recordings. Independent selection of a teachable comparison and its physical validity remain separate questions.

## What could disprove the approach?

1. **The maker is inconsistent in the original setting.** Record a repeat before assuming a stable habit. If repeated choices differ, preserve examples and context. Do not average them into an invented gesture.
2. **The menu omits the real reason.** A first screen can look convincing even in the wrong model. Test the predicted response in another real situation. Record a disagreement, including any new cue the maker used.
3. **A new learner can match the appearance while doing something else.** Separate outcome and process judgments. A pooled result across teachers can reward a generic technique. Require a learner to switch between two assigned teachers.
4. **The user can only perform with the assistant.** Test again in another setting without help. If the advantage disappears, the product may be useful as a guide while the learning claim fails.
5. **The questions cost more than replaying the same video.** Equalize time and access in the film comparison. Record attempts, abandonments, corrections and refusals. The next trial should measure whether the family considers the interruptions worth making.

## Work that can outlast the current models

The portable record separates evidence a maker actually selected from conclusions a system can recompute. It keeps the earlier frame, original reaction, examples of too little and too much, answers to changed situations, measurements and explicitly confirmed choices. A future system could replay those tests and show where a new conclusion differs. Family members should be able to keep their own versions even when they disagree.

In watercolor, try the moment when a wet wash loses its sheen. Film the same stroke under another light before relying on brightness. In sewing, compare the visible pucker and its release after a stitch, then ask what the fingers felt. In low-risk repair, demonstrate how two unpowered parts sit flush and identify the first sign that alignment is wrong. These are proposed uses of the general capture and rehearsal tools. Each would need a different physical check before automatic guidance were justified.
