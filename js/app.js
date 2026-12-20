// Get the save/load helpers from storage.js (the only file that uses localStorage)
import { loadFruits, saveFruits } from "./storage.js";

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
}

// When a tab button is tapped, show its section
tabButtons.forEach((button) => {
  button.addEventListener("click", () => showTab(button.dataset.tab));
});

// When the app opens, start on "New Bill"
showTab("tab-bill");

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
  fruits = fruits.filter((f) => f.id !== id);
  saveFruits(fruits);
  if (editingId === id) resetForm(); // we were editing this one
  renderFruits();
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

  if (editingId === null) {
    // New fruit. The id is the current time in milliseconds plus random text.
    fruits.push({
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      name,
      price,
      unit: unitSelect.value,
    });
  } else {
    const fruit = fruits.find((f) => f.id === editingId);
    fruit.name = name;
    fruit.price = price;
    fruit.unit = unitSelect.value;
  }

  saveFruits(fruits);
  resetForm();
  renderFruits();
});

cancelButton.addEventListener("click", resetForm);

// Show the saved fruits when the page opens
renderFruits();
