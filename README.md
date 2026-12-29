# BY FEEL

**Keep the part of a recipe that never made it onto the page.**

Two people can follow “thin it until it feels right” and make different sauces. One lifts the spoon and waits for a crease. The other watches it disappear. BY FEEL is an offline notebook that asks a maker to show those decisions and helps someone else try them in another kitchen.

[Download BY FEEL with examples (ZIP)](https://github.com/nazeeh111/ByFeel/archive/refs/tags/portable-v0.3.0.zip) · [Single notebook file](https://github.com/nazeeh111/ByFeel/blob/portable-v0.3.0/BY%20FEEL.html) · [Short guide](docs/GUIDE.md) · [Evidence](research/RESULTS.md)

**Unzip the download and open `BY FEEL.html` in a browser with JavaScript enabled.** The ZIP includes a printable kitchen card. For just the notebook, follow the single-file link and use GitHub’s download button. No sign-in, server or installation. If your phone only shows a preview, open the file in a browser or bring the recording to a computer.

This is a research preview. **Whether beginners retain a particular maker’s technique remains untested.**

![The notebook offers Mira’s dip, whose fold holds its shape, and Sam’s drizzle, whose ribbon sinks back in. Both start from one instruction.](docs/preview/notebook.png)

## Try it without filming anyone

Choose **Practice → Try the sample**. You’ll see twelve pictures of a spoon moving through corn. The action is to turn the scoop back into the bowl.

1. Pick **picture 9**, then **Keep my choice here**.
2. Choose **Enter a reply** and enter `267 561 918`.
3. Choose **Check a second reply** and enter `096 503 203`, including the leading zero.

The first reply says **Too late**. The second says **Right now**. Both makers judged that exact picture. These are scripted replies on [real, licensed footage](examples/README.md). Try another picture and notice when the notebook has to say that a maker never judged it.

For a real check, record **your own attempt**. Pick a moment privately. Pass the device, or give the maker a reviewed file of pictures. Their questions depend on their answers. The file omits your choice. A short number can carry the entire reply back to your copy of the app. [How it works](research/RETURN.md)

## What changes in another kitchen?

Try **Teach a pour**. Mark **8.6 cm**, then **2.8 cm**, then **5.7 cm**. The notebook tests whether the cook keeps the same mix. Try **8.6**, **5.3** and **4.4** instead. The same starting drink now suggests keeping the same fraction of the glass height. A third path, **8.6**, **2.8** and **3.8**, defeats the first explanation. You can keep and practice that exception. [Why this works](research/QUESTIONS.md)

| What you want to preserve | How to try it |
| --- | --- |
| A moment too brief to explain | **Capture → Ask with pictures**. Judge a few real frames. If they jump from early to late, ask for a closer view from the original film. |
| A sign the camera misses | **Use this moment**. Add the feel of the tool, a sound with a caption, or what you do when the sign and the clock disagree. |
| A sauce made with different yogurt | **Adapt to my yogurt**. Test a small portion and compare it with a spoonful the cook actually accepted. |
| Two ways of moving the same tool | **Compare**. Capture repeated strokes and find one difference in path or rhythm to practice with the guide hidden. |
| The ability to switch between two cooks | **Practice → Try both ways**. Use two lessons from the same written instruction. Finish both attempts before seeing either comparison. |

## What stays private

The notebook runs on the device. Original recordings and practice notes stay out of lesson exports. Names, selected media, movement paths and picture interviews each need permission. Written cues, marked times, physical measurements and answers to written questions travel by default. Inspect them for personal details.

The local notebook is readable in the browser profile. Only the optional passphrase-locked lesson is encrypted. A picture question is a separate, readable file and reply numbers are not secret. Only run HTML from a source you trust. Use **Open a lesson** in your own copy to read lesson data from someone else. [Sharing and recovery](docs/GUIDE.md#privacy-and-recovery)

## What we know

* **When to look again.** On [96 public water records](research/RESULTS.md#the-moment-between-pictures), 169 of 288 requested levels appeared within the chosen tolerance. Searching twelve pictures found 80. Going back between them found **168** in total. Ordinary bisection found 169 with more questions overall. These are replays of labels, with no learner in the loop.
* **Which habits travel.** In [22 comparisons of the same cooks in two kitchens](research/RESULTS.md#same-pair-of-cooks-new-kitchen), a selected difference in relative timing clearly repeated 14 times, reversed twice and remained unclear six times. Those comparisons share people and recordings. A repeatable pace alone cannot show what made someone stop.
* **When to distrust a pattern.** On previously collected [dessert judgments](research/RESULTS.md#when-the-order-breaks), the same search assumptions often failed. The app distinguishes an answer a person gave from a guess about an unasked picture.
* **How to check the algorithm.** The [Blood program](policy/window.blood) selects picture questions. An [independent Python solver](policy/audit.py) reproduces its 2,912 table rows. The [five-question result](research/WINDOWS.md) assumes a single continuous opportunity and accurate answers. The browser needs no compiler.
* **What would count as learning.** The [two-maker study](study/PROTOCOL.md) asks whether the same beginner can reproduce each maker’s process and result in unfamiliar settings, including a week later without help. The analysis tools have been tested on artificial ballots. No participants have been enrolled.

## Build and verify

From a clean checkout with Node 22+ and Python 3.11+, run

```sh
node build.mjs
node --test --test-concurrency=2 tests/*.test.mjs
python3 -B policy/audit.py
python3 -B study/test_trial.py
python3 -B study/check_disk.py
node tests/verify-release.mjs
```

Open `dist/BY FEEL.html`. No package install is needed. The last command checks the saved reports and the exact build they exercised. Run `python3 -B release.py` to reproduce the download files. [What the release tests cover](docs/VALIDATION.md) documents the limits. [Reproduction instructions](research/REPRODUCE.md) cover the optional local video reader, compiler, public inputs and fresh WebKit runs.

[Scientific rationale](research/FOUNDATION.md) · [Evidence and misses](research/RESULTS.md) · [File formats](docs/FILES.md) · [Sources and notices](NOTICE.md)
