// storage.js — the ONLY file that reads/writes localStorage.
// Anything read from storage is checked first, because stored text can be
// damaged (edited by hand, or written by an older version).

import { isValidFruit, isValidBill } from "./calc.js";

// Every key starts with this, so other apps on the same website can't clash with ours.
const PREFIX = "fruitBilling.";
const FRUITS_KEY = PREFIX + "fruits";
const BILLS_KEY = PREFIX + "bills";
const BILLS_BACKUP_KEY = PREFIX + "billsBackup";
const LAST_NUMBER_KEY = PREFIX + "lastBillNumber";

// Read a saved list as it is, with no checks. Returns [] if nothing is saved
// or the text is not a list.
function readList(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key)); // null if nothing saved
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return []; // broken text (or storage blocked)
  }
}

// ---------- Fruits ----------

// Get the saved fruits. Damaged entries are skipped. Returns [] if nothing is saved.
export function loadFruits() {
  return readList(FRUITS_KEY).filter(isValidFruit);
}

// Save the whole list of fruits (as text, because localStorage only stores text).
// Throws if the browser can't save (storage full or blocked).
export function saveFruits(fruits) {
  localStorage.setItem(FRUITS_KEY, JSON.stringify(fruits));
}

// ---------- Bills ----------

// Get the saved bills. Damaged bills are skipped (but not erased yet).
export function loadBills() {
  return readList(BILLS_KEY).filter(isValidBill);
}

// Is the saved bills text damaged: not readable, not a list, or ANY bill bad?
function savedBillsAreDamaged(text) {
  try {
    const data = JSON.parse(text);
    return !Array.isArray(data) || !data.every(isValidBill);
  } catch (error) {
    return true;
  }
}

// Save the whole list of bills.
// If the old saved text has any damage, a copy of it is kept first, so saving can't
// destroy it. The first backup is kept: an existing backup is never overwritten.
// Throws if the browser can't save, and then the old data is left as it was.
export function saveBills(bills) {
  const oldText = localStorage.getItem(BILLS_KEY);
  if (
    oldText !== null &&
    savedBillsAreDamaged(oldText) &&
    localStorage.getItem(BILLS_BACKUP_KEY) === null
  ) {
    localStorage.setItem(BILLS_BACKUP_KEY, oldText); // if this fails, we stop here
  }
  localStorage.setItem(BILLS_KEY, JSON.stringify(bills));
}

// Give out the next bill number and remember it, so it is never used again.
export function getNextBillNumber() {
  // The saved counter is trusted only if it is a whole number (not "abc", "Infinity", -5, 1.5)
  const saved = Number(localStorage.getItem(LAST_NUMBER_KEY));
  let last = Number.isSafeInteger(saved) && saved > 0 ? saved : 0;

  // Safety net: never go below a number on any saved bill, even a damaged one
  for (const bill of readList(BILLS_KEY)) {
    const number = bill && bill.number;
    if (Number.isSafeInteger(number) && number > last) last = number;
  }

  const next = last + 1;
  localStorage.setItem(LAST_NUMBER_KEY, String(next));
  return next;
}
