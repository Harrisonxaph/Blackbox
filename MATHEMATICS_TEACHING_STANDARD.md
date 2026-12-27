# Mathematics standard

Begin with part and whole. Two hits in four shots give ● ● ○ ○. Each symbol is one shot. Filled symbols count hits. The share is 2 ÷ 4 = 0.5. In Python, hits / shots returns a float. Multiplying by 100 changes the unit to per hundred, so the same share is 50%. This illustration teaches scale and says nothing about future shots.

For M1 the numerator counts equal labels at aligned indexes and the denominator counts all pairs. The complement counts misses. Reject empty, unequal and nonbinary inputs before division. A singleton has a defined score and little predictive value. Future metrics must state their denominator, units, undefined cases, sample selection and uncertainty. Compare hand arithmetic with independent numerical implementations before release.

M2 uses false alarms plus missed hazards divided by the number of runs. Both error types contribute equally to error rate. A separate fictional cost assigns one unit per false alarm and three per miss. At thresholds 60 and 80, two errors in ten give the same 20% rate but different costs of 4 and 6. These costs express a policy choice. The three validation trials establish no universal optimum.

For M3 rows are actual labels and columns are predictions. The noise row has 3 true negatives and 1 false positive. The signal row has 2 false negatives and 2 true positives. Row sums are 4 and 4. Column sums are 5 and 3. Each direction adds to 8. The 5 diagonal agreements and 3 errors survive transposition. The types of error exchange places. State the orientation before interpreting any matrix. A missing class keeps its zero row or column. No loss or cost follows without a stated policy.

For M4 the positive class is an occupied sector. Precision divides hits by alerts. Recall divides hits by occupied sectors. F1 divides twice the hits by the sum of those two denominators. Use None for each undefined ratio and display Undefined. No alerts with actual positives gives undefined precision, zero recall and zero F1. With neither alerts nor positives all three are undefined. Reject empty, mismatched and nonbinary evidence before counting. Round percentages only for presentation and accept Scout F1 rounded to one decimal place.

|Detector|Accuracy|Precision|Recall|F1|Alerts|
|---|---:|---:|---:|---:|---:|
|Quiet|90%|Undefined|0%|0%|0|
|Scout|95%|100%|50%|66.7%|1|
|Sweep|85%|40%|100%|57.1%|5|

The highest accuracy and F1 belong to Scout. Sweep finds both people within the stated budget. No single score establishes safety or the cost of a miss.

M5 uses absolute distance on a single feature and majority votes. Plot accuracy vertically from 0 to 100% and the number of training examples horizontally. The validation denominator stays 40, while the training denominator grows. Compare percentage points across sets. At full size the one-neighbour gap is 100% minus 70%, or 30 points. Seven neighbours scores 77/96 in training and 34/40 on validation. A small negative gap can occur by chance. A single correct prediction changes a 40-shot score by 2.5 points. That increment is not a confidence interval.

M6 centres each heat reading by subtracting an arithmetic mean. Eight eligible training values sum to 48, giving 48 ÷ 8 = 6. Adding four validation values totalling 36 gives 84 ÷ 12 = 7. A centred value at least zero predicts a fault. Both means yield [0, 1, 1, 1] on heat [5, 7, 10, 14]. Three predictions agree with [0, 1, 0, 1]. Equal validation accuracy therefore does not imply equal data provenance. Never reward a leak for improving a score.

M7 converts 30,000 cm to 300 m. Speed 5 on a 0–20 range becomes 0.25. Height 300 on a 100–500 range becomes (300 − 100) ÷ 400 = 0.5. Applying the fitted rule gives 2 + 4 × 0.25 + 8 × 0.5 = 7 kg. A zero range is undefined for min–max scaling. Never fit a new range on validation or silently clip out-of-range readings.

The four repaired estimates [7, 6, 9, 14] kg have signed errors [−1, 1, 1, −1] kg. MAE averages magnitudes and MSE averages squares. The baseline values are 1 kg and 1 kg². Changing only the final observation produces a −7 kg error. MAE becomes 10 ÷ 4 = 2.5 kg and MSE becomes 52 ÷ 4 = 13 kg². Compare each with its own baseline because they have different dimensions.

M8 subtracts shuffled accuracy from baseline accuracy in percentage points. Beacon drops of 60, 40, 40, 60 and 40 sum to 240. Dividing by five gives 48 points. Maximum minus minimum gives a 20-point range. These five repeats describe sensitivity to ordering on one validation panel. They do not measure sampling uncertainty.

M9 uses four equal-width intervals, left closed and right open except for the last endpoint 1. Plot each occupied bin at mean forecast and positive fraction. Empty bins have no coordinates. Validation gives (0.6, 0.7) and (0.9, 0.8). Windows 2 and 11 give ((0.6 − 1)² + (0.9 − 0)²) ÷ 2 = 0.485. Binary Brier averages squared differences across individual cases. A small score alone does not establish calibration.

M10 compares rough share (5/20 versus 15/20) and unsafe fraction among rough readings (4/5 versus 2/5). The partial score is 7/10, not 7/20. Full week 3 has 11/20 matches. With no labels a rate is undefined. All bars use 0–100%. One miss in twenty costs five percentage points. The alert compares the drop from 95% with an inclusive threshold.

M11 uses a prediction equal to its one weight. At weight 1 and target 3 the signed gap is −2. Squaring gives loss 4. Twice the gap gives slope −4 for this particular quadratic. At rate 0.25 the new weight is 1 − 0.25 × (−4) = 2. Verify slopes with a symmetric numerical difference. In network runs average squared misses separately for training and validation. Compare exact step values when graph scales differ.

M12 uses watt-hours throughout. The model adds 10 Wh, 2 Wh per kilometre and 4 Wh per pack. Under Mixed the means are 3 km and 1 pack. Flight A reconstructs as 20 − 2 + 4 = 22. Under Full loads it becomes 26 − 4 + 0 = 22. Averaging absolute contributions across the four audit flights under Mixed gives 4 Wh for distance and 1 Wh for cargo. Magnitudes discard the direction needed to reconstruct a prediction.

M13 counts 9/10 and 8/10 correct on the same inputs. Subtract the candidate percentage from baseline to obtain a 10 percentage point drop. The inclusive cap admits equality. This aggregate condition is necessary but insufficient when the release also requires a boundary assertion.

M14 checks 450 mm ÷ 10 = 45 cm against a 30 cm inclusive boundary. The arena uses signed errors 3, −3 and 6 with one result pending. The original reports 6/4 = 1.5. Magnitudes alone give 12/4 = 3. Correcting only the denominator gives 6/3 = 2. Together they give 12/3 = 4 minutes. No results means None, while an exact prediction contributes zero.

In Last Signal, divide genuine detections by genuine emergencies. A count of four hits for three emergencies gives 133.3% on the broken display, outside the possible range for recall. The corrected validation count is two of three. An unchanged fraction can mask different row errors. Inspect the paired outputs. An absent positive denominator makes recall undefined.
