# Verify BY FEEL

Run from the BY FEEL directory. To preserve a published snapshot while experimenting, use a separate working copy. Application source, processed examples and saved JSON summaries are included. Build the HTML files first. A quick verification does not fetch data. Optional data acquisition downloads public research inputs only. No command recruits people or sends recordings anywhere.

## Small, offline checks

Use Node 22 or newer and Python 3.11 or newer. The tested environment used Node 24.14, Python 3.14, an additional Python 3.12 environment with NumPy 2.3.5 for the separate audit and fitting step, and FFmpeg 7.1. No NPM installation is required. Source file paths, test actions and measurements are part of the project.

```sh
node build.mjs
node --test --test-concurrency=2 tests/*.test.mjs
python3 -B policy/audit.py
python3 -B study/test_trial.py
python3 -B study/check_disk.py
python3 -B study/check_switch.py
python3 -B research/check-perception.py
python3 -B tests/crossover_checks.py
python3 -B research/check-boards.py
python3 -B research/check-placement.py
python3 -B research/check-folds.py
node tests/verify-release.mjs
```

The last command checks saved evidence, generated script digests, the absence of a packaged network path in the small app and the public example exports. It is a consistency check. To redo the actual native rendering and analysis, use the commands below.

## Repeat the sensory comparisons

The quick checks use only the reviewed summaries. For a complete local replay, the first command obtains three public data tables from pinned versions of SensoMineR, ordinal and lmerTest. The [readers](repeat-inputs.py) check the bytes before decoding. Keep the data under the ignored work directory. Only aggregates are published. Python and Node need no additional packages.

```sh
python3 -B research/repeat-inputs.py --fetch
node research/other-sign.mjs --check
node research/notice-score.mjs --check
node research/display-score.mjs --check
node research/display-score.mjs --remaining --check
python3 -B research/check-perception.py --audit
```

The [second calculation](check-perception.py) uses the same input parser, enumerates comparisons independently and checks the first model’s four-question counts, the main fixed-target policies and all cross-display strategies. It does not retest the source studies or every secondary comparison. The [interpretation](PERCEPTION.md) explains the dependence across cases.

## Check a line in another view

The quick check reads the [published audit](../reports/placement-audit.json). For a full independent replay of the [placement results](PLACE.md), run the following. The first step fetches only six pinned numeric text files with curl. The second checks the measured rows against the saved scores. The third requires C++17 with 128-bit integer support, as on Clang or GCC. It reads the local per-position results generated in the second step, reconstructs all 3,416 grid positions and independently enumerates the coefficients of the uncertainty bound. It also recalculates the decisions across collections.

```sh
python3 -B research/placement-inputs.py
node research/placement-score.mjs --check
python3 -B research/check-placement.py --audit
```

To replay the file controls on the actual photographs, run `python3 -B research/board-inputs.py` as below and then `node tests/line-camera.mjs` on macOS after building. Scripted corner positions, the second mark and the learner's response pass through the same controls as a local user. The [browser report](../reports/line-camera.json) keeps a few numbers and image digests. It excludes the source pictures. The dose of a material, volume and safety cannot be read from a projected line.

## Check the four-mark exercise

After the previous section, the following commands use the checked position rows from `work/line/full.txt`. The first scores [candidate pairs of sizes](FOLD-TEST.md) against all fixed choices in the menu and checks constructed answers. The second separately enumerates the integer continuations of each selected range. Both are offline once the placement tables are present.

```sh
node research/fold-replay.mjs --check
python3 -B research/check-folds.py --audit
```

The [paper exercises](../paper/Paper-folds-A4.pdf) are ready to print. The normal release needs no PDF tooling. To independently regenerate and inspect both sizes, use a separate Python environment. The tested versions were Python 3.12, ReportLab 4.4.10, pdfplumber 0.11.9 and pypdf 6.21.4. The renderer uses the included fonts and the Node program in `paper/folds.mjs`. The numerical check re-reads the actual PDF pages and computes the lookup sets separately. The renderer writes under `work/paper` and compares the result with the reviewed files. It also writes an HTML preview, whose physical size depends on the browser. Use the PDFs for printing.

```sh
python3 -B paper/render.py
python3 -B paper/check.py
python3 -B paper/check.py --working
```

## Check the tilted board

The [public grid positions](../reports/board-points.json) contain no photos. With a C++17 compiler, the following recalculates the two-edge check from these points using signed integer arithmetic. No downloads or additional Python packages are needed. Set `CXX` to the compiler path if necessary.

```sh
python3 -B research/check-boards.py --audit
```

The earlier command without `--audit` verifies the saved per-image results and input digests. To recalculate **all** comparisons from the original OpenCV sample photos, use Python with NumPy, FFmpeg 7.1, curl and Node. The first command checks each pinned Git blob. The second uses a few approximate locations to isolate each board and refines the grid intersections. Use `--preview` on the second command for local diagnostic overlays. The camera photos can contain people. Keep the working directory private. Start with a clean checkout to avoid reusing any decoded pixels.

```sh
python3 -B research/board-inputs.py
python3 -B research/board-corners.py
python3 -B research/check-boards.py --images --audit
node research/board-score.mjs --check
```

[Measurement and proof](EDGE.md) · [Test plan](BOARD-PLAN.md) · [Additional perspective test](TWO-EDGES-PLAN.md)

## Check the motion measurements

These optional replays use the public CoMaD snapshots. Use a fresh checkout with space for about 1 GB of research inputs and derived pixels. The video replays use FFmpeg 7.1. Set `FFMPEG` to its path if it is outside PATH. The motion-capture replay is separate. All commands write under `work` or check existing results. The commands ending in `--check` compare freshly computed data to the reviewed records. No CoMaD photos, human markers or movie files are included in the distribution.

```sh
python3 -B research/view-inputs.py
node research/views.mjs --check
python3 -B research/check-views.py

python3 -B research/grip-inputs.py
node research/grip-score.mjs --check
node research/grip-score.mjs --color --check

python3 -B research/objects-inputs.py
node research/objects.mjs --check
node research/next-objects.mjs --check
node research/recent-score.mjs --check
```

The [look-back replay](LOOK-BACK.md) uses the same nine crops as the two object tests. The interval solver stays in research. The time-based section picker is the function used in the app.

The first motion check uses recorded coordinates and synthetic camera projections. The second compares a grayscale search and a later color-assisted variant with a color-derived reference on robot video. The third compares earlier positions to hand-marked object centers in recordings of people. Labels were set by the project assistant. The scripts never execute code from the data collections. Decoder variations can alter hashes. [Results and limitations](RESULTS.md#when-a-tool-passes-twice)

## Blood and the question policy

The app uses the [computed integer table](../app/window-table.mjs). No compiler, server, installed model or native extension is required at runtime. The Python command above checks the source digests, independently solves both boundary tolerances using sets of candidate intervals, checks the emitted choices against those results and enumerates all fixed five-position sets.

To rebuild the policy, use [Blood 0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26) with its supplied standard library. The tested ARM64 macOS SDK archive had SHA-256 `d057a989731a975d68da322a5cee546b72dff5a0553ae9a7df0bf3cdbe2bf028`. The compiler is not included. Run the commands in a checkout with a clean writable build directory. This copies just the Blood sources into their own workspace. Use the absolute path to your compiler if it is outside PATH.

```sh
mkdir -p work
mkdir work/moment
cp policy/*.blood work/moment/
(
  cd work/moment
  git init -q
  blood check
  blood lint
  blood test
  blood test --engine native
  blood build --opt 1 -o ../choose-moment
)
node policy/export.mjs work/choose-moment
python3 -B policy/audit.py
```

To cross-check WebAssembly, make a WASI linker available and point `BLOOD_WASM_LD` to it if necessary. Run from the repository root.

```sh
(cd work/moment && blood build --opt 1 --target wasm32-wasip1 -o ../choose-moment.wasm)
node policy/export.mjs work/choose-moment work/choose-moment.wasm
```

The exporter runs the specified local binaries. Use only your own trusted builds. It checks the entire output before comparing the subset shipped in the browser. The native, SDK Clang and Apple Clang WASI builds tested here gave identical rows with SHA-256 `0efcece6a3e14b7d9c05e94d8d868fd9b629c31c4e76f685f1f38cc030fa8a8d`. These are checks of this program only. The [mathematical argument](WINDOWS.md) describes why five questions suffice and when seven are necessary.

## Glass questions

```sh
mkdir -p work reports
node research/question-table.mjs
python3 -B research/check-questions.py
node research/glass-bench.mjs
node research/missing-rules.mjs
node research/missing-rules.mjs --fresh
node research/mark-first.mjs
node research/bowls.mjs
```

The first command after setup records the two-stage decision table. The second checks it with an analytic volume inverse in Python. The other commands replay the declared assumptions and deliberate violations. The generator uses the same sequence of measurement errors across policies. In [the glass benchmark](../reports/glass.json), `adaptive` is the earlier fixed-tolerance method, `uniform` samples feasible pictures, and `bounded` is the shipped question policy. The recorded number after the second slash is the question budget.

## Published kitchen and movement data

Set `FFMPEG` to an installed FFmpeg binary if it is outside the shell path. The examples use a shell in the project root. Some steps can take several minutes.

```sh
mkdir -p work reports
python3 -B research/get.py
python3 -B research/tempo.py
python3 -B research/flip.py
node research/clips.mjs
node research/follow.mjs
python3 -B research/gesture-inputs.py
node research/gestures.mjs
python3 -B research/speed-inputs.py
node research/speed-eval.mjs
node research/variation.mjs
node research/contrast-eval.mjs
python3 -B research/toast-inputs.py
node research/shades.mjs
node research/capacity.mjs
```

The inputs include real kitchen footage, 77 public motion text tables, two published MATLAB timing tables, eight color photographs and one container CSV. The Python readers check the expected bytes or the source revision's Git blob IDs. The MATLAB and R readers accept the pinned layouts. They do not invoke downloaded research code or load a Python pickle. The source [mixing example](../examples/README.md) is already packaged. Pass a new output name if regenerating media. Encoders can vary across platforms.

## Same cooks in another kitchen

From the project directory with Python 3.11+, Node 22+ and curl, run the following. This comparison needs only four public annotation files. The scripts read existing copies or fetch the pinned inputs and verify their hashes. They never request video or execute downloaded code.

```sh
python3 -B research/check-perception.py
python3 -B tests/crossover_checks.py
python3 -B research/crossover.py
node research/check-crossover.mjs
python3 -B research/history.py
python3 -B research/check-history.py
```

The [first implementation](crossover.py) compares durations as fractions using the CSV file and checks the official normal split. The [second](check-crossover.mjs) uses the [companion JSON](https://github.com/CaptainCook4D/annotations/blob/a8a920a3293c4db27099a20ddbe3a3a9be1283e3/annotation_json/step_annotations.json) and enumerates the corners of the duration error intervals. These implementations share the underlying observations. They are not two independent data collections. The [history check](check-history.py) enumerates unordered groups of four, tests each possible starting pair and recomputes all five methods with log ratios. Expect 72 groups and 288 directed comparisons. The five small tests include invariance to changing the unseen destination times while preserving step order.

## Sensory panel

```sh
python3 -B research/cream.py
node research/panel.mjs
node research/ablate.mjs
python3 -B research/audit.py
```

The final script needs NumPy. It recomputes timing and the held-out firmness scores in Python without importing the application model. For the R source, it shares only the parser. Panel reruns are computationally heavier than the browser software, since they include different attributes, all 56 sets of three possible questions and several label margins. [Original analysis plan](PLAN.md)

## Acoustic verification

```sh
node research/pour.mjs
node research/pour-check.mjs
python3 -B research/water-inputs.py train --limit 24
node research/water-eval.mjs train 24
python3 -B research/phase-study.py
node research/phase-compare.mjs
python3 -B research/water-inputs.py test
node research/water-eval.mjs test
```

Run `research/get.py` first. The first 24 training files are required for the test's overlap check. The phase scripts use only development audio. Duplicate 023 is omitted from the final training comparison. The earlier [exploratory snapshot](../reports/water-exploratory.json) retains the original pre-blend measurements, including the duplicate. [Test choices and fixed hashes](WATER.md)

## Picture interviews and a missing frame

First prepare the cream panel as above. These checks need the annotations but no water audio. The annotation script verifies all 150 files at one revision. `zoom.mjs` screens out exact duplicates of the earlier 54 or other records in the reserved 96. The two-maker policy search can take several minutes.

```sh
python3 -B research/zoom-inputs.py
python3 -B research/call-trees.py
node research/call-test.mjs
node research/window-check.mjs
node research/zoom.mjs
node research/return-test.mjs
```

[Two makers](CALLS.md), [short opportunities](WINDOWS.md), [closer views](BETWEEN.md) and [a question for the maker](RETURN.md) use different response types. The first two replays and the last one reuse an already examined panel. The last command also tests deliberate errors against a second enumeration of all consistent intervals.

## Liquid-line model

```sh
python3 -B research/levels.py train
python3 -B research/levels.py validation
node research/line-input.mjs
python3 -B research/line-fit.py
python3 -B research/save-line.py
node research/line-eval.mjs --development
python3 -B research/levels.py test
node research/line-eval.mjs
```

Fitting needs NumPy. The program checks a preexisting weight file against the recreated one. There is no automatic overwrite on discrepancy. The evaluation can also run using only the included weights after preparing all three input sets. A different image resizing implementation may slightly change features. [Development choices](LINES.md)

## In-use checks

```sh
node tests/dom.mjs
CARD=1 sh tests/run-views.sh 390 1024
node tests/views.mjs
python3 -B tests/keyboard.py
SCREENS=home COVER_ONLY=1 sh tests/run-views.sh 1280
```

The DOM test uses the pinned LinkeDOM file from `research/get.py` and FFmpeg-decoded public pixels with emulated browser controls. It checks content, choices, export, reimport, re-sharing and erasure. It cannot measure rendering. The other commands require macOS, the native WebKit framework and Clang. The card test disables scripts. The layout test uses a temporary private offscreen view, operates the actual compact HTML file and measures 291 screen states at each of five widths. The final command records the notebook cover under `work/ui`. [Saved layout checks](../reports/engine.json) include the digest of the tested file. The tests inspect headings, decoded pictures, cover pixels, layout width, visible control labels and selected target sizes. These are partial accessibility checks. They do not emulate an entire mobile operating system or assistive technology.

The [keyboard check](../tests/keyboard.m) delivers Option-Tab and Space inside a private offscreen macOS WebKit view. It does not generate global input or open a personal browser. The larger view suite uses a prerecorded test source in place of the camera and exercises a separate look-back on a frame file. No hardware permission is needed.

To capture the two comparison previews under `work/ui` on macOS, use these short runs. The first uses prerecorded corn pictures in place of a camera. Open dialogs are captured within the visible browser area.

```sh
SCREENS=cameraconsent,camerarun,camerabuffer SHOTS=camerabuffer sh tests/run-views.sh 390
STARTER="Four moments" SCREENS=fourcompare,fourdemo SHOTS=fourdemo sh tests/run-views.sh 390
```

## Check the portable download

The [public ZIP](https://github.com/nazeeh111/ByFeel/archive/refs/tags/portable-v0.5.0.zip) uses the [portable tag](https://github.com/nazeeh111/ByFeel/tree/portable-v0.5.0). The source tag `v0.5.0` contains the code and evidence. GitHub supplies the ZIP wrapper, so compare each file’s bytes against a trusted copy of [the release list](../reports/release.json). For a download in `work/download.zip`, run

```sh
python3 -B tests/check_download.py work/download.zip
```

Expect 22 files. The same check accepts the standalone HTML notebook and either PDF under its original filename, reporting one file. It does not execute or extract anything. Matching hashes check contents against a reference. They cannot authenticate that reference.

After the small offline checks, run `python3 -B release.py`. The packager accepts exactly the pages and notices recorded in [the reviewed file list](../reports/release.json). It checks the contents after compression. Under `work/release-v0.5.0`, `BY-FEEL.html` and the archive's `BY FEEL.html` are identical to `dist/BY FEEL.html`. Compare the checksums of the uncompressed contents when using different ZIP implementations. The local decoder, work files and original recordings are excluded.

On macOS, run `python3 -B tests/guide.py` after packaging. It compares the actual packaged bytes to the tested pages, exercises both sample numbers from the README, tests all three paths through the glass example and opens all fourteen pages. The card is loaded with scripting off. [Recorded first-use checks](../reports/first-use.json)

The optional `node serve.mjs` command serves only the main notebook at [127.0.0.1:4177](http://127.0.0.1:4177/) for local testing. It disables camera access by default. Use `node serve.mjs --camera` only for a local test where you want to allow a camera request from this same origin. Microphone access remains disabled. There is no upload route. Browser storage on that address can differ from that of a local file. Stop the process after testing.

## Local movie reader

For an optional local installation with software decoding, use

```sh
python3 -B tools-video.py
node tests/reader.mjs
node tests/movies.mjs
```

Run `research/get.py` for the additional real water sample used in these checks. The installation verifies the upstream [archive](https://github.com/ffmpegwasm/ffmpeg.wasm/releases/tag/v0.13.0) before reading three named entries. It then builds the larger application next to this project's README. The reader uses memory in a temporary worker, processes up to 20 seconds of an eligible file, and stops when done, cancelled or stalled. The WebAssembly core is stored uncompressed inside that edition because the older test WebView lacked a native gzip stream decoder. It is excluded from portable exports.

The worker test uses memory-only web bindings. The macOS movie test also needs native FFmpeg with libx265 to prepare a short HEVC fixture from the licensed sample. It loads each named public input through the file control and checks the app's response. [Recorded results](../reports/movies.json) distinguish automatic fallback, a local HEVC transcode and a portrait movie with sound. The private view can be very slow. Its timing is no benchmark for a phone.

The independent command-line converter can prepare a small file for the compact app. It never overwrites an existing output. Replace the movie path with the name of an authorized recording. The two numbers are start and maximum length in seconds.

```sh
node clip.mjs recording.mov work/private.byfeelclip 0 12
```

Append `--sound` only to include the excerpt's audio. That file is a recording, even without sound. Protect it as carefully as the original. Open it in **Capture**. Use **Pass it on** to create a selective lesson for someone else.
