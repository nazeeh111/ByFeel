# What has been checked

This page describes the portable 0.3.0 release. The [build and reproduction guide](../research/REPRODUCE.md) distinguishes replaying a check from validating a previously saved report.

| Question | Evidence | Limit |
| --- | --- | --- |
| Does the notebook open, take input and keep the layout usable at phone widths? | [156 states at each of five widths](../reports/engine.json), 320 to 1440 CSS pixels. macOS WebKit checked width, headings, picture decoding, visible control labels, selected target heights and page errors. | A private offscreen browser. No physical phone or screen-reader usability study. |
| Do the example paths lead where the guide says? | [All eleven packaged pages](../reports/first-use.json). Both reply numbers, three outcomes on the glass example, a shared lesson, a movement and a card with 14 images and zero scripts. | Scripted choices. The corn footage is real. The words and replies are illustrative. |
| Can it work on an actual movie? | [Three video inputs](../reports/movies.json) through the local video edition's file control. A five-second MP4, a five-second HEVC MOV made from it, and a separate portrait MP4 with sound. The checks exercise the software decoder, a crop, extra pictures from the same movie, a private handoff, sound and a marked liquid level. | Two source recordings. Performance, codec support and available memory on personal devices vary. The portable HTML relies on browser codecs. |
| Can a lesson travel without the notebook? | [Sixteen DOM journeys](../reports/dom.json) test export, import, withholding, locking, error paths and deletion with simulated host APIs. The [WebKit tests](../tests/screens.js) also unlock an exported copy, reject a wrong passphrase and check that two different learner choices produce byte-identical question files. | A file can still contain private words or recognizable details. No independent security audit or proof of real-world blinding. |
| Is a numerical result independently checkable? | [One solver](../policy/window.blood) works on lengths of unknown intervals. The [second](../policy/audit.py) works on explicit candidate sets. The [glass check](../research/check-questions.py) uses an analytic inverse separate from the browser's numerical search. | Independent implementations by the same project. No external peer review. |
| Is this a test of one person teaching another? | The [proposed protocol](../study/PROTOCOL.md) separates the ability to switch teachers, a change of kitchen, and a later attempt without help. A [disk rehearsal](../study/check_disk.py) uses synthetic judgments. | No human study of BY FEEL has been run. No participant data are included. |

## Failures that shaped this release

* A sign can fall between pictures. [Going back to the original](../research/RESULTS.md#the-moment-between-pictures) rescued missed examples but still lost to seven-step bisection for the tightest targets. The app never manufactures a frame.
* A search can fit a tidy rule despite evidence to the contrary outside the questions it asked. In the [preference replay](../research/RESULTS.md#when-the-order-breaks), even a one-error safeguard failed. The learner sees an unasked position as unasked. The maker can answer the rest.
* The same mark can follow from several intentions. The [last glass](../research/RESULTS.md#show-the-prediction-last) now asks for a mark before showing the predicted line. The check sacrifices useful suggestions too. A person can preserve an exception without passing on a general rule.
* Two people can disagree on many pictures. The comparison now starts at the learner’s own choice if both makers directly judged it differently. If a different picture supplies the evidence, the result says so. The learner's choice is kept outside the exchanged file.
* The original study workflow could let the result vote influence the technique vote. The current [study tools](../study/RUN.md) use separate codes, shuffled orders, and locked expert screening before analysis. A shared judge can still recognize the same performance.

## Preservation

The [release file list](../reports/release.json) records the digest of each intended file. The notebook, example pages and paper card build locally from reviewed source. A plain card and approved lesson data can be kept together. The main notebook can be rebuilt with Node alone. Optional analysis data, installers, personal browser storage and local study folders stay out of the release.
