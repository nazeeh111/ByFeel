# The moment before the tap

The cook has already lifted the spoon when you realize that the way they did it matters. **Catch a moment** retains a short silent history while the camera is on. **Look back 6 seconds** does a similar search in a recording you chose. Both let you choose a picture in two steps.

## What survives

The [camera session](../app/last.mjs) requests video only, after a separate confirmation and a button press. The browser still controls permission. It samples at a nominal eight pictures per second with a maximum edge of 320 pixels. The application keeps no more than 48 of these small canvases, spanning no more than six seconds. Each sample has an actual local time. Changing dimensions or a gap over half a second clears the earlier sequence.

Tapping stops all returned tracks before the first review. The picture picker keeps the samples for review. Cancelling clears their canvas sizes and releases references. While collecting, losing visibility, a page exit, a track interruption or the two-minute limit stops the request and clears the pictures. If a pending request succeeds after cancellation, its tracks are stopped without being connected to the preview. See the [capture specification](https://github.com/w3c/mediacapture-main/blob/a4907e28c70fcfdd766a8de2c057c2b445c2e570/getusermedia.html#L2206-L2210) for track lifetime. No app can promise when a browser or device reuses memory. Nothing about the original file or another app's camera session changes.

The chosen passage stays in the editor until you finish or set it aside. A regular lesson can retain marked times and only the media you approve. For an uploaded recording, the index is a temporary view of the file. Selecting a frame seeks back to that point in the original. A slow or unsupported decoder can fail before sampling.

## An index you can inspect

Let **n** be the number of samples, at most 48, and **k** the smaller of six and n. Divide them in time order. For section number **i**, starting at zero, round **i × n / k** and **(i + 1) × n / k** to get the start and exclusive end. Round half up. Use the sample at **⌊(i + ½) × n / k⌋** as the cover. The brackets mean rounding down. Every section starts where the previous one ends. Since n / k is between one and eight, every section contains its indicated cover and one to eight samples. Thus **every retained sample can be reached by choosing its section and then its picture**. This does not guarantee that a person can tell which section contains their moment. An event between samples may be missing completely.

This detail matters at short lengths. An early implementation rounded both section boundaries down. The representative could then belong to the next section. The [test](../tests/last.test.mjs) checks the partition, cover and size for every count from one through 48.

## Why time comes first

We tested an alternative that gives more room to distinctive pictures. For a fixed number of sections, first minimize the longest delay from a sample to its cover. Under that time limit plus a quarter second, choose a cover in each section to minimize the largest visual discrepancy. Break ties by the sum of squared visual discrepancies, then the sum of squared delays. The [plan](LAST-PLAN.md) specifies a coarse image distance with exposure shift removed, sensitive to changes in small regions as well as to the overall view.

The [experimental solver](recent.mjs) first calculates the cheapest possible maximum time in each interval, then uses a dynamic program to find the best maximum for the whole sequence. Given the new time limit it repeats the search for the largest picture difference. A third pass adds costs using only intervals and representatives that respect both limits. Fixing those limits first matters. Keeping only the prefix with the smallest maximum can throw out a prefix with lower total error once a worse later interval determines the maximum anyway. [Direct enumeration](../tests/recent.test.mjs) independently checks all partitions and representatives on 90 short sequences.

For the practical comparison, sample six pictures per second from the [same recordings used to check motion](PASSES.md). The search sees gray images. Score whether at least one of its six covers has a marked object position within nine pixels and half a second of the requested sample. Use approximate visual marks from the project assistant for objects moved by people and a color-derived position for the blue gripper. Missing locations cannot count as a hit.

| First screen | First object intervals | Other object intervals | Gripper |
| --- | ---: | ---: | ---: |
| Evenly spaced section centers | 467 / 896 | 490 / 800 | 4,950 / 6,207 |
| Optimize picture difference, allow 250 ms more | 489 | 465 | 4,758 |
| Optimize picture difference with no extra time | 462 | 491 | 4,955 |
| Optimize picture difference without a time limit | 475 | 423 | 4,267 |
| Six largest adjacent changes | 419 | 308 | 2,706 |
| Even spacing including both ends | 397 | 448 | 4,557 |

The visual objective was sometimes a worse guide to the object of interest. The strict version was close to evenly spaced centers in all three comparisons. We chose the simpler index. Its second step exposes every retained sample. The [complete scores](../reports/recent.json) include six- and twelve-pixel tolerances, exact hits and the largest time gap. The repeated queries overlap substantially. Nobody used the interface in this measurement. [Score program](recent-score.mjs)

## Keep the selected picture in the replay

A second problem occurred after selection. The old twelve-picture grid could put its marker near the desired instant while actually displaying an adjacent frame. For 48 possible sample starts in a six-second, eight-picture-per-second player and spans of 0.66, 2.2 and 5.5 seconds, **118 out of 144** old requests selected a different sample. The largest jump was two samples. These are grid calculations, not a measurement of user mistakes.

The [revised sampler](../app/replay.mjs) tries every possible slot for the recorded instant, allowing a smaller interval near either end. It maximizes the even spacing that fits the requested span, the lead-in and the time remaining. It prefers seven lead-in frames on a tie. The anchor itself is requested directly, up to the player's last seekable time. The [numerical check](../tests/replay.test.mjs) covers the original cases, short clips, endpoints and intervals up to eleven minutes. A browser can still return approximate decoded instants.

The private WebKit checks compare the pixels in the crop before the scan to the pixels drawn for the marked image. They also compare the marked JPEG with the picture passed to the four-picture tool. The camera test feeds licensed pictures through a **simulated** stream and clock. It checks evictions, teardown and no notebook writes. It never opens a physical camera. Real MP4 and HEVC file controls are tested separately in the optional local edition. [Browser record](../reports/engine.json) · [Movie record](../reports/movies.json)
