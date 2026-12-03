import { auth, onValue, set, userRef, saveTransaction, onAuthStateChanged } from "./import.js";
import { updateUI, applyBudget } from "./script.js";

/**
 * Dashboard data layer.
 *  - Login / register, modal, logout, redirects and the email display live in auth.js
 *  - Charts, table, summary and budget alerts live in script.js
 *  - This file connects the signed-in user to their own data in Firebase
 */

let currentUser = null;
let unsubscribers = [];

/**
 * React to Auth State (start / stop the user's data listeners)
 */
onAuthStateChanged(auth, (user) => {
  currentUser = user;
  const banner = document.getElementById('app-install-banner');

  stopListening();

  if (user) {
    if (banner) banner.classList.remove('hidden'); // Show app download CTA
    listenToFirebase(user.uid);
  } else {
    if (banner) banner.classList.add('hidden');
  }
});

/**
 * Detach any active listeners (avoids duplicates and errors after logout)
 */
function stopListening() {
  unsubscribers.forEach((unsubscribe) => unsubscribe());
  unsubscribers = [];
}

/**
 * Isolated Realtime Firebase Observers (user-specific paths)
 */
function listenToFirebase(uid) {
  // Watch User-specific Expenses
  const expensesRef = userRef(uid, 'expenses');
  unsubscribers.push(onValue(expensesRef, (snapshot) => {
    const statusBadge = document.getElementById('connection-status');
    if (statusBadge) {
      statusBadge.innerText = 'Connected (Realtime)';
      statusBadge.className = 'text-sm bg-green-700 px-3 py-1 rounded-full text-green-100';
    }
    updateUI(snapshot.val());
  }, (error) => {
    console.error("Database read error:", error);
    const statusBadge = document.getElementById('connection-status');
    if (statusBadge) {
      statusBadge.innerText = 'Connection Error';
      statusBadge.className = 'text-sm bg-red-700 px-3 py-1 rounded-full text-red-100';
    }
  }));

  // Watch User-specific Budget
  const budgetRef = userRef(uid, 'budget');
  unsubscribers.push(onValue(budgetRef, (snapshot) => {
    applyBudget(snapshot.val());
  }));
}

/**
 * Save User-specific Budget (called by the budget forms in script.js)
 */
window.setBudget = function(value) {
  if (!currentUser) return;
  const budgetVal = parseFloat(value) || 0;
  set(userRef(currentUser.uid, 'budget'), budgetVal)
    .catch(err => console.error("Error setting budget:", err));
};

/**
 * Save a manually entered transaction under the user's own expenses
 * (called by the transaction form in script.js). Automatic entries from
 * the mobile app land in the same place and appear through the listener above.
 */
window.addTransaction = function(tx) {
  saveTransaction({ recipient: tx.recipient, amount: tx.amount, type: tx.type })
    .catch(err => console.error("Error saving transaction:", err));
};