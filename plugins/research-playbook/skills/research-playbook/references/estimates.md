# Estimates and calculations

Use this when the answer is a number: a cost, a price, a size, a duration.

## Build the calculation

1. **Find the drivers.** Name what makes the number go up, such as orders, users, or square meters. If two drivers move independently, keep them apart. A single average hides the smaller one.
2. **Cost one event of each kind,** then multiply by its volume. Example: a delivery service costs one delivery, one return, and one support call, and counts each separately.
3. **Give every assumption three values:** low, base, and high, with where each came from.
4. **Put it in a script,** with inputs at the top and units in the names or comments. The person can then rerun it when real data arrives.

## Give a range

- Move all assumptions together in a simulation, and report the 10th, 50th, and 90th percentiles or the mean. Say which one each figure is.
- Check that the base case falls inside the bulk of the simulated results. If nearly every run lands on one side of it, review how the inputs are drawn.
- If assumptions could rise together in reality, say the true range is wider than the simulated one.
- Also calculate the case where every assumption goes wrong at once, and say what would limit the damage.
- Skip the simulation when two or three scenarios answer the question.

## Find what matters

Change one assumption at a time from low to high and sort by effect. The top of that list tells the person what to measure first. Do not spend time refining inputs at the bottom.

## Choose the figure to act on

Use the expected value to plan. Use a high percentile to set a price or a budget, because being wrong on the low side costs more. State which one the recommendation uses.

## Verify

- Work one example by hand and show it.
- Feed the method the inputs of an earlier estimate and confirm it gives the same result. If the new answer differs from the old one, explain which inputs caused it.
- Compare with an outside figure in the same unit. A result that takes up most of the customer's total budget is a finding, not a footnote.
- Keep currency, taxes, period, and exchange rate date explicit.
