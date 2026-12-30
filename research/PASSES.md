# Ask about the return

An awkward question to put to a maker is “What is the rule?” A more answerable one is “Would you do it **here too**?”

A spoon can pass through the same spot twice. If one pass is right and the other wrong, showing the learner a single ideal picture discards useful evidence. Two passes asks for a pair of real moments that make a proposed shortcut fail. It carries forward the maker's answer and, if the maker endorses the change of direction, tries the shortcut in a new recording.

## What the product does

1. **Name a moment by pointing.** Pause a clip and mark a moving part and a reference. For a spoon the second mark could be one point on the rim. For a brush it could be an edge of a page. Keep the camera still and use a shallow movement across the same plane.
2. **Recover a short history.** Track backward until the change in relative distance is clear or the evidence runs out. Show the actual endpoint and the selected earlier picture. The maker can correct every mark, choose another frame, or reject the comparison. If more source detail could settle the direction, offer a tighter crop and request fresh marks.
3. **Find the other pass.** Look through a few seconds of that take for a similar landing with a different approach. Ask about a second pass only after the person checks its two pictures. There is no assumed sequence of “too early” and “too late.”
4. **Ask which evidence mattered.** Choose a move. The maker can accept it on both passes, choose one for a different reason, or endorse the direction. The last answer alone allows a direction check, subject to the [view test](VIEW.md). A learner sees the landings in random order and can go back a beat before choosing.
5. **Try to break the rule.** In a learner film the same two roles are marked again. The app does not require the maker's pixels, hand, scale or pace to match. The learner can check direction privately or try a new pair with the maker. In the second mode the predicted choice and earlier lesson stay out of view while the maker judges the new pair. Either, neither and unsure are real options.
6. **Preserve an exception.** A disagreement offers a revised lesson, with permission. It keeps the original illustrations, a warning and the maker’s new words. It disables automatic direction coaching. The learner’s attempt and their exact exchange are discarded. The first lesson stays intact and the revision is unsaved until explicitly saved. One agreement never upgrades an example into a proven rule.

This handoff assumes cooperation at one device. Closing the window shows the underlying page. The question can itself give away the preferred motion if someone names the direction in the action. This is a learning aid, not a blinded trial. Changing two points or an angle can change the answer. Speak with the maker if the first example, the material and the later answer disagree.

## How a suggestion is made

The [sampler](../app/other-pass.mjs) takes up to 56 small pictures. It works at about 12 per second for native movies, six for slower motions or eight for a frame file. It keeps the selected time on the grid. It searches around that time, not every frame of a long movie. The local editor releases unselected frames after use.

The [search](../app/pass-search.mjs) has three initial paths.

* A [distinctive color](../app/spot-color.mjs) near the tap can guide the search. Vote for a hue in two opponent color coordinates. Require a compact response in the whole crop and compare area across pictures. Carry the tap's offset from that center. Two similar objects, an area that changes size or a red reflection can defeat this.
* For [texture](../app/other-pass.mjs), use zero-mean normalized luminance patches. Check whether matching back recovers the original position. Recheck the wider original neighborhood to limit drift. A step with no support can end a track. The reference starts fixed. It does not follow an unrelated object that passes behind it.
* When local tracking fails, [recheck the appearance independently](../app/reacquire.mjs) in each frame, using a coarse thumbnail to nominate a few regions and the original small picture to refine them. If none is convincing, ask for a mark. The maker always gets to change the selected times and both points.

After these three paths, a [local color check](../app/local-color.mjs) can separate compact patches when the whole crop contains more than one object of a similar hue. If no earlier picture works, [three temporal choices](../app/assist-pass.mjs) let the person correct the mark. A second view of the intervening frames can expose a hidden turn. It is discarded after the session.

The earlier picture is within about a second for automatic suggestions and within 1.5 seconds for manual choices. A candidate return must be at least 0.28 seconds away. For a point the two final dot positions relative to their squares must be within 9.5% of the longer image dimension. For the point comparison each net change must exceed four mark radii. With a [straight edge](EDGE.md) the test instead follows the gap to the line, checks the same side, and uses a separate bound on uncertainty in the line. With two edges the search ranks by the fraction of the visible width and checks the sign jointly across all six marks. The signs must be opposite. These tolerances operationalize a search for a confusing pair. They are not estimates of how closely any particular craft should be performed. Two endpoints cannot exclude a turn in between. The line joining the dots shows displacement relative to the square, not a measured trajectory.

## Where it sits

[TrAction](https://arxiv.org/abs/2606.03490) studies recognition from sparse trajectories and the risk of relying on appearance. [Perfect Demo Makes Poor Teacher](https://arxiv.org/abs/2606.15587) studies how fluent performance can compress the informative alignment and recovery phases in robot demonstrations. The [TAP-Vid work](https://github.com/google-deepmind/tapnet/blob/main/tapnet/tapvid/README.md) asks whether arbitrary points stay on the same physical surface. A gripper’s color centroid does not meet that definition. Here point accuracy matters because an error can flip a particular judgment. The code runs local matching and deterministic geometry. None of those papers' trained models is inside the app.

The contribution to test is the combination of a confusing example selected from the film, a specific claim the maker can withhold, and a way to *withdraw* that claim after a new attempt without erasing the older evidence. The [study plan](../study/PROTOCOL.md) would need participants to assess whether that helps someone take over a skill. We have no such result.
