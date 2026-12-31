# What a family can keep

A portable lesson carries the maker’s evidence and words. The software can change without making the original judgments disappear. Keep a plain-language card alongside any digital archive, and respect the maker’s permission to save, copy or delete it.

| Item | How to open it | What travels |
| --- | --- | --- |
| `.json` lesson | **Open a lesson** | Selected text, measurements and approved evidence |
| `.byfeel` lesson | **Open a lesson**, then enter the passphrase | The same approved lesson, encrypted |
| Playable `.html` | Open a trusted file directly, or import it in your own copy of BY FEEL | The lesson and a copy of the player |
| `Paper-folds-A4.pdf` or `Paper-folds-Letter.pdf` | PDF reader or printer | Four fixed pages with an example, a blank worksheet, millimeter scales and a paired answer key |
| Kitchen card | Browser or printer | A script-free reading copy with the selected evidence |
| `BY FEEL question.json` | **Open a lesson** | An action and reviewed pictures, with any sample credit |
| Reply number | Open the same question, choose **I have a reply** | Picture judgments and whether the maker saw one opportunity |
| `.byfeelclip` | **Capture** | A local recording excerpt. Treat this as private source material |

Only the locked lesson has passphrase protection. File names, existence and approximate sizes are visible. The app cannot recall files or recover a passphrase. A reply number is readable data. Keep it separate from a private picture number.

## What survives a change of software

The [example lesson](../examples/Folding%20the%20corn.json) and the [reader and writer](../app/book.mjs) define `by-feel/1`. It is a UTF-8 JSON object with a `format`, a `lesson` and an optional license `notice`. The receiver checks fields and sizes before offering to save. The lesson object has a title, an optional maker attribution in `by`, a written instruction, a type, an example flag, up to eight moments and up to five spoon tests. Unknown data may be refused. Original sources and access permissions cannot be verified from the file.

* A moment has a cue and action. Notes on earlier and later states, the origin of a suggestion, a response when signs disagree, and counterfactual answers can accompany them. Film times are in seconds from the start of what was read. A short excerpt starts its own clock.
* A spoon test keeps two perpendicular widths in millimetres. Its judgment `y` uses −1 for too thick, 0 for accepted, and +1 for too thin. A glass uses inside dimensions and levels in millimetres and an optional measured capacity in millilitres. The `check` on a current glass record contains the tested rule and maker’s actual mark. Older preview-only approvals stay readable. A declined rule can have a check but cannot supply a new target.
* A silent replay contains twelve JPEG data URLs, a zero-based selected frame and a nominal frame interval in milliseconds. A `calls` record addresses distinct positions after collapsing consecutive identical pictures. Version 1 stores one or two people’s decisions about having acted by each picture. Version 2 records too early, right now, too late as −1, 0, +1. A null answer means the person could not tell. An absent position received no answer. Optional closer views store real cropped images, their quarter position between sampled pictures and their replies. Their positions describe requests to the recording. Decoder granularity limits actual precision.
* A `place` record carries an endorsed position on a flat rectangular sheet. The original interval (`low`, `mark`, `high`) is in ten-thousandths of the depth from the named `edge`. The second drawing changes depth to `scale` percent of the original. The maker puts a mark `answer` percent across that drawing. The reader rechecks the scale choice and unique proposed rule. `share` scales proportionally. `start` and `end` preserve physical margins and carry the original depth in `tenths` of a centimeter or inch, specified by `unit`. Neither the picture nor the taps travel in this record. Sharing a guide needs a separate choice. A written cue can still contain numbers. [Rule check](../app/placement.mjs) · [Geometry](../research/PLACE.md)
* An optional `approach` stores a maker-approved pair of passes, each with the previous and current picture, an interval in milliseconds, and integer image positions. The longer side is at most 320 pixels. A dot marks the moving part, while `base` marks the reference. Version 1 uses one reference point. Version 2 also stores `end` on a straight line. Version 3 adds a pair of points named `far` on the opposite parallel edge. The line marks must agree throughout the take. Imported pairs must give opposite changes when recomputed. The rule can be `direction`, `context`, `either` or `paused`. Automatic matching requires `direction` and a clear measurement. [Reader](../app/approach.mjs) · [Geometry](../research/EDGE.md)
* A selected sound is base64-encoded mono signed 16-bit little-endian audio at 16 kHz, lasting 0.25 to 8 seconds, with a caption. [Movement records](../app/move.mjs) use normalized coordinates and relative timing. A point-by-point drawing has no observed timing. Recomputed classifications and evidence are different things. Preserve the original file when trying a new reader.

These additional fields are optional. Earlier notebook records can be opened here. An older reader may refuse a new lesson with unfamiliar fields. Keep the app version with the saved lesson, or export a text-only copy and a kitchen card. A withheld pair leaves the written cue but no automatic direction comparison.

The browser notebook uses `byfeel.notebook.1` in local storage. Private practice entries and optional two-person rounds live there. The [writer](../app/book.mjs) checks the previously read bytes before saving, validates the candidate and reads the write back. This is a stale-change check. It cannot prevent two truly simultaneous writes. Local browser storage can be lost.

## Protected copies

[The implementation](../app/private.mjs) uses browser Web Crypto. The passphrase input must have at least 16 characters after trimming for the length check. Leading and trailing spaces are retained for derivation. The key material is UTF-8 after NFC normalization. PBKDF2 with HMAC-SHA-256, 600,000 iterations and a fresh random 16-byte salt derives a 256-bit AES-GCM key. Each copy uses a fresh 12-byte IV and a 128-bit authentication tag. The header is the ASCII text `BY FEEL private lesson 1` followed by one LF byte. This is also the additional authenticated data. The remainder is standard base64 of the concatenated salt, IV and ciphertext including tag. The plaintext is the selected JSON lesson.

[Web Crypto key derivation](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey), [GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) and [OWASP’s PBKDF2 guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2) informed this implementation. [Round-trip tests](../tests/private.test.mjs) check functionality. This implementation has not undergone an independent security audit. It does not protect the device, browser profile, unlocked screen or other copies.

## Four moments

A [maker’s card](../app/four.mjs) has format `by-feel/four-1`. It is readable JSON. The receiver uses **Open a lesson**. The answer stays hidden on the ordering screen. The file itself contains the answer. The app verifies structure, without authenticating the source.

* `task` and `sign` are single lines up to 128 and 64 characters. `labels` contains four distinct nonempty descriptions of up to 60 characters each. `target` is the original example index, zero through three.
* `ranks` is an array of four integers. The least group is zero. Groups increase in steps of one, with no gaps. Equal values are ties. The maker needs at least two groups.
* A film card may contain `pictures`, exactly four different reviewed JPEG data URLs of at most 72,000 characters each. An optional `credit` preserves the sample license. The illustrated card can carry `example: true`.
* A yogurt card has four labeled cups and a permutation of 0, 2, 4 and 6 under `water`. These are grams of cool water per separate 25 g portion. It has no pictures or sample credit.

No name field, neighboring film, timing, sound, learner ranking or subsequent check travels in the card. A separate opt-in plain text note can include the two signs and later choices. A separately approved yogurt lesson uses the normal lesson format and retains the comparison the maker made, accepted measurement, and any chosen words. Review text fields for identifying details. No notebook migration is required.

## Picture checks

The [question reader](../app/return.mjs) accepts `by-feel/question-1`, the move, four to twelve distinct JPEG pictures and an optional sample notice. The private choice never enters the object. A screen handoff hides it visually. The action in the pictures, crop and phrasing can still reveal it. A person with access to the device can also see other information on it.

[The short reply](../research/RETURN.md) uses three digits for the exact interview. With **Judge the rest**, the [extended reply](../app/complete.mjs) uses eight digits. Start with the shape index (once, again, unsure in that order). In chronological order multiply by four and add the answer index (early, now, late, cannot tell). Write the resulting decimal integer with leading zeros. Since 3 × 4¹² = 50,331,648 it always fits. The reader replays the adaptive choices to recover question order.

Both forms append six digits to help catch ordinary mistakes. They are the first unsigned big-endian 32 bits of SHA-256 over the UTF-8 encoding of JavaScript `JSON.stringify([cleanQuestion, paddedDigits])`, reduced modulo one million and zero-padded. The reader rebuilds the question object in a fixed field order. This is a transcription check. A person can create or change a reply. It cannot prove authorship or consent. [Compatibility tests](../tests/return.test.mjs) cover the versioned question paths and sample reply numbers.
