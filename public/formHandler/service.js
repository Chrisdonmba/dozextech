
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("addServiceForm");
    const nameInput = document.getElementById("sn");
    const descInput = document.getElementById("sd");
    const button = document.getElementById("addServiceBtn");
    const message = document.getElementById("addServiceMessage");
    const tableBody = document.querySelector("#stb tbody");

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

    async function request(url, method, body) {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: body ? JSON.stringify(body) : undefined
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
        throw new Error(result.message || "Request failed.");
      }
      return result;
    }

    // Add service
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (busy) return;

      clearErrors();
      hideMessage();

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
      button.textContent = "Adding...";

      try {
        const result = await request("/admin/add-service", "POST", { name, description });

        showMessage(result.message, "success");
        form.reset();

        // Reload so the new service appears in the table
        setTimeout(() => window.location.reload(), 1800);

      } catch (error) {
        showMessage(error.message);
      } finally {
        busy = false;
        button.disabled = false;
        button.textContent = "Add service";
      }
    });

    // Delete service
    tableBody.addEventListener("click", async event => {
      const deleteBtn = event.target.closest("[data-delete]");
      if (!deleteBtn) return;

      const name = deleteBtn.dataset.name;
      if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;

      deleteBtn.disabled = true;
      hideMessage();

      try {
        const result = await request(`/admin/delete-service/${deleteBtn.dataset.delete}`, "DELETE");

        deleteBtn.closest("tr").remove();
        showMessage(result.message, "success");

        if (!tableBody.querySelector("tr")) {
          tableBody.innerHTML =
            '<tr><td colspan="3" style="text-align:center;">No services found.</td></tr>';
        }

      } catch (error) {
        deleteBtn.disabled = false;
        showMessage(error.message);
      }
    });
  });
