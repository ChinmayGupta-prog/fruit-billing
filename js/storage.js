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
