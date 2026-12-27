"""What each pair looks like once both labels are read. Read by hand on 2026-12-27, one pass."""
import json
import pandas as pd

SAME, NEAR, MARKS, WIDER, WRONG, OPEN = 'same', 'within 1 mm', 'line, side or ink differs', '2 mm apart', 'records mislead', 'label unclear'
read = {
    SAME: [6, 10, 11],
    NEAR: [16, 21, 25, 26, 27, 29, 30, 32, 43, 47],
    MARKS: [1, 2, 3, 4, 5, 7, 9, 12, 13, 17, 18, 28, 31, 33, 34, 35, 36, 37, 40, 41, 42, 44, 46],
    WIDER: [48, 49, 50, 51, 53, 54, 56, 57, 58, 60, 62, 64, 65, 66, 67],
    WRONG: [0, 8, 14, 15, 20, 23, 24, 38, 39, 45, 52, 55, 59, 61, 63],
    OPEN: [19, 22],
}
why = {
    0: 'one M is a boxed logo', 14: 'one M is a boxed logo', 20: 'one M is a boxed logo', 55: 'one M is a boxed logo',
    8: 'yellow and peach on the labels', 15: 'one is beige and stamped PL', 52: 'one is beige and stamped PL',
    23: 'one has a logo on the back', 24: 'one has a logo on the back', 61: 'one has a logo on the back',
    38: 'one also carries a 20', 39: 'beige and peach on the labels', 45: 'one is dark yellow to brownish orange',
    59: 'one cap is light green', 63: 'peach and pink on the labels',
    19: 'one label never describes the tablet', 22: 'one label never describes the back',
}
pairs = json.load(open('data/raw/pairs.json'))
tier = {i: k for k, v in read.items() for i in v}
assert sorted(tier) == list(range(len(pairs)))

keep = ['stamp', 'color', 'shape', 'gap'] + [s + '_' + f for s in 'ab' for f in ('dose', 'rel', 'maker', 'mm', 'setid', 'date', 'rx')]
d = pd.DataFrame([{'verdict': tier[i], 'why': why.get(i, '')} | {k: p[k] for k in keep} for i, p in enumerate(pairs)])
d.to_csv('data/shared-stamps.csv', index=False)
print(d.verdict.value_counts().to_string())
