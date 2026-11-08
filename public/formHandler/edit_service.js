
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("editServiceForm");
    const nameInput = document.getElementById("sn");
    const descInput = document.getElementById("sd");
    const button = document.getElementById("saveServiceBtn");
    const message = document.getElementById("editServiceMessage");

    const NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9 &()-]*$/;
    let busy = false;
    let messageTimer;

    function showMessage(text, type = "error") {
      clearTimeout(messageTimer);

      message.className = `service-message ${type} show`;
      message.innerHTML = "";

      const icon = document.createElement("span");
      icon.className = "sm-icon";
      icon.textContent = type === "success" ? "✓" : "!";

      const label = document.createElement("span");
      label.textContent = text;

      message.append(icon, label);
      message.scrollIntoView({ behavior: "smooth", block: "center" });

      if (type === "success") {
        messageTimer = setTimeout(hideMessage, 4000);
      }
    }

    function hideMessage() {
      clearTimeout(messageTimer);
      message.className = "service-message";
      message.textContent = "";
    }

    function clearErrors() {
      hideMessage();
      form.querySelectorAll("[data-f]").forEach(field => {
        field.classList.remove("invalid");
        const err = field.querySelector(".err");
        if (err) err.textContent = "";
      });
    }

    function fieldError(input, text) {
      const field = input.closest("[data-f]");
      if (!field) return;
      field.classList.add("invalid");
      const err = field.querySelector(".err");
      if (err) err.textContent = text;
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (busy) return;

      clearErrors();

      const name = nameInput.value.trim();
      const description = descInput.value.trim();
      let valid = true;

      if (!name) {
        fieldError(nameInput, "Enter a service name.");
        valid = false;
      } else if (name.length < 2) {
        fieldError(nameInput, "Service name must be at least 2 characters.");
        valid = false;
      } else if (!NAME_PATTERN.test(name)) {
        fieldError(nameInput, "Use only letters, numbers, spaces, & ( ) and -.");
        valid = false;
      }

      if (description.length > 700) {
        fieldError(descInput, "Description cannot exceed 700 characters.");
        valid = false;
      }

      if (!valid) {
        showMessage("Please correct the highlighted fields.");
        return;
      }

      busy = true;
      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const response = await fetch(`/admin/update-service/${form.dataset.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ name, description })
        });

        const type = response.headers.get("content-type") || "";
        if (!type.includes("application/json")) {
          throw new Error(
            response.redirected
              ? "Your session may have expired. Please sign in again."
              : "Unexpected server response. Please try again."
          );
        }

        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to update service.");
        }

        showMessage(result.message, "success");
        button.textContent = "Saved";
        setTimeout(() => (window.location.href = "/admin/service"), 1500);

      } catch (error) {
        showMessage(error.message);
        busy = false;
        button.disabled = false;
        button.textContent = "Save changes";
      }
    });
  });
