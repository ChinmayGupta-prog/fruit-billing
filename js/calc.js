// calc.js — math and input checks ONLY. No screen code here.
// Inputs may be numbers or the raw text from an input box (e.g. "1.5" or "").

// Round to 2 decimals (paise). Adding a tiny amount first fixes cases like 1.005.
function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Is this input empty? (empty text, only spaces, null or undefined)
function isEmpty(value) {
  return value === null || value === undefined || String(value).trim() === "";
}

// price × qty, rounded to 2 decimals
export function lineTotal(price, qty) {
  return round2(Number(price) * Number(qty));
}

// Returns an error message, or null if the quantity is OK.
export function checkQty(qty, unit) {
  if (isEmpty(qty)) return "Please enter a quantity.";
  const number = Number(qty);
  if (!Number.isFinite(number)) return "Quantity must be a number.";
  if (number <= 0) return "Quantity must be greater than 0.";
  if (unit === "piece" && !Number.isInteger(number)) {
    return "Pieces must be a whole number (like 1, 2, 3).";
  }
  return null;
}

// Add two quantities (used when the same fruit is added again).
// Rounded so 0.1 + 0.2 gives 0.3, not 0.30000000000000004.
export function addQty(a, b) {
  return Math.round((Number(a) + Number(b)) * 1000) / 1000;
}

// Sum of all line totals. Each item needs price and qty.
export function subtotal(items) {
  let sum = 0;
  for (const item of items) {
    sum += lineTotal(item.price, item.qty);
  }
  return round2(sum);
}

// Returns an error message, or null if the discount is OK. Empty means 0.
export function checkDiscount(discount, subtotalAmount) {
  if (isEmpty(discount)) return null;
  const number = Number(discount);
  if (!Number.isFinite(number)) return "Discount must be a number.";
  if (number < 0) return "Discount cannot be negative.";
  if (number > subtotalAmount) return "Discount cannot be more than the subtotal.";
  return null;
}

// Final total: subtotal minus discount, rounded to the nearest rupee.
// Empty discount means 0.
export function billTotal(subtotalAmount, discount) {
  const discountNumber = isEmpty(discount) ? 0 : Number(discount);
  return Math.round(subtotalAmount - discountNumber);
}

// Are two dates on the same calendar day in the phone's LOCAL time?
// Bills store dates as UTC text, which can show a different day than the local
// one (e.g. 00:05 in India is still "yesterday" in UTC). So we never compare
// that text. We turn each into a Date and compare its local year, month and day.
export function isSameLocalDay(dateA, dateB) {
  const a = new Date(dateA);
  const b = new Date(dateB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  ); // an invalid date gives NaN, which is never equal, so the answer is false
}

// Sum of the totals of a list of bills
export function salesTotal(bills) {
  let sum = 0;
  for (const bill of bills) {
    sum += Number(bill.total);
  }
  return round2(sum);
}

// ---------- Checks for saved data (used when loading from storage) ----------

const isText = (value) => typeof value === "string" && value.trim() !== "";
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const isUnit = (value) => value === "kg" || value === "piece";

// Is this a good saved fruit: { id, name, price, unit }?
export function isValidFruit(fruit) {
  return (
    typeof fruit === "object" &&
    fruit !== null &&
    isText(fruit.id) &&
    isText(fruit.name) &&
    isNumber(fruit.price) &&
    fruit.price > 0 &&
    isUnit(fruit.unit)
  );
}

// Is this a good bill: { number, date, items, discount, total }?
// A total of 0 is fine (a 100% discount). NaN, text and negatives are not.
export function isValidBill(bill) {
  if (typeof bill !== "object" || bill === null) return false;
  if (!Number.isSafeInteger(bill.number) || bill.number < 1) return false;
  if (typeof bill.date !== "string" || Number.isNaN(new Date(bill.date).getTime())) return false;
  if (!isNumber(bill.discount) || bill.discount < 0) return false;
  if (!isNumber(bill.total) || bill.total < 0) return false;
  if (!Array.isArray(bill.items) || bill.items.length === 0) return false;
  return bill.items.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      isText(item.name) &&
      isNumber(item.price) &&
      item.price > 0 &&
      isUnit(item.unit) &&
      isNumber(item.qty) &&
      item.qty > 0 &&
      isNumber(item.lineTotal) &&
      item.lineTotal >= 0
  );
}
