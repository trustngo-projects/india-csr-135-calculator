// Is a company in India required to spend on CSR, and how much?
//
// Section 135 of the Companies Act, 2013. One calculation for two readers: a company working out
// whether it is covered, and a non-profit sizing up a company it hopes to approach. A company
// below all three thresholds has no CSR budget to allocate, and a non-profit that knows this
// before writing saves itself a letter. The three figures are in the company's filed financial
// statements.
//
// Deliberately narrow. It decides applicability and the 2% figure, which have been settled since
// the 2021 amendments, plus the committee proviso added in 2022. It does not compute penalties,
// does not rule on what counts as CSR expenditure, and does not handle set-off of excess
// spending. Those turn on facts this calculation cannot see.
//
// This is not legal advice. See README.md for sources and limits.

/** One crore in rupees. Thresholds are statutory figures and are kept here in full rupees. */
export const CRORE = 10_000_000;
/** Section 135(1): net worth of ₹500 crore or more. */
export const NET_WORTH_THRESHOLD = 500 * CRORE;
/** Section 135(1): turnover of ₹1,000 crore or more. */
export const TURNOVER_THRESHOLD = 1000 * CRORE;
/** Section 135(1): net profit of ₹5 crore or more in the immediately preceding financial year. */
export const NET_PROFIT_THRESHOLD = 5 * CRORE;
/**
 * Section 135(9): no CSR Committee is needed where the amount to be spent does not exceed ₹50
 * lakh. The 2022 amendment added a proviso: a committee IS required while any amount remains in
 * the Unspent CSR Account. This calculation cannot see that account, so it states the condition
 * rather than giving an unconditional exemption.
 */
export const COMMITTEE_EXEMPTION = 50 * 100_000;
/** Section 135(5): at least 2% of the average net profit of the three preceding years. */
export const CSR_RATE = 0.02;

/**
 * @typedef {Object} Figures
 * @property {string} netWorth  Net worth in ₹ crore, as typed. Blank means "not given", which is not zero.
 * @property {string} turnover  Turnover in ₹ crore, as typed.
 * @property {[string, string, string]} profits  Net profit (₹ crore) for each of the three
 *   immediately preceding financial years, most recent first. Losses are negative.
 */

/** @typedef {"netWorth" | "turnover" | "netProfit"} Trigger */

/**
 * @typedef {Object} Obligation
 * @property {boolean} covered  Whether section 135(1) applies.
 * @property {Trigger[]} triggers  Which limb(s) of section 135(1) apply. More than one can.
 * @property {number} amount  2% of the three-year average net profit, in rupees. Zero if the average is not positive.
 * @property {number} average  The average the 2% is taken on, in rupees.
 * @property {number} yearsCounted  Years that went into the average. A company younger than three years uses what it has.
 * @property {boolean} committeeRequired  Whether the amount exceeds the section 135(9) limit.
 * @property {string[]} notes  Plain-English notes on conditions the figures cannot settle.
 */

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/**
 * Formats rupees the way these figures are spoken: "₹1.5 crore" at or above a crore,
 * otherwise Indian digit grouping such as "₹50,00,000".
 * @param {number} amount
 * @returns {string}
 */
export function formatRupees(amount) {
  if (!Number.isFinite(amount)) return "";
  if (Math.abs(amount) >= CRORE) {
    const crore = amount / CRORE;
    const shown = Number.isInteger(crore) ? crore.toString() : crore.toFixed(2).replace(/\.?0+$/, "");
    return `₹${shown} crore`;
  }
  return inr.format(Math.round(amount));
}

/**
 * A typed figure in crore, as rupees. Blank, non-numeric or (unless allowed) negative input returns null.
 * @param {string} value
 * @param {{ allowNegative?: boolean }} [options]
 * @returns {number | null}
 */
function crore(value, { allowNegative = false } = {}) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return null;
  if (!allowNegative && n < 0) return null;
  return n * CRORE;
}

const UNSPENT_NOTE =
  "Anything left unspent has a deadline. On an ongoing project it goes to the company's Unspent CSR Account within 30 days of the year end, must be spent within the next three financial years, and whatever remains then goes to a Schedule VII fund within 30 days of the end of that third year. Unspent money that is not on an ongoing project goes to a Schedule VII fund within six months of the year end.";

/**
 * Decides whether section 135 applies and the minimum CSR amount.
 * Returns null until at least one of the three tests can be run.
 * @param {Figures} f
 * @returns {Obligation | null}
 */
export function assess(f) {
  const netWorth = crore(f.netWorth);
  const turnover = crore(f.turnover);
  // A loss year is a real answer and pulls the average down, so negatives are allowed here.
  const profits = f.profits.map((p) => crore(p, { allowNegative: true }));
  const lastYear = profits[0];

  if (netWorth === null && turnover === null && lastYear === null) return null;

  /** @type {Trigger[]} */
  const triggers = [];
  if (netWorth !== null && netWorth >= NET_WORTH_THRESHOLD) triggers.push("netWorth");
  if (turnover !== null && turnover >= TURNOVER_THRESHOLD) triggers.push("turnover");
  if (lastYear !== null && lastYear >= NET_PROFIT_THRESHOLD) triggers.push("netProfit");

  const given = /** @type {number[]} */ (profits.filter((p) => p !== null));
  const average = given.length ? given.reduce((a, b) => a + b, 0) / given.length : 0;
  // Section 135(5) says AT LEAST 2% of the average net profit: a floor, before any set-off of
  // excess spending or other adjustment. An average at or below nil leaves nothing to take 2% of.
  const amount = triggers.length && average > 0 ? average * CSR_RATE : 0;

  /** @type {string[]} */
  const notes = [];
  notes.push(
    "Net profit here is the figure computed under section 198, with the prescribed exclusions applied. Profit before tax in the published accounts is where the calculation starts, not where it ends, and on a borderline case the difference is what decides it.",
  );
  if (triggers.length && given.length > 0 && given.length < 3) {
    notes.push(
      `Averaged over the ${given.length === 1 ? "one year" : `${given.length} years`} given. A company that has not completed three financial years uses the years it has.`,
    );
  }
  if (triggers.length && average <= 0) {
    notes.push(
      "The average is not positive, so no fresh 2% obligation arises for this year. Reporting in the board report remains, as does anything already sitting unspent from earlier years. Applicability is tested again on each year's figures rather than settled once.",
    );
  }
  if (triggers.length && amount > 0 && amount <= COMMITTEE_EXEMPTION) {
    notes.push(
      "Below the committee threshold the board itself discharges the CSR Committee's functions — section 135(9) removes the committee, not the spending or the reporting. It is not unconditional: while any amount remains in the company's Unspent CSR Account, a committee is required whatever this figure says.",
    );
  }
  if (triggers.length) notes.push(UNSPENT_NOTE);
  if (!triggers.length) {
    notes.push(
      "Section 135 is tested afresh on each immediately preceding financial year, so a company below the thresholds this year can be caught the next.",
    );
  }

  return {
    covered: triggers.length > 0,
    triggers,
    amount,
    average,
    yearsCounted: given.length,
    committeeRequired: amount > COMMITTEE_EXEMPTION,
    notes,
  };
}

/** @type {Record<Trigger, string>} */
export const TRIGGER_TEXT = {
  netWorth: `a net worth of ${formatRupees(NET_WORTH_THRESHOLD)} or more`,
  turnover: `a turnover of ${formatRupees(TURNOVER_THRESHOLD)} or more`,
  netProfit: `a net profit of ${formatRupees(NET_PROFIT_THRESHOLD)} or more`,
};
