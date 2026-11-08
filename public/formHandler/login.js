
document.addEventListener("DOMContentLoaded", () => {

    // Get HTML elements
    const form = document.getElementById("lf");

    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("pw");
    const rememberInput = document.getElementById("rem");

    const toggleButton = document.getElementById("pwt");
    const submitButton = document.getElementById("loginBtn");

    const messageBox = document.getElementById("loginMessage");

    // Check required elements
    if (!form || !emailInput || !passwordInput ||
        !rememberInput || !toggleButton || !submitButton || !messageBox) {
        console.error("Login form: One or more HTML elements are missing.");
        return;
    }

    const emailField = emailInput.closest(".field");
    const passwordField = passwordInput.closest(".field");

    // Display success/error message
    function showMessage(message, type) {
        messageBox.textContent = message;
        messageBox.className = `login-message ${type}`;
        messageBox.hidden = false;
    }

    // Clear message
    function clearMessage() {
        messageBox.textContent = "";
        messageBox.hidden = true;
        messageBox.className = "login-message";
    }

    // Clear field error
    function clearFieldError(field) {
        field.classList.remove("has-error");
    }

    // Password visibility
    toggleButton.addEventListener("click", () => {

        const isPassword = passwordInput.type === "password";

        passwordInput.type = isPassword ? "text" : "password";

        toggleButton.textContent = isPassword ? "Hide" : "Show";

        toggleButton.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );

        toggleButton.setAttribute(
            "aria-pressed",
            String(isPassword)
        );

        passwordInput.focus();
    });

    // Clear errors when typing
    emailInput.addEventListener("input", () => {
        clearFieldError(emailField);
        clearMessage();
    });

    passwordInput.addEventListener("input", () => {
        clearFieldError(passwordField);
        clearMessage();
    });

    // Login form submission
    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        clearMessage();

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        let hasError = false;

        // Validate email
        if (!email || !emailInput.validity.valid) {
            emailField.classList.add("has-error");
            hasError = true;
        } else {
            clearFieldError(emailField);
        }

        // Validate password
        if (!password) {
            passwordField.classList.add("has-error");
            hasError = true;
        } else {
            clearFieldError(passwordField);
        }

        if (hasError) {
            showMessage(
                "Please fill in all required fields correctly.",
                "error"
            );
            return;
        }

        // Disable button while processing
        const originalText = submitButton.textContent;

        submitButton.disabled = true;
        submitButton.textContent = "Signing in...";

        try {

            const response = await fetch("/app/doz/auth/signin", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify({
                    email: email,
                    password: password,
                    remember: rememberInput.checked
                })
            });

            // Handle server response
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Invalid email or password."
                );
            }

            // Display success message
            showMessage(
                data.message || "Login successful! Redirecting...",
                "success"
            );

            submitButton.textContent = "Login successful";

            // Redirect after successful login
            setTimeout(() => {
                window.location.assign(data.redirect || "/admin");
            }, 1000);

        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                error.message || "Unable to sign in. Please try again.",
                "error"
            );

            // Enable button again
            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }

    });

});
