# A real move in a five-second clip

The example is a close view of the food in the second camera of the [CaptainCook4D mixing demonstration](https://captaincook4d.github.io/captain-cook/). The task is to mix corn without spilling any. The cues, decisions and captions are BY FEEL interpretations. The person who performed the movement did not supply these judgments. There is no learning result attached to this example.

The [project and dataset authors](https://github.com/CaptainCook4D/CaptainCook4D#license--consent) distribute the material under [Apache 2.0](../app/assets/CaptainCook4D-LICENSE.txt). Credit to Rohith Peddi, Shivvrat Arya, Bharath Challa, Likhitha Pallapothula, Akshay Vyas, Bhavya Gouripeddi, Qifan Zhang, Jikai Wang, Vasundhara Komaragiri, Eric Ragan, Nicholas Ruozzi, Yu Xiang and Vibhav Gogate.

## What the notebook contains

* `mix.byfeelclip` contains 40 processed, silent pictures of the food at eight frames per second.
* `passes.json` contains four masked pictures at source frames 73, 75, 81 and 83, counting from zero. **Two passes** uses these with approximate marks made for this project. The second exercise displays pictures 35, 36, 25 and 26 of the eight-per-second clip in a mirrored view. They are four later pictures from the **same** recording. The square marks an edge of the crop. These marks and the teaching choices are illustrative.
* `Folding the corn.json` contains the words, two stills and a twelve-picture passage at a finer interval. The examples **One spoon**, **Just right** and **Your moment** use that passage.
* Every picture is cropped to the bowl, masked to hide the surroundings, resampled and re-encoded. The original multi-view recording and its sound stay out of the repository and releases. The example uses one fixed, reviewed crop. Personal recordings require their own crop review.

The main notebook and its three quick starts carry these examples. The dedicated **Two passes** page includes the extra four practice pictures. Saving a playable copy of the lesson drops that separate exercise. A playable copy that someone exports from the app contains only the player and approved lesson, including any selected demo pictures and their notice. The full practice reel stays out.

## Reproduce the processed assets

Run these commands from the repository root. The input reader checks the exact public recording against its pinned digest. Use FFmpeg 7.1 with `libx264` available for the optional movie tests. Other builds can produce different encoded bytes.

```sh
python3 -B research/get.py
node examples/kernels.mjs
cmp examples/mix.byfeelclip work/rebuilt-example/mix.byfeelclip
cmp examples/passes.json work/rebuilt-example/passes.json
cmp "examples/Folding the corn.json" "work/rebuilt-example/Folding the corn.json"
```

[The processing script](kernels.mjs) writes to `work/rebuilt-example` and refuses to replace different output. [The movie fixture builder](movie.mjs) is separate. It creates a wider, muted MP4 for local decoder tests under `work`. The wider fixture never ships.
