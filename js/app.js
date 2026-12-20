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
