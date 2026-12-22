// Tests for js/calc.js. Run with: npm test
// Dates depend on the computer's timezone. Fix it to India so the midnight test
// is meaningful on any computer (set before any date is created).
process.env.TZ = "Asia/Kolkata";

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lineTotal,
  checkQty,
  addQty,
  subtotal,
  checkDiscount,
  billTotal,
  isSameLocalDay,
  salesTotal,
  isValidFruit,
  isValidBill,
} from "../js/calc.js";

// ---------- lineTotal ----------
test("lineTotal: price × qty", () => {
  assert.equal(lineTotal(120, 1.5), 180);
  assert.equal(lineTotal(50, 3), 150);
});

test("lineTotal: rounds to 2 decimals", () => {
  assert.equal(lineTotal(33.33, 3), 99.99);
  assert.equal(lineTotal(10.1, 0.333), 3.36); // 3.3633 -> 3.36
  assert.equal(lineTotal(0.1, 3), 0.3); // not 0.30000000000000004
});

test("lineTotal: accepts text from input boxes", () => {
  assert.equal(lineTotal("120", "1.5"), 180);
});

// ---------- checkQty ----------
test("checkQty: valid kg and piece quantities", () => {
  assert.equal(checkQty(1.5, "kg"), null);
  assert.equal(checkQty("0.25", "kg"), null);
  assert.equal(checkQty(3, "piece"), null);
  assert.equal(checkQty("12", "piece"), null);
});

test("checkQty: rejects empty, zero, negative and non-numbers", () => {
  assert.equal(typeof checkQty("", "kg"), "string");
  assert.equal(typeof checkQty("   ", "kg"), "string");
  assert.equal(typeof checkQty(null, "kg"), "string");
  assert.equal(typeof checkQty(0, "kg"), "string");
  assert.equal(typeof checkQty(-2, "piece"), "string");
  assert.equal(typeof checkQty("abc", "kg"), "string");
  assert.equal(typeof checkQty(NaN, "kg"), "string");
  assert.equal(typeof checkQty(Infinity, "kg"), "string");
});

test("checkQty: piece must be a whole number", () => {
  assert.equal(typeof checkQty(1.5, "piece"), "string");
  assert.equal(typeof checkQty("2.5", "piece"), "string");
});

// ---------- addQty ----------
test("addQty: adds quantities without float noise", () => {
  assert.equal(addQty(1.5, 2), 3.5);
  assert.equal(addQty(0.1, 0.2), 0.3);
  assert.equal(addQty(2, 3), 5);
});

// ---------- subtotal ----------
test("subtotal: sums all line totals", () => {
  const items = [
    { price: 120, qty: 1.5 }, // 180
    { price: 40, qty: 3 }, // 120
  ];
  assert.equal(subtotal(items), 300);
});

test("subtotal: empty bill is 0", () => {
  assert.equal(subtotal([]), 0);
});

test("subtotal: no floating point noise", () => {
  const items = [
    { price: 0.1, qty: 1 },
    { price: 0.2, qty: 1 },
  ];
  assert.equal(subtotal(items), 0.3);
});

// ---------- checkDiscount ----------
test("checkDiscount: empty means 0 and is OK", () => {
  assert.equal(checkDiscount("", 100), null);
  assert.equal(checkDiscount("   ", 100), null);
  assert.equal(checkDiscount(null, 100), null);
  assert.equal(checkDiscount(undefined, 100), null);
});

test("checkDiscount: valid discounts", () => {
  assert.equal(checkDiscount(0, 100), null);
  assert.equal(checkDiscount("10.5", 100), null);
  assert.equal(checkDiscount(100, 100), null); // equal to subtotal is allowed
});

test("checkDiscount: rejects negative, too big and non-numbers", () => {
  assert.equal(typeof checkDiscount(-1, 100), "string");
  assert.equal(typeof checkDiscount(100.01, 100), "string");
  assert.equal(typeof checkDiscount("abc", 100), "string");
  assert.equal(typeof checkDiscount(5, 0), "string"); // empty bill, any discount > 0
});

// ---------- billTotal ----------
test("billTotal: subtotal minus discount", () => {
  assert.equal(billTotal(300, 50), 250);
  assert.equal(billTotal(300, ""), 300);
  assert.equal(billTotal(300, "20"), 280);
});

test("billTotal: rounds to the nearest rupee", () => {
  assert.equal(billTotal(100.4, 0), 100);
  assert.equal(billTotal(100.5, 0), 101);
  assert.equal(billTotal(100.49, 0), 100);
  assert.equal(billTotal(180.75, 10), 171); // 170.75 -> 171
});

test("billTotal: full discount gives 0", () => {
  assert.equal(billTotal(100, 100), 0);
});

// ---------- isSameLocalDay ----------
test("timezone is India for these tests (UTC+5:30)", () => {
  // 00:05 local on 21 Dec is 18:35 UTC on 20 Dec
  assert.equal(new Date(2026, 11, 21, 0, 5).toISOString(), "2026-12-20T18:35:00.000Z");
});

test("isSameLocalDay: two times on the same day", () => {
  assert.equal(isSameLocalDay(new Date(2026, 11, 21, 9, 0), new Date(2026, 11, 21, 18, 30)), true);
});

test("isSameLocalDay: bill made just after midnight local time counts as today", () => {
  const bill = { date: new Date(2026, 11, 21, 0, 5).toISOString() }; // saved as "2026-12-20T18:35..."
  const now = new Date(2026, 11, 21, 15, 0);
  assert.ok(bill.date.startsWith("2026-12-20")); // the UTC text shows the 20th
  assert.equal(isSameLocalDay(bill.date, now), true); // but locally it is the 21st
});

test("isSameLocalDay: just before midnight is the previous day", () => {
  const lateNight = new Date(2026, 11, 20, 23, 55);
  const afterMidnight = new Date(2026, 11, 21, 0, 5);
  assert.equal(isSameLocalDay(lateNight, afterMidnight), false);
});

test("isSameLocalDay: same day number in another month or year is different", () => {
  assert.equal(isSameLocalDay(new Date(2026, 11, 21), new Date(2026, 10, 21)), false);
  assert.equal(isSameLocalDay(new Date(2026, 11, 21), new Date(2025, 11, 21)), false);
});

test("isSameLocalDay: invalid date is not the same day", () => {
  assert.equal(isSameLocalDay("not a date", new Date()), false);
  assert.equal(isSameLocalDay(undefined, new Date()), false);
});

// ---------- salesTotal ----------
test("salesTotal: adds up bill totals", () => {
  assert.equal(salesTotal([{ total: 210 }, { total: 90 }, { total: 1 }]), 301);
});

test("salesTotal: no bills is 0", () => {
  assert.equal(salesTotal([]), 0);
});

// ---------- isValidFruit ----------
const goodFruit = { id: "1", name: "Apple", price: 120, unit: "kg" };

test("isValidFruit: a good fruit", () => {
  assert.equal(isValidFruit(goodFruit), true);
  assert.equal(isValidFruit({ ...goodFruit, price: 0.5, unit: "piece" }), true);
});

test("isValidFruit: rejects damaged fruits", () => {
  assert.equal(isValidFruit(null), false);
  assert.equal(isValidFruit(5), false);
  assert.equal(isValidFruit("x"), false);
  assert.equal(isValidFruit({}), false);
  assert.equal(isValidFruit({ ...goodFruit, id: undefined }), false);
  assert.equal(isValidFruit({ ...goodFruit, name: 5 }), false);
  assert.equal(isValidFruit({ ...goodFruit, name: "   " }), false);
  assert.equal(isValidFruit({ ...goodFruit, price: "x" }), false);
  assert.equal(isValidFruit({ ...goodFruit, price: "120" }), false);
  assert.equal(isValidFruit({ ...goodFruit, price: 0 }), false);
  assert.equal(isValidFruit({ ...goodFruit, price: -1 }), false);
  assert.equal(isValidFruit({ ...goodFruit, price: NaN }), false);
  assert.equal(isValidFruit({ ...goodFruit, price: Infinity }), false);
  assert.equal(isValidFruit({ ...goodFruit, unit: "box" }), false);
});

// ---------- isValidBill ----------
const goodBill = {
  number: 5,
  date: "2026-12-21T18:35:00.000Z",
  items: [{ name: "Apple", price: 120, unit: "kg", qty: 1.5, lineTotal: 180 }],
  discount: 10,
  total: 170,
};

test("isValidBill: a good bill", () => {
  assert.equal(isValidBill(goodBill), true);
});

test("isValidBill: a total of 0 is valid", () => {
  assert.equal(isValidBill({ ...goodBill, discount: 180, total: 0 }), true);
});

test("isValidBill: rejects damaged bills", () => {
  assert.equal(isValidBill(null), false);
  assert.equal(isValidBill("bill"), false);
  assert.equal(isValidBill({ ...goodBill, number: 0 }), false);
  assert.equal(isValidBill({ ...goodBill, number: 1.5 }), false);
  assert.equal(isValidBill({ ...goodBill, number: Infinity }), false);
  assert.equal(isValidBill({ ...goodBill, number: "5" }), false);
  assert.equal(isValidBill({ ...goodBill, date: "not a date" }), false);
  assert.equal(isValidBill({ ...goodBill, date: undefined }), false);
  assert.equal(isValidBill({ ...goodBill, total: null }), false); // NaN is saved as null
  assert.equal(isValidBill({ ...goodBill, total: "abc" }), false);
  assert.equal(isValidBill({ ...goodBill, total: -1 }), false);
  assert.equal(isValidBill({ ...goodBill, discount: -1 }), false);
  assert.equal(isValidBill({ ...goodBill, items: null }), false);
  assert.equal(isValidBill({ ...goodBill, items: [] }), false);
  assert.equal(isValidBill({ ...goodBill, items: [null] }), false);
  assert.equal(isValidBill({ ...goodBill, items: [{ ...goodBill.items[0], qty: 0 }] }), false);
  assert.equal(isValidBill({ ...goodBill, items: [{ ...goodBill.items[0], price: "x" }] }), false);
  assert.equal(isValidBill({ ...goodBill, items: [{ ...goodBill.items[0], lineTotal: null }] }), false);
  assert.equal(isValidBill({ ...goodBill, items: [{ ...goodBill.items[0], unit: "box" }] }), false);
});
