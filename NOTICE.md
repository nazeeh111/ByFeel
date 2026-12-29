# Materials and attribution

BY FEEL runs locally. The portable release contains no personal notebooks, original movies or study sessions. The third-party terms below apply to the indicated materials. This release does not grant a separate project-wide redistribution license.

## Included in portable files

* The spoon illustration was created for this project with image generation. It depicts an imagined scene and is used only for the cover.
* [Instrument Sans](https://github.com/Instrument/instrument-sans) and [Instrument Serif](https://github.com/Instrument/instrument-serif) are bundled under the SIL Open Font License 1.1. See [Sans terms](app/assets/instrumentsans-OFL.txt) and [Serif terms](app/assets/instrumentserif-OFL.txt).
* The [CaptainCook4D](https://github.com/CaptainCook4D/CaptainCook4D) sample by Rohith Peddi and colleagues was cropped to the food, masked, muted and re-encoded. The teaching captions and selected change are BY FEEL interpretations. [Credit, source and changes](examples/README.md) · [Apache 2.0](app/assets/CaptainCook4D-LICENSE.txt)
* The JPEG encoder is the unmodified encoder from [jpeg-js 0.4.4](https://github.com/jpeg-js/jpeg-js/tree/v0.4.4). The Adobe notice is in the [encoder](app/vendor/jpeg-encoder.js). See also the [project license](app/vendor/jpeg-js-LICENSE.txt).
* The numerical row model uses training photographs from [Yann Trividic’s glass project](https://github.com/yanntrividic/glass-computer-vision/tree/6839cbcdb2727f9d05311d1f94b7ce3678cca052), with the [MIT notice](app/assets/glass-photo-LICENSE.txt). The photos and outlines stay outside the product.
* The toast lesson includes six-number color summaries derived from [public toast examples](https://github.com/maianumerosky/computer_vision_toast/tree/cd6a390d4be8da67d7a0d3669ecfd304695db6a0). No original toast photos appear in the product.

## Optional local reader

[FFmpeg.wasm release 0.13.0](https://github.com/ffmpegwasm/ffmpeg.wasm/releases/tag/v0.13.0) is installed only by the local setup command. It uses the unmodified single-threaded core and its JavaScript loader, run in a temporary worker. The project identifies the core as GPL-2.0-or-later and its JavaScript packages as MIT in its [FAQ](https://ffmpegwasm.netlify.app/docs/faq/). [Build sources](https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.13.0) · [FFmpeg licensing](https://ffmpeg.org/legal.html)

The optional `BY FEEL.html` at the project root is a local installation. Keep it private. The portable release, files built in `dist` and learner copies omit that runtime. The setup script downloads the pinned package only when absent and checks the archive, loader, notice and WebAssembly bytes. Review third-party licenses and corresponding-source obligations before distributing any modified edition that bundles additional software.

## Evaluation materials

The [evidence report](research/RESULTS.md) links the authors' publications and data repositories. Reproduction scripts fetch public research material into `work`. The repository excludes that directory, native decoder binaries, the optional installation, review packets, personal files and any study response folders. Test-only LinkeDOM is pinned to [its upstream source](https://github.com/WebReflection/linkedom/tree/6e2ae0ca56adc00f9e6e7d35971f22d676a454ff). Use the original terms of each project for further research.
