// Section 135 applicability and the 2% figure. A wrong answer either way is costly: telling a
// company it is not covered invites a penalty, and telling a non-profit a company has no CSR
// budget sends it away from a funder it could have written to.
// Run: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { assess, formatRupees, CRORE, COMMITTEE_EXEMPTION } from "../src/csr135.js";


const blank = { netWorth: "", turnover: "", profits: ["", "", ""] };
const small = { netWorth: "40", turnover: "120", profits: ["2", "1.5", "1"] };

test("nothing typed yet returns nothing rather than a verdict", () => {
  assert.equal(assess(blank), null);
  assert.equal(assess({ ...blank, profits: ["", "", ""] }), null);
});

test("a company under all three thresholds is not caught", () => {
  const r = assess(small);
  assert.equal(r.covered, false);
  assert.deepEqual(r.triggers, []);
  assert.equal(r.amount, 0);
});

test("any one limb is enough: net profit alone catches a small company", () => {
  const r = assess({ ...small, profits: ["6", "1.5", "1"] });
  assert.equal(r.covered, true);
  assert.deepEqual(r.triggers, ["netProfit"]);
});

test("the thresholds are 'or more', not 'more than'", () => {
  assert.deepEqual(assess({ ...small, netWorth: "500" }).triggers, ["netWorth"]);
  assert.deepEqual(assess({ ...small, turnover: "1000" }).triggers, ["turnover"]);
  assert.deepEqual(assess({ ...small, profits: ["5", "1", "1"] }).triggers, ["netProfit"]);
  assert.equal(assess({ ...small, netWorth: "499.99" }).covered, false);
});

test("more than one limb can apply, and all are named", () => {
  const r = assess({ netWorth: "600", turnover: "1200", profits: ["50", "40", "30"] });
  assert.deepEqual(r.triggers, ["netWorth", "turnover", "netProfit"]);
});

test("the amount is 2% of the three-year average, not of the last year", () => {
  const r = assess({ ...small, profits: ["30", "20", "10"] });
  // Average 20 crore, 2% of which is 40 lakh.
  assert.equal(r.average, 20 * CRORE);
  assert.equal(r.amount, 0.02 * 20 * CRORE);
  assert.equal(r.amount, 40 * 100000);
});

test("a loss year pulls the average down rather than being ignored", () => {
  const r = assess({ ...small, profits: ["30", "-30", "30"] });
  assert.equal(r.average, 10 * CRORE);
  assert.equal(r.yearsCounted, 3);
});

test("a company younger than three years averages over the years it has", () => {
  const r = assess({ ...small, profits: ["30", "10", ""] });
  assert.equal(r.yearsCounted, 2);
  assert.equal(r.average, 20 * CRORE);
});

test("an average at or below nil leaves nothing to spend, but the company is still caught", () => {
  const r = assess({ netWorth: "600", turnover: "10", profits: ["-10", "-10", "-10"] });
  assert.equal(r.covered, true);
  assert.equal(r.amount, 0);
  assert.ok(r.notes.some((n) => /no fresh 2% obligation/.test(n)));
});

test("the CSR committee threshold is 'does not exceed' fifty lakh", () => {
  // 2% of an average of 25 crore is exactly 50 lakh: at the line, no committee.
  const at = assess({ ...small, profits: ["25", "25", "25"] });
  assert.equal(at.amount, COMMITTEE_EXEMPTION);
  assert.equal(at.committeeRequired, false);
  const over = assess({ ...small, profits: ["25.1", "25.1", "25.1"] });
  assert.equal(over.committeeRequired, true);
});

test("a company not caught is told the test is run again each year", () => {
  assert.ok(assess(small).notes.some((n) => /tested afresh/.test(n)));
});

test("nonsense in a field is ignored rather than read as zero", () => {
  assert.equal(assess({ ...blank, netWorth: "about five hundred" }), null);
  assert.equal(assess({ ...small, netWorth: "n/a" }).covered, false);
});

test("money reads the way these figures are spoken", () => {
  assert.equal(formatRupees(500 * CRORE), "₹500 crore");
  assert.equal(formatRupees(1.5 * CRORE), "₹1.5 crore");
  assert.equal(formatRupees(COMMITTEE_EXEMPTION), "₹50,00,000");
});

// Corrections from the 20 November 2026 review.

test("a covered company is given the statutory deadlines for anything unspent", () => {
  const r = assess({ ...small, profits: ["30", "20", "10"] });
  const unspent = r.notes.find((n) => /Anything left unspent has a deadline/.test(n));
  assert.ok(unspent, "the unspent deadlines are statutory, not optional detail");
  assert.match(unspent, /within 30 days of the year end/);
  assert.match(unspent, /next three financial years/);
  assert.match(unspent, /within six months of the year end/);
});

test("the committee exemption is stated as conditional, not absolute", () => {
  // 2% of a ₹10 crore average is ₹20 lakh, under the line.
  const r = assess({ ...small, profits: ["10", "10", "10"] });
  assert.equal(r.committeeRequired, false);
  const note = r.notes.find((n) => /section 135\(9\)/.test(n));
  assert.match(note, /not unconditional/);
  assert.match(note, /Unspent CSR Account/);
});

test("a company not caught is not told the unspent rules, which are not its problem", () => {
  assert.ok(!assess(small).notes.some((n) => /Anything left unspent has a deadline/.test(n)));
});

test("a nil average is a year without a fresh obligation, not a company let off", () => {
  const r = assess({ netWorth: "600", turnover: "10", profits: ["-10", "-10", "-10"] });
  const note = r.notes.find((n) => /no fresh 2% obligation/.test(n));
  assert.ok(note);
  assert.match(note, /already sitting unspent from earlier years/);
  assert.match(note, /tested again on each year's figures/);
});

test("section 198 is the calculation, not a renaming of profit before tax", () => {
  const note = assess(small).notes.find((n) => /section 198/.test(n));
  assert.match(note, /where the calculation starts, not where it ends/);
});
