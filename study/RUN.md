# Run the local study kit

**No study has been run.** This kit prepares assignments and analyzes coded observations for the [prospective protocol](PROTOCOL.md). It has no recruiting, messaging, upload or data collection service. The code needs Python 3.11 or newer. Use the same interpreter release for a study.

## Check the software without a study

From the BY FEEL directory run

```sh
python3 -B study/test_trial.py
python3 -B study/check_disk.py
python3 -B study/check_switch.py
python3 -B study/trial.py plan
```

Keep existing records with their original code. Use [v0.4.0](https://github.com/nazeeh111/ByFeel/tree/v0.4.0/study) for protocol 2. Its fixed reversal cannot support the new prompt check. Protocol 3 refuses those records and does not migrate them.

The tests create artificial perfect matches, mistakes, conflicting conditions, dropouts, key changes and late visits. The planning calculation uses hypothetical probabilities. The figures are unrelated to an observed effect.

## Prepare a private folder

The following is for an authorized study coordinator after consent, review and storage preparations. Use a new restricted folder outside any shared or synced workspace. No names, consent records, or media belong in the scoring folder. The example uses a path under `study/private`, which is ignored by Git. That is not an access control.

```sh
umask 077
python3 -B study/trial.py init study/private/pilot-01 --blocks 1
```

The command refuses an existing folder. If interrupted, inspect the partially written files before choosing a new location. Preserve the printed assignment digest in the dated protocol record. One block gives 12 learners, four per arm. Use a predeclared number of blocks. Keep the following files private.

| File | Purpose |
| --- | --- |
| `assignment.json` | Recipe, design version, seed, reference ordering and assignment digest |
| `organizer.csv` | Role, participant code, arm, order, kitchen and intended maker for each batch |
| `presentation.csv` | Private link from each judge's independently randomized display code to a batch |
| `observations.csv` | One row per batch, including anchors |
| `masked/` | Twelve ballot files, split by judge, stage and channel |

For the second visit follow the delayed rows in `organizer.csv`, in order, one prompt at a time. The order may repeat or switch. Keep the schedule private, including from other members of the same matched set. Time the visit so that each completion is within 6 to 8 days of both of the first visit’s completions.

Never give a judge the full folder. Assign different judges to `oak`, `reed` and `pine`. In a ballot filename, `screen` is the expert check and `learner` is the main phase. `result` and `technique` have different aliases, presentation order and independently drawn reference mappings. In the private reference map use the judge, channel and kitchen. An ordering of `BA` means B goes on the left and A on the right. The first batch of each teacher and kitchen is the reference. It never appears on a ballot.

Use `presentation.csv` to prepare the private, coded views specified in the protocol. For a particular ballot show only the corresponding channel, the assigned left and right references, and each display code. Lock each result ballot before showing its technique counterpart. The software cannot enforce who actually saw a recording or prevent an organizer from changing records.

## Enter data

Keep column headings and codes as text, including leading zeros. Retain the original key, file names and column order. In `observations.csv` enter the following fields for each completed batch.

| Column | Entry |
| --- | --- |
| `status` | `done` |
| `finished_utc` | UTC completion instant such as `2026-01-05T14:21:00Z` |
| `width_mm` and `cross_mm` | Two measured widths in millimetres, each from 10 to 110 |
| `access` | What was actually available, one of `lesson`, `film`, `text`, `none` or `other` |
| `unfamiliar` | For learners, `yes` or `no` according to prior familiarity with the setting. Use `yes` for an unfamiliar kitchen. |

For expert and anchor rows enter `text` and `na` in the final two columns. A missing learner batch gets `missing` under status with every field after it empty. Enter `missing` on each corresponding ballot. A missing expert reference cannot qualify the pair. Record incidents and withdrawals separately according to the consent plan.

For each masked ballot enter exactly `L`, `R` or `tie` in its `vote` column. `L` means the closer reference was on the left. Blank cells, duplicate codes, stray codes, changed kitchens and invalid timestamps need resolution in the original records. Never infer a vote from the other channel.

## Check the teachers first

```sh
python3 -B study/trial.py screen study/private/pilot-01
```

This reads only expert and anchor observations and the six screen ballots for scoring. Preserve `digest`, `screen_digest` and the result in the independent dated record. If `eligible` is false, the pilot cannot establish that the two ways are distinguishable under the specified conditions. Report this result and stop. No substitutions after examining outcomes.

## Compare support conditions

After the delayed visit and ballot lock, set `SCREEN_DIGEST` to the exact check value kept before any learner session. Run

```sh
python3 -B study/trial.py analyze study/private/pilot-01 --expected-screen "$SCREEN_DIGEST"
```

Compare the printed assignment digest with the original too. A matching checksum checks consistency with the record kept elsewhere. It cannot establish that a visit occurred or that blinding held.

The primary result is `contrasts.delayed_vs_film`. A win means both targets matched for the learner with a lesson while the learner with film alone missed at least one. A loss means the reverse. The risk difference is wins minus losses divided by all matched sets. A difference of 0.2 means 20 percentage points. The two-sided probability uses the exact conditional swap test. Always report denominators, ties, invalid and missing attempts, sensitivity bounds and incidents. Four sets cannot establish a positive effect at the planned threshold. `raw_joint` ignores setting and access validity. `joint` requires both matches under the assigned conditions. The two separate channel outcomes are secondary.

Read `switch_check` alongside the primary result. For each endpoint `joint`, `opposite`, `both_A`, `both_B`, `unclear` and `invalid` partition the learners. The `signed` total subtracts opposite from joint. A repeat of the same cook has score zero. Check how often lesson learners matched the requested order and compare signed scores with film. [Why all three tests matter](RETURN.md). Even if `all_three_thresholds_met` is true, review blinding, validity, missingness and incidents before drawing conclusions.
