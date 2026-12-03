import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, set, push } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup

} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Firebase web configuration
const firebaseConfig = {
  apiKey: "AIzaSyD6ofpGgb44TzcDSuWjIsB3uxACByDycak",
  authDomain: "spendwise-32ed8.firebaseapp.com",
  databaseURL: "https://spendwise-32ed8-default-rtdb.firebaseio.com",
  projectId: "spendwise-32ed8",
  storageBucket: "spendwise-32ed8.firebasestorage.app",
  messagingSenderId: "129307851802",
  appId: "1:129307851802:web:4f242ea86ec6354e99a5a3"
};

// Initialize Firebase once and share it across auth.js, page.js, script.js and sms.js
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

/**
 * Reference to a node under a user's own data,
 * e.g. userRef(uid, 'expenses') -> users/{uid}/expenses
 */
function userRef(uid, node) {
  return ref(database, `users/${uid}/${node}`);
}

/**
 * Save a transaction under the signed-in user's expenses.
 * Shared by the manual form (page.js) and the SMS importer (sms.js).
 * Returns a promise; rejects if nobody is signed in.
 */
function saveTransaction({ recipient, amount, type = 'expense', txCode = 'MANUAL', date, timestamp }) {
  const user = auth.currentUser;
  if (!user) return Promise.reject(new Error('Not signed in'));

  const newTxRef = push(userRef(user.uid, 'expenses'));
  return set(newTxRef, {
    recipient,
    amount: parseFloat(amount) || 0,
    type,
    txCode,
    date: date || new Date().toLocaleString('en-KE'),
    timestamp: timestamp || Date.now()
  });
}

export {
  app,
  database,
  auth,
  googleProvider,
  ref,
  onValue,
  set,
  push,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  userRef,
  saveTransaction
};