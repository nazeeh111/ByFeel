# Materials and attribution

BY FEEL runs locally. The portable release contains no personal notebooks, original movies or study sessions. The third-party terms below apply to the indicated materials. This release does not grant a separate project-wide redistribution license.

## Included in portable files

* The spoon illustration was created for this project with image generation. It depicts an imagined scene and is used only for the cover.
* [Instrument Sans](https://github.com/Instrument/instrument-sans) and [Instrument Serif](https://github.com/Instrument/instrument-serif) are bundled under the SIL Open Font License 1.1. See [Sans terms](app/assets/instrumentsans-OFL.txt) and [Serif terms](app/assets/instrumentserif-OFL.txt).
* The [CaptainCook4D](https://github.com/CaptainCook4D/CaptainCook4D) sample by Rohith Peddi and colleagues was cropped to the food, masked, muted and re-encoded. The teaching captions and selected change are BY FEEL interpretations. [Credit, source and changes](examples/README.md) · [Apache 2.0](app/assets/CaptainCook4D-LICENSE.txt)
* The tilted-board example draws a new schematic using twelve corner locations measured from the [OpenCV calibration sample left02](https://github.com/opencv/opencv/blob/53d52fcf5008fbf4a577beec21bc67b8e025111a/samples/data/left02.jpg). It contains no calibration photographs. [Geometry, measurements and changes](research/EDGE.md)
* The JPEG encoder is the unmodified encoder from [jpeg-js 0.4.4](https://github.com/jpeg-js/jpeg-js/tree/v0.4.4). The Adobe notice is in the [encoder](app/vendor/jpeg-encoder.js). See also the [project license](app/vendor/jpeg-js-LICENSE.txt).
* The numerical row model uses training photographs from [Yann Trividic’s glass project](https://github.com/yanntrividic/glass-computer-vision/tree/6839cbcdb2727f9d05311d1f94b7ce3678cca052), with the [MIT notice](app/assets/glass-photo-LICENSE.txt). The photos and outlines stay outside the product.
* The toast lesson includes six-number color summaries derived from [public toast examples](https://github.com/maianumerosky/computer_vision_toast/tree/cd6a390d4be8da67d7a0d3669ecfd304695db6a0). No original toast photos appear in the product.

## Optional local reader

[FFmpeg.wasm release 0.13.0](https://github.com/ffmpegwasm/ffmpeg.wasm/releases/tag/v0.13.0) is installed only by the local setup command. It uses the unmodified single-threaded core and its JavaScript loader, run in a temporary worker. The project identifies the core as GPL-2.0-or-later and its JavaScript packages as MIT in its [FAQ](https://ffmpegwasm.netlify.app/docs/faq/). [Build sources](https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.13.0) · [FFmpeg licensing](https://ffmpeg.org/legal.html)

The optional `BY FEEL.html` at the project root is a local installation. Keep it private. The portable release, files built in `dist` and learner copies omit that runtime. The setup script downloads the pinned package only when absent and checks the archive, loader, notice and WebAssembly bytes. Review third-party licenses and corresponding-source obligations before distributing any modified edition that bundles additional software.

## Evaluation materials

The [Collaborative Manipulation Dataset](https://github.com/portal-cornell/comad/tree/f6dd03d060b96141cb91cfdfca31b691e1f6b597) supplies research examples of human and robot motion. Results include aggregate counts and short sequences of manually estimated object centers. No source video, audio, people’s skeletal data or faces from this collection are distributed. The board tests use [OpenCV samples](https://github.com/opencv/opencv/tree/53d52fcf5008fbf4a577beec21bc67b8e025111a/samples/data) and include detected grid points. Their [project license](https://github.com/opencv/opencv/blob/53d52fcf5008fbf4a577beec21bc67b8e025111a/LICENSE) applies to the upstream materials.

The separate line test uses the published camera measurements from [Zhengyou Zhang’s calibration work](https://www.microsoft.com/en-us/research/publication/a-flexible-new-technique-for-camera-calibration/). The [evaluation guide](research/PLACE.md) identifies a pinned copy of the six numeric tables. Only aggregate results and file identifiers are included. The two pastry diagrams illustrate the geometry of the OpenCV views.

The two fixed-size paper exercises include subsets of the same Instrument Sans and Instrument Serif fonts. The original font licenses are included in the source and download. The example decisions and maker names are fictional.

[Four moments](research/PERCEPTION.md) uses the same licensed and masked CaptainCook4D pictures with illustrative judgments. Its research replays use aggregate results derived from [SensoMineR](https://github.com/cran/SensoMineR/blob/c9a159cb445e538c953d27de54288897882b3c91/man/chocolates.Rd), [ordinal](https://github.com/cran/ordinal/blob/1a2775c6622ce0fa3ef695cffbb6776d6f7a6501/man/wine.Rd) and [lmerTest](https://github.com/cran/lmerTest/blob/a90e9399c9c7569bd6fdf9e24a48f308ac782f0c/man/TVbo.Rd). No original panel rows are shipped or used in the notebook. The optional camera reads small silent pictures locally only after consent.

The [evidence report](research/RESULTS.md) links the authors' publications and data repositories. Reproduction scripts fetch public research material into `work`. The repository excludes that directory, native decoder binaries, the optional installation, review packets, personal files and any study response folders. Test-only LinkeDOM is pinned to [its upstream source](https://github.com/WebReflection/linkedom/tree/6e2ae0ca56adc00f9e6e7d35971f22d676a454ff). Use the original terms of each project for further research.
