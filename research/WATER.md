# External replay check

Use the 30 official test WAV and CSV pairs from GLDKWY/Water-Filling-Level once, after checking code on training examples. Use the percentage column as an independent visual reference, conditional on the same tracked interval. No test reference or future frame is used to choose the pitch path after the algorithm has scanned the whole sound. Both sound and elapsed-time estimates are retrospective. Never treat the end of the tracked part as a full container.

For each clip, score the nine interior deciles of tracked time where the shipped estimate is available. Compare absolute error against the fraction of the observed percentage change, scaled to 100. The comparison clock uses the same interval and the same retained points. Skip scoring if the recording/label length gap exceeds half a second or the tracked reference change is under ten points. Report every clip, refusal, coverage and both mean errors, averaging within clip and then over accepted clips. Clip outcomes may be correlated. These recordings have close microphones and a fixed rig. They do not establish phone performance.

Labels are project annotations based on visual area. They are neither independent physical measurements of volume nor expert technique labels. If tracking or error is poor, limit the consumer feature and give a manual visual comparison instead of asserting a precise percentage.

### Choice made using training data

Development used the first 24 training clips. Files 016 and 023 have identical sound. Use the first occurrence only in the final outputs. On this subset, using pitch alone gave about the same average error as the clock. Before accessing the test pairs, choose a blend. Start at equal weight for sound and clock. Increase the weight on sound for nearly complete tracks with little reversal. Refuse when the raw pitch trace fails the original gates. Report pitch alone alongside this blend. The rule can pull a good sound estimate toward a misleading clock if the rate changes abruptly.

The fixed code uses these digests before fetching the test data.

    d0b79737929cd0ddab4ef7c92e1f97ec47642921f6c1ca2a754824d1394f5f40  app/pour.mjs
    f437dd7c1cab4d374eea3e3388351a3b85790d8ea38d38ff643cc05f2db637fe  research/water-eval.mjs
