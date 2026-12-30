# Data format check, before scoring the camera test

The [initial plan](VIEWS-PLAN.md) assumed the same marker set for all nine snapshots. Reading the array shapes revealed two formats. Four human–human (HH) files have the 25 markers from [mapping.json](https://github.com/portal-cornell/comad/blob/f6dd03d060b96141cb91cfdfca31b691e1f6b597/mapping.json). All five human–robot (HR) files use an 11-point human skeleton. The robot and two-point arrays cannot supply human chest markers. This change reflects the file format. No directions have been scored.

* Keep the primary test exactly on chest and hand in the four eligible HH files. Both people and both hands are included.
* Report a separate secondary test on the five HR files. Use the upper back as the reference and the two hands as the moving points. This uses Person_1 indices 0, 9, 10. The first two axes form the horizontal plane. These are interpretations of the upstream [visualizer](https://github.com/portal-cornell/comad/blob/f6dd03d060b96141cb91cfdfca31b691e1f6b597/utils.py#L39-L60), which draws the same edges on the reduced skeleton and the human in the HR data, swapping vertical and third axes only in HH. Do not pool results across references.
* For each panel restart the zero-based interval counter. Loop over tasks in alphabetical order, then people in numeric order, then left and right hands, then time. Add displacement at angle 2π times the direction index divided by 16. Round the resulting nonnegative coordinates to the nearest integer with exact halves rounded up. Keep ties in target distances in the denominator and report calls on ties.

Only aggregate counts and the software that produced them can enter the public project. The raw positions remain outside the source tree.
