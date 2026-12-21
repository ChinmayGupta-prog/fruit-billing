// storage.js — the ONLY file that reads/writes localStorage.

const FRUITS_KEY = "fruits";

// Get the saved fruits. Returns [] if nothing is saved or the data is broken.
export function loadFruits() {
  try {
    const text = localStorage.getItem(FRUITS_KEY);
    if (text === null) return []; // nothing saved yet
    const data = JSON.parse(text); // turn the saved text back into a list
    return Array.isArray(data) ? data : []; // must be a list
  } catch (error) {
    return []; // broken data (or storage blocked): start empty
  }
}

// Save the whole list of fruits (as text, because localStorage only stores text).
export function saveFruits(fruits) {
  localStorage.setItem(FRUITS_KEY, JSON.stringify(fruits));
}

const BILLS_KEY = "bills";
const LAST_NUMBER_KEY = "lastBillNumber";

// Get the saved bills. Returns [] if nothing is saved or the data is broken.
export function loadBills() {
  try {
    const data = JSON.parse(localStorage.getItem(BILLS_KEY)); // null if nothing saved
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

// Save the whole list of bills.
export function saveBills(bills) {
  localStorage.setItem(BILLS_KEY, JSON.stringify(bills));
}

// Give out the next bill number and remember it, so it is never used again.
export function getNextBillNumber() {
  // Number(null) is 0, and "|| 0" turns damaged text into 0 too
  let last = Number(localStorage.getItem(LAST_NUMBER_KEY)) || 0;

  // Safety net: never go below a number already on a saved bill
  for (const bill of loadBills()) {
    if (bill && bill.number > last) last = bill.number;
  }

  const next = last + 1;
  localStorage.setItem(LAST_NUMBER_KEY, String(next));
  return next;
}
