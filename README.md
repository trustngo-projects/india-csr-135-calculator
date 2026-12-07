# India CSR section 135 calculator

A small, dependency-free JavaScript library that answers two questions for any company in India:

1. **Does it have to spend on Corporate Social Responsibility (CSR)?** This is section 135(1) of the Companies Act, 2013.
2. **If so, what is the minimum amount?** Under section 135(5), it is at least 2% of the average net profit of the three preceding financial years.

It is built for two kinds of users:

- **Non-profits and community groups**, who can check whether a company has a CSR budget at all before writing to it.
- **Companies, accountants and students**, who need a quick, transparent check of the thresholds and the 2% figure.

The same logic runs the free "Does this company have to spend on CSR?" tool on impactoryhub.com. It is released here so anyone can use, check, translate or build on it.

> **Not legal advice.** The calculation follows the Act and the Companies (CSR Policy) Rules, 2014, as amended up to 2022. Real cases turn on the section 198 net-profit figure and on facts this code cannot see. Confirm with a qualified professional before acting.

## What it decides

| Test | Rule | Source |
|---|---|---|
| Net worth | ₹500 crore or more | s.135(1) |
| Turnover | ₹1,000 crore or more | s.135(1) |
| Net profit | ₹5 crore or more in the immediately preceding financial year | s.135(1), as amended 2021 |
| Minimum spend | At least 2% of the average net profit of the three immediately preceding financial years. A company under three years old averages the years it has. | s.135(5) and its proviso |
| CSR Committee | Not needed if the amount does not exceed ₹50 lakh, **unless** money remains in the Unspent CSR Account | s.135(9), with the 2022 proviso |
| Unspent money | Deadlines for transfers to the Unspent CSR Account or a Schedule VII fund | s.135(5) proviso and s.135(6) |

Meeting **any one** of the three tests is enough.

**What it does not do:** compute penalties, decide whether an activity counts as CSR under Schedule VII, or apply set-off of excess spending from earlier years.

## Use

No install or build step is needed. It runs in any modern browser and in Node.js 18 or later.

```js
import { assess, formatRupees, TRIGGER_TEXT } from "./src/csr135.js";

// Figures in ₹ crore, as strings, as a user would type them.
// Profits are for the last three financial years, most recent first. Losses are negative.
const result = assess({
  netWorth: "40",
  turnover: "120",
  profits: ["30", "20", "10"],
});

result.covered;            // true
result.triggers;           // ["netProfit"]
formatRupees(result.amount); // "₹40,00,000"  (2% of a ₹20 crore average)
result.committeeRequired;  // false
result.notes;              // plain-English conditions to check
```

`assess()` returns `null` until at least one test can be run. Blank fields mean "not given", which is not the same as zero. Text that isn't a number is ignored rather than read as zero.

### Demo page

Open `demo/index.html` in a browser. It is a single static page with no tracking and no network calls. The browser may need the page served over a local web server (for example `npx serve .`), because browsers block ES modules on `file://` pages.

## Tests

```sh
node --test
```

The suite has 18 tests. They cover each threshold boundary ("or more", not "more than"), loss years, companies under three years old, the ₹50 lakh committee line, and the wording of the conditional notes.

## Sources

- Companies Act, 2013, section 135, as amended by the Companies (Amendment) Act, 2019 and 2020 (in force from 22 January 2021).
- Companies (Corporate Social Responsibility Policy) Amendment Rules, 2021 and 2022.
- Companies Act, 2013, section 198 (calculation of net profit).

The full texts are published by the Ministry of Corporate Affairs, Government of India.

## Languages

The notes are in English. Hindi translations are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Privacy

The library collects, stores and sends nothing. All figures stay on the user's device. See [PRIVACY.md](PRIVACY.md).

## Licence

[MIT](LICENSE) © 2026 Trustngo Projects and Innovations, a Section 8 company in Delhi, India.
