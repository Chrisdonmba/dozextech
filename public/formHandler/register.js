document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("adminSignupForm");

  if (!form) return;

  const nameInput = document.getElementById("adminName");
  const emailInput = document.getElementById("adminEmail");
  const passwordInput = document.getElementById("adminPassword");
  const signupKeyInput = document.getElementById("signupKey");

  const submitButton = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const signupKey = signupKeyInput.value;

    if (!name || !email || !password || !signupKey) {
      alert("Please complete all fields.");
      return;
    }

    if (password.length < 12) {
      alert("Your password must contain at least 12 characters.");
      return;
    }

    const originalText = submitButton.textContent;

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
      const response = await fetch("/admin/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          name,
          email,
          password,
          signupKey,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Registration failed.");
      }

      alert(data.message || "Admin account created successfully.");

      window.location.assign("/");

    } catch (error) {
      alert(error.message || "Unable to create admin account.");

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }
  });
});