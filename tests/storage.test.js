// Tests for js/storage.js, using a fake localStorage. Run with: npm test
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  loadFruits,
  saveFruits,
  loadBills,
  saveBills,
  getNextBillNumber,
} from "../js/storage.js";

// A small stand-in for the browser's localStorage
class FakeStorage {
  constructor() {
    this.data = new Map();
    this.failKey = null; // a key whose setItem should fail (like a full storage)
  }
  getItem(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }
  setItem(key, value) {
    if (key === this.failKey) throw new Error("storage full");
    this.data.set(key, String(value));
  }
}

let store;
beforeEach(() => {
  store = new FakeStorage();
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true, writable: true });
});

const FRUITS = "fruitBilling.fruits";
const BILLS = "fruitBilling.bills";
const BACKUP = "fruitBilling.billsBackup";
const COUNTER = "fruitBilling.lastBillNumber";

const fruit = (name) => ({ id: name, name, price: 10, unit: "kg" });
const bill = (number, total = 100) => ({
  number,
  date: "2026-12-21T10:00:00.000Z",
  items: [{ name: "Apple", price: 100, unit: "kg", qty: 1, lineTotal: 100 }],
  discount: 0,
  total,
});

// ---------- keys ----------
test("all keys start with fruitBilling.", () => {
  saveFruits([fruit("Apple")]);
  saveBills([bill(1)]);
  getNextBillNumber();
  assert.deepEqual([...store.data.keys()].sort(), [BILLS, FRUITS, COUNTER].sort());
});

// ---------- fruits ----------
test("loadFruits: nothing saved gives []", () => {
  assert.deepEqual(loadFruits(), []);
});

test("loadFruits: broken text or a non-list gives []", () => {
  store.setItem(FRUITS, "not json {{{");
  assert.deepEqual(loadFruits(), []);
  store.setItem(FRUITS, '{"a":1}');
  assert.deepEqual(loadFruits(), []);
});

test("loadFruits: skips damaged entries and keeps good ones", () => {
  store.setItem(FRUITS, JSON.stringify([null, 5, "x", { name: 5 }, fruit("Apple"), { ...fruit("Bad"), price: 0 }]));
  assert.deepEqual(loadFruits(), [fruit("Apple")]);
});

test("saveFruits then loadFruits gives the same fruits back", () => {
  saveFruits([fruit("Apple"), fruit("Banana")]);
  assert.deepEqual(loadFruits(), [fruit("Apple"), fruit("Banana")]);
});

test("saveFruits: throws when storage fails", () => {
  store.failKey = FRUITS;
  assert.throws(() => saveFruits([fruit("Apple")]));
});

// ---------- bills ----------
test("loadBills: nothing saved, broken text or a non-list gives []", () => {
  assert.deepEqual(loadBills(), []);
  store.setItem(BILLS, "oops");
  assert.deepEqual(loadBills(), []);
  store.setItem(BILLS, "{}");
  assert.deepEqual(loadBills(), []);
});

test("loadBills: skips only the damaged bills", () => {
  store.setItem(BILLS, JSON.stringify([bill(1), { ...bill(2), total: null }, { ...bill(3), items: null }, bill(4)]));
  assert.deepEqual(loadBills().map((b) => b.number), [1, 4]);
});

test("loadBills: a bill with total 0 is kept", () => {
  store.setItem(BILLS, JSON.stringify([bill(1, 0)]));
  assert.deepEqual(loadBills().map((b) => b.total), [0]);
});

// ---------- backup of damaged bills ----------
test("saveBills: no backup when everything is fine (including total 0)", () => {
  saveBills([bill(1, 0)]);
  saveBills([bill(1, 0), bill(2)]);
  assert.equal(store.getItem(BACKUP), null);
  assert.deepEqual(loadBills().map((b) => b.number), [1, 2]);
});

test("saveBills: nothing saved before means no backup", () => {
  saveBills([bill(1)]);
  assert.equal(store.getItem(BACKUP), null);
});

test("saveBills: backs up the original text when the whole text is broken", () => {
  store.setItem(BILLS, "broken text");
  saveBills([bill(1)]);
  assert.equal(store.getItem(BACKUP), "broken text");
  assert.deepEqual(loadBills().map((b) => b.number), [1]);
});

test("saveBills: backs up when ANY ONE bill is damaged", () => {
  const original = JSON.stringify([bill(1), { ...bill(2), total: "abc" }, bill(3)]);
  store.setItem(BILLS, original);
  saveBills([...loadBills(), bill(4)]); // what the app does: good bills plus the new one
  assert.equal(store.getItem(BACKUP), original);
  assert.deepEqual(loadBills().map((b) => b.number), [1, 3, 4]);
});

test("saveBills: never overwrites an existing backup", () => {
  store.setItem(BILLS, "first damage");
  saveBills([bill(1)]);
  store.setItem(BILLS, "second damage");
  saveBills([bill(2)]);
  assert.equal(store.getItem(BACKUP), "first damage");
});

test("saveBills: if the backup cannot be written, saving stops and the old data stays", () => {
  store.setItem(BILLS, "broken text");
  store.failKey = BACKUP;
  assert.throws(() => saveBills([bill(1)]));
  assert.equal(store.getItem(BILLS), "broken text");
});

// ---------- bill numbers ----------
test("getNextBillNumber: starts at 1 and never repeats", () => {
  assert.equal(getNextBillNumber(), 1);
  assert.equal(getNextBillNumber(), 2);
  assert.equal(getNextBillNumber(), 3);
  assert.equal(store.getItem(COUNTER), "3");
});

test("getNextBillNumber: damaged counter starts again from 1", () => {
  for (const bad of ["Infinity", "abc", "-5", "1.5", "1e300", "", "NaN"]) {
    store.setItem(COUNTER, bad);
    assert.equal(getNextBillNumber(), 1, `counter "${bad}"`);
  }
});

test("getNextBillNumber: never goes below a saved bill number, even a damaged bill", () => {
  store.setItem(COUNTER, "2");
  store.setItem(BILLS, JSON.stringify([bill(7), { ...bill(9), total: null }]));
  assert.equal(getNextBillNumber(), 10);
});

test("getNextBillNumber: a lost counter continues after the saved bills", () => {
  saveBills([bill(1), bill(2), bill(3)]);
  assert.equal(getNextBillNumber(), 4);
});
