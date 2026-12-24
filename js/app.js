// Get the save/load helpers from storage.js (the only file that uses localStorage)
import {
  loadFruits,
  saveFruits,
  loadBills,
  saveBills,
  getNextBillNumber,
} from "./storage.js";
// ALL math and input checks come from calc.js
import {
  lineTotal,
  checkQty,
  addQty,
  subtotal,
  checkDiscount,
  billTotal,
  isSameLocalDay,
  salesTotal,
  isValidBill,
} from "./calc.js";

// ---------- Settings ----------
// Change the shop name here. It is the only place it is written.
const SHOP_NAME = "My Fruit Shop";

// ---------- Show the shop name ----------
document.getElementById("shop-name").textContent = SHOP_NAME;
document.title = SHOP_NAME;

// ---------- Tab switching ----------
const tabButtons = document.querySelectorAll(".tab-button");
const tabSections = document.querySelectorAll(".tab-section");

// Show one tab (by its section id) and hide the others
function showTab(tabId) {
  // Show only the section whose id matches
  tabSections.forEach((section) => {
    section.hidden = section.id !== tabId;
  });

  // Highlight only the button that points to this section
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabId);
  });

  // Tell the CSS which tab is open (it changes the colours, fruits and tab-bar highlight)
  document.body.dataset.activeTab = tabId;

  // Reload the fruit buttons every time New Bill opens, so new fruits appear
  if (tabId === "tab-bill") renderBillFruits();

  // Reload the bills every time Sales opens (this only reads, it never touches the bill in progress)
  if (tabId === "tab-sales") renderSales();
}

// When a tab button is tapped, show its section
tabButtons.forEach((button) => {
  button.addEventListener("click", () => showTab(button.dataset.tab));
});

// =====================================================
// ---------- Fruits tab ----------
// =====================================================

// The form pieces and the list on the screen
const fruitForm = document.getElementById("fruit-form");
const nameInput = document.getElementById("fruit-name");
const priceInput = document.getElementById("fruit-price");
const unitSelect = document.getElementById("fruit-unit");
const submitButton = document.getElementById("fruit-submit");
const cancelButton = document.getElementById("fruit-cancel");
const errorBox = document.getElementById("fruit-error");
const fruitListEl = document.getElementById("fruit-list");

// All saved fruits, loaded once when the page opens
let fruits = loadFruits();

// id of the fruit being edited, or null when we are adding a new one
let editingId = null;

// Show a red message under the form (empty text clears it)
function showError(message) {
  errorBox.textContent = message;
}

// Draw the list of fruits, sorted A–Z
function renderFruits() {
  fruitListEl.textContent = ""; // clear the old list

  if (fruits.length === 0) {
    const note = document.createElement("li");
    note.className = "empty-note";
    note.textContent = "No fruits yet. Add your first one above.";
    fruitListEl.appendChild(note);
    return;
  }

  const sorted = [...fruits].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  );

  sorted.forEach((fruit) => {
    const item = document.createElement("li");

    // textContent (not innerHTML) so a fruit name can never run as code
    const label = document.createElement("div");
    label.textContent = `${fruit.name} — ₹${fruit.price} / ${fruit.unit}`;

    const actions = document.createElement("div");
    actions.className = "fruit-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "small-button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEdit(fruit.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "small-button danger";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteFruit(fruit.id));

    actions.append(editButton, deleteButton);
    item.append(label, actions);
    fruitListEl.appendChild(item);
  });
}

// Put the form back to "add a new fruit" mode
function resetForm() {
  editingId = null;
  fruitForm.reset();
  submitButton.textContent = "Add fruit";
  cancelButton.hidden = true;
  showError("");
}

// Fill the form with a fruit so it can be changed
function startEdit(id) {
  const fruit = fruits.find((f) => f.id === id);
  if (!fruit) return;
  editingId = id;
  nameInput.value = fruit.name;
  priceInput.value = fruit.price;
  unitSelect.value = fruit.unit;
  submitButton.textContent = "Save changes";
  cancelButton.hidden = false;
  showError("");
  nameInput.focus();
}

// Ask first, then remove the fruit
function deleteFruit(id) {
  const fruit = fruits.find((f) => f.id === id);
  if (!fruit) return;
  if (!confirm(`Delete ${fruit.name}?`)) return;
  if (!trySaveFruits(fruits.filter((f) => f.id !== id))) return;
  if (editingId === id) resetForm(); // we were editing this one
  renderFruits();
}

// Save a new list of fruits. Only when saving works do we use it as the current list.
// If the browser can't save (storage full or blocked), show a red message and keep the old list.
function trySaveFruits(newList) {
  try {
    saveFruits(newList);
  } catch (error) {
    showError("Could not save. Your browser storage may be full or blocked.");
    return false;
  }
  fruits = newList;
  return true;
}

// Add or save changes when the form is submitted
fruitForm.addEventListener("submit", (event) => {
  event.preventDefault(); // don't reload the page

  const name = nameInput.value.trim().replace(/\s+/g, " "); // ignore extra spaces
  const price = Number(priceInput.value);

  // --- Input checks ---
  if (name === "") {
    showError("Please enter a fruit name.");
    return;
  }
  // Empty input gives Number("") = 0, which is also rejected here
  if (priceInput.value.trim() === "" || !Number.isFinite(price) || price <= 0) {
    showError("Price must be a number greater than 0.");
    return;
  }
  // Same name (ignoring Apple/apple) is a duplicate, except the fruit being edited
  const duplicate = fruits.some(
    (f) => f.id !== editingId && f.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    showError(`"${name}" is already in your list.`);
    return;
  }

  // Build the new list first (the current list is not changed until saving works)
  let newList;
  if (editingId === null) {
    // New fruit. The id is the current time in milliseconds plus random text.
    newList = [
      ...fruits,
      {
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
        name,
        price,
        unit: unitSelect.value,
      },
    ];
  } else {
    newList = fruits.map((f) =>
      f.id === editingId ? { ...f, name, price, unit: unitSelect.value } : f
    );
  }

  if (!trySaveFruits(newList)) return; // the form stays as it is, so you can try again
  resetForm();
  renderFruits();
});

cancelButton.addEventListener("click", resetForm);

// Show the saved fruits when the page opens
renderFruits();

// =====================================================
// ---------- New Bill tab ----------
// =====================================================
const billFruitButtons = document.getElementById("bill-fruit-buttons");
const qtyForm = document.getElementById("qty-form");
const qtyFruitLabel = document.getElementById("qty-fruit-label");
const qtyInput = document.getElementById("bill-qty");
const qtyUnitEl = document.getElementById("qty-unit");
const qtyError = document.getElementById("qty-error");
const billLinesEl = document.getElementById("bill-lines");
const discountInput = document.getElementById("bill-discount");
const discountError = document.getElementById("discount-error");
const sumSubtotal = document.getElementById("sum-subtotal");
const sumDiscount = document.getElementById("sum-discount");
const sumTotal = document.getElementById("sum-total");
const clearBillButton = document.getElementById("clear-bill");
const saveBillButton = document.getElementById("save-bill");
const saveError = document.getElementById("save-error");
const billFormView = document.getElementById("bill-form");
const receiptView = document.getElementById("receipt-view");

// The bill so far: [{ name, price, unit, qty }]
let billItems = [];
// The fruit that was tapped (or null)
let selectedFruit = null;

// "piece" is shown as "pcs"
function unitLabel(unit) {
  return unit === "piece" ? "pcs" : unit;
}

// Draw the fruit buttons from the saved fruits
function renderBillFruits() {
  const saved = loadFruits().sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  );

  // If the selected fruit was deleted meanwhile, unselect it.
  // Otherwise use the fresh copy (its price may have changed).
  if (selectedFruit) {
    selectedFruit = saved.find((f) => f.id === selectedFruit.id) || null;
    if (!selectedFruit) qtyForm.hidden = true;
  }

  billFruitButtons.textContent = "";

  if (saved.length === 0) {
    const note = document.createElement("p");
    note.className = "empty-note";
    note.textContent = "Add fruits in the Fruits tab first.";
    billFruitButtons.appendChild(note);
    return;
  }

  saved.forEach((fruit) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fruit-pick";
    if (selectedFruit && selectedFruit.id === fruit.id) button.classList.add("selected");

    // textContent (not innerHTML) so names can never run as code
    button.textContent = fruit.name;
    const price = document.createElement("small");
    price.textContent = `₹${fruit.price} / ${fruit.unit}`;
    button.appendChild(price);

    button.addEventListener("click", () => selectFruit(fruit));
    billFruitButtons.appendChild(button);
  });
}

// A fruit was tapped: show the quantity box for it
function selectFruit(fruit) {
  selectedFruit = fruit;
  qtyFruitLabel.textContent = fruit.name;
  qtyUnitEl.textContent = unitLabel(fruit.unit);
  qtyInput.value = "";
  qtyError.textContent = "";
  qtyForm.hidden = false;
  renderBillFruits(); // highlights the selected button
  qtyInput.focus();
}

// Draw the bill lines and the totals
function renderBill() {
  billLinesEl.textContent = "";

  billItems.forEach((item, index) => {
    const row = document.createElement("li");

    const text = document.createElement("span");
    text.textContent =
      `${item.name}  ${item.qty} ${unitLabel(item.unit)} × ₹${item.price}` +
      ` = ₹${lineTotal(item.price, item.qty).toFixed(2)}`;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-button";
    remove.textContent = "✕";
    remove.setAttribute("aria-label", `Remove ${item.name}`);
    remove.addEventListener("click", () => {
      billItems.splice(index, 1);
      renderBill();
    });

    row.append(text, remove);
    billLinesEl.appendChild(row);
  });

  renderTotals();
}

// Update Subtotal, Discount and Total (called on every change)
function renderTotals() {
  saveError.textContent = ""; // the bill changed, so an old save message is out of date
  const sub = subtotal(billItems);
  sumSubtotal.textContent = `₹${sub.toFixed(2)}`;

  const problem = checkDiscount(discountInput.value, sub);
  discountError.textContent = problem || "";

  if (problem) {
    // Bad discount: show no total, so it must be fixed first
    sumDiscount.textContent = "—";
    sumTotal.textContent = "—";
    return;
  }

  const discountText = discountInput.value.trim() === "" ? "0" : discountInput.value;
  sumDiscount.textContent = `₹${Number(discountText).toFixed(2)}`;
  sumTotal.textContent = `₹${billTotal(sub, discountInput.value)}`;
}

// "Add to bill"
qtyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedFruit) return;

  const problem = checkQty(qtyInput.value, selectedFruit.unit);
  if (problem) {
    qtyError.textContent = problem;
    return;
  }
  const qty = Number(qtyInput.value);

  // Same fruit already on the bill? Add to that line (it keeps its first price).
  const existing = billItems.find(
    (item) => item.name === selectedFruit.name && item.unit === selectedFruit.unit
  );
  if (existing) {
    existing.qty = addQty(existing.qty, qty);
  } else {
    billItems.push({
      name: selectedFruit.name,
      price: selectedFruit.price,
      unit: selectedFruit.unit,
      qty,
    });
  }

  // Ready for the next fruit
  selectedFruit = null;
  qtyForm.hidden = true;
  qtyError.textContent = "";
  renderBillFruits();
  renderBill();
});

// Totals update immediately while typing the discount
discountInput.addEventListener("input", renderTotals);

// "Clear bill" asks first
clearBillButton.addEventListener("click", () => {
  if (!confirm("Clear the whole bill?")) return;
  resetBill();
});

// Empty the current bill
function resetBill() {
  billItems = [];
  discountInput.value = "";
  selectedFruit = null;
  qtyForm.hidden = true;
  qtyError.textContent = "";
  renderBillFruits();
  renderBill();
}

// =====================================================
// ---------- Save and receipt ----------
// =====================================================

// Indian date and time, e.g. 21/12/2026 and 10:45 am
function formatDate(date) {
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function formatTime(date) {
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

// Build a receipt for a saved bill. Used by BOTH the New Bill and Sales tabs.
function buildReceipt(bill) {
  // Copy the layout from the <template> in index.html
  const receipt = document.getElementById("receipt-template").content.firstElementChild.cloneNode(true);
  const part = (name) => receipt.querySelector(name);

  // textContent everywhere, so names can never run as code
  part(".r-shop").textContent = SHOP_NAME;
  part(".r-number").textContent = `Bill No. ${bill.number}`;
  const when = new Date(bill.date);
  part(".r-date").textContent = `${formatDate(when)}, ${formatTime(when)}`;

  const list = part(".r-lines");
  bill.items.forEach((item) => {
    const row = document.createElement("li");
    const name = document.createElement("div");
    name.textContent = item.name;
    const detail = document.createElement("div");
    detail.className = "receipt-detail";
    const qty = document.createElement("span");
    qty.textContent = `${item.qty} ${unitLabel(item.unit)} × ₹${item.price}`;
    const amount = document.createElement("span");
    amount.textContent = `₹${item.lineTotal.toFixed(2)}`;
    detail.append(qty, amount);
    row.append(name, detail);
    list.appendChild(row);
  });

  part(".r-subtotal").textContent = `₹${subtotal(bill.items).toFixed(2)}`;
  part(".r-discount").textContent = `₹${bill.discount.toFixed(2)}`;
  part(".r-total").textContent = `₹${bill.total}`;
  return receipt;
}

// Show the receipt on the New Bill tab, instead of the bill form
function showReceipt(bill) {
  document.getElementById("receipt-mount").replaceChildren(buildReceipt(bill));
  billFormView.hidden = true;
  receiptView.hidden = false;
  window.scrollTo(0, 0);
}

saveBillButton.addEventListener("click", () => {
  // Check first, so a blocked save does not use up a bill number

  // A fruit is selected and a quantity is typed, but "Add to bill" was not tapped:
  // saving now would silently leave that fruit out, so stop and say so.
  // (A selected fruit with an empty quantity is fine: nothing is waiting to be added.)
  if (selectedFruit && qtyInput.value.trim() !== "") {
    saveError.textContent =
      `${selectedFruit.name} ${qtyInput.value.trim()} ${unitLabel(selectedFruit.unit)} is not added yet. ` +
      "Tap Add to bill, or clear the quantity.";
    return;
  }
  if (billItems.length === 0) {
    saveError.textContent = "Add at least one fruit before saving.";
    return;
  }
  const sub = subtotal(billItems);
  if (checkDiscount(discountInput.value, sub)) {
    saveError.textContent = "Fix the discount before saving.";
    return;
  }

  // Build the bill with a temporary number and check it BEFORE using up a real bill number
  const draft = {
    number: 1,
    date: new Date().toISOString(),
    items: billItems.map((item) => ({
      name: item.name,
      price: item.price,
      unit: item.unit,
      qty: item.qty,
      lineTotal: lineTotal(item.price, item.qty),
    })),
    discount: Number(discountInput.value), // empty box becomes 0
    total: billTotal(sub, discountInput.value),
  };
  if (!isValidBill(draft)) {
    saveError.textContent = "This bill has an invalid amount, so it was not saved.";
    return;
  }

  let bill;
  try {
    bill = { ...draft, number: getNextBillNumber() };
    saveBills([...loadBills(), bill]);
  } catch (error) {
    // e.g. the browser's storage is full. Keep the bill on screen.
    saveError.textContent = "Could not save the bill. Please try again.";
    return;
  }

  resetBill();
  showReceipt(bill);
});

document.getElementById("print-bill").addEventListener("click", () => window.print());

document.getElementById("new-bill").addEventListener("click", () => {
  receiptView.hidden = true;
  billFormView.hidden = false;
  window.scrollTo(0, 0);
});

// =====================================================
// ---------- Sales tab ----------
// =====================================================
const salesOverview = document.getElementById("sales-overview");
const salesReceiptView = document.getElementById("sales-receipt-view");
const salesList = document.getElementById("sales-list");

// Read the saved bills and show today's summary and list.
// Only reads from storage. It never changes the saved bills or the bill in progress.
function renderSales() {
  const now = new Date();

  // Back to the list view (not an old receipt)
  salesReceiptView.hidden = true;
  salesOverview.hidden = false;

  // Today's bills only (compared in local time), newest first
  const todays = loadBills()
    .filter((bill) => bill && isSameLocalDay(bill.date, now))
    .sort((a, b) => new Date(b.date) - new Date(a.date) || b.number - a.number);

  document.getElementById("sales-date").textContent = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  document.getElementById("sales-count").textContent = todays.length;
  document.getElementById("sales-total").textContent = `₹${salesTotal(todays)}`;

  salesList.textContent = "";
  if (todays.length === 0) {
    const note = document.createElement("li");
    note.className = "empty-note";
    note.textContent = "No bills yet today.";
    salesList.appendChild(note);
    return;
  }

  todays.forEach((bill) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sales-row";
    button.textContent = `Bill ${bill.number} · ${formatTime(new Date(bill.date))} · ₹${bill.total}`;
    button.addEventListener("click", () => {
      document.getElementById("sales-receipt-mount").replaceChildren(buildReceipt(bill));
      salesOverview.hidden = true;
      salesReceiptView.hidden = false;
      window.scrollTo(0, 0);
    });
    item.appendChild(button);
    salesList.appendChild(item);
  });
}

document.getElementById("sales-print").addEventListener("click", () => window.print());
document.getElementById("sales-back").addEventListener("click", renderSales);

// When the app opens, start on "New Bill" (kept at the end so everything above is ready)
renderBill();
showTab("tab-bill");
