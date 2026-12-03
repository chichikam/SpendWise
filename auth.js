import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from "./import.js";

let isRegisterMode = false;

/**
 * Handle Automatic Page Redirects Based on Auth State
 */
onAuthStateChanged(auth, (user) => {
  const currentPage = window.location.pathname.split("/").pop();

  if (user) {
    // If logged in and on the landing page, redirect to dashboard
    if (currentPage === "index.html" || currentPage === "") {
      window.location.href = "dashboard.html";
    }
    
    // Display Email on Dashboard
    const userDisplay = document.getElementById("user-email-display");
    if (userDisplay) userDisplay.innerText = user.email;
  } else {
    // If logged out and trying to view dashboard, redirect to home page
    if (currentPage === "dashboard.html") {
      window.location.href = "index.html";
    }
  }
});

/**
 * DOM Event Listeners for Authentication
 */
document.addEventListener("DOMContentLoaded", () => {
  const authModal = document.getElementById("auth-modal");
  const openAuthBtn = document.getElementById("open-auth-btn");
  const heroBtn = document.getElementById("hero-get-started");
  const closeModal = document.getElementById("close-modal");
  const toggleBtn = document.getElementById("toggle-auth-mode");
  const authForm = document.getElementById("auth-form");
  const googleBtn = document.getElementById("google-signin-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const authError = document.getElementById("auth-error");

  // Open Modal
  if (openAuthBtn) openAuthBtn.addEventListener("click", () => authModal.classList.remove("hidden"));
  if (heroBtn) heroBtn.addEventListener("click", () => authModal.classList.remove("hidden"));
  if (closeModal) closeModal.addEventListener("click", () => authModal.classList.add("hidden"));

  // Logout Action
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => signOut(auth));
  }

  // Toggle Login / Register UI Mode
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      isRegisterMode = !isRegisterMode;
      document.getElementById("modal-title").innerText = isRegisterMode ? "Register Account" : "Login to SpendWise";
      document.getElementById("auth-submit-btn").innerText = isRegisterMode ? "Register" : "Login";
      toggleBtn.innerText = isRegisterMode ? "Login" : "Register";

      // Switch the prompt text: "New to SpendWise?" <-> "Already have an account?"
      const toggleMsg = document.getElementById("auth-toggle-msg");
      if (toggleMsg) toggleMsg.innerText = isRegisterMode ? "Already have an account?" : "New to SpendWise?";

      // Clear any previous error when switching modes
      if (authError) authError.classList.add("hidden");
    });
  }

  // Submit Email/Password Credentials
  if (authForm) {
    authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("auth-email").value;
      const password = document.getElementById("auth-password").value;

      // Clear any previous error before trying again
      if (authError) authError.classList.add("hidden");

      if (isRegisterMode) {
        createUserWithEmailAndPassword(auth, email, password)
          .catch(err => {
            if (authError) {
              authError.innerText = err.message;
              authError.classList.remove("hidden");
            }
          });
      } else {
        signInWithEmailAndPassword(auth, email, password)
          .catch(err => {
            if (authError) {
              authError.innerText = err.message;
              authError.classList.remove("hidden");
            }
          });
      } 
    });
  }

  // Google Sign-In Handler
  if (googleBtn) {
    googleBtn.addEventListener("click", () => {
      if (authError) authError.classList.add("hidden");

      signInWithPopup(auth, googleProvider)
        .then((result) => {
          console.log("Google User signed in:", result.user);
        })
        .catch((error) => {
          if (authError) {
            authError.innerText = error.message;
            authError.classList.remove("hidden");
          }
        });
    });
  }
});